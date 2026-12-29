import { css } from '@emotion/react';

import { buttonCss, formControlCss } from './button';
import { color, media, size } from './variables';

export const controlsCss = css`
  display: grid;
  gap: ${size.gutter}px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  form,
  fieldset {
    border: 0;
    margin: 0 !important;
    padding: 0;
  }

  fieldset {
    button {
      padding: ${size.gutter / 2}px !important;
      width: 40px !important;
    }
  }

  fieldset[role='group'],
  & > [role='group'] {
    display: flex;
  }

  /* position right-edge dropdown menus so they dont go off-screen */
  & > div:nth-of-type(1) > div > div {
    right: 0;
  }

  @media ${media.lgAndUp} {
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;

    & > div:nth-of-type(1) > div > div {
      right: auto;
    }

    & > div:last-child > div > div {
      right: 0 !important;
    }
  }
`;

export const activeFiltersCss = css`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${size.gutter / 2}px;

  .tsml-filter-expression,
  .tsml-filter-clause,
  .tsml-filter-group,
  .tsml-filter-term {
    align-items: center;
    display: flex;
    gap: ${size.gutter / 2}px;
    max-width: 100%;
    min-width: 0;
  }

  .tsml-filter-expression,
  .tsml-filter-group {
    flex-wrap: wrap;
  }

  .tsml-filter-group[data-multiple='true'] {
    border: 1px solid ${color.medium};
    border-radius: var(--border-radius);
    padding: ${size.gutter / 4}px;
  }

  .tsml-filter-and,
  .tsml-filter-or {
    color: var(--text);
    flex-shrink: 0;
    font-size: 0.75em;
    font-weight: 600;
  }

  button {
    ${buttonCss}
    border-color: ${color.medium} !important;
    max-width: 100%;
    min-width: 0;
    width: auto;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    svg {
      flex-shrink: 0;
    }

    // the darker text keeps enough contrast against the background
    &.tsml-chip:not(:hover) {
      background-color: ${color.light} !important;
      color: var(--text) !important;
    }
  }

  button.tsml-filter-toggle {
    display: none;

    &::after {
      border-left: 0.3em solid transparent;
      border-right: 0.3em solid transparent;
      border-top: 0.3em solid;
      content: '';
      flex-shrink: 0;
    }

    &[aria-expanded='true']::after {
      transform: rotate(180deg);
    }

    span {
      white-space: normal;
    }
  }

  @media not all and ${media.mdAndUp} {
    button.tsml-filter-toggle {
      display: flex;

      & + .tsml-filter-expression {
        flex-basis: 100%;
      }

      &[aria-expanded='false'] + .tsml-filter-expression {
        display: none;
      }
    }
  }
`;

export const controlsGroupFirstCss = css`
  ${buttonCss}
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
`;

export const controlsGroupLastCss = css`
  ${buttonCss}
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  margin-left: -1px !important;
`;

export const controlsInputCss = css`
  &[type='search'] {
    ${formControlCss}
    border: 1px solid ${color.medium};
    cursor: text;
    &[disabled] {
      cursor: not-allowed;
      opacity: 0.5;
    }
    &:focus {
      border: 1px solid ${color.dark};
      outline: none;
    }
    &::-webkit-search-cancel-button {
      -webkit-appearance: none;
    }
  }
`;

export const controlsInputFirstCss = css`
  ${controlsInputCss}
  &[type='search'] {
    border-bottom-right-radius: 0 !important;
    border-top-right-radius: 0 !important;
  }
`;

export const controlsSearchDropdownCss = css`
  min-width: 0 !important;
  right: 0;
`;

export const controlsInputSearchSubmitCss = css`
  display: none !important;
`;
