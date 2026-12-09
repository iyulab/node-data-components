import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    color: var(--u-txt-color, #212121);
  }
  :host([hidden]) {
    display: none;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--u-space-2xs, 4px) var(--u-space-md, 12px);
    margin: var(--u-space-2xs, 4px) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--u-text-caption-size, 12px);
    color: var(--u-txt-color-weak, #616161);
  }
  .legend li {
    display: inline-flex;
    align-items: center;
    gap: var(--u-space-2xs, 4px);
  }
  .swatch {
    inline-size: 8px;
    block-size: 8px;
    border-radius: 2px;
    background: var(--_paint);
  }

  .plot {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--_n, 1), minmax(0, 1fr));
    block-size: var(--histogram-height, 100px);
    border-block-end: 1px solid var(--u-border-color-strong, #BDBDBD);
    --_gap: 1px;
  }
  .plot[data-tight] {
    --_gap: 0.3px;
  }
  .plot[data-pick] {
    cursor: crosshair;
    user-select: none;
    -webkit-user-select: none;
    /* A finger scrolls the page past the plot; a tap picks. */
    touch-action: pan-y;
  }
  .plot:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 1px;
  }

  .band {
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(var(--_a) / var(--_n) * 100%);
    inline-size: calc(var(--_span) / var(--_n) * 100%);
    box-sizing: border-box;
    background: color-mix(in srgb, var(--u-primary-color, #1976D2) 12%, transparent);
    border-inline: 1.5px solid var(--u-primary-color, #1976D2);
    pointer-events: none;
  }

  .bin {
    position: relative;
    display: flex;
    flex-direction: column-reverse;
    min-inline-size: 0;
    padding-inline: var(--_gap);
    padding-block-start: 4px;
    box-sizing: border-box;
  }
  .total {
    position: absolute;
    inset-inline: var(--_gap);
    inset-block-end: 0;
    block-size: calc(var(--_h) * (100% - 4px));
    border-start-start-radius: 1.5px;
    border-start-end-radius: 1.5px;
    background: var(--u-bg-color-active, #EEEEEE);
  }
  .part {
    position: relative;
    flex: none;
    block-size: calc(var(--_h) * 100%);
    background: var(--_paint);
  }
  .bin[data-out] .part {
    opacity: 0.28;
  }
  .plot:focus-visible .bin[data-cursor]::after {
    content: '';
    position: absolute;
    inset: 1px 0.5px 0;
    border: 1.5px solid var(--u-txt-color, #212121);
    border-radius: 2px;
    pointer-events: none;
  }

  [data-tone='neutral'] {
    --_paint: color-mix(in srgb, var(--u-txt-color-weak, #616161) 55%, var(--u-panel-bg-color, #FFFFFF));
  }
  [data-tone='muted'] {
    --_paint: color-mix(in srgb, var(--u-txt-color-weak, #616161) 28%, var(--u-panel-bg-color, #FFFFFF));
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

  .tip {
    position: absolute;
    inset-block-start: -6px;
    inset-inline-start: clamp(0px, calc((var(--_at) + 0.5) / var(--_n) * 100%), 100%);
    translate: -50% -100%;
    max-inline-size: 100%;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--u-bg-color-inverse, #212121);
    color: var(--u-txt-color-inverse, #FFFFFF);
    font-size: var(--u-text-caption-size, 12px);
    line-height: 16px;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
    z-index: 1;
  }
  .tip[data-edge='start'] {
    inset-inline-start: 0;
    translate: 0 -100%;
  }
  .tip[data-edge='end'] {
    inset-inline-start: auto;
    inset-inline-end: 0;
    translate: 0 -100%;
  }
  :host(:dir(rtl)) .tip:not([data-edge]) {
    translate: 50% -100%;
  }

  .axis {
    position: relative;
    margin-block-start: 4px;
    block-size: 16px;
    font-size: 11px;
    line-height: 16px;
    font-weight: 500;
    color: var(--u-txt-color-weaker, #757575);
  }
  .tick {
    position: absolute;
    inset-inline-start: calc(var(--_i) / var(--_n) * 100%);
    padding-inline-start: 1px;
    white-space: nowrap;
  }
  .tick[data-strong] {
    color: var(--u-txt-color, #212121);
    font-weight: 600;
  }
  .tick[data-dropped] {
    visibility: hidden;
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
    .part {
      background: CanvasText;
    }
    .total {
      background: none;
      border: 1px solid GrayText;
      border-block-end: 0;
      box-sizing: border-box;
    }
    .band {
      background: none;
      border-inline-color: Highlight;
    }
    .bin[data-out] .part {
      opacity: 1;
      background: GrayText;
    }
    .swatch {
      forced-color-adjust: none;
    }
    .tip {
      border: 1px solid CanvasText;
    }
  }
`;
