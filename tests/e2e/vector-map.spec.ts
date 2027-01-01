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

async function open(page: Page, policy?: string) {
  csp = policy;
  html = `<!doctype html><title>Meetings</title>
    <div id="tsml-ui" data-src="http://tsml.e2e.test/meetings.json"></div>
    <script async src="${origin(cdn)}/app.js?ver=1"></script>`;

  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await page.route('http://tsml.e2e.test/**', route =>
    route.fulfill({ json: MEETINGS })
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

/** Without a map background, visitors can still move around and open pins. */
async function pinsWork(page: Page) {
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  // up and right, so the pin by the bottom left edge stays in view
  const box = (await page.locator('.leaflet-container').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y - 20, { steps: 4 });
  await page.waitForTimeout(200); // or the map keeps gliding
  await page.mouse.up();
  await page.locator('.tsml-ui-marker').first().click();
  await expect(page.locator('.leaflet-popup')).toBeVisible();
  expect(errors).toEqual([]);
}

/** Waits for the console message about the map not loading. */
const mapError = (page: Page) =>
  page.waitForEvent('console', message =>
    message.text().includes('TSML UI map')
  );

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
        `script-src ${origin(cdn)}; worker-src blob:; connect-src http://tsml.e2e.test https://tiles.openfreemap.org`
      );
      await expect.poll(() => mapColor(page)).toEqual(WATER[colorScheme]);

      const credits = page.locator('.leaflet-control-attribution');
      await expect(credits).toContainText('OpenStreetMap');
      await expect(credits).toContainText('OpenMapTiles');
      expect(requests.filter(url => url.includes('/app-map.js'))).toHaveLength(1);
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

  test('keeps pins working if the style fails', async ({ page }) => {
    await page.route('https://tiles.openfreemap.org/**', route =>
      route.fulfill({ status: 500 })
    );
    await Promise.all([mapError(page), open(page)]);
    await pinsWork(page);
  });

  test('keeps pins working if the worker is blocked', async ({ page }) => {
    await mockStyle(page);
    await Promise.all([mapError(page), open(page, `worker-src 'self'`)]);
    await pinsWork(page);
  });
});

test('keeps pins working if app-map.js is missing', async ({ page }) => {
  await page.route('**/app-map.js*', route => route.fulfill({ status: 404 }));
  await Promise.all([mapError(page), open(page)]);
  await pinsWork(page);
});

test('keeps pins working without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await mockStyle(page);
  await Promise.all([mapError(page), open(page)]);
  await pinsWork(page);
});

test('does not load MapLibre until a map is shown', async ({ page }) => {
  await mockStyle(page);
  const requests = await open(page);
  await page.goto('about:blank');
  requests.length = 0;
  await page.goto(`${origin(site)}/`);
  await expect(page.locator('td.tsml-name').first()).toBeVisible();
  expect(requests.join()).not.toContain('app-map.js');
});
