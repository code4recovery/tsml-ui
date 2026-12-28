import { css } from '@emotion/react';

import { dropdownButtonCss, dropdownItemCss } from './button';
import { color } from './variables';

export const dropdownCss = css`
  *:focus-visible {
    box-shadow: 0 0 0 4px var(--focus);
  }

  position: relative;
  > div {
    background-color: var(--background);
    border-radius: var(--border-radius);
    border: 1px solid ${color.medium};
    margin-top: 4px;
    max-height: 50vh;
    min-width: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    position: absolute;
    z-index: 1000;

    hr {
      background-color: ${color.medium};
      border: 0;
      height: 1px;
      margin: 0;
      width: 100%;
    }
  }
  .tsml-dropdown {
    // fit the widest option, including collapsed ones, so the width is constant
    max-width: calc(100vw - 48px);
    scrollbar-gutter: stable;
    width: max-content;

    &__expand {
      align-items: center;
      background-color: ${color.light};
      border: 0;
      cursor: pointer;
      display: flex;
      padding: 0.25rem 1rem;
      svg {
        vertical-align: middle;
      }
      &::after {
        border-bottom: 0;
        border-left: 0.4em solid transparent;
        border-right: 0.4em solid transparent;
        border-top: 0.4em solid ${color.dark};
        content: '';
        display: inline-block;
        vertical-align: 0.2em;
      }
      &[data-expanded='true']::after {
        transform: rotate(180deg);
      }
      &:hover {
        background-color: ${color.medium};
      }
    }

    &__item {
      display: flex;
      flex-direction: row;
      flex-wrap: none;

      .tsml-dropdown__button {
        ${dropdownItemCss}

        span {
          white-space: nowrap;
        }

        // names only wrap if the menu would be wider than the screen
        span:first-of-type {
          white-space: normal;
        }

        span:last-child {
          border-radius: var(--border-radius);
          color: ${color.dark};
          float: right;
          font-size: 0.75em;
          margin-left: 0.5rem;
        }
      }

      label.tsml-dropdown__button {
        gap: 12px;
        justify-content: flex-start;

        input {
          accent-color: var(--text);
          cursor: pointer;
          flex-shrink: 0;
          height: 1.25em;
          margin: 0;
          width: 1.25em;
        }

        span:last-child {
          margin-left: auto;
        }
      }

      .tsml-dropdown__group {
        background-color: transparent;
        border: 0;
        cursor: pointer;
        display: flex;
        flex: auto;
        font-family: inherit;
        margin: 0;
        padding: 0;
      }

      &[data-active='true'] {
        background-color: ${color.dark};
        button {
          background: transparent;
          color: var(--background) !important;
        }
        span {
          color: ${color.light} !important;
        }
        .tsml-dropdown__expand::after {
          border-top: 0.4em solid ${color.light};
        }
      }

      &[data-active='false']:hover {
        background-color: ${color.medium};
        color: var(--text);
      }
    }

    &__children {
      //padding-left: 1rem;
      max-height: 0;
      overflow: hidden;
      transition:
        max-height 0.3s,
        visibility 0.3s;
      visibility: hidden;

      &[data-expanded='true'] {
        max-height: 2000px;
        visibility: inherit;
      }

      // child nesting levels
      .tsml-dropdown__button {
        margin-left: 1rem;
      }
      .tsml-dropdown__children {
        .tsml-dropdown__button {
          margin-left: 2rem;
        }
        .tsml-dropdown__children {
          .tsml-dropdown__button {
            margin-left: 3rem;
          }
          .tsml-dropdown__children {
            .tsml-dropdown__button {
              margin-left: 4rem;
            }
          }
        }
      }
    }
  }
`;

export const dropdownButtonLastCss = css`
  ${dropdownButtonCss}
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  margin-left: -1px !important;
`;

export const locationAutocompleteCss = css`
  width: max-content;
  max-width: min(420px, calc(100vw - 2rem));

  .tsml-location-autocomplete {
    &__option {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.125rem;
      padding: 0.5rem 1rem;
      cursor: pointer;
      color: var(--text);
      font-size: var(--font-size);
      text-align: left;
      white-space: normal;
      overflow-wrap: anywhere;

      &[data-active='true'] {
        background-color: ${color.dark};
        color: var(--background);
      }

      &[data-active='false']:hover {
        background-color: ${color.medium};
      }
    }

    &__name,
    &__address {
      width: 100%;
    }

    &__name {
      font-weight: 500;
      line-height: 1.4;
    }

    &__address {
      font-size: 0.85em;
      line-height: 1.4;
      opacity: 0.75;
    }
  }

  @media (max-width: 576px) {
    width: 100%;
    max-width: 100%;
  }
`;
