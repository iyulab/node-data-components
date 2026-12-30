import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    min-inline-size: 0;
    color: var(--u-txt-color, #212121);
    font-size: var(--u-text-label-size, 13px);
    line-height: 18px;
    --_line: var(--u-border-color-weak, #EEEEEE);
    --_face: var(--matrix-bg-color, var(--u-panel-bg-color, #FFFFFF));
    --_current: var(--u-primary-bg-color, #E3F2FD);
    --_danger-face: color-mix(in oklab, var(--u-danger-color-weakest, #EF9A9A) 55%, var(--_face));
    --_warning-face: color-mix(in oklab, var(--u-warning-color-weakest, #FFF59D) 55%, var(--_face));
  }
  :host([hidden]) {
    display: none;
  }

  .base {
    position: relative;
    block-size: 100%;
    box-sizing: border-box;
    overflow: auto;
    overscroll-behavior: contain;
  }
  button {
    margin: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: -2px;
  }

  table {
    inline-size: 100%;
    min-inline-size: calc(var(--matrix-head-width, 220px) + var(--_n) * var(--matrix-column-min-width, 92px) + var(--_own, 0px));
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
  }
  th,
  td {
    padding: 0;
    border-block-end: 1px solid var(--_line);
    font-weight: 400;
  }
  col.w-head {
    inline-size: var(--matrix-head-width, 220px);
  }
  table[data-words] {
    min-inline-size: 0;
  }
  table[data-words] col.w-head {
    inline-size: auto;
  }
  table[data-words] col.w-cell {
    inline-size: var(--matrix-word-column-width, 150px);
  }
  col.w-end {
    inline-size: var(--matrix-end-width, 190px);
  }

  /* The header row and the first column stay put while the cells scroll under them. */
  thead th {
    position: sticky;
    inset-block-start: 0;
    z-index: 3;
    background: var(--_face);
    border-block-end-color: var(--u-border-color, #E0E0E0);
    vertical-align: bottom;
  }
  .rowhead,
  .corner {
    position: sticky;
    inset-inline-start: 0;
    z-index: 2;
    background: var(--_face);
    text-align: start;
    overflow-wrap: break-word;
  }
  .corner {
    z-index: 4;
    padding: 10px 14px;
    font-weight: 600;
  }
  .rowhead {
    padding: 7px 14px;
    font-weight: 500;
  }
  .rowhead small {
    display: block;
    font-size: var(--u-text-caption-size, 12px);
    line-height: 15px;
    font-weight: 400;
    color: var(--u-txt-color-weak, #616161);
  }

  .colhead {
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: max(66px, var(--u-target-size, 0px));
    padding: 8px 4px;
    font-weight: 600;
    line-height: 16px;
    text-align: center;
    overflow-wrap: break-word;
  }
  div.colhead {
    cursor: default;
  }
  button.colhead:hover {
    background: var(--u-bg-color-hover, #F5F5F5);
  }
  .colhead small {
    display: block;
    margin-block-start: 3px;
    font-size: 11px;
    line-height: 14px;
    font-weight: 400;
    color: var(--u-txt-color-weak, #616161);
  }
  [data-shaded] {
    background: var(--u-bg-color-raised, #FAFAFA);
  }
  thead [data-now] {
    color: var(--u-primary-color-strong, #1565C0);
    border-block-end: 2px solid var(--u-primary-color, #1976D2);
  }
  [data-current] {
    background: var(--_current);
  }
  thead [data-current] {
    box-shadow: inset 0 2px 0 var(--u-primary-color, #1976D2);
  }
  .endhead {
    padding: 10px 12px;
    font-weight: 600;
    text-align: start;
  }

  .group {
    position: sticky;
    inset-inline-start: 0;
    background: var(--u-bg-color-raised, #FAFAFA);
    text-align: start;
  }
  .group button {
    position: sticky;
    inset-inline-start: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: max(30px, var(--u-target-size, 0px));
    padding: 6px 10px;
    font-size: var(--u-text-caption-size, 12px);
    font-weight: 600;
    text-align: start;
  }
  .group svg {
    inline-size: 14px;
    block-size: 14px;
    flex: none;
    fill: none;
    stroke: var(--u-txt-color-weak, #616161);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: rotate var(--u-duration-fast, 140ms);
  }
  .group [aria-expanded='false'] svg:dir(rtl) {
    scale: -1 1;
  }
  .group [aria-expanded='true'] svg {
    rotate: 90deg;
  }
  .group .count {
    font-weight: 400;
    color: var(--u-txt-color-weak, #616161);
  }
  .group em {
    margin-inline-start: 8px;
    padding-inline: 6px;
    border-radius: 5px;
    box-shadow: inset 0 0 0 1.5px currentColor;
    font-style: normal;
  }

  td {
    block-size: 40px;
    text-align: center;
  }
  .cell {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-sizing: border-box;
    inline-size: calc(100% - 6px);
    min-block-size: max(34px, var(--u-target-size, 0px));
    padding: 0 2px;
    border-radius: 6px;
    font-weight: 600;
    line-height: 16px;
    /* The header row and the first column cover what scrolls under them. */
    scroll-margin-block: var(--_top, 0px) 8px;
    scroll-margin-inline: var(--_start, 0px) 8px;
  }
  .cell[data-readonly] {
    cursor: default;
  }
  .cell:not([data-readonly]):hover {
    background: color-mix(in oklab, var(--u-txt-color, #212121) 7%, transparent);
  }
  .cell[data-inherited] {
    color: var(--u-txt-color-weaker, #757575);
    font-weight: 500;
  }
  /* What the app draws: as many lines as it has, each cut to the column's width by wrapping. */
  .content {
    min-inline-size: 0;
    max-inline-size: 100%;
    padding-block: 4px;
    font-weight: 400;
    overflow-wrap: anywhere;
  }
  .content[data-text] {
    white-space: pre-line;
  }
  .rowhead[data-faded] {
    color: var(--u-txt-color-weaker, #757575);
  }
  .rowhead[data-faded] small {
    color: inherit;
  }
  /* Text in the table's own colour stays readable (5:1) at this strength. */
  .cell[data-faded] {
    opacity: 0.65;
  }
  .cell[data-faded]:is(:hover, :focus-visible) {
    opacity: 1;
  }
  .glyph {
    position: relative;
    display: inline-flex;
  }
  .cell:not([data-inherited]) .glyph::after {
    content: '';
    position: absolute;
    inset-block-start: -3px;
    inset-inline-end: -7px;
    inline-size: 5px;
    block-size: 5px;
    border-radius: 1px;
    background: currentColor;
  }
  svg {
    flex: none;
  }
  .was {
    position: absolute;
    inset-block-start: 3px;
    inset-inline-start: 4px;
    display: inline-flex;
    opacity: 0.7;
  }
  .cell[data-mark] {
    color: var(--_ink);
    background: var(--_cell-face);
    box-shadow: inset 0 0 0 1.5px var(--_ink);
  }
  .cell[data-mark='changed'] {
    --_ink: var(--u-txt-color, #212121);
    --_cell-face: var(--_face);
  }
  .cell[data-mark='blocked'] {
    --_ink: var(--u-danger-color-strong, #C62828);
    --_cell-face: var(--_danger-face);
  }
  .cell[data-mark='conflict'] {
    --_ink: var(--u-warning-color-strong, #8A4A00);
    --_cell-face: var(--_warning-face);
  }
  .end {
    padding: 0 12px;
    font-size: var(--u-text-caption-size, 12px);
    line-height: 16px;
    font-weight: 500;
    text-align: start;
  }
  .end[data-muted] {
    font-weight: 400;
    color: var(--u-txt-color-weaker, #757575);
  }

  .notice {
    block-size: auto;
    padding: 8px 14px;
    background: var(--u-bg-color-raised, #FAFAFA);
    text-align: start;
  }
  .notice[data-tone='danger'] {
    background: var(--_danger-face);
  }
  .notice[data-tone='warning'] {
    background: var(--_warning-face);
  }
  .notice slot {
    display: block;
    position: sticky;
    inset-inline-start: 14px;
    max-inline-size: 720px;
  }

  /* One or two columns on a narrow table: nothing scrolls sideways, the names take what is left. */
  table[data-tight] {
    min-inline-size: 0;
  }
  table[data-tight] col.w-head {
    inline-size: auto;
  }
  table[data-tight]:not([data-words]) col.w-cell {
    inline-size: var(--matrix-tight-column-width, 76px);
  }
  table[data-tight] :is(.rowhead, .corner, .group, .group button) {
    inset-inline-start: auto;
  }
  table[data-tight] .notice slot {
    position: static;
  }
  table[data-tight]:not([data-words]) .colhead {
    min-block-size: max(44px, var(--u-target-size, 0px));
    padding: 6px 1px;
    font-size: 11px;
    line-height: 13px;
  }
  table[data-tight]:not([data-words]) .colhead small {
    display: none;
  }

  /* One column at a time: the rows become a list, the value in words. */
  table[data-single] thead {
    display: none;
  }
  table[data-single] .rowhead {
    position: static;
    padding-inline: 12px 6px;
  }
  table[data-single] .cell {
    min-block-size: 44px;
    justify-content: flex-start;
    padding-inline: 8px 12px;
  }
  table[data-single] .group {
    inset: 0 auto auto;
    z-index: 2;
  }
  table[data-single] .group button {
    position: static;
    min-block-size: 36px;
  }

  .choices {
    box-sizing: border-box;
    inline-size: 268px;
    padding: 6px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: var(--u-radius-2xl, 12px);
    background: var(--u-panel-bg-color, #FFFFFF);
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06));
  }
  .choices p {
    margin: 0;
    padding: 4px 8px 6px;
    font-size: var(--u-text-caption-size, 12px);
    line-height: 16px;
    font-weight: 600;
    color: var(--u-txt-color-weak, #616161);
  }
  .choices button {
    display: flex;
    align-items: center;
    gap: 10px;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: max(36px, var(--u-target-size, 0px));
    padding: 6px 8px;
    border-radius: 7px;
    font-size: var(--u-text-body-size, 14px);
    font-weight: 500;
    text-align: start;
  }
  .choices button:hover,
  .choices button:focus-visible {
    background: var(--u-bg-color-hover, #F5F5F5);
  }
  .choices button[aria-checked='true'] {
    font-weight: 600;
    background: var(--_current);
  }
  .choices span {
    flex: 1;
    min-inline-size: 0;
  }
  .choices small {
    display: block;
    font-size: var(--u-text-caption-size, 12px);
    line-height: 15px;
    font-weight: 400;
    color: var(--u-txt-color-weak, #616161);
  }
  kbd {
    flex: none;
    min-inline-size: 18px;
    padding: 0 4px;
    box-sizing: border-box;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 4px;
    font: 500 11px/16px var(--u-font-base, sans-serif);
    text-align: center;
    color: var(--u-txt-color-weak, #616161);
  }
  /* On a phone the choices rise from the bottom edge, whatever the cell's place (the popover writes its own place inline). */
  @media (max-width: 600px) {
    u-popover {
      position: fixed !important;
      inset: auto 8px calc(var(--matrix-sheet-inset, 0px) + 8px + env(safe-area-inset-bottom, 0px)) 8px !important;
      inline-size: auto !important;
      transform: none !important;
      translate: none !important;
    }
    .choices {
      inline-size: 100%;
    }
    .choices button {
      min-block-size: 44px;
    }
    kbd {
      display: none;
    }
  }

  .live {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .cell[data-mark] {
      border: 2px solid CanvasText;
    }
    .cell[data-mark='blocked'],
    .cell[data-mark='conflict'] {
      border-color: Highlight;
    }
    .cell[data-inherited] {
      color: GrayText;
    }
    .cell:not([data-inherited]) .glyph::after {
      background: CanvasText;
    }
    .group em {
      border: 1px solid CanvasText;
    }
    thead [data-current] {
      border-block-start: 3px solid Highlight;
    }
    thead [data-now] {
      border-block-end: 3px solid Highlight;
    }
    .choices button[aria-checked='true'] {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
`;
