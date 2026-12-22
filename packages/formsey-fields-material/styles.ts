import { css } from "lit";

/** Applies the Material theme to the styles of the native library and fits the Material components into them. */
export const MATERIAL_STYLES = css`
  .themed {
    --md-ref-typeface-plain: var(--formsey-material-font-family, Roboto, system-ui, sans-serif);
    --md-ref-typeface-brand: var(--md-ref-typeface-plain);
    --formsey-color: var(--md-sys-color-on-surface);
    --formsey-background: var(--md-sys-color-surface);
    --formsey-surface: var(--md-sys-color-surface-container);
    --formsey-surface-hover: var(--md-sys-color-surface-container-high);
    --formsey-shade: var(--md-sys-color-surface-container-highest);
    --formsey-border: var(--md-sys-color-outline-variant);
    --formsey-border-focus: var(--md-sys-color-primary);
    --formsey-accent-color: var(--md-sys-color-primary);
    --formsey-accent-contrast: var(--md-sys-color-on-primary);
    --formsey-error-text-color: var(--md-sys-color-error);
    --formsey-required-color: var(--md-sys-color-error);
    --formsey-label-color: var(--md-sys-color-on-surface-variant);
    --formsey-label-font: 400 12px/16px var(--md-ref-typeface-plain);
    --formsey-help-text-color: var(--md-sys-color-on-surface-variant);
    --formsey-help-font: 400 12px/16px var(--md-ref-typeface-plain);
    --formsey-font: 400 16px/24px var(--md-ref-typeface-plain);
    --formsey-border-radius: 4px;
    --formsey-input-height: 40px;
    --formsey-space-narrow: 8px;
    --formsey-space-wide: 16px;
    --formsey-bg-1: var(--md-sys-color-surface-container);
    --formsey-bg-2: var(--md-sys-color-surface-container-high);
    --formsey-palette-1: var(--md-sys-color-error);
    --formsey-palette-2: var(--md-sys-color-primary);
    --formsey-palette-3: var(--md-sys-color-on-surface-variant);
    --formsey-palette-4: var(--md-sys-color-on-primary-container);
    --formsey-palette-5: var(--md-sys-color-on-surface);
    --formsey-signature-pen-color: var(--md-sys-color-on-surface);
  }
  .themed.dark {
    color-scheme: dark;
  }

  md-filled-text-field, md-filled-select {
    width: 100%;
    min-width: 0;
  }
  md-filled-text-field[type="textarea"] {
    resize: vertical;
  }

  .control {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 40px;
  }
  .control:has(md-switch) {
    gap: 12px;
  }

  .picker {
    display: flex;
    justify-content: center;
  }
  .picker .cfp {
    position: relative;
    margin: 0;
  }
  .picker svg {
    width: 1.2em;
    height: 1.2em;
    fill: currentColor;
  }
`
