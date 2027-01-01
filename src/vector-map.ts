/// <reference types="vite/client" />
/**
 * Entry point of public/app-map.js. Keep this out of app.js: it contains MapLibre.
 */
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl, type StyleSpecification } from 'maplibre-gl';
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';

const ATTRIBUTION = [
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a>',
  '&copy; <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a>',
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
].join(' ');

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

const LIGHT = {
  casing: '#dcdad5',
  land: '#f7f5f0',
  motorway: '#fbdc8c',
  rest: null, // the light basemap is already right for everything else
  road: '#ffffff',
  water: '#a9d8f2',
};

const DARK = {
  casing: '#1d1e21',
  land: '#26272b',
  motorway: '#6b5c38',
  rest: {
    area: '#2c2d32',
    border: '#70727c',
    building: '#33353b',
    green: '#26382d',
    halo: '#1d1e21',
    text: '#d5d6dc',
  },
  road: '#45474e',
  water: '#16334a',
};

// a worker has to come from the page's origin, and app-map.js usually doesn't
setWorkerUrl(
  URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))
);

/** Recoloring from code4recovery/meeting-map, so the two projects' maps match. */
function recolor(
  layer: StyleSpecification['layers'][number],
  { casing, land, motorway, rest, road, water }: typeof LIGHT | typeof DARK
) {
  const { id, type } = layer;
  const paint = (layer.paint ?? {}) as Record<string, unknown>;
  if (type === 'background') {
    paint['background-color'] = land;
  } else if (id === 'water') {
    paint['fill-color'] = water;
  } else if (type === 'line' && /^waterway/.test(id)) {
    paint['line-color'] = water;
  } else if (type === 'line' && /_casing$/.test(id)) {
    paint['line-color'] = casing;
  } else if (type === 'line' && /motorway/.test(id)) {
    paint['line-color'] = motorway;
  } else if (type === 'line' && /trunk|secondary|_link/.test(id)) {
    paint['line-color'] = road;
  } else if (rest && type === 'line') {
    paint['line-color'] = /^boundary/.test(id) ? rest.border : road;
  } else if (rest && type === 'fill') {
    paint['fill-color'] = /park|wood|grass|wetland|pitch|cemetery/.test(id)
      ? rest.green
      : id === 'building'
        ? rest.building
        : rest.area;
    delete paint['fill-outline-color'];
    delete paint['fill-pattern'];
  } else if (rest && type === 'symbol' && !/shield/.test(id)) {
    paint['text-color'] = rest.text;
    paint['text-halo-color'] = rest.halo;
  }
  layer.paint = paint as never;
}

/** A quieter basemap: no shops or restaurants competing with the meeting pins. */
export async function loadStyle(dark: boolean, signal: AbortSignal) {
  const response = await fetch(STYLE_URL, { signal });
  if (!response.ok) {
    throw new Error(`map style failed (${response.status})`);
  }
  const style: StyleSpecification = await response.json();
  style.layers = style.layers.filter(
    ({ id }) =>
      !/^poi_r|^building-3d|one_way_arrow|rail_hatching|^road_area_pattern|^natural_earth/.test(
        id
      )
  );
  style.layers.forEach(layer => recolor(layer, dark ? DARK : LIGHT));
  return style;
}

export async function createLayer(dark: boolean, signal: AbortSignal) {
  return maplibreGL({
    attributionControl: { customAttribution: ATTRIBUTION }, // shown by Leaflet
    style: await loadStyle(dark, signal),
  });
}
