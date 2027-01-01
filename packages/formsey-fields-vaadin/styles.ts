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
    /* A line of its own like in the components */
    --formsey-error-layout: line;
    --formsey-required-marker: "\\2022";
    --formsey-required-color: var(--lumo-primary-text-color);
    --formsey-label-opacity: 1;
    --formsey-label-color: var(--lumo-secondary-text-color);
    --formsey-label-color-focus: var(--lumo-primary-text-color);
    --formsey-label-font: 500 var(--lumo-font-size-s)/1.25 var(--lumo-font-family);
    --formsey-help-text-color: var(--lumo-secondary-text-color);
    --formsey-help-text-opacity: 1;
    --formsey-help-font: var(--lumo-font-size-xs)/var(--lumo-line-height-xs) var(--lumo-font-family);
    --formsey-font: var(--lumo-font-size-m)/var(--lumo-line-height-m) var(--lumo-font-family);
    --formsey-border-radius: var(--lumo-border-radius-m);
    --formsey-input-height: var(--lumo-size-m);
    --formsey-input-font: 500 var(--lumo-font-size-m)/var(--lumo-line-height-m) var(--lumo-font-family);
    --formsey-focus-shadow: 0 0 0 2px var(--lumo-primary-color-50pct);
    --formsey-checkbox-border: transparent;
    /* The components show the frame of the focus also when they are clicked */
    --lumo-input-field-pointer-focus-visible: 1;
    --formsey-space-narrow: var(--lumo-space-s);
    --formsey-space-wide: var(--lumo-space-m);
    --formsey-bg-1: var(--lumo-contrast-5pct);
    --formsey-bg-2: var(--lumo-contrast-10pct);
    --formsey-palette-1: var(--lumo-error-text-color);
    --formsey-palette-2: var(--lumo-primary-text-color);
    --formsey-palette-3: var(--lumo-success-text-color);
    --formsey-palette-4: var(--lumo-secondary-text-color);
    --formsey-palette-5: var(--lumo-body-text-color);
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

  vaadin-text-field, vaadin-email-field, vaadin-password-field, vaadin-number-field, vaadin-text-area, vaadin-date-picker, vaadin-combo-box, vaadin-select, vaadin-slider, vaadin-time-picker, vaadin-date-time-picker {
    min-width: 0;
    display: flex;
    width: 100%;
    padding: 0;
  }

  /* The parts in the light DOM keep the fonts of the Vaadin component */
  :is(vaadin-text-field, vaadin-email-field, vaadin-password-field, vaadin-number-field, vaadin-text-area, vaadin-date-picker, vaadin-combo-box, vaadin-select, vaadin-slider, vaadin-time-picker, vaadin-date-time-picker, vaadin-checkbox, vaadin-switch, vaadin-radio-button) > [slot] {
    font: inherit;
  }

  /* The text next to a switch looks like the one next to a checkbox */
  vaadin-switch {
    --vaadin-switch-label-font-weight: 400;
  }
  vaadin-switch::part(label) {
    display: flex;
    max-width: max-content;
  }

  /* The component has a space in front of the label */
  vaadin-radio-button .oi {
    margin-left: 0;
  }

  /* The marker of required fields follows the text of the label */
  [slot="label"] {
    display: inline;
  }

  /* The frame of the focus is outside of the components, where everything around the field would cut it off */
  .ffg, .fff, .lfw, formsey-form-field, formsey-form-field>section, formsey-form-field>.lfw>section, formsey-text-vaadin, formsey-optional-section>section, formsey-selectable-section>section, formsey-repeating-section>section {
    overflow: clip;
    overflow-clip-margin: 4px;
    min-width: 0;
    min-height: 0;
  }

  /* The fields of Formsey have the same states as the components of Vaadin. A label is not red because of an error */
  .themed .lfl, .themed .lfw>.lfht {
    transition: color 0.2s;
  }
  .themed .lfw.lfi.lfi>.lfl {
    color: var(--lumo-secondary-text-color);
  }
  @media (hover: hover) {
    .themed .lfw.lfw.lfw:hover:not(.lfo, :has(>section))>:is(.lfl, .lfht) {
      color: var(--lumo-body-text-color);
    }
  }
  .themed .lfw.lfw.lfw.lfw:not(.lfo, :has(>section)):is(:focus-within, :has(>.trigger[aria-expanded="true"]))>.lfl.lfl {
    color: var(--lumo-primary-text-color);
  }
  .themed .lfw.lfw.lfw.lfw.lfd>:is(.lfl, .lfht).lfl, .themed .lfw.lfw.lfw.lfw.lfd>.lfht {
    color: var(--lumo-disabled-text-color);
  }

  /* Without a border like the inputs of Vaadin, the frame of the focus is outside */
  .input, .trigger {
    --formsey-border: transparent;
    --formsey-border-hover: transparent;
    --formsey-border-focus: transparent;
    --formsey-error-background: var(--lumo-error-color-10pct);
  }
  .themed .trigger {
    font: var(--formsey-input-font);
    color: var(--lumo-body-text-color);
    background-color: var(--lumo-contrast-10pct);
  }
  .themed .trigger:is(:focus, [aria-expanded="true"]) {
    border-color: transparent;
    box-shadow: var(--formsey-focus-shadow);
  }
  .themed .lfw.lfi.lfi.lfi :is(.input, .trigger) {
    --formsey-focus-shadow: 0 0 0 2px var(--lumo-error-color-50pct);
    border-color: transparent;
    background-color: transparent;
    background-image: linear-gradient(var(--lumo-error-color-10pct) 0 100%);
  }
  /* The fields within a number with a unit or a duration do not know about the error of the whole field */
  .lfw.lfi>:is(.du, .nu) {
    --vaadin-input-field-background: var(--lumo-error-color-10pct);
    --vaadin-input-field-hover-highlight: var(--lumo-error-color-50pct);
    --vaadin-focus-ring-color: var(--lumo-error-color-50pct);
  }
  @media (hover: hover) {
    .themed :is(.input, .trigger):hover:not(:disabled, :focus, :focus-within, input:read-only, textarea:read-only, .range) {
      background-image: linear-gradient(color-mix(in srgb, var(--lumo-contrast-50pct) 10%, transparent) 0 100%);
    }
    .themed .lfw.lfi.lfi.lfi :is(.input, .trigger):hover:not(:disabled, :focus, :focus-within) {
      background-image: linear-gradient(color-mix(in srgb, var(--lumo-error-color-50pct) 10%, transparent) 0 100%), linear-gradient(var(--lumo-error-color-10pct) 0 100%);
    }
  }
  .themed .lfd.lfd :is(.input, .trigger), .themed :is(.input, .trigger):disabled {
    opacity: 1;
    color: var(--lumo-disabled-text-color);
    -webkit-text-fill-color: var(--lumo-disabled-text-color);
    background-color: var(--lumo-contrast-5pct);
  }
  .themed .lfw.lfo.lfo :is(.input, .trigger) {
    opacity: 1;
    color: var(--lumo-secondary-text-color);
    -webkit-text-fill-color: var(--lumo-secondary-text-color);
    background-image: none;
    background-color: transparent;
    border: 1px dashed var(--lumo-contrast-30pct);
  }
  .themed .input::placeholder {
    color: var(--lumo-secondary-text-color);
    opacity: 1;
  }
  .themed .trigger .chevron {
    color: var(--lumo-contrast-60pct);
    opacity: 1;
  }
  .themed .trigger[aria-expanded="true"] .chevron {
    transform: none;
  }
  @media (hover: hover) {
    .themed .trigger:hover:not(:disabled) .chevron {
      color: var(--lumo-contrast-80pct);
    }
  }
  .themed .trigger:disabled .chevron {
    color: var(--lumo-contrast-20pct);
  }
  .themed .trigger.empty .text {
    color: var(--lumo-secondary-text-color);
  }
  formsey-upload .input, formsey-upload .input button {
    font: var(--formsey-input-font);
  }

  /* The popups look like the overlays of Vaadin. The corners and the shadow are part of the style of the element */
  .popup.popup {
    margin-block: var(--lumo-space-xs) !important;
    border: none;
    border-radius: var(--lumo-border-radius-m) !important;
    background-image: linear-gradient(var(--lumo-tint-5pct), var(--lumo-tint-5pct));
    box-shadow: 0 0 0 1px var(--lumo-shade-5pct), var(--lumo-box-shadow-m) !important;
  }
  .popup:has(>formsey-list), formsey-combobox .popup {
    padding: var(--lumo-space-xs) !important;
  }
  /* Room for the frame of the focus */
  .popup>formsey-list .search {
    padding: 2px;
  }
  .popup>formsey-list .options {
    border: none;
    border-radius: 0;
  }
  .popup formsey-option>button.left {
    gap: 0;
    padding: 0 var(--lumo-space-l) 0 1px;
    border-color: transparent;
    border-radius: var(--lumo-border-radius-m) !important;
    background: transparent;
  }
  .popup formsey-option>button>.cm {
    width: var(--lumo-icon-size-m);
    padding: 0;
    color: var(--lumo-primary-text-color);
  }
  .popup formsey-option>button::before {
    background-color: var(--lumo-primary-color);
  }
  .popup formsey-option>button.c:not(:hover)::before {
    opacity: 0;
  }
  .popup formsey-option>button:is(:focus-visible, .active) {
    box-shadow: inset 0 0 0 2px var(--lumo-primary-color-50pct);
  }
  /* Help text and error have the distances of Vaadin, the error is below the help text */
  .themed .lfw>.lfht {
    padding: 0.4em 0 0 1px;
  }
  .themed .lfw>.lfet {
    order: 1;
    padding: 0.4em 0 0.4em 1px;
    font-size: var(--lumo-font-size-xs);
    line-height: var(--lumo-line-height-xs);
  }
  .themed formsey-table .mark:not(.checked) {
    border-color: transparent;
    background-color: var(--lumo-contrast-20pct);
  }
  .themed :is(formsey-scale, formsey-grid) input:not(:checked)~.rb {
    background-color: var(--lumo-contrast-20pct);
  }
  /* The columns of a table can get narrower than a field usually is */
  formsey-table .cell {
    --vaadin-field-default-width: 7em;
  }
  vaadin-slider[disabled]::part(label) {
    color: var(--lumo-disabled-text-color);
    opacity: 1;
  }
  /* Without the frame of the focus otherwise, if it is opened with the mouse */
  vaadin-select {
    --lumo-input-field-pointer-focus-visible: 1;
  }
  /* The selected option is not higher than an input */
  vaadin-select-value-button>vaadin-select-item {
    font-weight: inherit;
    min-height: 0;
    padding-block: 0;
  }
  /* There is not enough room next to each other */
  formsey-duration vaadin-number-field::part(decrease-button), formsey-duration vaadin-number-field::part(increase-button) {
    display: none;
  }

  /* The text has the same place as in the labels of the Vaadin components */
  .lfl {
    padding: 0 0 0.375em 1px;
  }
  .lfr {
    display: inline-block;
    width: 1em;
    margin: 0;
    text-align: center;
  }
  .lfw.lfi>.lfl>.lfr {
    color: var(--lumo-error-text-color);
  }
  /* The label of a group is above other labels */
  .lfw:has(>:is(section, .du))>.lfl {
    padding-bottom: var(--lumo-space-s);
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
