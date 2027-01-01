// format an internal link with correct query params
export function formatUrl(
  input: Partial<TSMLReactConfig['defaults']>,
  settings: TSMLReactConfig,
  includeDomain = false
) {
  const query = {};

  const path = input.meeting ?? '';
  delete input.meeting;

  // region, time, type, and weekday
  settings.filters
    .filter(filter => typeof input[filter] !== 'undefined')
    // keep an empty value in the URL if it's overriding a default
    .filter(
      filter => input[filter]?.length || settings.defaults[filter]?.length
    )
    .forEach(filter => {
      // @ts-expect-error TODO
      query[filter] = input[filter].join('/');
    });

  // distance
  if (typeof input.distance !== 'undefined') {
    // @ts-expect-error TODO
    query.distance = input.distance.toString();
  } else if ('distance' in input && settings.defaults.distance) {
    // @ts-expect-error TODO
    query.distance = '';
  }

  // meeting, mode, search, view
  settings.params
    .filter(param => typeof input[param] !== 'undefined')
    .filter(param => input[param] !== settings.defaults[param])
    .forEach(param => {
      // @ts-expect-error TODO
      query[param] = input[param];
    });

  // create a query string with only values in use
  const queryString = new URLSearchParams(query)
    .toString()
    .replace(/%2F/g, '/')
    .replace(/%20/g, '+')
    .replace(/%2C/g, ',');

  const base = includeDomain ? `${window.location.origin}` : '';

  return `${base}/${path}${queryString.length ? `?${queryString}` : ''}`;
}
