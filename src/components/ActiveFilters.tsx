import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  formatUrl,
  getIndexByKey,
  getTypeMatchGroups,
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
  const expressionId = useId();

  type Chip = {
    key: string;
    name: string;
    without: Partial<TSMLReactConfig['defaults']>;
  };
  const groups: Chip[][] = [];

  if (input.search && input.mode !== 'me') {
    groups.push([
      { key: 'search', name: `‘${input.search}’`, without: { search: '' } },
    ]);
  }

  if (input.distance && input.mode !== 'search') {
    groups.push([
      {
        key: 'distance',
        name: `${input.distance} ${settings.distance_unit}`,
        without: { distance: undefined },
      },
    ]);
  }

  settings.filters.forEach(filter => {
    if (!input[filter]?.length) return;
    const selections =
      filter === 'type'
        ? getTypeMatchGroups(indexes.type, input.type)
        : [input[filter]];

    selections
      .filter(values => values.length)
      .forEach(values =>
        groups.push(
          values.map(value => ({
            key: `${filter}-${value}`,
            name: getIndexByKey(indexes[filter], value)?.name ?? value,
            without: { [filter]: input[filter].filter(item => item !== value) },
          }))
        )
      );
  });

  // clearing goes back to the site's defaults, but keeps the current view
  const cleared = {
    ...validateInput(new URLSearchParams(), settings),
    view: input.view,
  };

  const canClear =
    formatUrl({ ...input }, settings) !== formatUrl({ ...cleared }, settings);

  const count = groups.reduce((total, group) => total + group.length, 0);

  return !groups.length && !canClear ? null : (
    <div css={activeFiltersCss}>
      {count > 3 && (
        <FilterDisclosure count={count} expressionId={expressionId} />
      )}
      {!!groups.length && (
        <div
          className="tsml-filter-expression"
          id={expressionId}
          aria-live="polite"
        >
          {groups.map((group, clauseIndex) => (
            <div className="tsml-filter-clause" key={group[0].key}>
              {!!clauseIndex && (
                <span className="tsml-filter-and">{strings.filter_and}</span>
              )}
              <div
                className="tsml-filter-group"
                data-multiple={group.length > 1}
                role={group.length > 1 ? 'group' : undefined}
              >
                {group.map(({ key, name, without }, termIndex) => (
                  <div className="tsml-filter-term" key={key}>
                    {!!termIndex && (
                      <span className="tsml-filter-or">
                        {strings.filter_or}
                      </span>
                    )}
                    <button
                      aria-label={i18n(strings.remove, { filter: name })}
                      className="tsml-chip"
                      onClick={() =>
                        navigate(formatUrl({ ...input, ...without }, settings))
                      }
                      type="button"
                    >
                      <span>{name}</span>
                      <Icon icon="x" size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {canClear && (
        <button onClick={() => onClear(cleared)} type="button">
          <Icon icon="reset" size={16} />
          {strings.clear_all}
        </button>
      )}
    </div>
  );
}

// Only mounted when there are enough chips to collapse. CSS keeps the full
// expression visible on desktop without duplicating its controls.
function FilterDisclosure({
  count,
  expressionId,
}: {
  count: number;
  expressionId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { strings } = useSettings();

  return (
    <button
      aria-controls={expressionId}
      aria-expanded={expanded}
      className="tsml-filter-toggle"
      onClick={() => setExpanded(value => !value)}
      type="button"
    >
      <span aria-live="polite">
        {i18n(strings.filters_active, { count: count.toString() })}
      </span>
    </button>
  );
}
