import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    color: var(--u-txt-color, #212121);
  }
  :host([hidden]) {
    display: none;
  }

  .plot {
    position: relative;
    border-radius: 4px;
  }
  .plot[data-pick] {
    cursor: crosshair;
    user-select: none;
    -webkit-user-select: none;
    /* A finger scrolls the page past the plot; a tap or a sideways drag picks. */
    touch-action: pan-y;
  }
  .plot:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 4px;
  }

  svg {
    display: block;
    overflow: visible;
    /* Text is placed by hand for both directions. */
    direction: ltr;
  }
  text {
    font-size: 11px;
    font-weight: 500;
    fill: var(--u-txt-color-weaker, #757575);
  }
  .word {
    fill: var(--u-txt-color-weak, #616161);
  }
  .lead {
    font-size: 12px;
    font-weight: 600;
    fill: var(--u-txt-color, #212121);
  }
  .lead[data-tone='danger'] {
    fill: var(--u-danger-color-strong, #C62828);
  }
  .lead[data-tone='success'] {
    fill: var(--u-success-color-strong, #1B5E20);
  }
  .lead[data-tone='warning'] {
    fill: var(--u-warning-color-strong, #8A4A00);
  }
  .grid {
    stroke: var(--u-border-color-weak, #EEEEEE);
  }
  .floor {
    stroke: var(--u-border-color, #E0E0E0);
  }
  .level {
    stroke: var(--u-txt-color, #212121);
    stroke-dasharray: 4 4;
  }
  .mark {
    stroke: var(--u-txt-color, #212121);
    stroke-dasharray: 1 3;
  }
  .cross {
    stroke: var(--u-txt-color-weak, #616161);
  }

  .line {
    fill: none;
    stroke: var(--_paint);
    stroke-width: 1.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .line[data-weight='strong'] {
    stroke-width: 2.5;
  }
  .line[data-dashed] {
    stroke-dasharray: 2 5;
  }
  .gap {
    stroke: var(--_paint);
    stroke-width: 2;
  }
  .dot {
    fill: var(--_paint);
    stroke: var(--u-panel-bg-color, #FFFFFF);
    stroke-width: 1.5;
  }
  .dot[data-hollow] {
    fill: var(--u-panel-bg-color, #FFFFFF);
    stroke: var(--_paint);
  }
  .bar {
    fill: var(--_paint);
  }
  .bar[data-out] {
    opacity: 0.3;
  }

  .band {
    fill: color-mix(in srgb, var(--u-primary-color, #1976D2) 12%, transparent);
  }
  .edge {
    stroke: var(--u-primary-color-strong, #1565C0);
    stroke-width: 1.5;
  }

  [data-tone='strong'] {
    --_paint: var(--u-txt-color, #212121);
  }
  [data-tone='neutral'] {
    --_paint: color-mix(in srgb, var(--u-txt-color-weak, #616161) 70%, var(--u-panel-bg-color, #FFFFFF));
  }
  [data-tone='muted'] {
    --_paint: color-mix(in srgb, var(--u-txt-color-weak, #616161) 40%, var(--u-panel-bg-color, #FFFFFF));
  }
  [data-tone='accent'] {
    --_paint: var(--u-primary-color, #1976D2);
  }
  [data-tone='success'] {
    --_paint: var(--u-success-color, #2E7D32);
  }
  [data-tone='warning'] {
    --_paint: var(--u-warning-color, #FDD835);
  }
  [data-tone='danger'] {
    --_paint: var(--u-danger-color, #D32F2F);
  }

  /* The slots a screen reader walks: laid over the drawing, never in the pointer's way. */
  .slots {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .slot {
    position: absolute;
    inset-block: 0;
    inset-inline-start: var(--_x);
    inline-size: var(--_w);
  }

  .tip {
    position: absolute;
    inset-block-start: var(--_y);
    inset-inline-start: var(--_x);
    padding: 7px 10px;
    border-radius: 8px;
    background: var(--u-bg-color-inverse, #212121);
    color: var(--u-txt-color-inverse, #FFFFFF);
    font-size: var(--u-text-caption-size, 12px);
    line-height: 17px;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
    z-index: 1;
  }
  .tip b {
    display: block;
    font-weight: 700;
  }
  .tip span {
    display: block;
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
    text {
      fill: CanvasText;
    }
    .line, .gap, .level, .mark, .cross {
      stroke: CanvasText;
    }
    .grid, .floor, .line[data-tone='muted'], .line[data-tone='neutral'] {
      stroke: GrayText;
    }
    .bar, .dot {
      fill: CanvasText;
    }
    .bar[data-tone='muted'], .bar[data-tone='neutral'] {
      fill: GrayText;
    }
    .bar[data-tone='danger'], .dot[data-tone='danger'] {
      fill: Mark;
      stroke: CanvasText;
    }
    .band {
      fill: none;
    }
    .edge {
      stroke: Highlight;
    }
    .tip {
      border: 1px solid CanvasText;
    }
  }
`;
