import { useEffect } from 'react';

import type { MaplibreGL } from '@maplibre/maplibre-gl-leaflet';
import type { ErrorEvent } from 'maplibre-gl';
import { useMap } from 'react-leaflet';

import { loadVectorMap } from '../helpers';

/** Map background from OpenFreeMap. If it can't be shown, the pins still work. */
export default function VectorLayer({ dark }: { dark: boolean }) {
  const map = useMap();

  useEffect(() => {
    const abort = new AbortController();
    let layer: InstanceType<typeof MaplibreGL> | undefined;

    const logError = (error: unknown) => {
      if (!abort.signal.aborted) console.error('TSML UI map:', error);
    };

    loadVectorMap()
      .then(({ createLayer }) => createLayer(dark, abort.signal))
      .then(created => {
        if (abort.signal.aborted) return;
        try {
          created.addTo(map);
        } catch (error) {
          // without WebGL it's only partly added, and can't clean up after itself
          const container = created.getContainer();
          created.onRemove = () => {
            container.remove();
            return created;
          };
          created.remove();
          throw error;
        }
        layer = created;
        layer
          .getMaplibreMap()
          .on('error', ({ error }: ErrorEvent) => logError(error));
      })
      .catch(logError);

    return () => {
      abort.abort();
      layer?.remove();
    };
  }, [dark, map]);

  return null;
}
