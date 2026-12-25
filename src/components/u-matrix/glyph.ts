import { html, svg, type TemplateResult } from 'lit';
import type { MatrixGlyph } from './types.js';

// The check is a hole in the circle, not a line over it, so whatever lies behind shows through.
const SHAPES: Record<MatrixGlyph, TemplateResult> = {
  check: svg`<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9 1.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM4.96 9.84l2.96 2.95 5.14-5.47-1.32-1.24-3.86 4.13-1.64-1.65z"></path>`,
  half: svg`<circle cx="9" cy="9" r="6.7"></circle><path fill="currentColor" stroke="none" d="M9 2.3a6.7 6.7 0 0 0 0 13.4z"></path>`,
  dash: svg`<path d="M5 9h8"></path>`,
  ring: svg`<circle cx="9" cy="9" r="6.7"></circle>`,
};

/**
 * The shape `<u-matrix>` draws a choice with, for the places around the table that speak of the same values — a legend, a
 * list of what changed. It takes the text colour and says nothing to a screen reader: put the word beside it.
 */
export const matrixGlyph = (glyph: MatrixGlyph, size = 18): TemplateResult =>
  html`<svg viewBox="0 0 18 18" width=${size} height=${size} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SHAPES[glyph]}</svg>`;
