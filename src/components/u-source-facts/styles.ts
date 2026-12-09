import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    container-type: inline-size;
    font-size: var(--u-text-label-size, 13px);
    line-height: var(--u-text-label-leading, 1.5);
    color: var(--u-txt-color, #212121);
  }
  :host([hidden]) {
    display: none;
  }

  .base {
    display: grid;
    grid-template-columns: minmax(0, var(--source-facts-source-width, 250px)) minmax(0, 1fr);
  }

  /* ── the source ── */
  .source {
    padding: var(--u-space-md, 12px) var(--u-space-lg, 16px);
    border-inline-end: 1px solid var(--u-border-color-weak, #EEEEEE);
    background: var(--u-canvas-bg-color, #F5F5F5);
    color: var(--u-txt-color-weak, #616161);
  }
  .source-label {
    margin-block-end: var(--u-space-xs, 6px);
    font-size: var(--u-text-caption-size, 12px);
    font-weight: 600;
  }
  .text {
    margin: 0;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }
  mark {
    padding: 1px 3px;
    border-radius: var(--u-radius-sm, 3px);
    border-block-end: 1.5px solid transparent;
    background: var(--u-bg-color-hover, #F5F5F5);
    color: var(--u-txt-color, #212121);
  }
  mark sup {
    margin-inline-start: 2px;
    font-size: 0.75em;
    font-weight: 600;
    color: var(--u-txt-color-weaker, #757575);
  }
  mark[data-review] {
    border-block-end-color: var(--u-warning-color-strong, #8A4A00);
    background: var(--u-warning-bg-color, #FFF59D);
  }
  mark[data-on] {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 1px;
  }

  /* ── the facts ── */
  .facts {
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .fact {
    display: grid;
    grid-template-columns: 22px var(--source-facts-label-width, 92px) minmax(0, 1fr) auto;
    gap: 2px var(--u-space-sm, 8px);
    align-items: center;
    padding-block: var(--u-space-sm, 8px);
    padding-inline: var(--u-space-md, 12px) var(--u-space-lg, 16px);
    border-block-end: 1px solid var(--u-border-color-weak, #EEEEEE);
    outline: none;
  }
  .fact:last-child {
    border-block-end: 0;
  }
  .fact:hover {
    background: var(--u-canvas-bg-color, #F5F5F5);
  }
  .fact:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: -2px;
  }
  .no {
    font-size: var(--u-text-caption-size, 12px);
    font-weight: 600;
    text-align: center;
    color: var(--u-txt-color-weaker, #757575);
    font-variant-numeric: tabular-nums;
  }
  .label {
    color: var(--u-txt-color-weak, #616161);
  }
  .value {
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .note {
    display: flex;
    align-items: center;
    gap: var(--u-space-2xs, 4px);
    font-size: var(--u-text-caption-size, 12px);
    font-weight: 500;
    color: var(--u-success-color-strong, #1B5E20);
  }
  .mark {
    flex: none;
  }
  .fact[data-review],
  .fact[data-review]:hover {
    background: color-mix(in srgb, var(--u-warning-bg-color, #FFF59D) 55%, transparent);
  }
  .fact[data-review] .note {
    color: var(--u-warning-color-strong, #8A4A00);
  }
  .resolve {
    grid-column: 3 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--u-space-xs, 6px);
    padding-block: 2px 4px;
    font-size: var(--u-text-caption-size, 12px);
    color: var(--u-txt-color-weak, #616161);
  }
  .reason {
    flex-basis: 100%;
  }

  /* ── narrow: the text above the facts, a fact on two lines ── */
  @container (max-width: 559.98px) {
    .base {
      grid-template-columns: minmax(0, 1fr);
    }
    .source {
      border-inline-end: 0;
      border-block-end: 1px solid var(--u-border-color-weak, #EEEEEE);
    }
    .fact {
      grid-template-columns: 22px minmax(0, 1fr) minmax(0, auto);
      padding-inline: var(--u-space-sm, 8px) var(--u-space-md, 12px);
    }
    .no {
      grid-row: 1 / span 2;
      align-self: start;
    }
    .label {
      grid-column: 2;
      grid-row: 1;
      font-size: var(--u-text-caption-size, 12px);
    }
    .value {
      grid-column: 2;
      grid-row: 2;
    }
    .note {
      grid-column: 3;
      grid-row: 1 / span 2;
      max-inline-size: 7rem;
      text-align: end;
    }
    .resolve {
      grid-column: 2 / -1;
    }
  }

  @media (forced-colors: active) {
    mark {
      border-block-end-color: Canvas;
    }
    mark[data-review] {
      border-block-end-color: CanvasText;
    }
  }
`;
