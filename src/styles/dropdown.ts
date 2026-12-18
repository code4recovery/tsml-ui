import { css } from '@emotion/react';

import { dropdownButtonCss, dropdownItemCss } from './button';
import { color, media } from './variables';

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
    @media not all and ${media.mdAndUp} {
      &.tsml-dropdown {
        width: 100%;
        max-width: 100%;
      }
    }

    hr {
      background-color: ${color.medium};
      border: 0;
      height: 1px;
      margin: 0;
      width: 100%;
    }
  }
  .tsml-dropdown {
    &__submenu-toggle {
      &::after {
        border-left: 0.4em solid transparent;
        border-right: 0.4em solid transparent;
        border-top: 0.4em solid currentColor;
        content: '';
        display: inline-block;
        flex-shrink: 0;
      }

      &[aria-expanded='true']::after {
        transform: rotate(180deg);
      }
    }
    &__expand {
      background-color: ${color.light};
      border: 0;
      cursor: pointer;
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
        min-width: 0;

        span {
          white-space: nowrap;
        }

        span:first-child {
          min-width: 0;

          @media not all and ${media.mdAndUp} {
            white-space: normal;
            overflow-wrap: anywhere;
          }
        }

        span:last-child {
          border-radius: var(--border-radius);
          color: ${color.dark};
          flex-shrink: 0;
          font-size: 0.75em;
          margin-left: 0.5rem;
        }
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
      transition: max-height 0.3s;

      &[data-expanded='true'] {
        max-height: 2000px;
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
  .tsml-dropdown__combined-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tsml-dropdown__language-options[data-expanded='true'] {
    max-height: none;
  }
`;

export const dropdownButtonLastCss = css`
  ${dropdownButtonCss}
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  margin-left: -1px !important;
`;
