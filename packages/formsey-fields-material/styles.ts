import { css } from "lit";

/**
 * Applies the Material theme to the styles of the native library, fits the Material components into them and gives
 * the native fields without a Material counterpart the look of Material Design 3.
 *
 * Whatever a setting of the native library can say is set in the first rule. The others only contain the shapes that
 * settings do not know, e.g. the label within a filled field.
 */
export const MATERIAL_STYLES = css`
  .themed {
    --md-ref-typeface-plain: var(--formsey-material-font-family, Roboto, system-ui, sans-serif);
    --md-ref-typeface-brand: var(--md-ref-typeface-plain);
    /* Label large, the font of buttons and tabs */
    --fs-md-label: 500 14px/20px var(--md-ref-typeface-plain);

    --formsey-color: var(--md-sys-color-on-surface);
    --formsey-background: var(--md-sys-color-surface);
    --formsey-surface: var(--md-sys-color-surface-container);
    --formsey-surface-hover: var(--md-sys-color-surface-container-high);
    --formsey-shade: var(--md-sys-color-surface-container-highest);
    --formsey-border: var(--md-sys-color-outline-variant);
    --formsey-border-hover: var(--md-sys-color-on-surface);
    --formsey-border-focus: var(--md-sys-color-primary);
    --formsey-accent-color: var(--md-sys-color-primary);
    --formsey-accent-contrast: var(--md-sys-color-on-primary);
    --formsey-selected-color: var(--md-sys-color-on-secondary-container);
    --formsey-selected-background: var(--md-sys-color-secondary-container);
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

    --formsey-label-color: var(--md-sys-color-on-surface-variant);
    --formsey-label-font: 400 12px/16px var(--md-ref-typeface-plain);
    --formsey-label-opacity: 1;
    --formsey-label-padding: 0 0 4px;
    --formsey-required-color: inherit;
    --formsey-required-marker: "*";
    --formsey-help-text-color: var(--md-sys-color-on-surface-variant);
    --formsey-help-text-opacity: 1;
    --formsey-help-text-padding: 4px 16px 0;
    --formsey-help-font: 400 12px/16px var(--md-ref-typeface-plain);

    /* The components of Material show errors as texts below the field as well */
    --formsey-error-layout: line;
    --formsey-error-text-color: var(--md-sys-color-error);
    --formsey-error-background: transparent;
    --formsey-confirm-color: var(--md-sys-color-error);

    --formsey-button-font: var(--fs-md-label);
    --formsey-button-color: var(--md-sys-color-primary);
    --formsey-button-background: transparent;
    --formsey-button-border: var(--md-sys-color-outline);
    --formsey-button-radius: 20px;
    --formsey-button-padding: 0 24px;
    --formsey-primary-border: transparent;
    --formsey-primary-transform: none;
    --formsey-link-color: var(--md-sys-color-primary);

    --formsey-checkbox-size: 20px;
    --formsey-checkbox-border: var(--md-sys-color-on-surface-variant);

    --formsey-popup-border: transparent;
    --formsey-popup-radius: 4px;
    --formsey-menu-padding: 8px 0;
    --formsey-menu-item-height: 48px;
    --formsey-menu-item-padding: 0 16px;
    --formsey-dialog-title-background: transparent;
    --formsey-dialog-title-color: var(--md-sys-color-on-surface);
    --formsey-dialog-title-font: 400 24px/32px var(--md-ref-typeface-brand);
    --formsey-dialog-title-padding: 24px 24px 16px;
    --formsey-dialog-actions-padding: 16px 24px 24px;

    --formsey-table-header-font: 500 14px/20px var(--md-ref-typeface-plain);
    --formsey-table-header-background: transparent;
    --formsey-table-selected-shadow: none;
    --formsey-tree-node-radius: 20px;
    --formsey-tree-padding: 8px;

    /* Filled fields have a line at the bottom, so only their upper corners are round */
    --md-filled-text-field-container-shape-start-start: var(--formsey-border-radius);
    --md-filled-text-field-container-shape-start-end: var(--formsey-border-radius);
    --md-filled-select-text-field-container-shape-start-start: var(--formsey-border-radius);
    --md-filled-select-text-field-container-shape-start-end: var(--formsey-border-radius);

    --fs-md-elevation: 0 1px 2px rgba(0, 0, 0, .3), 0 2px 6px 2px rgba(0, 0, 0, .15);
    --formsey-elevation-2-shadow: var(--fs-md-elevation);
  }
  .themed.light {
    color-scheme: light;
  }
  .themed.dark {
    color-scheme: dark;
  }

  /* Labels above a group or a section, the marker belongs to the text */
  .lfr {
    margin: 0 0 0 1px;
  }
  .lfet>div {
    font: var(--formsey-help-font);
  }
  .lfet.lfet {
    padding: 4px 16px 0;
  }
  .choices .lfht, .lfw:has(>.control)>.lfht {
    padding: 0 0 0 48px;
  }
  .lfw:has(>:is(.control, .choices, .sc, .gr))>.lfet.lfet {
    padding: 4px 0 0;
  }
  formsey-title .lfl {
    font: 400 24px/32px var(--md-ref-typeface-brand);
    color: var(--md-sys-color-on-surface);
  }
  formsey-title .lfht {
    font: 400 14px/20px var(--md-ref-typeface-plain);
    padding: 0 0 8px;
  }

  /* Components of Material Web */
  md-filled-text-field, md-filled-select {
    width: 100%;
    min-width: 0;
  }
  md-filled-text-field[type="textarea"] {
    resize: vertical;
  }
  md-slider {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  /* The handle can lie on both ends, which the fields around it would cut off */
  formsey-range-material>.lfw {
    padding-inline: 2px;
  }
  /* The bubble with the value is above the slider, where everything around the field would cut it off */
  :is(fs-theme, .themed, form, .ffg, .fff, .lfw, .lfw>section, section, .container, .content, formsey-form-field, formsey-panel, formsey-panel>div, formsey-responsive-panel, formsey-split-panel, formsey-split-panel>fs-splitter, formsey-tabs, formsey-pages):has(md-slider:is(:hover, :focus-within, :active)) {
    overflow: visible !important;
    min-width: 0;
    min-height: 0;
  }
  /* Next to something else and without a label of their own they are as high as a button */
  :is(formsey-table .cell, .choices .other, formsey-list .search) :is(md-filled-text-field, md-filled-select) {
    --md-filled-text-field-top-space: 8px;
    --md-filled-text-field-bottom-space: 8px;
    --md-filled-text-field-leading-space: 12px;
    --md-filled-text-field-trailing-space: 12px;
    --md-filled-select-text-field-top-space: 8px;
    --md-filled-select-text-field-bottom-space: 8px;
    --md-filled-field-top-space: 8px;
    --md-filled-field-bottom-space: 8px;
    --md-filled-field-leading-space: 12px;
    --md-filled-field-trailing-space: 12px;
  }
  formsey-table .cell>:is(formsey-string-material, formsey-number-material, formsey-list-material, formsey-select-material) {
    min-width: 0;
  }
  formsey-table .editing .row .cell.auto:has(md-filled-text-field, md-filled-select) {
    min-width: 6em;
  }

  .control {
    display: flex;
    align-items: center;
    gap: 0;
    min-height: 48px;
  }
  .control:has(md-switch) {
    gap: 12px;
  }
  /* The boxes are in line with the other fields, only their states are larger */
  .control:has(>:is(md-checkbox, md-radio)) {
    margin-inline-start: -4px;
  }
  .lfw:has(>.control), .choices {
    overflow: visible;
  }
  .choices, .choices .other {
    row-gap: 0;
  }
  .choices.horizontal {
    height: auto;
    flex-wrap: wrap;
    column-gap: 16px;
  }
  .choices .control {
    line-height: 24px;
  }
  .control>.oi {
    margin: 0 8px 0 0;
  }
  .control .od {
    display: block;
    font: var(--formsey-help-font);
    color: var(--md-sys-color-on-surface-variant);
    opacity: 1;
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

  /* Filled fields: a line at the bottom that gets thicker and colored with the focus */
  .input:not(.range), .trigger.trigger, formsey-button button.dropdown.dropdown {
    border: none;
    border-radius: var(--formsey-border-radius) var(--formsey-border-radius) 0 0;
    background-color: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
    font: var(--formsey-font);
    box-shadow: inset 0 -1px var(--md-sys-color-on-surface-variant);
    padding-inline: 16px;
    transition: box-shadow .15s ease-out, background-color .15s ease-out;
  }
  .trigger.trigger, formsey-button button.dropdown.dropdown {
    width: 100%;
  }
  .trigger .text {
    flex-grow: 1;
    overflow: hidden;
    text-align: start;
    text-overflow: ellipsis;
  }
  .trigger .chevron, button.dropdown .chevron, .picked .choose+svg {
    color: var(--md-sys-color-on-surface-variant);
  }
  /* The arrow of the Material dropdown */
  .trigger>.chevron, button.dropdown>.chevron {
    width: 16px;
    height: 16px;
    background: currentColor;
    clip-path: polygon(18% 34%, 82% 34%, 50% 66%);
  }
  @media (hover: hover) {
    .input:not(.range, :disabled):hover {
      background-color: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, var(--md-sys-color-surface-container-highest));
      box-shadow: inset 0 -1px var(--md-sys-color-on-surface);
    }
  }
  .input.input:not(.range):focus-within:focus-within, .trigger.trigger:is(:focus, [aria-expanded="true"]):not([disabled]), formsey-button button.dropdown.dropdown:is(:focus, [aria-expanded="true"]):not([disabled]) {
    border: none;
    box-shadow: inset 0 -2px var(--md-sys-color-primary);
  }
  .lfw.lfi.lfi>.input.input:not(.range), .lfw.lfi.lfi>.trigger.trigger:not([disabled]), .lfw.lfi.lfi>.ti>.input.input, .lfw.lfi.lfi>.ce .input.input {
    border: none;
    box-shadow: inset 0 -1px var(--md-sys-color-error);
  }
  .lfw.lfi.lfi>.input.input:not(.range):focus-within:focus-within, .lfw.lfi.lfi>.trigger.trigger:focus:not([disabled]) {
    box-shadow: inset 0 -2px var(--md-sys-color-error);
  }
  .input:not(.range):disabled, .trigger:disabled {
    opacity: .38;
  }

  /* Their label lies within the field, as in the components. Editors keep it above */
  .lfw:has(>.lfl):has(>:is(.input:not(.range, .template), .trigger)):not(:is(formsey-signature, formsey-sourcecode)>.lfw) {
    position: relative;
  }
  .lfw:has(>:is(.input:not(.range, .template), .trigger)):not(:is(formsey-signature, formsey-sourcecode)>.lfw)>.lfl {
    position: absolute;
    z-index: 1;
    top: 8px;
    left: 16px;
    right: 48px;
    padding: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    pointer-events: none;
    transition: top .15s cubic-bezier(.2, 0, 0, 1), font-size .15s cubic-bezier(.2, 0, 0, 1), line-height .15s cubic-bezier(.2, 0, 0, 1), color .15s;
  }
  .lfw:has(>.lfl)>.input:not(.range, .template, .picked, :has(canvas), :has(.prompt, .files)), .lfw:has(>.lfl)>.trigger {
    height: 56px;
    padding-block: 24px 8px;
  }
  .lfw:has(>.lfl)>.trigger>svg {
    margin-top: -16px;
  }
  .lfw:has(>.lfl)>.trigger>:is(fs-icon, .spinner) {
    margin-block: -2px;
  }
  /* Nothing has been chosen: the label is where the value will be */
  .lfw:not(:focus-within)>.lfl.lfl:has(~.trigger .text:empty), .lfw:not(:focus-within)>.lfl.lfl:has(~.input:placeholder-shown) {
    top: 16px;
    font-size: 16px;
    line-height: 24px;
  }
  /* The rows start below the label */
  .lfw:has(>.lfl)>.input:is(.picked, :has(.prompt, .files)) {
    padding-top: 20px;
    height: auto;
    min-height: 56px;
  }
  formsey-picker>.lfw>.picked {
    padding-inline: 16px;
  }
  formsey-picker .item, formsey-upload .prompt {
    min-height: 36px;
  }
  formsey-picker .item.item {
    border: none;
    padding-left: 0;
  }
  formsey-picker .item>button {
    height: 36px;
    padding-inline: 0;
  }
  formsey-picker .item>.remove {
    margin-inline-end: -10px;
  }
  formsey-picker .item>button.choose::before {
    display: none;
  }
  formsey-picker .item>.remove {
    border-radius: 18px;
  }
  formsey-upload .input:not(.range) {
    padding-inline: 0;
  }
  formsey-upload :is(.files, .prompt) {
    padding-inline: 16px;
  }
  .ti>.input:not(.range), .lfw:has(>.lfl)>.input.template.line {
    height: 56px;
  }
  .ti>button {
    width: 40px;
    border-color: transparent;
    border-radius: 20px;
    color: var(--md-sys-color-on-secondary-container);
    background: var(--md-sys-color-secondary-container);
  }
  formsey-duration .du>formsey-number-material {
    flex: 1 1 0;
    min-width: 0;
    --md-filled-text-field-leading-space: 12px;
    --md-filled-text-field-trailing-space: 4px;
  }
  formsey-numberunit>.lfw>.nu {
    align-items: center;
    gap: 8px;
  }
  formsey-numberunit>.lfw>.nu>formsey-number-material {
    flex-grow: 1;
    min-width: 0;
  }

  /* Buttons: outlined, filled for a theme, round with only an icon */
  button::before, .b::before {
    transition: opacity .15s linear;
  }
  button:hover:not([disabled])::before {
    opacity: .08;
  }
  button:is(:focus-visible, :active):not([disabled])::before {
    opacity: .1;
  }
  formsey-button button {
    letter-spacing: .1px;
    border-color: var(--formsey-button-border);
  }
  formsey-button button:is(.primary, .danger, .warning, .success) {
    border-color: transparent;
  }
  formsey-button button.primary {
    color: var(--md-sys-color-on-primary);
    background: var(--md-sys-color-primary);
  }
  formsey-button button:is(.danger, .confirming.confirming) {
    color: var(--md-sys-color-on-error);
    background: var(--md-sys-color-error);
  }
  formsey-button button:is(.warning, .success) {
    color: #ffffff;
  }
  formsey-button button.warning {
    background: var(--formsey-warning-color, #b45309);
  }
  formsey-button button.success {
    background: var(--formsey-success-color, #15803d);
  }
  @media (hover: hover) {
    formsey-button button:is(.primary, .danger, .warning, .success):hover:not([disabled]) {
      border-color: transparent;
      box-shadow: 0 1px 2px rgba(0, 0, 0, .3), 0 1px 3px 1px rgba(0, 0, 0, .15);
    }
  }
  /* The ring lies within the button, the fields around it cut off what is outside */
  formsey-button button:focus-visible:not([disabled]) {
    outline: 2px solid currentColor;
    outline-offset: -5px;
  }
  formsey-button button:not(:has(>span:not(.spinner))) {
    width: 40px;
    min-width: 40px;
    padding: 0;
    border-color: transparent;
    color: var(--md-sys-color-on-surface-variant);
  }
  formsey-button button:is(.primary, .danger, .warning, .success):not(:has(>span:not(.spinner))) {
    color: var(--md-sys-color-on-primary);
  }
  formsey-button button:not(.dropdown):has(>span:not(.spinner)):has(>:is(svg, fs-icon, .icon):first-child) {
    padding-inline-start: 16px;
  }
  formsey-button button:not(.dropdown):has(>span:not(.spinner)):has(>:is(svg, fs-icon, .icon):last-child) {
    padding-inline-end: 16px;
  }
  button:disabled {
    opacity: .38;
  }
  :is(.question[popover], .question[popover].below) {
    font: var(--fs-md-label);
    color: var(--md-sys-color-on-error);
  }
  /* Shown by the fields themselves, e.g. to load again */
  :is(.state, .failure)>button {
    padding: 0 12px;
    font: var(--fs-md-label);
    color: var(--md-sys-color-primary);
    background: transparent;
    border-color: transparent;
    border-radius: 20px;
  }
  :is(.state, .failure)>button>* {
    font: inherit;
  }
  /* In rows only the text and the icon */
  :is(formsey-table .cell.actions, formsey-tree .actions, .dialog>footer, formsey-pages>.container>.actions) formsey-button button:not(.primary, .danger, .warning, .success, .confirming):has(>span:not(.spinner)) {
    border-color: transparent;
    padding-inline: 12px;
  }
  formsey-tree .node>.actions button:not(:has(>span:not(.spinner))) {
    width: 32px;
    min-width: 32px;
    height: 32px;
  }

  /* Radio buttons of scale and grid */
  :is(formsey-scale, formsey-grid) .rb {
    border-width: 2px;
    background-color: transparent;
    transition: border-color .15s ease-out;
  }
  :is(formsey-scale, formsey-grid) label:focus-within input:not([disabled])~.rb {
    border-width: 2px;
    box-shadow: 0 0 0 1px var(--md-sys-color-primary);
  }
  :is(formsey-scale, formsey-grid) input:checked~.rb {
    border-color: var(--md-sys-color-primary);
  }
  :is(formsey-scale, formsey-grid) .r {
    background-color: var(--md-sys-color-primary);
  }
  :is(formsey-scale, formsey-grid) input:checked~.rb>.r {
    width: 10px;
    height: 10px;
  }
  :is(formsey-scale, formsey-grid) :is(.end, span.grc) {
    opacity: 1;
    color: var(--md-sys-color-on-surface-variant);
  }
  formsey-scale .sc, formsey-grid .grt {
    padding: 2px;
  }
  formsey-grid .grt {
    row-gap: 16px;
  }
  formsey-table .mark {
    width: 18px;
    height: 18px;
    border: 2px solid var(--md-sys-color-on-surface-variant);
    border-radius: 2px;
    background-color: transparent;
  }

  /* Segmented buttons */
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button {
    height: 40px;
    padding: 0 12px;
    font: var(--fs-md-label);
    letter-spacing: .1px;
    color: var(--md-sys-color-on-surface);
    background: transparent;
    border-color: var(--md-sys-color-outline);
    border-inline-end-width: 0;
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button>span {
    font: inherit;
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button:first-child {
    border-radius: 20px 0 0 20px;
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button:last-child {
    border-radius: 0 20px 20px 0;
    border-inline-end-width: 1px;
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button:only-child {
    border-radius: 20px;
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button[selected] {
    color: var(--md-sys-color-on-secondary-container);
    background-color: var(--md-sys-color-secondary-container);
  }
  formsey-toggle>.lfw>div:not(.lfet, .lfht)>button[selected]:not(:hover, :focus-visible)::before {
    opacity: 0;
  }
  formsey-toggle>.lfw>div>button:focus-visible {
    outline: 2px solid var(--md-sys-color-primary);
    outline-offset: -4px;
  }
  formsey-toggle>.lfw.lfi>div:not(.lfet, .lfht)>button {
    border-color: var(--md-sys-color-error);
  }

  /* Tabs */
  formsey-tabs>.container>.tabs {
    flex-shrink: 0;
  }
  formsey-tabs>.container>.tabs.top {
    border-bottom: 1px solid var(--md-sys-color-outline-variant);
  }
  formsey-tabs>.container>.tabs.bottom {
    border-top: 1px solid var(--md-sys-color-outline-variant);
  }
  formsey-tabs>.container>.tabs>.tab.tab {
    height: 48px;
    padding: 0 16px;
    font: var(--fs-md-label);
    letter-spacing: .1px;
    color: var(--md-sys-color-on-surface-variant);
    background: none;
    border: none;
    border-radius: 0;
  }
  formsey-tabs>.container>.tabs>.tab.selected.selected {
    color: var(--md-sys-color-primary);
  }
  formsey-tabs>.container>.tabs>.tab::before {
    inset: 0;
  }
  formsey-tabs>.container>.tabs>.tab.selected:is(:hover, :focus-visible)::before {
    opacity: .08;
  }
  formsey-tabs>.container>.tabs>.tab::after {
    left: 16px;
    right: 16px;
    height: 3px;
    border-radius: 3px 3px 0 0;
  }
  formsey-tabs>.container>.tabs.bottom>.tab::after {
    inset-block: 0 auto;
    border-radius: 0 0 3px 3px;
  }
  formsey-tabs>.container>.tabs>.tab:focus-visible {
    outline: 2px solid var(--md-sys-color-primary);
    outline-offset: -4px;
  }

  /* Pages */
  formsey-pages>.container>header {
    font: 400 22px/28px var(--md-ref-typeface-brand);
  }
  formsey-pages>.container.framed>.actions {
    border-top-color: transparent;
  }

  /* Menus and lists of options. What is in them has their background */
  /* The error takes the place of the help text like in the components of Material Web */
  .lfw.lfi:not(:has(>section))>.lfet~.lfht, .lfw.lfi:not(:has(>section))>.lfht:has(~.lfet) {
    display: none;
  }

  .popup.popup, formsey-menu {
    --formsey-background: var(--md-sys-color-surface-container);
  }
  .popup.popup {
    border: none;
    box-shadow: var(--fs-md-elevation) !important;
  }
  .popup.popup.dropdown {
    border-radius: 4px !important;
  }
  /* A popup with a form is a panel like the one of a date picker: large corners, level 3 and not attached to its button.
     The corners and the shadow of its layout are part of the style of the element */
  formsey-popup-section .popup:not(.dropdown) {
    --formsey-background: var(--md-sys-color-surface-container-high);
    margin-block: 4px !important;
    padding: 16px;
    border-radius: 16px !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .3), 0 4px 8px 3px rgba(0, 0, 0, .15) !important;
  }
  /* The space is part of the style of the element, the dropdown of Material Web has the same */
  .popup:has(>formsey-list), formsey-combobox .popup {
    padding-block: 8px !important;
  }
  .popup>formsey-list .search {
    padding: 0 16px 8px;
  }
  md-select-option {
    --md-menu-item-one-line-container-height: 48px;
    min-height: 48px;
    max-height: 48px;
  }
  .popup>formsey-list .options {
    border: none;
    border-radius: 0;
  }
  /* The text of an option is below the text of the field */
  formsey-option>button {
    min-height: 48px;
    padding-inline: 16px;
    background: transparent;
    border-radius: 0 !important;
  }
  formsey-option>button.left.left.left {
    border-color: transparent;
  }
  /* The only selected option is recognized by its color */
  .options:not([aria-multiselectable="true"]) formsey-option>button>.cm {
    display: none;
  }
  formsey-option>button:is(:focus-visible, .active)::before {
    opacity: .1;
  }
  formsey-option>button.c {
    color: var(--md-sys-color-on-secondary-container);
    background-color: var(--md-sys-color-secondary-container);
  }
  formsey-option>button.c:not([disabled], :hover, :focus-visible)::before {
    opacity: 0;
  }
  .lfw:has(>.trigger[aria-expanded="true"]):not(.lfi)>.lfl, .trigger[aria-expanded="true"]>.chevron {
    color: var(--md-sys-color-primary);
  }
  .oh {
    padding: 8px 16px;
    font: var(--fs-md-label);
    color: var(--md-sys-color-on-surface-variant);
  }

  /* Dialogs */
  dialog.dialogWrapper::backdrop {
    background-color: rgba(0, 0, 0, .32);
  }
  .dialog.dialog {
    --formsey-background: var(--md-sys-color-surface-container-high);
    border: none;
    border-radius: 28px !important;
    box-shadow: 0 4px 4px rgba(0, 0, 0, .3), 0 8px 12px 6px rgba(0, 0, 0, .15);
  }
  .dialog>.form {
    padding-inline: 8px;
  }
  .dialog>.failure {
    padding-inline: 24px;
  }

  /* Tables and trees */
  formsey-table .head, formsey-table .head .fixed {
    color: var(--md-sys-color-on-surface-variant);
  }
  formsey-table>.lfw>section>.results {
    border-radius: 12px;
  }
  formsey-table .cell {
    padding-block: 8px;
  }
  formsey-table .editing .row .cell {
    padding-block: 4px;
  }
  /* The inputs of a row stay in line if there is an error below one of them */
  formsey-table .editing .row .cell.auto:has(>*>:is(md-filled-text-field, md-filled-select)) {
    align-self: start;
  }
  formsey-table .rows>.group>div {
    font: var(--fs-md-label);
    color: var(--md-sys-color-primary);
  }
  :is(formsey-table, formsey-tree) .badge {
    font: 500 11px/16px var(--md-ref-typeface-plain);
    border-radius: 8px;
    border-color: var(--md-sys-color-outline);
  }
  formsey-table .description {
    font: 400 14px/20px var(--md-ref-typeface-plain);
    color: var(--md-sys-color-on-surface-variant);
  }
  formsey-table .row.selected .description {
    color: inherit;
  }
  formsey-table .filters>formsey-search .input.input.input:not(.range) {
    background: none;
    box-shadow: none;
    padding: 0;
  }
  formsey-tree>.lfw>.tree {
    border-radius: 12px;
  }
  formsey-tree .node {
    box-sizing: border-box;
    min-height: 40px;
  }
  :is(.fs-add, .fs-remove):is(button) {
    color: var(--md-sys-color-on-surface-variant);
  }

  /* Progress */
  formsey-progress progress, formsey-upload progress, formsey-image-upload progress {
    height: 4px;
    border-radius: 2px;
    background: var(--md-sys-color-secondary-container);
  }
  formsey-progress progress:indeterminate {
    background-color: var(--md-sys-color-secondary-container);
  }
  formsey-progress .p span {
    font: var(--fs-md-label);
    color: var(--md-sys-color-on-surface-variant);
  }

  formsey-panel header {
    font: 500 16px/24px var(--md-ref-typeface-plain);
  }
  formsey-markdown pre {
    border: none;
    border-radius: 12px;
    background: var(--md-sys-color-surface-container);
  }
`
