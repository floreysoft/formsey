import { css } from "lit";

/** Every shadow root needs these rules for its own scrollbars, the settings are inherited. */
export const SCROLLBAR_STYLES = css`
  ::-webkit-scrollbar {
    width: var(--formsey-scrollbar-size, .75em);
    height: var(--formsey-scrollbar-size, .75em);
  }
  ::-webkit-scrollbar-track, ::-webkit-scrollbar-corner {
    background-color: var(--formsey-scrollbar-track, var(--formsey-background, Canvas));
  }
  /* The transparent border keeps it away from the edge, but it can be grabbed there */
  ::-webkit-scrollbar-thumb {
    border: var(--formsey-scrollbar-inset, 0) solid transparent;
    border-radius: var(--formsey-scrollbar-radius, 0);
    background-color: var(--formsey-scrollbar-color, color-mix(in srgb, currentColor 25%, transparent));
    background-clip: padding-box;
  }
  ::-webkit-scrollbar-thumb:hover {
    background-color: var(--formsey-scrollbar-color-hover, var(--formsey-scrollbar-color, color-mix(in srgb, currentColor 40%, transparent)));
  }
`;
