import { css } from "lit";

/** Applies the Lumo theme to the styles of the native library and fits the Vaadin components into them. */
export const VAADIN_STYLES = css`
  .themed {
    --formsey-color: var(--lumo-body-text-color);
    --formsey-background: var(--lumo-base-color);
    --formsey-surface: var(--lumo-contrast-5pct);
    --formsey-surface-hover: var(--lumo-contrast-10pct);
    --formsey-shade: var(--lumo-contrast-10pct);
    --formsey-border: var(--lumo-contrast-20pct);
    --formsey-border-focus: var(--lumo-primary-color-50pct);
    --formsey-accent-color: var(--lumo-primary-color);
    --formsey-accent-contrast: var(--lumo-primary-contrast-color);
    --formsey-error-text-color: var(--lumo-error-text-color);
    --formsey-required-color: var(--lumo-primary-text-color);
    --formsey-label-color: var(--lumo-secondary-text-color);
    --formsey-label-font: 500 var(--lumo-font-size-s)/1.5 var(--lumo-font-family);
    --formsey-help-text-color: var(--lumo-secondary-text-color);
    --formsey-help-font: var(--lumo-font-size-xs)/var(--lumo-line-height-xs) var(--lumo-font-family);
    --formsey-font: var(--lumo-font-size-m)/var(--lumo-line-height-m) var(--lumo-font-family);
    --formsey-border-radius: var(--lumo-border-radius-m);
    --formsey-input-height: var(--lumo-size-m);
    --formsey-space-narrow: var(--lumo-space-s);
    --formsey-space-wide: var(--lumo-space-m);
    --formsey-bg-1: var(--lumo-contrast-5pct);
    --formsey-bg-2: var(--lumo-contrast-10pct);
    --formsey-palette-1: var(--lumo-error-text-color);
    --formsey-palette-2: var(--lumo-primary-text-color);
    --formsey-palette-3: var(--lumo-success-text-color);
    --formsey-palette-4: var(--lumo-secondary-text-color);
    --formsey-palette-5: var(--lumo-body-text-color);
    --formsey-signature-pen-color: var(--lumo-body-text-color);
  }

  /* Registered properties of Vaadin are not computed again by themselves when the mode changes */
  .themed.light, .themed.dark {
    --vaadin-text-color: var(--lumo-body-text-color);
    --vaadin-text-color-secondary: var(--lumo-secondary-text-color);
    --vaadin-text-color-disabled: var(--lumo-disabled-text-color);
    --vaadin-border-color: var(--lumo-contrast-30pct);
    --vaadin-border-color-secondary: var(--lumo-contrast-10pct);
    --vaadin-background-color: var(--lumo-base-color);
  }
  .themed.light {
    color-scheme: light;
  }
  .themed.dark {
    color-scheme: dark;
  }

  vaadin-text-field, vaadin-email-field, vaadin-password-field, vaadin-number-field, vaadin-text-area, vaadin-date-picker, vaadin-combo-box {
    display: flex;
    width: 100%;
    padding: 0;
  }

  /* The parts in the light DOM keep the fonts of the Vaadin component */
  :is(vaadin-text-field, vaadin-email-field, vaadin-password-field, vaadin-number-field, vaadin-text-area, vaadin-date-picker, vaadin-combo-box, vaadin-checkbox, vaadin-radio-button) > [slot] {
    font: inherit;
  }

  .lfl {
    padding-left: 0;
  }

  formsey-button-vaadin vaadin-button {
    width: 100%;
    margin: 0;
  }
  formsey-button-vaadin .icon, formsey-button-vaadin .icon svg {
    display: block;
    width: 1.25em;
    height: 1.25em;
    fill: currentColor;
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
