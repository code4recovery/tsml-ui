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

    & > div:nth-last-of-type(-n + 2) > div > div {
      right: 0 !important;
    }
  }
`;

// one scrolling row on mobile, as wide as the table, so that a chip cut off at
// the edge hints that there's more. the padding keeps focus rings visible
export const activeFiltersCss = css`
  display: flex;
  gap: ${size.gutter / 2}px;
  margin: -${size.gutter / 4}px -${size.gutter}px;
  overflow-x: auto;
  padding: ${size.gutter / 4}px ${size.gutter}px;

  button {
    ${buttonCss}
    border-color: ${color.medium} !important;
    flex-shrink: 0;
    max-width: 100%;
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

  @media ${media.mdAndUp} {
    flex-wrap: wrap;
    margin: 0;
    overflow-x: visible;
    padding: 0;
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
