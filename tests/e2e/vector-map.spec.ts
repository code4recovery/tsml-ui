import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';

import { expect, test, type Page } from '@playwright/test';

// These run the built files in public/, from a different origin than the page
// and without CORS headers, which is how most sites load them.

const MEETINGS = [
  {
    day: 1,
    formatted_address: '1 Water St, Vineyard Haven, MA 02568, USA',
    latitude: 41.4543,
    location: 'Steamship Terminal',
    longitude: -70.6036,
    name: 'Monday Morning Group',
    slug: 'monday-morning-group',
    time: '09:00',
    timezone: 'America/New_York',
  },
  {
    day: 3,
    formatted_address: '188 Meeting St, Charleston, SC 29401, USA',
    latitude: 32.7809,
    location: 'City Market',
    longitude: -79.9313,
    name: 'Wednesday Evening Group',
    slug: 'wednesday-evening-group',
    time: '19:00',
    timezone: 'America/New_York',
  },
];

// water everywhere: it's only drawn if MapLibre's worker is running
const STYLE = {
  layers: [
    { id: 'background', type: 'background', paint: {} },
    { id: 'water', source: 'world', type: 'fill', paint: {} },
  ],
  sources: {
    world: {
      data: {
        geometry: {
          coordinates: [
            [[-170, -80], [170, -80], [170, 80], [-170, 80], [-170, -80]],
          ],
          type: 'Polygon',
        },
        properties: {},
        type: 'Feature',
      },
      type: 'geojson',
    },
  },
  version: 8,
};
const WATER = { dark: [22, 51, 74], light: [169, 216, 242] };

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

let cdn: Server;
let site: Server;
let html: string;
let csp: string | undefined;

const origin = (server: Server) =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const listen = (server: Server) =>
  new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));

test.beforeAll(async () => {
  cdn = createServer(async ({ url = '' }, response) => {
    const { pathname } = new URL(url, 'http://localhost');
    if (!['/app.js', '/app-map.js'].includes(pathname)) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(`public${pathname}`);
    response
      .writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' })
      .end(body);
  });
  site = createServer((_request, response) => {
    response
      .writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        ...(csp && { 'Content-Security-Policy': csp }),
      })
      .end(html);
  });
  await Promise.all([listen(cdn), listen(site)]);
});

test.afterAll(() => {
  cdn.close();
  site.close();
});

async function open(page: Page, config: object = {}, policy?: string) {
  csp = policy;
  html = `<!doctype html><title>Meetings</title>
    <div id="tsml-ui" data-src="http://tsml.e2e.test/meetings.json"></div>
    <script nonce="test">var tsml_react_config = ${JSON.stringify(config)};</script>
    <script async src="${origin(cdn)}/app.js?ver=1"></script>`;

  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await page.route('http://tsml.e2e.test/**', route =>
    route.fulfill({ json: MEETINGS })
  );
  await page.route(/tile\.openstreetmap\.org|tiles\.example\.com/, route =>
    route.fulfill({ body: PIXEL, contentType: 'image/png' })
  );
  await page.goto(`${origin(site)}/#/?view=map`);
  await expect(page.locator('.tsml-ui-marker')).toHaveCount(2);
  return requests;
}

const mockStyle = (page: Page) =>
  page.route('https://tiles.openfreemap.org/**', route =>
    route.fulfill({ json: STYLE })
  );

/** The color in the middle of the map, where there are no markers. */
async function mapColor(page: Page) {
  const image = await page.locator('.leaflet-container').screenshot();
  return page.evaluate(async base64 => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const context = document.createElement('canvas').getContext('2d')!;
    context.drawImage(image, -image.width / 2, -image.height / 2);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, image.toString('base64'));
}

const usesRaster = async (page: Page, host = 'tile.openstreetmap.org') => {
  await expect(
    page.locator(`.leaflet-tile[src*="${host}"]`).first()
  ).toBeAttached();
  await expect(page.locator('.leaflet-gl-layer')).toHaveCount(0);
};

test.describe('vector map', () => {
  test.beforeEach(async ({ page }) => {
    const webgl = await page.evaluate(
      () => !!document.createElement('canvas').getContext('webgl2')
    );
    test.skip(!webgl, 'this browser has no WebGL 2');
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`draws from another origin in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await mockStyle(page);
      const requests = await open(
        page,
        {},
        `script-src 'nonce-test' ${origin(cdn)}; worker-src blob:; connect-src http://tsml.e2e.test https://tiles.openfreemap.org`
      );
      await expect.poll(() => mapColor(page)).toEqual(WATER[colorScheme]);

      const credits = page.locator('.leaflet-control-attribution');
      await expect(credits).toContainText('OpenStreetMap');
      await expect(credits).toContainText('OpenMapTiles');
      expect(requests.filter(url => url.includes('/app-map.js'))).toHaveLength(1);
      expect(requests.join()).not.toContain('tile.openstreetmap.org');
    });
  }

  test('redraws when the color scheme changes', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await mockStyle(page);
    await open(page);
    await expect.poll(() => mapColor(page)).toEqual(WATER.light);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => mapColor(page)).toEqual(WATER.dark);
    await expect(page.locator('.leaflet-gl-layer')).toHaveCount(1);
  });

  test('falls back to raster tiles if the style fails', async ({ page }) => {
    await page.route('https://tiles.openfreemap.org/**', route =>
      route.fulfill({ status: 500 })
    );
    await open(page);
    await usesRaster(page);
  });

  test('falls back to raster tiles if the worker is blocked', async ({
    page,
  }) => {
    await mockStyle(page);
    await open(page, {}, `worker-src 'self'`);
    await usesRaster(page);
  });
});

test.describe('raster map', () => {
  test('is used if app-map.js is missing', async ({ page }) => {
    await page.route('**/app-map.js*', route => route.fulfill({ status: 404 }));
    await open(page);
    await usesRaster(page);
  });

  test('is used without WebGL', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    const requests = await open(page);
    await usesRaster(page);
    expect(requests.join()).not.toContain('app-map.js');
  });

  for (const key of ['tiles', 'tiles_dark']) {
    test(`is used by sites that set map.${key}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      const requests = await open(page, {
        map: {
          [key]: {
            attribution: 'Example',
            url: 'https://tiles.example.com/{z}/{x}/{y}.png',
          },
        },
      });
      await usesRaster(page, 'tiles.example.com');
      expect(requests.join()).not.toContain('app-map.js');
    });
  }

  test('is not loaded until the map is shown', async ({ page }) => {
    await mockStyle(page);
    const requests = await open(page);
    await page.goto('about:blank');
    requests.length = 0;
    await page.goto(`${origin(site)}/`);
    await expect(page.locator('td.tsml-name').first()).toBeVisible();
    expect(requests.join()).not.toContain('app-map.js');
  });
});
