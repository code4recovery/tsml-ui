export type Bounds = {
  east: string;
  north: string;
  south: string;
  west: string;
};

// degrees added to each side, so nearby places without meetings are included (up to ~17 miles)
const PADDING = 0.25;

// format meeting bounds as a LocationIQ viewbox: min_lon,min_lat,max_lon,max_lat
export function formatViewbox({ east, north, south, west }: Bounds) {
  if (!east || !north || !south || !west) return '';

  return [
    Math.max(Number(west) - PADDING, -180),
    Math.max(Number(south) - PADDING, -90),
    Math.min(Number(east) + PADDING, 180),
    Math.min(Number(north) + PADDING, 90),
  ]
    .map(coordinate => coordinate.toFixed(5))
    .join(',');
}
