import L from 'leaflet';

type VectorMap = typeof import('../vector-map');

declare global {
  interface Window {
    TsmlUILeaflet?: typeof L;
    TsmlUIMap?: VectorMap;
  }
}

/** Set by vite.config.ts so browsers don't pair app.js with an outdated app-map.js. */
declare const __APP_MAP_VERSION__: string;

// only available while app.js first runs, and never for module scripts
const appScript =
  (document.currentScript as HTMLScriptElement | null) ??
  document.querySelector<HTMLScriptElement>('script[src*="/app.js"]');

let loading: Promise<VectorMap> | undefined;

/** Loads MapLibre from app-map.js, which is hosted in the same folder as app.js. */
export function loadVectorMap(): Promise<VectorMap> {
  if (import.meta.env.DEV) {
    return import('../vector-map');
  }

  loading ??= new Promise((resolve, reject) => {
    if (!appScript?.src) {
      throw new Error('could not tell where app.js was loaded from');
    }
    window.TsmlUILeaflet = L;
    const script = document.createElement('script');
    script.nonce = appScript.nonce;
    script.onerror = () => reject(new Error(`could not load ${script.src}`));
    script.onload = () =>
      window.TsmlUIMap
        ? resolve(window.TsmlUIMap)
        : reject(new Error(`could not run ${script.src}`));
    script.src = new URL(
      `app-map.js?v=${__APP_MAP_VERSION__}`,
      appScript.src
    ).href;
    document.head.append(script);
  });

  return loading;
}
