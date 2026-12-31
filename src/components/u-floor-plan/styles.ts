import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    min-inline-size: 0;
    color: var(--u-txt-color, #212121);
    font-size: 12px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
    --_face: var(--floor-plan-bg-color, var(--u-panel-bg-color, #FFFFFF));
    --_fill: var(--floor-plan-fill-color, var(--u-primary-color, #1976D2));
    --_over: var(--floor-plan-over-color, var(--u-warning-color, #FDD835));
    --_well: var(--u-bg-color-hover, #F5F5F5);
    --_line: var(--u-border-color-strong, #BDBDBD);
    --_ink: var(--u-txt-color, #212121);
    --_ok: var(--u-success-color-strong, #1B5E20);
    --_quiet: var(--u-txt-color-weak, #616161);
    --_size: max(var(--floor-plan-cell-size, 24px), var(--u-target-size, 0px));
    --_aisle: 32px;
    --_gap: 14px;
  }
  :host([hidden]) {
    display: none;
  }
  button {
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: inherit;
    cursor: pointer;
  }
  .base {
    display: block;
  }

  /* 방 — 벽 안의 줄과 통로. 문은 첫 통로로 열린다. */
  .room {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    padding-block: 12px 14px;
    padding-inline: 34px 14px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 8px;
    background: var(--_face);
  }
  :host([bare]) .room {
    padding-block: 0;
    padding-inline: 20px 0;
    border: 0;
    border-radius: 0;
    background: none;
  }
  .row {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--_per), minmax(0, 1fr));
    gap: 0 var(--_gap);
    inline-size: 100%;
  }
  .numbers {
    position: absolute;
    inset-block: 21px 0;
    inset-inline-start: -18px;
    display: grid;
    grid-auto-rows: var(--_size);
    gap: 2px;
    inline-size: 12px;
    color: var(--_quiet);
    font-size: 11px;
    line-height: var(--_size);
    text-align: center;
  }
  :host([bare]) .numbers {
    inset-block-start: 0;
  }

  .unit {
    display: block;
    box-sizing: border-box;
    min-inline-size: 0;
    border-radius: 4px;
  }
  .unit[data-hit] {
    outline: 2px solid var(--_ink);
    outline-offset: 4px;
  }
  .heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px;
    margin-block-end: 3px;
    white-space: nowrap;
  }
  .heading b {
    font-weight: 600;
  }
  .heading span {
    color: var(--_quiet);
    font-size: 11px;
  }
  .heading[data-warning] span {
    color: var(--u-warning-color-strong, #8A4A00);
    font-weight: 700;
  }
  .cells {
    display: grid;
    grid-template-columns: repeat(var(--_across), minmax(0, 1fr));
    gap: 2px;
  }

  /* 칸 — 채움은 색의 농도와 시작 쪽에서 차오르는 길이로, 값은 숫자로. */
  .c {
    position: relative;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    min-inline-size: 0;
    block-size: var(--_size);
    border-radius: 3px;
    background: linear-gradient(to right, color-mix(in oklab, var(--_fill) var(--_t, 0%), var(--_face)) var(--_f, 0%), var(--_well) 0);
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    text-align: center;
    user-select: none;
  }
  :host(:dir(rtl)) .c {
    background: linear-gradient(to left, color-mix(in oklab, var(--_fill) var(--_t, 0%), var(--_face)) var(--_f, 0%), var(--_well) 0);
  }
  :host([bare]) .c {
    font-size: 12px;
  }
  .c[data-empty] {
    color: transparent;
  }
  .c[data-over],
  :host(:dir(rtl)) .c[data-over] {
    background: var(--_over);
    box-shadow: inset 0 0 0 1.5px var(--u-warning-color-strong, #8A4A00);
    color: color-mix(in oklab, var(--_over) 15%, black);
    font-weight: 700;
  }
  .c[data-unknown],
  :host(:dir(rtl)) .c[data-unknown] {
    background: repeating-linear-gradient(135deg in srgb, var(--_well) 0 3px, var(--_face) 3px 6px);
    cursor: default;
  }
  button.c:hover:not([aria-disabled]) {
    box-shadow: 0 0 0 1.5px var(--_line);
  }
  .c[data-mark] {
    z-index: 1;
    box-shadow: 0 0 0 2px var(--_face), 0 0 0 3.5px var(--_ring);
  }
  .c[data-mark='out'] {
    --_ring: var(--_fill);
  }
  .c[data-mark='in'] {
    --_ring: var(--_ok);
  }
  .c[aria-pressed='true'],
  .c[data-pick='source'],
  .c[data-pick='suggested'],
  button.c[data-pick='yes']:is(:hover, :focus-visible) {
    z-index: 2;
    box-shadow: 0 0 0 2px var(--_face), 0 0 0 4px var(--_ring);
    --_ring: var(--_ink);
  }
  .c[data-pick='suggested'],
  button.c[data-pick='yes']:is(:hover, :focus-visible) {
    --_ring: var(--_ok);
  }
  .c[data-pick='no'] {
    opacity: 0.32;
    cursor: not-allowed;
  }
  .c[data-pick='source'] {
    cursor: default;
  }
  .c[data-pick='yes'],
  .c[data-pick='suggested'] {
    cursor: copy;
  }
  .c[data-drag] {
    cursor: grab;
  }
  .c:focus-visible {
    z-index: 3;
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 4px;
  }

  /* 통로 · 문 · 문에서 가는 길. */
  .aisle {
    position: relative;
    display: flex;
    align-items: center;
    block-size: var(--_aisle);
    margin-inline: -34px -14px;
    padding-inline: 34px 14px;
    color: var(--_quiet);
    font-size: 11px;
    line-height: 14px;
  }
  .aisle::before {
    content: '';
    position: absolute;
    inset-block-start: 50%;
    inset-inline: 0 14px;
    border-block-start: 1px dashed var(--u-border-color, #E0E0E0);
  }
  .name {
    position: relative;
    z-index: 1;
    margin-inline-start: -8px;
    padding-inline: 8px;
    background: var(--_face);
  }
  .name:empty {
    display: none;
  }
  .door {
    position: absolute;
    z-index: 2;
    inset-block-start: 50%;
    inset-inline-start: -1px;
    translate: 0 -50%;
    box-sizing: border-box;
    min-inline-size: 31px;
    padding-inline: 3px;
    border-start-end-radius: 4px;
    border-end-end-radius: 4px;
    background: var(--_ink);
    color: var(--_face);
    font-weight: 600;
    line-height: 16px;
    text-align: center;
  }
  .wall,
  .way {
    position: absolute;
    border-radius: 3px;
    background: var(--_ink);
  }
  .wall {
    grid-column: 1;
    inset-block: calc(var(--_aisle) / 2 - 1.5px);
    inset-inline-start: -24px;
    inline-size: 3px;
  }
  .way {
    inset-block-start: calc(50% - 1.5px);
    inset-inline-start: 10px;
    block-size: 3px;
    inline-size: calc(24px + (100% - 48px) * var(--_c));
  }
  .way::after {
    content: '';
    position: absolute;
    inset-inline-end: -5px;
    border: 6px solid transparent;
  }
  .way[data-to='up']::after {
    inset-block-end: 1px;
    border-block-end-color: var(--_ink);
  }
  .way[data-to='down']::after {
    inset-block-start: 1px;
    border-block-start-color: var(--_ink);
  }

  /* 랙이 설 자리. */
  .vacant {
    block-size: min(112px, calc(var(--_rows) * (var(--_size) + 2px) + 19px));
    border: 1.5px dashed var(--_line);
    border-radius: 6px;
    color: var(--_quiet);
    font-weight: 600;
    text-align: center;
  }
  button.vacant:hover {
    border-color: var(--_fill);
    background: var(--u-primary-bg-color, #E3F2FD);
    color: var(--u-primary-color-strong, #1565C0);
  }
  .sk-head {
    block-size: 12px;
    inline-size: 50%;
    margin-block-end: 9px;
  }
  .sk-cells {
    block-size: calc(var(--_rows) * (var(--_size) + 2px) - 2px);
  }

  /* 축소 보기 — 같은 자리, 숫자 없이. 누르는 것은 랙이다. */
  [data-density='overview'],
  [data-density='mini'] {
    --_aisle: 20px;
    --_gap: 8px;
    --_size: 6px;
    container-type: inline-size;
  }
  [data-density='overview'] .heading,
  [data-density='mini'] .heading {
    margin-block-end: 2px;
    font-size: 11px;
    line-height: 14px;
  }
  [data-density='overview'] .heading span,
  [data-density='mini'] .heading span {
    display: none;
  }
  .heading[data-warning] b {
    color: inherit;
  }
  [data-density='overview'] .heading[data-warning] b,
  [data-density='mini'] .heading[data-warning] b {
    color: var(--u-warning-color-strong, #8A4A00);
  }
  [data-density='overview'] .cells,
  [data-density='mini'] .cells {
    gap: 1px;
  }
  i.c {
    border-radius: 1.5px;
    background: color-mix(in oklab, var(--_fill) var(--_t, 0%), var(--_well));
  }
  :host(:dir(rtl)) i.c {
    background: color-mix(in oklab, var(--_fill) var(--_t, 0%), var(--_well));
  }
  i.c[data-over],
  :host(:dir(rtl)) i.c[data-over] {
    background: var(--_over);
    box-shadow: none;
  }
  /* 칸이 작으면 고리도 가늘게 — 옮길 것과 갈 곳은 여기서도 보인다. */
  i.c[data-mark],
  i.c[data-pick='suggested'] {
    z-index: 1;
    box-shadow: 0 0 0 1px var(--_face), 0 0 0 2.5px var(--_ring);
  }
  button.unit {
    display: block;
  }
  button.unit,
  button.row {
    min-block-size: max(24px, var(--u-target-size, 0px));
  }
  button.unit:not(.vacant):hover {
    outline: 1.5px solid var(--_line);
    outline-offset: 2px;
  }
  button.unit:not(.vacant)[aria-pressed='true'],
  button.unit[data-hit] {
    outline: 2px solid var(--_ink);
    outline-offset: 2px;
  }
  button.unit[data-pick='no'] {
    opacity: 0.35;
  }
  button.unit[data-pick='yes'] {
    outline: 1.5px solid var(--_ok);
    outline-offset: 2px;
  }
  button.unit:focus-visible,
  button.row:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 3px;
  }

  /* 자리가 넓으면 손가락으로 누를 만하게. */
  @container (max-width: 480px) {
    [data-density='overview'] > .room,
    .large > .room {
      --_size: 13px;
      --_aisle: 26px;
    }
    [data-density='overview'] .cells,
    .large .cells {
      gap: 2px;
    }
    [data-density='overview'] .heading,
    .large .heading {
      font-size: 12px;
      line-height: 18px;
    }
  }

  /* 작은 지도와 한 줄 크게. */
  [data-density='mini'] > .room {
    --_gap: 3px;
    --_size: 4px;
    --_aisle: 16px;
  }
  button.row {
    border-radius: 3px;
  }
  button.row[aria-pressed='true'] {
    outline: 2px solid var(--_ink);
    outline-offset: 3px;
  }
  button.row .unit[data-hit] {
    outline-width: 1.5px;
    outline-offset: 1px;
  }
  button.row .unit[data-pick='no'] {
    opacity: 0.35;
  }
  .large {
    margin-block-start: 16px;
  }
  .large > .room {
    --_per: 4;
    padding: 10px;
  }
  .large .row {
    gap: 10px 8px;
  }
  .words b,
  .words span {
    display: block;
  }
  .words b {
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
  }
  .words span {
    margin-block: 1px 8px;
    color: var(--_quiet);
    line-height: 16px;
  }

  .carried {
    position: fixed;
    z-index: 1;
    translate: 12px 12px;
    padding: 4px 10px;
    border-radius: 99px;
    background: var(--_ink);
    color: var(--_face);
    font-weight: 600;
    pointer-events: none;
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .c {
      border: 1px solid GrayText;
    }
    .c[data-over] {
      border: 2px solid Highlight;
    }
    .c[data-mark] {
      border: 2px dashed CanvasText;
    }
    .c[aria-pressed='true'],
    .c[data-pick='source'],
    .c[data-pick='suggested'] {
      outline: 2px solid Highlight;
      outline-offset: 1px;
    }
    .door,
    .wall,
    .way,
    .carried {
      forced-color-adjust: none;
      background: CanvasText;
      color: Canvas;
    }
  }
`;
