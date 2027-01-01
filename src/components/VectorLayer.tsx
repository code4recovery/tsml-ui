import { useEffect } from 'react';

import type { MaplibreGL } from '@maplibre/maplibre-gl-leaflet';
import type { ErrorEvent } from 'maplibre-gl';
import { useMap } from 'react-leaflet';

import { loadVectorMap } from '../helpers';

/** How long visitors look at an empty map before it falls back to raster tiles. */
const TIMEOUT_MS = 10000;

export const supportsVectorMap = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

/** Vector basemap from OpenFreeMap. Calls `onFail` if it can't be shown. */
export default function VectorLayer({
  dark,
  onFail,
}: {
  dark: boolean;
  onFail: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    const abort = new AbortController();
    let layer: InstanceType<typeof MaplibreGL> | undefined;
    let ready = false;
    let timer: ReturnType<typeof setTimeout>;

    const fail = (error: unknown) => {
      if (abort.signal.aborted) return;
      console.warn('TSML UI is using raster map tiles:', error);
      onFail();
    };

    const startTimer = () => {
      timer = setTimeout(
        // browsers don't draw maps in background tabs, so that isn't a failure
        () => (document.hidden ? startTimer() : fail(new Error('timed out'))),
        TIMEOUT_MS
      );
    };
    startTimer();

    loadVectorMap()
      .then(({ createLayer }) => createLayer(dark, abort.signal))
      .then(created => {
        if (abort.signal.aborted) return;
        layer = created;
        try {
          layer.addTo(map);
        } catch (error) {
          // it's only partly added, and its own cleanup needs a working map
          const container = layer.getContainer();
          layer.onRemove = () => {
            container.remove();
            return created;
          };
          throw error;
        }
        const glMap = layer.getMaplibreMap();
        glMap.on('load', () => {
          ready = true;
          clearTimeout(timer);
        });
        // once it's working, one bad tile isn't worth replacing the map for
        glMap.on('error', ({ error }: ErrorEvent) =>
          ready ? console.warn('TSML UI map:', error) : fail(error)
        );
      })
      .catch(fail);

    return () => {
      abort.abort();
      clearTimeout(timer);
      layer?.remove();
    };
  }, [dark, map]);

  return null;
}
