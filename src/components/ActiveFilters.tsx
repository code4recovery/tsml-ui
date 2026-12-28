import { useNavigate } from 'react-router-dom';

import {
  formatUrl,
  getIndexByKey,
  formatString as i18n,
  validateInput,
} from '../helpers';
import { useData, useInput, useSettings } from '../hooks';
import { activeFiltersCss } from '../styles';

import Icon from './Icon';

// removable chips for each active filter, and a button to clear all of them
export default function ActiveFilters({
  onClear,
}: {
  onClear: (input: TSMLReactConfig['defaults']) => void;
}) {
  const { indexes } = useData();
  const { input } = useInput();
  const navigate = useNavigate();
  const { settings, strings } = useSettings();

  const chips: {
    key: string;
    name: string;
    without: Partial<TSMLReactConfig['defaults']>;
  }[] = [];

  if (input.search && input.mode !== 'me') {
    chips.push({
      key: 'search',
      name: `‘${input.search}’`,
      without: { search: '' },
    });
  }

  if (input.distance && input.mode !== 'search') {
    chips.push({
      key: 'distance',
      name: `${input.distance} ${settings.distance_unit}`,
      without: { distance: undefined },
    });
  }

  settings.filters.forEach(filter =>
    input[filter].forEach(value =>
      chips.push({
        key: `${filter}-${value}`,
        name: getIndexByKey(indexes[filter], value)?.name ?? value,
        without: { [filter]: input[filter].filter(item => item !== value) },
      })
    )
  );

  // clearing goes back to the site's defaults, but keeps the current view
  const cleared = {
    ...validateInput(new URLSearchParams(), settings),
    view: input.view,
  };

  const canClear =
    formatUrl({ ...input }, settings) !== formatUrl({ ...cleared }, settings);

  return !chips.length && !canClear ? null : (
    <div css={activeFiltersCss}>
      {chips.map(({ key, name, without }) => (
        <button
          aria-label={i18n(strings.remove, { filter: name })}
          className="tsml-chip"
          key={key}
          onClick={() =>
            navigate(formatUrl({ ...input, ...without }, settings))
          }
          type="button"
        >
          <span>{name}</span>
          <Icon icon="x" size={16} />
        </button>
      ))}
      {canClear && (
        <button onClick={() => onClear(cleared)} type="button">
          <Icon icon="reset" size={16} />
          {strings.clear_all}
        </button>
      )}
    </div>
  );
}
