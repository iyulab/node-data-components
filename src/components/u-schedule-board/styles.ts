import { css } from 'lit';

export const styles = css`
  :host {
    position: relative;
    display: block;
    min-inline-size: 0;
    color: var(--u-txt-color, #212121);
    font-size: 13px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
    --_ink: var(--schedule-board-bar-color, var(--u-txt-color, #212121));
    --_now: var(--schedule-board-now-color, var(--u-info-color-strong, #1565C0));
    --_face: var(--u-panel-bg-color, #FFFFFF);
    --_well: var(--u-bg-color-hover, #F5F5F5);
    --_rule: var(--u-border-color-weak, #EEEEEE);
    --_edge: var(--u-border-color-strong, #BDBDBD);
    --_quiet: var(--u-txt-color-weak, #616161);
    --_bad: var(--u-danger-color, #D32F2F);
    --_bad-text: var(--u-danger-color-strong, #C62828);
    --_bad-face: var(--u-danger-bg-color, #FFEBEE);
    --_tap: max(34px, var(--u-target-size, 0px));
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
  i, em {
    font-style: normal;
  }
  small {
    font-size: 12px;
    font-weight: 400;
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

  /* 판 — 열 머리와 행 머리가 붙고 안에서만 구른다. */
  .scroll {
    position: relative;
    block-size: 100%;
    overflow: auto;
    overscroll-behavior: contain;
    background: var(--_face);
  }
  .plane {
    position: relative;
    min-inline-size: 100%;
  }
  .head {
    position: sticky;
    inset-block-start: 0;
    z-index: 6;
    display: flex;
    box-sizing: border-box;
    block-size: 52px;
    border-block-end: 1px solid var(--_edge);
    background: var(--_face);
  }
  .corner {
    position: sticky;
    inset-inline-start: 0;
    z-index: 7;
    flex: none;
    display: flex;
    align-items: flex-end;
    box-sizing: border-box;
    inline-size: var(--_names);
    padding: 0 12px 8px;
    border-inline-end: 1px solid var(--_edge);
    background: var(--_face);
    color: var(--_quiet);
    font-weight: 600;
  }
  .days {
    position: relative;
    flex: none;
  }
  .day {
    position: absolute;
    inset-block: 0;
    box-sizing: border-box;
    padding: 6px 8px 0;
    border-inline-start: 1px solid var(--_edge);
    overflow: hidden;
    white-space: nowrap;
  }
  .day b {
    font-weight: 600;
  }
  .day > span {
    margin-inline-start: 4px;
    color: var(--_quiet);
  }
  .day[data-quiet] {
    color: var(--u-txt-color-weaker, #757575);
  }
  .day[data-current] b {
    display: inline-block;
    padding: 0 7px;
    border-radius: 6px;
    background: var(--_ink);
    color: var(--_face);
  }
  .day .parts {
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    display: flex;
    block-size: 22px;
    margin: 0;
    font-size: 11px;
    line-height: 22px;
  }
  .parts i {
    flex: 1;
    min-inline-size: 0;
    padding-inline-start: 8px;
    border-block-start: 1px solid var(--_rule);
  }
  .parts i + i {
    border-inline-start: 1px solid var(--_rule);
  }
  .parts[data-many] i {
    padding-inline-start: 3px;
  }

  .group {
    position: relative;
    z-index: 3;
    box-sizing: border-box;
    block-size: 31px;
    border-block-end: 1px solid var(--_rule);
    background: var(--_well);
    line-height: 30px;
  }
  .group span {
    position: sticky;
    inset-inline-start: 12px;
    font-weight: 600;
  }
  .group i {
    color: var(--_quiet);
    font-weight: 400;
  }
  .row {
    display: flex;
    box-sizing: border-box;
    block-size: calc(var(--_row) + 1px);
    border-block-end: 1px solid var(--u-border-color, #E0E0E0);
  }
  .heading {
    position: sticky;
    inset-inline-start: 0;
    z-index: 5;
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: center;
    box-sizing: border-box;
    inline-size: var(--_names);
    /* reaches over the line under its row, so that nothing on the board shows through there */
    margin-block-end: -1px;
    border-block-end: 1px solid var(--u-border-color, #E0E0E0);
    padding: 0 12px;
    border-inline-end: 1px solid var(--_edge);
    background: var(--_face);
    white-space: nowrap;
  }
  .heading[data-badge] {
    border-inline-start: 3px solid var(--_ink);
    padding-inline-start: 9px;
  }
  .heading b {
    /* ellipsis-ok: title of the same element */
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 14px;
    font-weight: 600;
    line-height: 19px;
  }
  .heading em {
    margin-inline-start: 4px;
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--_ink);
    color: var(--_face);
    font-size: 11px;
  }
  .heading span {
    color: var(--_quiet);
    font-size: 12px;
    line-height: 16px;
  }
  .heading span[data-tone='danger'], .title span[data-tone='danger'] {
    color: var(--_bad-text);
    font-weight: 600;
  }
  .lane {
    position: relative;
    flex: 1;
  }
  .row[data-pick='no'] .lane {
    opacity: 0.35;
  }
  .row[data-pick='yes'] .lane {
    background: color-mix(in srgb, var(--_now) 7%, transparent);
  }
  .lane i {
    position: absolute;
    pointer-events: none;
  }
  .closed {
    inset-block: 0;
    background: var(--_well);
  }
  .rule {
    inset-block: 0;
    inline-size: 1px;
    background: var(--u-border-color, #E0E0E0);
  }
  .load {
    inset-block-end: 0;
    block-size: 3px;
    background: var(--_edge);
  }
  .load[data-over] {
    block-size: 4px;
    background: var(--_bad);
  }
  .lane .clash {
    inset-block: 8px;
    z-index: 4;
    border: 1.5px solid var(--_bad);
    box-sizing: border-box;
    border-radius: 4px;
    background: repeating-linear-gradient(135deg in srgb, var(--_bad) 0 2px, transparent 2px 6px);
    opacity: 0.8;
  }
  .lane .marker {
    inset-block-end: 3px;
    z-index: 3;
    box-sizing: border-box;
    inline-size: 9px;
    block-size: 9px;
    margin-inline-start: -5px;
    border: 2px solid var(--_ink);
    background: var(--_face);
    rotate: 45deg;
    pointer-events: auto;
  }
  .marker[data-tone='danger'] {
    border-color: var(--_bad);
    background: var(--_bad);
  }

  /* 막대 */
  .bar {
    position: absolute;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    box-sizing: border-box;
    block-size: calc(var(--_row) - 17px);
    padding-block: 0;
    padding-inline: 8px 3px;
    border: 1.5px solid color-mix(in srgb, var(--_ink) 45%, var(--_face));
    border-radius: 7px;
    background: color-mix(in srgb, var(--_ink) 11%, var(--_face));
    overflow: hidden;
    white-space: nowrap;
    font-weight: 600;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .bar .text {
    /* ellipsis-ok: title and accessible name of the bar */
    position: relative;
    z-index: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bar small {
    margin-inline-start: 2px;
  }
  [data-tall] .bar small {
    display: block;
    margin: 1px 0 0;
  }
  .bar[data-narrow] {
    justify-content: center;
    padding: 0;
    font-size: 11px;
  }
  .bar[data-state='done'] {
    border-color: transparent;
    background: var(--_well);
    color: var(--_quiet);
    cursor: default;
  }
  .bar[data-state='running'] {
    border-color: var(--_ink);
    background: linear-gradient(to right, color-mix(in srgb, var(--_ink) 18%, var(--_face)) var(--_done), color-mix(in srgb, var(--_ink) 6%, var(--_face)) var(--_done));
    cursor: default;
  }
  .bar[data-state='running']:dir(rtl) {
    background: linear-gradient(to left, color-mix(in srgb, var(--_ink) 18%, var(--_face)) var(--_done), color-mix(in srgb, var(--_ink) 6%, var(--_face)) var(--_done));
  }
  :host([readonly]) .bar {
    cursor: pointer;
  }
  .bar[data-bad] {
    border-color: var(--_bad);
    background: var(--_bad-face);
  }
  .bar[data-late]::after {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    inline-size: 5px;
    background: var(--_bad);
  }
  .bar[data-changed]::before {
    content: '';
    flex: none;
    inline-size: 7px;
    block-size: 7px;
    border-radius: 9px;
    background: currentColor;
  }
  .bar[data-kin] {
    border-color: var(--_ink);
    box-shadow: inset 0 0 0 1px var(--_ink);
  }
  [data-picked] .bar:not([data-kin]) {
    opacity: 0.8;
  }
  .bar[aria-pressed='true'] {
    z-index: 4;
    border-color: var(--_ink);
    background: var(--_ink);
    color: var(--_face);
  }
  .bar[aria-pressed='true'] small {
    color: inherit;
  }
  .bar[aria-pressed='true'][data-bad] {
    box-shadow: 0 0 0 2.5px var(--_bad);
  }
  .bar[data-held] {
    z-index: 5;
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06)), 0 0 0 3px var(--_now);
    cursor: grabbing;
  }
  .bar:focus-visible {
    z-index: 5;
    outline: 3px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: 2px;
  }
  .pause {
    position: absolute;
    inset-block: 0;
    background: color-mix(in srgb, var(--_well) 82%, transparent);
    pointer-events: none;
  }
  .bar[aria-pressed='true'] .pause {
    background: color-mix(in srgb, var(--_face) 30%, transparent);
  }
  .end {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    z-index: 2;
    inline-size: 10px;
    cursor: ew-resize;
  }
  .bar:not([data-narrow]) .end::after {
    content: '';
    position: absolute;
    inset-block: 9px;
    inset-inline-end: 3px;
    inline-size: 2px;
    border-radius: 2px;
    background: currentColor;
    opacity: 0.45;
  }
  @media (prefers-reduced-motion: no-preference) {
    .bar:not([data-held]) {
      transition: inset-inline-start var(--u-duration-fast, 140ms), inline-size var(--u-duration-fast, 140ms);
    }
  }

  /* 판 위의 선 */
  .past {
    position: absolute;
    inset-block: 52px 0;
    inset-inline-start: var(--_names);
    z-index: 2;
    background: color-mix(in srgb, var(--u-canvas-bg-color, #F5F5F5) 45%, transparent);
    pointer-events: none;
  }
  .now {
    position: absolute;
    inset-block: 0;
    z-index: 4;
    inline-size: 2px;
    background: var(--_now);
    pointer-events: none;
  }
  .now b, .line b {
    position: sticky;
    display: block;
    inline-size: max-content;
    padding: 1px 7px;
    border-radius: 6px;
    background: var(--_now);
    color: var(--_face);
    font-size: 11px;
    font-weight: 600;
  }
  .now b {
    inset-block-start: 55px;
    translate: -50% 0;
  }
  .now:dir(rtl) b {
    translate: 50% 0;
  }
  .line {
    position: absolute;
    inset-block: 52px 0;
    z-index: 3;
    border-inline-start: 2px dashed var(--_ink);
    pointer-events: none;
  }
  .line b {
    inset-block-start: 76px;
    translate: calc(-100% - 6px) 0;
    background: var(--_ink);
  }
  .line:dir(rtl) b {
    translate: calc(100% + 6px) 0;
  }
  .line[data-tone='danger'] {
    border-color: var(--_bad);
  }
  .line[data-tone='danger'] b {
    background: var(--_bad-text);
  }
  .links {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    z-index: 3;
    overflow: visible;
    pointer-events: none;
  }
  .links:dir(rtl) {
    scale: -1 1;
  }
  .links path {
    fill: none;
    stroke: var(--_ink);
    stroke-width: 1.75;
  }
  .links path[data-tone='danger'] {
    stroke: var(--_bad);
    stroke-width: 2.25;
  }
  .links .tip-end {
    fill: var(--_ink);
    stroke: none;
  }
  .links .tip-end[data-tone='danger'] {
    fill: var(--_bad);
    stroke: none;
  }
  .empty {
    position: absolute;
    inset-block-start: 120px;
    inset-inline-start: 204px;
    z-index: 5;
    max-inline-size: min(560px, 100% - 244px);
  }

  /* 끄는 동안 */
  .tip, .carried {
    position: fixed;
    z-index: 8;
    box-sizing: border-box;
    border-radius: 8px;
    background: var(--_ink);
    color: var(--_face);
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
  }
  .tip {
    padding: 6px 10px;
    translate: 14px 0;
    box-shadow: var(--u-shadow-lg, 0 4px 12px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.06));
  }
  .tip[data-before] {
    translate: calc(-100% - 14px) 0;
  }
  .tip[data-tone='danger'] {
    background: var(--_bad-text);
  }
  .carried {
    padding: 10px;
    opacity: 0.92;
  }
  .carried small {
    color: inherit;
  }

  .wait {
    display: flex;
    align-items: center;
    gap: 14px;
    block-size: 56px;
    margin-inline: 14px;
    border-block-end: 1px solid var(--_rule);
  }
  .w-name {
    flex: none;
    inline-size: 130px;
    block-size: 18px;
  }
  .w-bar {
    block-size: 36px;
  }
  .w-table {
    grid-column: 1 / -1;
    block-size: 150px;
  }
  .w-line {
    block-size: 52px;
    margin: 10px 14px;
  }

  /* 좁은 화면 — 한 번에 한 행 */
  .panel {
    margin-block-end: 12px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: var(--u-radius-lg, 6px);
    background: var(--_face);
  }
  .groups {
    margin: 10px 10px 0;
  }
  .table {
    display: grid;
    grid-template-columns: 92px repeat(var(--_days, 7), minmax(0, 1fr));
    gap: 2px;
    padding: 10px 10px 12px;
  }
  .col {
    color: var(--_quiet);
    font-size: 11px;
    line-height: 16px;
    text-align: center;
  }
  .col[data-current] {
    color: var(--u-txt-color, #212121);
    font-weight: 700;
  }
  .name {
    min-inline-size: 0;
    block-size: var(--_tap);
    padding: 0 4px;
    border-radius: 6px;
    /* ellipsis-ok: title of the button */
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 500;
  }
  .name[aria-pressed='true'] {
    border-inline-start: 3px solid var(--_ink);
    font-weight: 700;
  }
  .cell {
    position: relative;
    block-size: var(--_tap);
    border-radius: 5px;
    background: color-mix(in srgb, var(--_ink) var(--_load), var(--_well));
  }
  .cell[data-closed] {
    background: repeating-linear-gradient(135deg in srgb, var(--u-border-color, #E0E0E0) 0 1.5px, transparent 1.5px 6px);
  }
  .cell[data-bad]::after {
    content: '';
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 4px;
    inline-size: 8px;
    block-size: 8px;
    border: 1.5px solid var(--_face);
    border-radius: 9px;
    background: var(--_bad);
  }
  .agenda {
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: var(--u-radius-lg, 6px);
    background: var(--_face);
    overflow: clip;
  }
  .title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 12px 14px 8px;
    border-block-end: 1px solid var(--u-border-color, #E0E0E0);
    color: var(--_quiet);
  }
  .title h2 {
    margin: 0;
    color: var(--u-txt-color, #212121);
    font-size: 17px;
    font-weight: 700;
    line-height: 24px;
  }
  .date {
    padding: 8px 14px 4px;
    border-block-end: 1px solid var(--u-border-color, #E0E0E0);
    background: var(--_well);
    color: var(--_quiet);
    font-weight: 600;
    scroll-margin-block-start: 8px;
  }
  .date[data-current] {
    color: var(--u-txt-color, #212121);
  }
  .entry {
    position: relative;
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto;
    gap: 2px 10px;
    align-items: center;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 60px;
    padding: 8px 14px;
    border-block-end: 1px solid var(--u-border-color, #E0E0E0);
  }
  .entry small {
    display: block;
    line-height: 16px;
  }
  .entry .time {
    font-size: 14px;
    font-weight: 600;
  }
  .entry b {
    font-size: 15px;
    font-weight: 600;
    line-height: 20px;
  }
  .entry .what small {
    font-size: 13px;
    line-height: 18px;
  }
  .entry[data-state='done'] {
    color: var(--_quiet);
  }
  .entry[aria-pressed='true'] {
    background: var(--_well);
  }
  .entry[data-tone='danger'], .entry[data-tone='warning'] {
    border-inline-start: 4px solid var(--_bad);
    padding-inline-start: 10px;
  }
  .entry[data-tone='warning'] {
    border-inline-start-color: var(--u-warning-color, #FDD835);
  }
  .entry[data-tone='danger'] .what small {
    color: var(--_bad-text);
    font-weight: 600;
  }
  .entry[data-tone='warning'] .what small {
    color: var(--u-warning-color-strong, #8A4A00);
    font-weight: 600;
  }
  .none {
    margin: 0;
    padding: 22px 14px;
    color: var(--_quiet);
  }
  .name:focus-visible, .cell:focus-visible, .entry:focus-visible {
    outline: 2px solid var(--u-focus-ring-color, #1565C0);
    outline-offset: -2px;
  }

  @media (forced-colors: active) {
    .bar {
      border-color: ButtonText;
    }
    .bar[data-bad], .lane .clash {
      border: 2px dashed Highlight;
    }
    .bar[aria-pressed='true'], .day[data-current] b, .heading em, .now, .now b, .line b, .tip, .carried {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }
    .bar[data-late]::after, .load, .marker, .cell[data-bad]::after {
      forced-color-adjust: none;
      background: CanvasText;
    }
    .bar[data-held] {
      outline: 3px solid Highlight;
    }
    .cell {
      border: 1px solid GrayText;
    }
    .name[aria-pressed='true'], .entry[data-tone='danger'], .entry[data-tone='warning'] {
      border-inline-start-color: Highlight;
    }
    .links path {
      stroke: CanvasText;
    }
    .links .tip-end {
      fill: CanvasText;
    }
  }
`;
