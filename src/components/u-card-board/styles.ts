import { css } from 'lit';

export const styles = css`
  :host {
    position: relative;
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
    min-block-size: 0;
    color: var(--u-txt-color, #212121);
    font-size: 13px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
    --_ink: var(--u-txt-color, #212121);
    --_face: var(--u-panel-bg-color, #FFFFFF);
    --_well: var(--u-bg-color-hover, #F5F5F5);
    --_rule: var(--u-border-color-weak, #EEEEEE);
    --_edge: var(--u-border-color-strong, #BDBDBD);
    --_quiet: var(--u-txt-color-weak, #616161);
    --_warn-text: var(--u-warning-color-strong, #8A4A00);
    --_warn-face: var(--u-warning-bg-color, #FFF59D);
    --_bad: var(--u-danger-color, #D32F2F);
    --_ring: var(--u-focus-ring-color, #1565C0);
    --_tall: var(--card-board-card-height, 88px);
    --_tap: max(26px, var(--u-target-size, 0px));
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
    text-align: start;
    cursor: pointer;
  }
  small {
    font-size: 13px;
    font-weight: 500;
    color: var(--_quiet);
  }
  .said {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .columns {
    flex: 1;
    min-block-size: 0;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(var(--card-board-column-min-width, 176px), 1fr);
    grid-template-rows: minmax(0, 1fr);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    background: var(--_face);
  }
  .column {
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
    min-block-size: 0;
    border-inline-start: 1px solid var(--_rule);
  }
  .column:first-child {
    border-inline-start: 0;
  }
  .column[data-aim] {
    background: var(--_well);
  }
  .column[data-aim='warning'] {
    background: var(--_warn-face);
  }
  .heading {
    flex: none;
    padding: 12px 14px 10px;
  }
  h3 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-block-size: 24px;
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    font-weight: 600;
  }
  .count {
    flex: none;
    margin-inline-start: auto;
    font-size: 18px;
    line-height: 22px;
    font-weight: 700;
    white-space: nowrap;
  }
  .note {
    min-block-size: 18px;
    font-size: 12px;
    color: var(--_quiet);
  }
  .lead {
    flex: none;
    margin: 0 14px 12px;
  }
  .stack {
    flex: 1;
    min-block-size: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
    padding: 3px 10px 14px;
    scrollbar-width: thin;
  }
  [data-compact] .stack {
    gap: 4px;
  }
  ul {
    display: contents;
    list-style: none;
  }

  .card {
    position: relative;
    flex: none;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-block-size: var(--_tall);
    margin: 0;
    padding: 9px 10px 8px;
    border: 1px solid var(--_edge);
    border-radius: 8px;
    background: var(--_face);
    color: inherit;
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
  }
  [data-compact] .card {
    justify-content: center;
    min-block-size: calc(max(32px, var(--u-target-size, 0px)) + 2px);
    padding-block: 5px;
  }
  .card[data-tone='danger'] {
    border-color: var(--_bad);
  }
  .card:hover {
    border-color: var(--_quiet);
  }
  /* 카드 전체가 누르는 자리다 — 그림은 그 아래에, 동작 단추만 위에 선다. */
  .hit {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: 7px;
    cursor: grab;
  }
  .card[data-still] .hit,
  [data-single] .hit {
    cursor: pointer;
  }
  .hit:focus-visible {
    outline: 3px solid var(--_ring);
    outline-offset: -3px;
  }
  .content {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 6px;
    min-block-size: 26px;
    margin-block-start: auto;
  }
  .footer {
    flex: 1;
    min-inline-size: 0;
    font-size: 12px;
    line-height: 16px;
    color: var(--_quiet);
  }
  .action {
    position: relative;
    z-index: 2;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-sizing: border-box;
    min-inline-size: var(--_tap);
    block-size: var(--_tap);
    padding: 0 5px;
    border: 1px solid var(--_edge);
    border-radius: 6px;
    background: var(--_face);
    font-weight: 600;
  }
  .action:hover:not(:disabled) {
    border-color: var(--_ink);
    background: var(--_ink);
    color: var(--_face);
  }
  .action:disabled {
    cursor: default;
  }
  .action:focus-visible,
  .choice:focus-visible,
  .tab:focus-visible {
    outline: 3px solid var(--_ring);
    outline-offset: 1px;
  }
  .card[data-faded]:not(:hover, :focus-within) {
    opacity: 0.35;
  }
  .card[data-highlighted],
  .card[data-selected] {
    outline: 2px solid var(--_ink);
    outline-offset: 0;
  }
  .card[data-lifted] {
    border-style: dashed;
  }
  .card[data-lifted] > :not(.hit) {
    opacity: 0.45;
  }
  .card[data-grabbed] {
    outline: 2px dashed var(--_ring);
    outline-offset: 1px;
  }
  .ghost {
    position: fixed;
    inset: auto;
    margin: 0;
    pointer-events: none;
    rotate: 1.6deg;
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06));
    cursor: grabbing;
  }

  /* 빈 자리 — 한도가 그림이 된다. */
  .place {
    flex: none;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    block-size: var(--_tall);
    padding: 0 8px;
    border: 1.5px dashed var(--_edge);
    border-radius: 8px;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    text-align: center;
    color: var(--_quiet);
  }
  [data-compact] .place {
    block-size: 44px;
  }
  .place[data-aim] {
    border-color: var(--_ink);
    color: var(--_ink);
    font-weight: 600;
  }
  .limit {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 2px 0;
    font-size: 11px;
    line-height: 16px;
    font-weight: 600;
    color: var(--_warn-text);
  }
  .limit::after {
    content: '';
    flex: 1;
    block-size: 6px;
    background: repeating-linear-gradient(135deg in srgb, currentColor 0 2px, transparent 2px 5px);
    opacity: 0.55;
  }
  .group {
    flex: none;
    margin: 6px 2px 0;
    font-size: 11px;
    line-height: 16px;
    font-weight: 600;
    color: var(--_quiet);
  }
  .tail {
    flex: none;
    padding: 8px 4px;
    font-size: 12px;
    color: var(--_quiet);
  }

  /* 칸이 되묻는 자리 */
  .question {
    flex: none;
    display: grid;
    gap: 6px;
    margin: 0 10px 10px;
    padding: 12px;
    border: 1px solid var(--_ink);
    border-radius: 8px;
    background: var(--_face);
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06));
  }
  .question p {
    margin: 0 0 2px;
    font-size: 12px;
    line-height: 17px;
    color: var(--_quiet);
  }
  .question b {
    font-weight: 600;
  }
  .choice {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    min-block-size: max(34px, var(--u-target-size, 0px));
    padding: 6px 8px;
    border: 1px solid var(--_edge);
    border-radius: 7px;
    font-weight: 500;
  }
  .choice:hover {
    background: var(--_well);
  }
  .choice span {
    min-inline-size: 0;
  }
  kbd {
    flex: none;
    min-inline-size: 16px;
    border: 1px solid var(--_edge);
    border-radius: 4px;
    font: inherit;
    font-size: 11px;
    line-height: 16px;
    text-align: center;
    color: var(--_quiet);
  }

  /* 한 칸씩 — 옆 칸이 조금 보인다. */
  .bar {
    flex: none;
    display: flex;
    gap: 6px;
    padding: 8px 14px;
    overflow-x: auto;
    border-block-end: 1px solid var(--_rule);
    background: var(--_face);
    scrollbar-width: none;
  }
  .tab {
    flex: none;
    box-sizing: border-box;
    min-block-size: 44px;
    padding: 0 12px;
    border: 1px solid var(--_edge);
    border-radius: 8px;
    font-weight: 500;
    white-space: nowrap;
  }
  .tab b {
    margin-inline-start: 5px;
    font-weight: 600;
  }
  .tab small {
    font: inherit;
    color: inherit;
  }
  .tab[aria-pressed='true'] {
    border-color: var(--_ink);
    box-shadow: inset 0 0 0 1px var(--_ink);
  }
  .tab[data-full] b {
    color: var(--_warn-text);
  }
  .columns[data-single] {
    display: flex;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    --_tap: max(44px, var(--u-target-size, 0px));
  }
  [data-single] .column {
    flex: 0 0 86%;
    scroll-snap-align: start;
  }
  [data-single] .place {
    block-size: min(60px, var(--_tall));
  }
  [data-single] .choice,
  [data-single] [data-compact] .card {
    min-block-size: calc(max(44px, var(--u-target-size, 0px)) + 2px);
  }

  .w-note {
    inline-size: 60%;
    block-size: 12px;
  }
  .w-card {
    flex: none;
    inline-size: 100%;
    block-size: var(--_tall);
    border-radius: 8px;
  }
  @media (forced-colors: active) {
    .tab[aria-pressed='true'] {
      outline: 2px solid Highlight;
      outline-offset: -3px;
    }
  }
`;
