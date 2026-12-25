import { css } from 'lit';

/** What every preview page shares: the page, its heading, its sections. */
export const previewStyles = css`
  :host {
    display: block;
    min-height: 100vh;
    padding: clamp(1rem, 4vw, 2rem);
    box-sizing: border-box;
    background-color: var(--u-bg-color);
    color: var(--u-txt-color);
  }
  h1 { margin: 0 0 0.5rem; font-size: clamp(1.4rem, 5vw, 2rem); font-weight: 600; }
  h2 { margin: 0 0 0.5rem; font-size: 1.25rem; font-weight: 500; }
  section { margin-top: 2.5rem; }
  p { margin: 0 0 1rem; max-width: 70ch; line-height: 1.5; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; margin-bottom: 1rem; }
  .said { min-height: 1.5em; margin: 1rem 0 0; }
`;
