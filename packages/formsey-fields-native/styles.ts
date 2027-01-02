import { css } from "lit";
import { SCROLLBAR_STYLES } from "./scrollbar";

export const FORM_STYLES = css`
  :host {
    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active {
      -webkit-animation: autofill 0s forwards;
      animation: autofill 0s forwards;
    }
    -webkit-font-smoothing: antialiased;
  }

  .light {
    --formsey-elevation-1-shadow: 0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24);
    --formsey-elevation-2-shadow: 0 3px 6px rgba(0,0,0,0.16), 0 3px 6px rgba(0,0,0,0.23);
    --formsey-elevation-3-shadow: 0 10px 20px rgba(0,0,0,0.19), 0 6px 6px rgba(0,0,0,0.23);
    --formsey-elevation-opacity: 0;
    --formsey-elevation-margin: 0;
    --formsey-elevation-0-opacity: 0%;
    --formsey-elevation-1-opacity: 5%;
    --formsey-elevation-2-opacity: 5%;
    --formsey-elevation-3-opacity: 5%;
  }

  .dark {
    position: relative;
    --formsey-elevation-opacity: 0;
    --formsey-elevation-margin: 0;
    --formsey-elevation-0-opacity: 0;
    --formsey-elevation-1-opacity: 4%;
    --formsey-elevation-2-opacity: 8%;
    --formsey-elevation-3-opacity: 10%;
  }

  [hidden] {
    display: none !important;
  }

  ${SCROLLBAR_STYLES}

  * {
    font: var(--formsey-font, inherit);
  }
  code {
    font-family: monospace;
  }
  @media (pointer: coarse) {
    * {
      font: var(--formsey-font-coarse, inherit);
    }
    code {
      font-family: monospace;
    }
  }

  @keyframes autofill {
    100% {
        background: transparent;
        color: inherit;
    }
  }

  @-webkit-keyframes autofill {
      100% {
          background: transparent;
          color: inherit;
      }
  }

  input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
    cursor: pointer;
    margin: 0;
    border-color: transparent;
  }

  input[type="range"]:focus {
    outline: none;
  }

  input[type="range"]::-webkit-slider-runnable-track {
    background-color: var(--formsey-surface, #80808018);
    border-radius: 0.5rem;
    height: 0.5rem;
  }

  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    margin-top: -4px;
    background-color: var(--formsey-accent-color, #1d4ed8);
    border-radius: 0.5rem;
    height: 1rem;
    width: 1rem;
  }

  input[type="range"]:hover:enabled::-webkit-slider-thumb {
    box-shadow: inset 0 0 0 0.25rem color-mix(in srgb, var(--formsey-accent-color, #1d4ed8), #ffffff 35%);
  }

  input[type="range"]:focus::-webkit-slider-thumb {
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: 0.125rem;
  }

  input[type="range"]::-moz-range-track {
    background-color: var(--formsey-surface, #80808018);
    border-radius: 0.5rem;
    height: 0.5rem;
  }

  input[type="range"]::-moz-range-thumb {
    background-color: var(--formsey-accent-color, #1d4ed8);
    border: none;
    border-radius: 0.5rem;
    height: 1rem;
    width: 1rem;
  }

  input[type="range"]:hover:enabled::-moz-range-thumb {
    box-shadow: inset 0 0 0 0.25rem color-mix(in srgb, var(--formsey-accent-color, #1d4ed8), #ffffff 35%);
  }

  input[type="range"]:focus::-moz-range-thumb{
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: 0.125rem;
  }

  input[type="checkbox"], input[type="radio"] {
    margin: var(--formsey-space-narrow, 8px);
    font: inherit;
    color: inherit;
  }

  input[type="color"] {
    display: block;
    opacity: 0;
    position: absolute;
    top: 0;
    right: 0;
    width: 1.8em;
    height: 1.8em;
    border: none;
    padding: 0 1px;
  }

  label {
    display: block;
    box-sizing: border-box;
  }

  .input {
    user-select: auto;
    outline: none;
    box-sizing: border-box;
    width: 100%;
    height: var(--formsey-input-height, 2em);
    font: var(--formsey-input-font, inherit);
    color: inherit;
    border-radius: var(--formsey-border-radius, 3px);
    padding: var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
    background: var(--formsey-shade, #80808040);
    border: 1px solid var(--formsey-border, #80808099);
    transition: border-color 0.15s ease-out, box-shadow 0.15s ease-out, background-color 0.15s ease-out;
  }

  .input:-webkit-autofill,
  .input:-webkit-autofill:hover,
  .input:-webkit-autofill:focus {
    -webkit-text-fill-color: var(--formsey-color, inherit);
    -webkit-box-shadow: 0 0 0px 1000px var(--formsey-shade, #80808040) inset;
    transition: background-color 5000s ease-in-out 0s;
  }

  .input:disabled, .input:has(>.drop>input:disabled) {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .cfl:has(input:disabled), .swl:has(input:disabled), :is(formsey-multiple-choice, formsey-scale, formsey-grid) label:has(input:disabled), .ic:has(input:disabled) {
    opacity: 0.5;
  }

  @media (hover: hover) {
    .input:hover:not(:disabled), :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-icon) .trigger:hover:not([disabled]), formsey-button button:hover:not([disabled]) {
      border-color: var(--formsey-border-hover, color-mix(in srgb, currentColor 25%, var(--formsey-border, #80808099)));
    }
    formsey-checkbox label:hover :where(input:not([disabled]))~.cm, :is(formsey-multiple-choice, formsey-scale, formsey-grid) label:hover :where(input:not([disabled]))~.rb {
      border-color: var(--formsey-border-hover, color-mix(in srgb, currentColor 25%, var(--formsey-checkbox-border, var(--formsey-border, #80808099))));
    }
  }

  /* An error is shown by the control itself, so that nothing has to move */
  .lfw.lfi.lfi>.input, .lfw.lfi.lfi>:is(.cf, .ti)>.input, .lfw.lfi.lfi>:is(.du, .nu)>formsey-number>.lfw>.input, :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale)>.lfw.lfi.lfi>.trigger:not([disabled]), formsey-list>.lfw.lfi>.options,
  formsey-checkbox>.lfw.lfi .cm, formsey-checkboxes>.lfw.lfi .cm, :is(formsey-multiple-choice, formsey-scale, formsey-grid)>.lfw.lfi .rb, formsey-switch>.lfw.lfi .sl {
    border-color: var(--formsey-error-text-color, #b91c1c);
    /* Above the background, which may have its own color */
    background-image: linear-gradient(var(--formsey-error-background, color-mix(in srgb, var(--formsey-error-text-color, #b91c1c) 8%, transparent)) 0 100%);
  }
  formsey-toggle>.lfw.lfi>div>button {
    border-color: var(--formsey-error-text-color, #b91c1c) transparent var(--formsey-error-text-color, #b91c1c) var(--formsey-error-text-color, #b91c1c);
  }
  formsey-toggle>.lfw.lfi>div>button:last-child {
    border-right-color: var(--formsey-error-text-color, #b91c1c);
  }

  /* The shadow is within the input, the fields around it cut off what is outside */
  .input:focus-within:focus-within, :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-icon) .trigger:focus:not([disabled]), formsey-button button:focus:not([disabled]) {
    border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  .input:focus-within, :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-icon) .trigger:focus:not([disabled]) {
    box-shadow: var(--formsey-focus-shadow, inset 0 0 0 1px var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8)));
  }
  /* The first field with an error gets the focus: it still has to look like one */
  .lfw.lfi.lfi>.input:focus-within, .lfw.lfi.lfi>:is(.cf, .ti)>.input:focus-within, .lfw.lfi.lfi>:is(.du, .nu)>formsey-number>.lfw>.input:focus-within, :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale)>.lfw.lfi.lfi>.trigger:focus:not([disabled]) {
    box-shadow: var(--formsey-focus-shadow, inset 0 0 0 1px var(--formsey-error-text-color, #b91c1c));
  }

  button {
    display: flex;
    flex-direction: row;
    gap: var(--formsey-space-narrow, 8px);
    height: var(--formsey-input-height, 2em);
    padding: var(--formsey-space-narrow, 8px);
    box-sizing: border-box;
    width: auto;
    position: relative;
    align-items: center;
    white-space: nowrap;
    justify-content: center;
    background: var(--formsey-surface, #80808018);
    border: 1px solid var(--formsey-border, #80808099);
    border-radius:var(--formsey-border-radius, 4px);
    outline: none;
    color: var(--formsey-color, inherit);
    transition: border-color 0.15s ease-out, background-color 0.15s ease-out, color 0.15s ease-out, box-shadow 0.15s ease-out, transform 0.12s ease-out;
  }
  formsey-button button {
    font: var(--formsey-button-font, inherit);
    color: var(--formsey-button-color, var(--formsey-color, inherit));
    background: var(--formsey-button-background, var(--formsey-surface, #80808018));
    border-color: var(--formsey-button-border, var(--formsey-border, #80808099));
    border-radius: var(--formsey-button-radius, var(--formsey-border-radius, 4px));
  }
  formsey-button button>span:not(.spinner) {
    font: inherit;
  }
  formsey-button button:active:not([disabled]) {
    transform: scale(0.98);
  }
  formsey-button button:has(>span:not(.spinner)), formsey-tabs>.container>.tabs>.tab {
    padding: var(--formsey-button-padding, var(--formsey-space-narrow, 8px));
  }
  button.left {
    justify-content: flex-start;
  }
  button .photo {
    width: 1.5em;
    border-radius: 50%;
    margin-right: var(--formsey-space-wide, 16px);
  }

  button:hover:not([disabled]) {
    cursor: pointer;
  }
  button:focus:not([disabled]) {
    border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  button:disabled {
    opacity: 0.5;
  }
  button.primary {
    background: var(--formsey-primary-background, var(--formsey-accent-color, #1d4ed8));
    border-color: var(--formsey-primary-border, var(--formsey-border, #80808099));
    color: var(--formsey-primary-color, var(--formsey-accent-contrast, #ffffff));
    text-transform: var(--formsey-primary-transform, uppercase);
  }
  @media (hover: hover) {
    button.primary:hover:not([disabled]) {
      background: var(--formsey-primary-background-hover, var(--formsey-primary-background, var(--formsey-accent-color, #1d4ed8)));
    }
  }
  button.danger {
    background: var(--formsey-confirm-color, #b91c1c);
    color: #ffffff;
  }
  button.warning {
    background: var(--formsey-warning-color, #b45309);
    color: #ffffff;
  }
  button.success {
    background: var(--formsey-success-color, #15803d);
    color: #ffffff;
  }
  button:active:not([disabled])::before {
    opacity: 0.1;
  }
  /* Text that can be clicked. The class is there twice to win against the states of buttons. */
  formsey-link>.lfw>button {
    align-self: center;
    width: fit-content;
    max-width: 100%;
    height: auto;
    min-height: 1.5rem;
  }
  formsey-link>.lfw>button.left {
    align-self: flex-start;
    text-align: start;
  }
  formsey-link>.lfw>button.right {
    align-self: flex-end;
    text-align: end;
  }
  formsey-link>.lfw>button.link.link {
    /* Room for the outline, the fields around it cut off what is outside */
    padding: 3px 4px;
    border: none;
    border-radius: 0;
    background: none;
    color: var(--formsey-link-color, var(--formsey-accent-color, #1d4ed8));
    white-space: normal;
    text-transform: none;
  }
  formsey-link>.lfw>button.link::before {
    content: none;
  }
  formsey-link>.lfw>button>span:not(.spinner) {
    font: var(--formsey-link-font, inherit);
    text-decoration: var(--formsey-link-decoration, underline);
    text-underline-offset: .15em;
  }
  formsey-link>.lfw>button:hover:not([disabled])>span:not(.spinner) {
    text-decoration: underline;
  }
  formsey-link>.lfw>button:focus-visible {
    outline: 2px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: -2px;
  }
  formsey-link>.lfw>button.link.link.warning {
    color: var(--formsey-warning-color, #b45309);
  }
  formsey-link>.lfw>button.link.link.success {
    color: var(--formsey-success-color, #15803d);
  }
  formsey-link>.lfw>button.link.link:is(.danger, .confirming) {
    color: var(--formsey-confirm-color, #b91c1c);
  }
  /* These colors are made for white text on them. On a dark background they have to be lighter */
  .dark formsey-link>.lfw>button.link.link.warning {
    color: color-mix(in srgb, var(--formsey-warning-color, #b45309) 50%, currentColor);
  }
  .dark formsey-link>.lfw>button.link.link.success {
    color: color-mix(in srgb, var(--formsey-success-color, #15803d) 50%, currentColor);
  }
  .dark formsey-link>.lfw>button.link.link:is(.danger, .confirming) {
    color: color-mix(in srgb, var(--formsey-confirm-color, #b91c1c) 50%, currentColor);
  }
  formsey-link>.lfw>button.busy:not([disabled]) {
    cursor: progress;
  }
  /* An input with buttons in it: the input is within a box that looks like one */
  .input.ib {
    display: flex;
    align-items: center;
    padding: 0;
  }
  .ib>input {
    flex: 1 1 0;
    min-width: 0;
    box-sizing: border-box;
    height: 100%;
    padding: var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    outline: none;
  }
  /* Fixed text before or after the entered one */
  .ib>.fix {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    opacity: 0.7;
    cursor: text;
    user-select: none;
  }
  .ib>.prefix {
    padding-inline-start: var(--formsey-space-narrow, 8px);
  }
  .ib>.prefix+input {
    padding-inline-start: 0;
  }
  .ib>.suffix {
    padding-inline-end: var(--formsey-space-narrow, 8px);
  }
  .ib:has(>.fix)>input {
    flex-basis: 40%;
  }
  .input.ib:has(>input:disabled) {
    opacity: 0.5;
  }
  .ib>input:disabled {
    cursor: not-allowed;
  }
  .ib>formsey-button button {
    height: calc(var(--formsey-input-height, 2em) - 2px);
    /* Within the rounded corners of the box */
    border-radius: 0 calc(var(--formsey-border-radius, 3px) - 1px) calc(var(--formsey-border-radius, 3px) - 1px) 0;
  }
  .ib>formsey-button button:not(.confirming):not(:focus) {
    background: none;
    border-color: transparent;
  }
  /* Waits for the second click */
  formsey-button button.confirming.confirming:not([disabled]) {
    color: #ffffff;
    background: var(--formsey-confirm-color, #b91c1c);
    border-color: var(--formsey-confirm-color, #b91c1c);
    animation: formsey-confirm 0.8s step-end infinite;
  }
  /* Changes at once: halfway the text could not be read. Never more than three times a second */
  @keyframes formsey-confirm {
    50% {
      color: var(--formsey-confirm-color, #b91c1c);
      background: #ffffff;
      box-shadow: 0 0 0 0.25em color-mix(in srgb, var(--formsey-confirm-color, #b91c1c) 45%, transparent);
    }
  }
  /* The question of a button that waits for the second click. ButtonField.ts places it */
  .question[popover] {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0.35em 0.8em;
    border: 0;
    border-radius: 1em;
    overflow: visible;
    box-sizing: border-box;
    max-width: min(20em, calc(100vw - 16px));
    font: var(--formsey-font, inherit);
    font-weight: bold;
    text-align: center;
    color: #ffffff;
    background: var(--formsey-confirm-color, #b91c1c);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    pointer-events: none;
    transform-origin: var(--fs-arrow, 50%) 100%;
    animation: formsey-question 0.2s cubic-bezier(0.3, 1.6, 0.6, 1);
  }
  .question[popover]::after {
    content: "";
    position: absolute;
    top: 100%;
    left: var(--fs-arrow, 50%);
    border: 6px solid transparent;
    border-top-color: var(--formsey-confirm-color, #b91c1c);
    border-bottom-width: 0;
    translate: -50% 0;
  }
  .question[popover].below {
    transform-origin: var(--fs-arrow, 50%) 0;
  }
  .question[popover].below::after {
    top: auto;
    bottom: 100%;
    border-width: 0 6px 6px;
    border-bottom-color: var(--formsey-confirm-color, #b91c1c);
  }
  @keyframes formsey-question {
    from {
      opacity: 0;
      transform: scale(0.6);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .question[popover] {
      animation: none;
    }
  }
  /* Waits for what the click has started */
  formsey-button button.busy:not([disabled]) {
    cursor: progress;
    transform: none;
  }
  button.primary .spinner {
    border-color: color-mix(in srgb, currentColor 40%, transparent);
    border-top-color: currentColor;
  }
  [inert] {
    opacity: 0.6;
    transition: opacity 0.15s ease-out;
  }
  .b::before, button::before {
    content: "";
    position: absolute;
    inset: -1px;
    background-color: currentColor;
    border-radius: inherit;
    opacity: 0;
    transition: opacity 0.12s;
  }
  button:hover::before, .b:hover::before {
    opacity: 0.05;
  }
  .hid {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
  }
  .sidebarButton {
      border-radius: 50%;
      width: 2.5em;
      height: 2.5em;
      margin: .65em;
  }
  .sidebarButton fs-icon {
    width: 1.5em;
    height: 1.5em;
  }
  .sidebarButton .photo {
    width: 2.5em;
    height: 2.5em;
    margin-right:0;
  }
  /* Panel */
  formsey-panel {
    overflow: hidden;
  }
  formsey-panel header {
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: var(--formsey-space-wide, 16px);
    gap: var(--formsey-space-wide, 16px);
    background: var(--formsey-surface, #80808018);
  }
  /* On a background of its own the header is a stronger shade of it: darker on light colors, lighter on dark ones */
  formsey-panel>:where(.colored)>header {
    background: color-mix(in srgb, currentColor 8%, transparent);
  }
  /* Not with oklch: there browsers forget the hue of colors that are almost gray */
  @supports (color: oklab(from red l a b)) {
    formsey-panel>:where(.colored)>header {
      background: oklab(from var(--formsey-background, Canvas) calc(l + (.5 - l) * .15) calc(a * 1.4) calc(b * 1.4));
    }
  }
  formsey-panel .panel {
    display: flex;
    flex-grow: 1;
    overflow: auto;
  }

  /* Label */
  formsey-label {
    display: flex;
    max-height: 100%;
    overflow: hidden;
  }

  formsey-label .lfw {
    overflow: hidden;
  }

  formsey-label .l {
    display: flex;
    flex-direction: row;
    align-items: center;
    min-height: var(--formsey-input-height, 2em);
    box-sizing: border-box;
    width: initial;
    padding: 0 var(--formsey-space-narrow, 8px);
  }

  formsey-label .l span {
    font: inherit;
    color: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-height: 100%;
  }

  formsey-label .l.w span {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  formsey-label .l.lines span, formsey-table .title>.text.lines {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  formsey-label .l:is(.success, .warning, .danger) {
    --formsey-label-tint: var(--formsey-warning-color, #b45309);
    padding: var(--formsey-space-narrow, 8px);
    border-radius: var(--formsey-border-radius, 4px);
    border: 1px solid color-mix(in srgb, var(--formsey-label-tint) 50%, transparent);
    border-inline-start: 4px solid var(--formsey-label-tint);
    background: color-mix(in srgb, var(--formsey-label-tint) 10%, transparent);
  }
  formsey-label .l.success {
    --formsey-label-tint: var(--formsey-success-color, #15803d);
  }
  formsey-label .l.danger {
    --formsey-label-tint: var(--formsey-confirm-color, #b91c1c);
  }
  formsey-label:has(.l:is(.success, .warning, .danger)) .lfw {
    flex-grow: 1;
  }

  /* Progress field and the bar of uploads */
  formsey-progress .p {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    min-height: var(--formsey-input-height, 2em);
  }

  formsey-progress .p.success {
    --fs-bar-color: var(--formsey-success-color, #15803d);
  }
  formsey-progress .p.warning {
    --fs-bar-color: var(--formsey-warning-color, #b45309);
  }
  formsey-progress .p.danger {
    /* A bit of the color of the text: lighter on a dark background */
    --fs-bar-color: var(--formsey-confirm-color, color-mix(in srgb, #b91c1c 75%, currentColor));
  }

  formsey-progress .p span {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  formsey-progress progress {
    flex-grow: 1;
    width: 100%;
    min-width: 6em;
  }

  formsey-progress progress, formsey-upload progress, formsey-image-upload progress {
    appearance: none;
    height: 0.5em;
    border: none;
    border-radius: var(--formsey-border-radius, 4px);
    overflow: hidden;
    background: var(--formsey-shade, #80808040);
  }

  formsey-progress progress::-webkit-progress-bar, formsey-upload progress::-webkit-progress-bar, formsey-image-upload progress::-webkit-progress-bar {
    background: transparent;
  }

  formsey-progress progress::-webkit-progress-value, formsey-upload progress::-webkit-progress-value, formsey-image-upload progress::-webkit-progress-value {
    background: var(--fs-bar-color, var(--formsey-accent-color, #1d4ed8));
  }

  formsey-progress progress::-moz-progress-bar, formsey-upload progress::-moz-progress-bar, formsey-image-upload progress::-moz-progress-bar {
    background: var(--fs-bar-color, var(--formsey-accent-color, #1d4ed8));
  }

  @media (prefers-reduced-motion: no-preference) {
    formsey-progress progress::-webkit-progress-value {
      transition: inline-size 0.2s ease-out;
    }
  }

  formsey-progress progress:indeterminate {
    background: linear-gradient(90deg, transparent 30%, var(--fs-bar-color, var(--formsey-accent-color, #1d4ed8)) 50%, transparent 70%) 50% 0 / 200% 100% var(--formsey-shade, #80808040);
    animation: formsey-progress 1.6s linear infinite;
  }

  formsey-progress progress:indeterminate::-moz-progress-bar {
    background: transparent;
  }

  @keyframes formsey-progress {
    from {
      background-position: 120% 0;
    }
    to {
      background-position: -20% 0;
    }
  }

  @media (forced-colors: active) {
    formsey-progress progress, formsey-upload progress, formsey-image-upload progress {
      appearance: auto;
    }
  }

  /* Switch field */
  formsey-switch {
    --formsey-switch-size: 2.5em;
    user-select: none;
  }

  formsey-switch  .swl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    align-items: center;
    min-height: var(--formsey-input-height, 2em);
  }

  formsey-switch .sw {
    position: relative;
    display: inline-block;
    width: var(--formsey-switch-size);
    height: calc(var(--formsey-switch-size) / 2);
    margin-right: 4px;
  }

  formsey-switch .sl {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border: 1px solid var(--formsey-border, #80808099);
    background-color: color-mix(in srgb, var(--formsey-color, currentColor) 35%, transparent);
    transition: background-color 0.2s ease-out, border-color 0.2s ease-out;
    border-radius:  calc(var(--formsey-switch-size) / 2);
  }

  formsey-switch .sl:before {
    position: absolute;
    content: "";
    height: calc(var(--formsey-switch-size) / 2 - 2px);
    width: calc(var(--formsey-switch-size) / 2 - 2px);
    left: 0px;
    bottom: 0px;
    background-color: white;
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
    border-radius: 50%;
  }

  formsey-switch input:checked + .sl {
      background-color: var(--formsey-accent-color, #1d4ed8);
  }

  formsey-switch input:disabled + .sl {
    background-color: var(--formsey-background-disabled, #80808040);
  }

  formsey-switch input:focus + .sl {
      border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }

  formsey-switch input:checked + .sl:before {
    transform: translateX(calc(var(--formsey-switch-size, 60px) / 2));
  }



  /* Checkbox Field */
  .cfl {
    min-height: var(--formsey-input-height, 2em);
    display: flex;
    align-items: center;
  }

  /* Checkboxes Field / Multiple Choice Field*/
  formsey-checkbox .cm, :is(formsey-multiple-choice, formsey-scale, formsey-grid) .rb {
    display: flex;
    position: relative;
    box-sizing: border-box;
    width: var(--formsey-checkbox-size, 1.5em);
    min-width: var(--formsey-checkbox-size, 1.5em);
    height: var(--formsey-checkbox-size, 1.5em);
    align-items: center;
    justify-content: center;
    border-radius: var(--formsey-border-radius, 4px);
    border: 1px solid var(--formsey-checkbox-border, var(--formsey-border, #80808099));
    background-color: var(--formsey-shade, #80808040);
    transition: border-color 0.15s ease-out;
  }
  formsey-checkbox .cm {
    border-radius: var(--formsey-border-radius, 4px);
  }
  formsey-checkbox .cm>fs-icon {
    flex-shrink: 0;
    min-width: 0;
    width: calc(var(--formsey-checkbox-size, 1.5em) * .8);
    height: calc(var(--formsey-checkbox-size, 1.5em) * .8);
  }
  :is(formsey-checkbox .cm, formsey-table .mark, formsey-option .cm) path {
    stroke-width: 3.5;
  }
  :is(formsey-multiple-choice, formsey-scale, formsey-grid) .rb, :is(formsey-multiple-choice, formsey-scale, formsey-grid) .r {
    border-radius: 50%;
  }
  :is(formsey-multiple-choice, formsey-scale, formsey-grid) .r {
    background-color: currentColor;
    transition: all 0.2s ease-out;
  }
  :is(formsey-multiple-choice, formsey-scale, formsey-grid) input ~ .rb>.r {
    width: 0;
    height: 0;
  }
  :is(formsey-multiple-choice, formsey-scale, formsey-grid) input:checked ~ .rb>.r {
    width: calc(var(--formsey-checkbox-size, 1.5em) * .4333);
    height: calc(var(--formsey-checkbox-size, 1.5em) * .4333);
  }
  formsey-checkbox input ~ .cm>fs-icon {
    display: flex;
    opacity: 0;
    transform: scale(0.4);
    transition: opacity 0.12s ease-out, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  formsey-checkbox input:checked:not(:indeterminate) ~ .cm>fs-icon {
    opacity: 1;
    transform: none;
  }
  /* Neither on nor off, e.g. if only some options are selected */
  formsey-checkbox input:indeterminate ~ .cm::after {
    content: "";
    position: absolute;
    width: 50%;
    height: 2px;
    border-radius: 1px;
    background-color: currentColor;
  }
  formsey-checkbox .cl, formsey-multiple-choice .rl {
    margin-left: var(--formsey-space-wide, 16px);
    user-select: none;
  }
  formsey-checkbox .cm:hover::before, :is(formsey-multiple-choice, formsey-scale, formsey-grid) .rb:hover::before {
    content: "";
    position: absolute;
    inset: -1px;
    background-color: currentColor;
    border-radius: inherit;
    opacity: 0.05;
    transition: opacity 0.12s;
  }
  formsey-checkbox:focus-within input:not([disabled])~.cm, :is(formsey-multiple-choice, formsey-scale, formsey-grid) label:focus-within input:not([disabled]) ~.rb {
    border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }

  .choices, .choices .other {
    display: flex;
    flex-direction: column;
    row-gap: var(--formsey-space-narrow, 8px);
  }
  .choices .cfl {
    min-height: 0;
  }
  .choices label {
    display: flex;
    align-items: center;
    line-height: inherit;
  }
  /* Icon and description of an option */
  .oi {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-left: var(--formsey-space-wide, 16px);
  }
  .oi>svg {
    width: 1.5em;
    height: 1.5em;
    fill: currentColor;
  }
  .oi~:is(.cl, .rl).cl, .oi~:is(.cl, .rl).rl {
    margin-left: var(--formsey-space-narrow, 8px);
  }
  .rl:has(>.od) {
    display: flex;
    flex-direction: column;
  }
  .choices label:has(.od) {
    align-items: flex-start;
  }
  label:has(.od)>.oi {
    height: var(--formsey-checkbox-size, 1.5em);
  }
  .rl:has(>.od)>:first-child {
    line-height: var(--formsey-checkbox-size, 1.5em);
  }
  .od, .choices formsey-checkbox .lfht {
    font: var(--formsey-help-font, inherit);
    font-size: 0.85em;
    opacity: var(--formsey-help-text-opacity, 0.8);
  }
  .choices formsey-checkbox .lfht {
    padding: 0;
    margin-left: calc(var(--formsey-checkbox-size, 1.5em) / 0.85 + var(--formsey-space-wide, 16px));
  }
  .choices.horizontal:has(.od, .lfht) {
    height: auto;
    align-items: flex-start;
  }
  .choices .other label {
    margin-right: .5em;
  }
  .choices.horizontal, .choices .other {
    flex-direction: row;
    align-items: center;
  }
  .choices.horizontal {
    height: var(--formsey-input-height, 2em);
  }
  .choices.horizontal div {
    margin-right: .5em;
  }

  /* "Select all" is not one of the options: the narrow gap between them becomes a wide one */
  .choices.withAll>:first-child {
    margin-bottom: max(0px, calc(var(--formsey-space-wide, 16px) - var(--formsey-space-narrow, 8px)));
  }
  .choices.horizontal.withAll>:first-child {
    margin-bottom: 0;
    margin-inline-end: max(0px, calc(var(--formsey-space-wide, 16px) - var(--formsey-space-narrow, 8px)));
  }

  /* Form Field */
  formsey-form-field fieldset {
    padding: 0;
    border: 0;
    margin: 0;
    min-width: 0;
  }
  .ffg {
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    gap: var(--formsey-space-narrow, 8px);
    overflow: hidden;
  }
  .fbg {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-color: currentColor;
    opacity: 0;
  }
  /* Divider in the space between two resizable columns. The line is as high as the fields: it has the same padding as the form */
  .fdv {
    position: absolute;
    top: 0;
    bottom: 0;
    z-index: 1;
    box-sizing: border-box;
    width: 14px;
    padding-block: inherit;
    transform: translateX(-50%);
    cursor: col-resize;
    touch-action: none;
    user-select: none;
    outline: none;
  }
  .fdv::before {
    content: "";
    display: block;
    width: 2px;
    height: 100%;
    margin: 0 auto;
    border-radius: 1px;
    background: var(--formsey-border, #80808099);
    opacity: 0.4;
    transition: opacity 0.15s ease-out, background-color 0.15s ease-out;
  }
  .fdv:is(:focus-visible, :active)::before {
    background: var(--formsey-accent-color, #1d4ed8);
    opacity: 0.7;
  }
  @media (hover: hover) {
    .fdv:hover::before {
      background: var(--formsey-accent-color, #1d4ed8);
      opacity: 0.7;
    }
  }
  .fff {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    --formsey-elevation-opacity: 0;
    --formsey-elevation-margin: 0;
  }

  /* Option */
  formsey-option>button.c:not([disabled])::before {
    opacity: 0.1;
  }
  formsey-option>button.active {
    border-color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-option>button>.cm {
    padding: 0 var(--formsey-space-narrow, 8px);
    width: 1em;
    flex-shrink: 0;
  }

  /* Popups of combobox, select and popup section are shown in the top layer */
  .popup {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    max-width: 100vw;
    flex-direction: column;
    overflow: hidden;
    color: var(--formsey-color, inherit);
    background: var(--formsey-background, Canvas);
    border: 1px solid var(--formsey-popup-border, var(--formsey-border, #80808099));
    border-radius: var(--formsey-popup-radius, var(--formsey-border-radius, 4px));
  }
  .popup:popover-open {
    display: flex;
  }
  formsey-combobox .popup {
    overflow-y: auto;
  }
  formsey-combobox .popup formsey-option {
    flex-shrink: 0;
  }
  formsey-combobox .popup formsey-option>button {
    border-color: transparent;
  }
  formsey-combobox .popup formsey-option>button.active {
    border-color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-popup-section .popup {
    overflow: auto;
    outline: none;
  }
  formsey-popup-section .popup:not(.dropdown) {
    max-width: calc(100vw - 16px);
  }
  formsey-popup-section .popup.dropdown formsey-tree>.lfw>.tree {
    border: none;
  }
  /* Otherwise the form is cut off instead of being scrolled */
  formsey-popup-section .popup>formsey-form-field {
    flex-shrink: 0;
  }

  /* Icon field */
  formsey-icon .trigger.empty .text {
    color: color-mix(in srgb, currentColor 80%, transparent);
  }
  formsey-icon .popup {
    width: min(24em, 100vw);
  }
  formsey-icon .bar {
    display: flex;
    gap: var(--formsey-space-narrow, 8px);
    padding: var(--formsey-space-narrow, 8px);
  }
  formsey-icon .bar>formsey-search {
    flex: 1 1 0;
    min-width: 0;
  }
  formsey-icon .tabs {
    flex-shrink: 0;
    display: flex;
    border-bottom: 1px solid var(--formsey-border, #80808099);
  }
  formsey-icon .tabs>button {
    flex: 1 1 0;
    min-width: 0;
    height: 2.25em;
    padding: 0;
    justify-content: center;
    align-items: center;
    color: inherit;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    opacity: 0.7;
    transition: border-color 0.12s ease-out, opacity 0.12s ease-out;
  }
  formsey-icon .tabs>button:is(:hover, .active) {
    opacity: 1;
  }
  formsey-icon .tabs>button.active {
    color: var(--formsey-accent-color, #1d4ed8);
    border-bottom-color: currentColor;
  }
  formsey-icon .tabs>button:focus-visible {
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: -2px;
  }
  formsey-icon .tabs svg {
    width: 1.25em;
    height: 1.25em;
  }
  formsey-icon .icons {
    position: relative;
    height: 280px;
    overflow: hidden auto;
    overscroll-behavior: contain;
    outline: none;
  }
  formsey-icon .icons>.all {
    position: relative;
  }
  formsey-icon .icons .row {
    position: absolute;
    box-sizing: border-box;
    width: 100%;
    height: 40px;
    padding: 0 var(--formsey-space-narrow, 8px);
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
  formsey-icon .icons .title {
    display: flex;
    align-items: center;
    font-size: smaller;
    opacity: 0.8;
  }
  formsey-icon .icons [role="option"] {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 1px solid transparent;
    border-radius: var(--formsey-border-radius, 4px);
    cursor: pointer;
  }
  formsey-icon .icons [role="option"] svg {
    width: 24px;
    height: 24px;
    pointer-events: none;
  }
  formsey-icon .icons [role="option"]:hover {
    background-color: color-mix(in srgb, currentColor 12%, transparent);
  }
  formsey-icon .icons [aria-selected="true"], formsey-icon .icons [aria-selected="true"]:hover {
    color: var(--formsey-accent-contrast, #ffffff);
    background-color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-icon .popup:has(.bar input:focus) .active, formsey-icon .icons:focus .active {
    border-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  formsey-icon .message {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--formsey-space-wide, 16px);
    box-sizing: border-box;
    height: 280px;
    padding: var(--formsey-space-wide, 16px);
  }

  /* NumberUnit */
  formsey-numberunit>.lfw>.nu {
    display: flex;
  }
  formsey-numberunit>.lfw>.nu>formsey-number {
    flex-grow: 1;
  }
  formsey-numberunit>.lfw>.nu>formsey-number>.lfw>input {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
  formsey-numberunit>.lfw>.nu>formsey-toggle>.lfw>div>button:first-child {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  formsey-numberunit>.lfw>.nu>formsey-toggle {
    flex-grow: 0;
  }

  :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-icon) .trigger {
    width: 100%;
    padding: var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
    background: var(--formsey-shade, #80808040);
    font: var(--formsey-input-font, inherit);
  }
  :is(formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-icon) .trigger .text {
    font: inherit;
    flex-grow: 1;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
  }
  /* The trigger of a popup section that looks like a select */
  formsey-popup-section:has(>.lfw>formsey-button>.lfw>button.dropdown), formsey-button:has(>.lfw>button.dropdown) {
    display: block;
    min-width: 0;
  }
  formsey-button button.dropdown.dropdown {
    width: 100%;
    justify-content: flex-start;
    padding: var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
    background: var(--formsey-shade, #80808040);
  }
  formsey-button button.dropdown>.text {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    text-align: start;
    text-overflow: ellipsis;
  }
  @media (pointer: coarse) {
    formsey-button button.dropdown {
      min-height: 2.75em;
    }
  }
  formsey-button button[aria-haspopup="menu"]>.chevron {
    display: var(--formsey-menu-chevron, inline);
  }
  .chevron {
    flex-shrink: 0;
    margin-left: auto;
    width: 1em;
    height: 1em;
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
  }
  [aria-expanded="true"]>.chevron {
    transform: rotate(180deg);
  }

  /* As high as an input, or higher if the label needs several lines */
  formsey-option>button {
    padding: 2px var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
    height: auto;
    min-height: var(--formsey-input-height, 2em);
    white-space: normal;
    text-align: start;
  }
  formsey-option .label {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  formsey-option .label b {
    font-weight: bolder;
  }

  /* Expand various items */
  formsey-toggle,formsey-list,formsey-option,formsey-panel,formsey-panel>div,formsey-table,formsey-responsive-panel,formsey-split-panel,formsey-tabs,formsey-pages,formsey-grid-view,formsey-stats-view,formsey-text,formsey-sourcecode,formsey-template-text,formsey-signature,formsey-table>.lfw>section,formsey-form-field,formsey-form-field-designer,formsey-form-field-designer>.lfw>section,formsey-form-field>.lfw>section, formsey-optional-section>section, formsey-selectable-section>section, formsey-repeating-section>section {
    display: flex;
    position:relative;
    flex-direction: column;
    flex-grow: 1;
    overflow: hidden;
  }

  formsey-string {
    flex-grow: 1;
  }

  /* Tabs panel */
  formsey-tabs>.container {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    overflow: hidden;
  }
  formsey-tabs>.container>.tabs {
    display: flex;
    flex-wrap: wrap;
    position: relative;
  }
  formsey-tabs>.container>.tabs>.tab {
    border-color: transparent;
  }
  formsey-tabs .top  .tab {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    border-bottom: none;
  }
  formsey-tabs .bottom .tab {
    border-radius: 0;
    border-top: none;
  }
  formsey-tabs .tab.expand {
    flex-grow: 1;
    justify-content: center;
    text-align: center;
  }
  formsey-tabs .tab.selected::before {
    opacity: 0;
  }
  formsey-tabs .tab::after {
    content:"";
    position: absolute;
    bottom: 0;
    left: 0;
    right:0;
    height: 2px;
    background-color: var(--formsey-accent-color, #1d4ed8);
    transform: scaleX(0);
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
  }
  formsey-tabs .tab.selected::after {
    transform: none;
  }
  formsey-tabs>.container>.content {
      flex-grow: 1;
      display: flex;
  }

  /* Responsive panel. Its bars are a tint of the accent color that lets the background of the form through, the open tab belongs to its panel */
  formsey-responsive-panel>formsey-split-panel>fs-splitter>div>formsey-panel>div>header, formsey-responsive-panel>formsey-tabs>.container>.tabs>.tab {
    background: color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 12%, transparent);
  }
  formsey-responsive-panel>formsey-tabs>.container>.tabs>.tab:not(.selected) {
    color: color-mix(in srgb, var(--formsey-color, currentColor) 75%, transparent);
  }
  formsey-responsive-panel>formsey-tabs>.container>.tabs>.tab.selected {
    background: transparent;
  }
  formsey-responsive-panel>formsey-split-panel>fs-splitter>div>formsey-panel>div>header>fs-icon, formsey-responsive-panel>formsey-tabs>.container>.tabs>.tab.selected>fs-icon {
    color: var(--formsey-accent-color, #1d4ed8);
  }
  @media (hover: hover) {
    formsey-responsive-panel>formsey-tabs>.container>.tabs>.tab:not(.selected):hover {
      background: color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 20%, transparent);
    }
  }

  formsey-tabs .terr {
    color: var(--formsey-error-text-color, #b91c1c);
    font-size: smaller;
  }

  /* Pages */
  formsey-pages>.container {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    overflow: hidden;
    gap: var(--formsey-space-wide, 16px);
  }
  formsey-pages>.container>.page {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    outline: none;
  }
  formsey-pages>.container>.page>.fields {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
  }
  formsey-pages>.container>.actions {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-pages>.container>.actions.cancelLast {
    grid-template-columns: 1fr auto;
  }
  formsey-pages>.container>.actions>.start {
    grid-column: 1;
    justify-self: start;
  }
  formsey-pages>.container>.actions>.end {
    grid-column: 3;
    justify-self: end;
    display: flex;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-pages>.container>.actions.cancelLast>.end {
    grid-column: 2;
  }
  /* The pages are scrolled, title and buttons stay in place */
  formsey-pages>.container.fixed {
    flex-grow: 0;
    box-sizing: border-box;
  }
  formsey-pages>.container.fixed>.page {
    min-height: 0;
    overflow-y: auto;
  }
  formsey-pages>.container.fixed>:not(.page), formsey-pages>.container.fixed>.page>* {
    flex-shrink: 0;
  }
  /* With a title bar */
  formsey-pages>.container.framed {
    gap: 0;
  }
  formsey-pages>.container>header {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    padding: var(--formsey-dialog-title-padding, var(--formsey-space-wide, 16px));
    color: var(--formsey-dialog-title-color, var(--formsey-accent-contrast, #ffffff));
    background: var(--formsey-dialog-title-background, var(--formsey-accent-color, #1d4ed8));
    font-size: larger;
  }
  formsey-pages>.container>header>fs-icon {
    fill: currentColor;
  }
  formsey-pages>.container.framed>:is(.page, .actions, .steps) {
    padding: var(--formsey-space-wide, 16px);
  }
  formsey-pages>.container.framed>.actions {
    border-top: 1px solid var(--formsey-border, #80808099);
  }
  formsey-pages>.container .steps {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--formsey-space-narrow, 8px);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  formsey-pages>.container .steps .hint, :is(formsey-button, formsey-link) .hint {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  formsey-pages>.container .steps>li {
    --formsey-step: var(--formsey-border, #80808099);
    position: relative;
  }
  formsey-pages>.container .steps>li:is(.current, .passed) {
    --formsey-step: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-pages>.container .steps>li.invalid {
    --formsey-step: var(--formsey-error-text-color, #b91c1c);
  }
  formsey-pages>.container .steps.dots {
    grid-column: 2;
  }
  formsey-pages>.container .steps.dots>li {
    width: 0.5em;
    height: 0.5em;
    border-radius: 0.25em;
    background-color: var(--formsey-step);
    transition: width 0.2s cubic-bezier(0.2, 0, 0, 1), background-color 0.2s ease-out;
  }
  formsey-pages>.container .steps.dots>li.current {
    width: 1.5em;
  }
  formsey-pages>.container .steps.labels {
    justify-content: flex-start;
    column-gap: var(--formsey-space-wide, 16px);
  }
  formsey-pages>.container .steps.labels>li {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-pages>.container .steps.labels>li.current {
    font-weight: bold;
  }
  formsey-pages>.container .steps.labels .number {
    box-sizing: border-box;
    min-width: 1.75em;
    height: 1.75em;
    line-height: calc(1.75em - 2px);
    border: 1px solid var(--formsey-step);
    border-radius: 0.875em;
    text-align: center;
    transition: background-color 0.2s ease-out, border-color 0.2s ease-out;
  }
  formsey-pages>.container .steps.labels>li.current .number {
    color: var(--formsey-accent-contrast, #ffffff);
    background-color: var(--formsey-step);
  }

  /* Stats View */
  formsey-stats-view .statistics {
    display: flex;
    flex-wrap: wrap;
    overflow-y: auto;
  }

  formsey-stats-view .statistics formsey-stats {
    flex-grow: 1;
  }

  /* Split Panel */
  formsey-split-panel>fs-splitter>div {
    flex-grow: 1;
  }
  /* The fields do not touch the line between the panels */
  fs-splitter:not([direction="vertical"])>:has(>.fsh) {
    padding-inline: 0 var(--formsey-space-narrow, 8px);
  }
  fs-splitter:not([direction="vertical"])>.second:has(>.fsh) {
    padding-inline: var(--formsey-space-narrow, 8px) 0;
  }
  fs-splitter[direction="vertical"]>:has(>.fsh) {
    padding-block: 0 var(--formsey-space-narrow, 8px);
  }
  fs-splitter[direction="vertical"]>.second:has(>.fsh) {
    padding-block: var(--formsey-space-narrow, 8px) 0;
  }
  /* The line between the panels looks like the one between resizable columns, see .fdv. One pixel of it is in each panel */
  .fsh {
    position: absolute;
    inset: 0 0 0 auto;
    z-index: 8;
    width: 5px;
    cursor: col-resize;
  }
  .second>.fsh {
    inset: 0 auto 0 0;
  }
  fs-splitter[direction="vertical"]>div>.fsh {
    inset: auto 0 0;
    width: auto;
    height: 5px;
    cursor: row-resize;
  }
  fs-splitter[direction="vertical"]>.second>.fsh {
    inset: 0 0 auto;
  }
  .fsh::before {
    content: "";
    position: absolute;
    inset: 0 0 0 auto;
    width: 1px;
    background: var(--formsey-border, #80808099);
    opacity: 0.4;
    transition: opacity 0.15s ease-out, background-color 0.15s ease-out;
  }
  .second>.fsh::before {
    inset: 0 auto 0 0;
  }
  fs-splitter[direction="vertical"]>div>.fsh::before {
    inset: auto 0 0;
    width: auto;
    height: 1px;
  }
  fs-splitter[direction="vertical"]>.second>.fsh::before {
    inset: 0 0 auto;
  }
  fs-splitter:has(>div>.fsh:active)>div>.fsh::before {
    background: var(--formsey-accent-color, #1d4ed8);
    opacity: 0.7;
  }
  @media (hover: hover) {
    fs-splitter:has(>div>.fsh:hover)>div>.fsh::before {
      background: var(--formsey-accent-color, #1d4ed8);
      opacity: 0.7;
    }
  }

  /* Date and time fields: the picker belongs to the browser, it only knows light and dark */
  .light .input:is([type="date"], [type="time"], [type="datetime-local"], [type="month"], [type="week"]) {
    color-scheme: light;
  }
  .dark .input:is([type="date"], [type="time"], [type="datetime-local"], [type="month"], [type="week"]) {
    color-scheme: dark;
  }
  .input::-webkit-calendar-picker-indicator {
    box-sizing: border-box;
    width: 1.2em;
    height: 1.2em;
    padding: 0;
    cursor: pointer;
    opacity: 0.7;
    color: inherit;
    background: currentColor;
    -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Crect x='2' y='3' width='12' height='11' rx='1.5'/%3E%3Cpath d='M2 6.5h12M5 1.5v3M11 1.5v3'/%3E%3C/svg%3E") center / contain no-repeat;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Crect x='2' y='3' width='12' height='11' rx='1.5'/%3E%3Cpath d='M2 6.5h12M5 1.5v3M11 1.5v3'/%3E%3C/svg%3E") center / contain no-repeat;
  }
  .input[type="time"]::-webkit-calendar-picker-indicator {
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3Cpath d='M8 4.5V8l2.5 1.5'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3Cpath d='M8 4.5V8l2.5 1.5'/%3E%3C/svg%3E");
  }
  .input:focus-within::-webkit-calendar-picker-indicator {
    color: var(--formsey-accent-color, #1d4ed8);
    opacity: 1;
  }
  .input:enabled::-webkit-calendar-picker-indicator:hover {
    opacity: 1;
    transform: scale(1.12);
  }
  /* Chrome does not match :focus here */
  .input::-webkit-datetime-edit-year-field:focus-within, .input::-webkit-datetime-edit-month-field:focus-within, .input::-webkit-datetime-edit-week-field:focus-within, .input::-webkit-datetime-edit-day-field:focus-within, .input::-webkit-datetime-edit-hour-field:focus-within, .input::-webkit-datetime-edit-minute-field:focus-within, .input::-webkit-datetime-edit-second-field:focus-within, .input::-webkit-datetime-edit-millisecond-field:focus-within, .input::-webkit-datetime-edit-ampm-field:focus-within {
    color: var(--formsey-accent-contrast, #ffffff);
    background-color: var(--formsey-accent-color, #1d4ed8);
    border-radius: 2px;
    outline: none;
  }

  /* Parts of native controls are not reached by the rule for reduced motion below */
  @media (prefers-reduced-motion: no-preference) {
    .input::-webkit-calendar-picker-indicator {
      transition: opacity 0.15s ease-out, background-color 0.15s ease-out, transform 0.15s ease-out;
    }
    input[type="range"]::-webkit-slider-thumb {
      transition: box-shadow 0.15s ease-out;
    }
    input[type="range"]::-moz-range-thumb {
      transition: box-shadow 0.15s ease-out;
    }
  }

  /* Color field */
  .cf {
    position: relative;
    width: 100%;
  }

  .cf input[type="text"] {
    text-transform: uppercase;
  }

  .cfp {
    position: absolute;
    top: 0;
    bottom: 0;
    right: 0;
    margin: auto calc(.4em - 1px);
    width: 1.2em;
    height: 1.2em;
    border-radius: 50%;
    border: 1px solid transparent;
    transition: background-color 0.2s ease-out, border-color 0.15s ease-out, transform 0.15s ease-out;
  }

  .cf:has(input[type="color"]:hover:enabled) .cfp {
    transform: scale(1.12);
  }

  .cf:focus-within .cfps {
    border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }

  /* A bit larger than the dot, with the same center */
  .cfp>input[type="color"] {
    top: -0.3em;
    right: -0.3em;
  }

  .cf input[type="color"]:disabled {
    pointer-events: none;
  }

  .cf svg {
    display: block;
    width: 1.2em;
    height: 1.2em;
    fill: currentColor;
   }

  /* Labeled field */
  .lfw {
    box-sizing: border-box;
    transition: color 0.2s ease-out, background-color 0.2s ease-out;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    max-width: 100%;
    overflow: hidden;
  }

  .lfl {
    display: flex;
    flex-direction: row;
    position: relative;
    font: var(--formsey-label-font, inherit);
    color: var(--formsey-label-color, inherit);
    padding: var(--formsey-label-padding, var(--formsey-space-narrow, 8px));
    transition: color 0.15s ease-out, opacity 0.15s ease-out;
    opacity: var(--formsey-label-opacity, 0.8);
    order: -2;
  }
  /* The marker follows the last word of a long label */
  .lfl:has(>.lfr) {
    display: block;
  }

  .lfw.lfi.lfi>.lfl {
    color: var(--formsey-error-text-color, #b91c1c);
    opacity: 1;
  }

  .lfw:focus-within>.lfl {
    color: var(--formsey-label-color-focus, var(--formsey-accent-color, #1d4ed8));
    opacity: 1;
  }

  .lfr {
    font: var(--formsey-required-font, inherit);
    color: var(--formsey-required-color, inherit);
    margin: 0 var(--formsey-space-narrow, 8px);
    padding: 0;
    max-height: 1em;
  }
  .lfr::before {
    content: var(--formsey-required-marker, "\\25CF");
  }

  .lfet, .lfht {
    font: inherit;
    font-size: smaller;
  }

  /* Within the smaller text, so that the font can have a size of its own */
  .lfet>div, .lfht>div {
    font: var(--formsey-help-font, inherit);
  }

  @keyframes fs-appear {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @keyframes fs-fade {
    from {
      opacity: 0;
    }
  }

  .lfet>div, formsey-upload .files {
    animation: fs-appear 0.2s ease-out;
  }

  /* The message of an error is a pill below the control. It lies on top of what comes next and takes no room.
     With --formsey-error-layout: line it is a text in a line of its own. The value is the name of these keyframes, which
     is how a variable can choose between two sets of styles in every browser. Any value of --fs-error-line makes the
     declarations of the pill invalid: they have no effect then */
  @keyframes line {
    from, to {
      --fs-error-line: on;
      --fs-error-overflow: hidden;
      --fs-error-color: var(--formsey-error-text-color, #b91c1c);
      --fs-error-padding: var(--formsey-space-narrow, 8px);
      --fs-error-font: initial;
    }
  }
  /* The default. Keyframes of the page with this name must not be used */
  @keyframes pill {
  }
  .lfet {
    --fs-error-line: initial;
    --fs-error-color: initial;
    --fs-error-padding: 0;
    --fs-error-font: var(--formsey-error-pill-font);
    --fs-error-gap: 3px;
    --fs-error-inset: .2em .75em;
    position: var(--fs-error-line, relative);
    z-index: var(--fs-error-line, calc(10 + var(--fs-error-rank, 0)));
    height: var(--fs-error-line, 0);
    max-height: var(--fs-error-line, 0);
    padding: var(--fs-error-padding);
    color: var(--fs-error-color, inherit);
    pointer-events: var(--fs-error-line, none);
  }
  .lfet:not(.line) {
    /* Important, because this is no effect: those are switched off for users who prefer reduced motion */
    animation: var(--formsey-error-layout, none) 1ms both !important;
  }
  /* What a button could not do is not the error of a field */
  .lfet.line {
    --fs-error-line: on;
    --fs-error-color: var(--formsey-error-text-color, #b91c1c);
    --fs-error-padding: var(--formsey-space-narrow, 8px);
    --fs-error-font: initial;
  }
  .lfet>div {
    /* As dark or light as the text of the form, so that it can be read on every background */
    --fs-error-contrast: 60%;
    font: var(--fs-error-font, var(--formsey-help-font, inherit));
    position: var(--fs-error-line, absolute);
    inset-inline-start: var(--fs-error-line, 0);
    top: var(--fs-error-line, var(--formsey-error-pill-gap, var(--fs-error-gap)));
    margin-top: var(--fs-error-line, var(--fs-error-offset, 0));
    box-sizing: var(--fs-error-line, border-box);
    width: var(--fs-error-line, max-content);
    /* A small field does not make it narrow. It ends where the area around the field ends */
    max-width: var(--fs-error-line, min(var(--fs-error-area, 100vw), max(var(--fs-error-field, 100%), 24em)));
    padding: var(--fs-error-line, var(--formsey-error-pill-padding, var(--fs-error-inset)));
    overflow: var(--fs-error-line, hidden);
    white-space: var(--fs-error-line, normal);
    overflow-wrap: var(--fs-error-line, anywhere);
    /* No single word in the last line */
    text-wrap: var(--fs-error-line, pretty);
    translate: var(--fs-error-line, var(--fs-error-shift, 0));
    /* The property color keeps the one of the form for what is below the text */
    -webkit-text-fill-color: var(--fs-error-line, var(--formsey-error-pill-color, color-mix(in srgb, var(--formsey-color, currentColor) var(--fs-error-contrast), var(--formsey-error-text-color, #b91c1c))));
    background: var(--fs-error-line, var(--formsey-error-pill-background, linear-gradient(color-mix(in srgb, var(--formsey-error-text-color, #b91c1c) 12%, transparent) 0 100%), var(--formsey-background, transparent)));
    isolation: var(--fs-error-line, isolate);
    border: var(--fs-error-line, var(--formsey-error-pill-border, 1px solid color-mix(in srgb, var(--formsey-error-text-color, #b91c1c) 45%, transparent)));
    border-radius: var(--fs-error-line, var(--formsey-error-pill-radius, 1em));
    box-shadow: var(--fs-error-line, var(--formsey-error-pill-shadow, 0 1px 2px rgba(0, 0, 0, .1), 0 2px 8px rgba(0, 0, 0, .14)));
    transition: var(--fs-error-line, opacity .15s ease-out);
  }
  .dark .lfet>div {
    --fs-error-contrast: 75%;
  }
  /* The form may have no background or a translucent one, but nothing must shine through a message. So there is a solid
     layer below its background: white if the text of the form is dark, almost black if it is light */
  .lfet>div::before, .lfet>div::after {
    content: var(--fs-error-line, "");
    position: absolute;
    inset: 0;
    z-index: -1;
    background: inherit;
  }
  .lfet>div::before {
    background: currentColor;
    filter: grayscale(1) contrast(99) brightness(.88) invert(1);
  }
  @media (forced-colors: active) {
    .lfet>div {
      -webkit-text-fill-color: currentColor;
      background: var(--fs-error-line, Canvas);
    }
    .lfet>div::before, .lfet>div::after {
      display: none;
    }
  }
  /* The one of the field the user is in lies on the others */
  .lfw:is(:hover, :focus-within)>.lfet {
    z-index: var(--fs-error-line, 10000);
  }
  /* There is another message beside it */
  .lfw:not(:focus-within)>.lfet.tight:not(.wide)>div, .lfet.up>div {
    max-width: var(--fs-error-line, var(--fs-error-room));
    translate: none;
  }
  /* No room below: above the control, beside the label */
  .lfet.up {
    order: var(--fs-error-line, -1);
  }
  .lfet.up>div {
    inset-block: var(--fs-error-line, auto var(--formsey-error-pill-gap, var(--fs-error-gap)));
    inset-inline: var(--fs-error-line, auto 0);
  }
  .lfet.up~.lfht {
    order: calc(var(--formsey-help-text-order, 0) * 2);
  }
  /* No room at all */
  .lfet.room {
    height: var(--fs-error-line, auto);
    max-height: none;
    /* The text does not make columns wider */
    contain: var(--fs-error-line, inline-size);
  }
  .lfet.room>div {
    position: var(--fs-error-line, relative);
    inset: var(--fs-error-line, auto);
    max-width: var(--fs-error-line, 100%);
    margin: var(--fs-error-line, var(--formsey-error-pill-gap, var(--fs-error-gap)) 0);
    translate: none;
    box-shadow: none;
  }
  /* The user is in the field below */
  .lfet.away>div {
    opacity: var(--fs-error-line, 0);
  }
  /* The message of a cell is not visible until the mouse is over it or the user is in it. Then it is a popover, which
     ErrorTip.ts puts below the cell. It is always there for screen readers */
  .lfet.tip>div {
    display: block;
    height: auto;
    color: inherit;
    opacity: 0;
    animation: none;
    translate: none;
  }
  .lfet.tip>div:not([popover]) {
    inset: auto auto 0 0;
    width: 1px;
    height: 1px;
    padding: 0;
    border: 0;
    clip-path: inset(50%);
  }
  .lfet.tip>div[popover] {
    position: fixed;
    inset: var(--fs-error-top, 0) auto auto var(--fs-error-left, 0);
    margin: var(--formsey-error-pill-gap, var(--fs-error-gap)) 0;
  }
  .lfet.tip.open>div {
    opacity: 1;
    /* A mouse on its way across the table does not make all of them flash */
    transition-delay: .1s;
  }
  /* Everything around a field cuts off what is outside of it. Here a pill can lie across the edges. In areas that
     are scrolled that is only possible as long as there is nothing to scroll (see ErrorPlacement.ts) */
  :where(fs-theme, .themed, form, .ffg, .fff, .lfw, .lfw>section, formsey-form-field, formsey-list, formsey-toggle, formsey-table, formsey-text, formsey-sourcecode, formsey-template-text, formsey-signature, formsey-panel, formsey-panel>div, formsey-responsive-panel, formsey-split-panel, formsey-split-panel>fs-splitter, formsey-tabs, formsey-tabs>.container, formsey-pages, formsey-pages>.container, formsey-optional-section>section, formsey-selectable-section>section, formsey-repeating-section>section):has(.lfet:not(.line, .tip)),
  :is(formsey-panel>div>.panel, formsey-split-panel>fs-splitter>div, .dialog>.form, formsey-pages>.container>.page)[data-open]:has(.lfet:not(.line, .tip)) {
    --fs-error-line: initial;
    --fs-error-overflow: visible;
    overflow: var(--fs-error-overflow);
    min-width: var(--fs-error-line, 0);
    min-height: var(--fs-error-line, 0);
    animation: var(--formsey-error-layout, none) 1ms both !important;
  }
  .ffg:has(.lfet:not(.line, .tip)) {
    --fs-error-overflow: clip visible;
  }
  .lfw:has(>.lfet:not(.line, .tip))>:is(.lfl, .lfht, .choices), formsey-toggle>.lfw:has(>.lfet:not(.line, .tip))>div:not(.lfet) {
    overflow-x: var(--fs-error-line, clip);
  }
  /* The button of a dialog or popup has the path of its section and so the same error, which is shown once */
  :is(formsey-dialog-section, formsey-popup-section)>.lfw:has(>*>.lfw>.lfet:not(.line))>.lfet {
    display: none;
  }
  /* The mark of a tab does not make it wider */
  formsey-tabs>.container>.tabs>.tab>.terr {
    position: var(--fs-error-line, absolute);
    top: var(--fs-error-line, 0);
    inset-inline-end: var(--fs-error-line, .3em);
  }
  /* The corners are not cut off by the element around them anymore */
  :is(.ffg, section):has(.lfet:not(.line, .tip))>.fbg {
    border-radius: var(--fs-error-line, inherit);
  }
  formsey-panel>div:has(.lfet:not(.line, .tip))>header {
    border-start-start-radius: var(--fs-error-line, inherit);
    border-start-end-radius: var(--fs-error-line, inherit);
  }
  /* The order of everything in the form is not mixed up with the one of the page */
  .themed:has(.lfet:not(.line, .tip)) {
    isolation: var(--fs-error-line, isolate);
  }

  .lfi .lfr {
    color: var(--formsey-error-text-color, #b91c1c);
  }

  .lfht {
    color: var(--formsey-help-text-color, inherit);
    padding: var(--formsey-help-text-padding, var(--formsey-space-narrow, 8px));
    opacity: var(--formsey-help-text-opacity, 0.8);
    order: var(--formsey-help-text-order, 0);
    transition: opacity 0.12s ease-out;
  }

  /* Belongs to the text next to the box if there is no label */
  formsey-checkbox>.lfw:not(:has(>.lfl))>.lfht {
    order: 0;
  }
  .lfw:focus-within .lfht {
    opacity: 1;
  }

  /* Formatted help texts */
  .lfht>div *, formsey-title .lfht * {
    font: inherit;
  }
  .lfht :is(b, strong, h1, h2, h3, h4) {
    font-weight: bold;
  }
  .lfht :is(i, em) {
    font-style: italic;
  }
  .lfht :is(small, sub, sup) {
    font-size: smaller;
  }
  .lfht :is(code, pre) {
    font-family: monospace;
  }
  .lfht a {
    color: inherit;
  }
  .lfht a:hover {
    color: var(--formsey-accent-color, #1d4ed8);
  }
  .lfht :is(p, ul, ol, pre, h1, h2, h3, h4) {
    margin: 0 0 .5em;
  }
  .lfht :is(p, ul, ol, pre, h1, h2, h3, h4):last-child {
    margin-bottom: 0;
  }

  /* Title field */
  formsey-title .lfl, formsey-title .lfht {
    opacity: 1;
    font-size: 1.25em;
    line-height: 1.25em;
  }
  formsey-title .lfht {
    font: var(--formsey-help-font, inherit);
    font-size: 1.1em;
    line-height: 1.25em;
  }

  /* Image field */
  .if {
    width: 100%;
  }
  .if>img {
    max-width: 100%;
    height: auto;
    object-fit: cover;
  }

  /* Images field */
  .ifi {
    column-gap: 0px;
    line-height: 0;
  }


  .ic {
    display: flow-root;
    break-inside: avoid;
    width: 100%;
    position: relative;
  }
  .ic img {
    width: 100%;
    max-width: 100%;
    max-height: 100%;
    height: auto;
    opacity: .9;
    transition: opacity 0.2s ease-out, transform .2s;
    transform-origin: 50% 50%;
  }
  .ic img:hover {
    opacity: .95;
  }
  .ic :checked+label>img {
    opacity: 1;
  }
  .ic label {
    display: flex;
    flex-direction: column;
    position: relative;
    cursor: pointer;
    user-select: none;
    transition: transform .2s;
    line-height: 1.15;
    margin-bottom: .5em;
  }
  .ic label::after {
    content: ' ';
    color: var(--formsey-text-color, #ffffff);
    background: var(--formsey-surface, #80808018);
    border-radius: 50%;
    position: absolute;
    right: .25em;
    top: .25em;
    width: 1em;
    height: 1em;
    text-align: center;
    line-height: 1em;
    transform-origin: 50% 50%;
    display:none;
    box-shadow: var(--formsey-box-shadow, none);
  }
  .ic :checked+label>img {
    box-shadow: 0px 0px 3px 0 var(--formsey-text-color);
  }
  .ic :focus+label {
    transform: scale(.95);
  }
  .ic :checked+label {
    transform: scale(.9);
  }
  .ic :focus+label>img {
    opacity: .9;
  }
  .ic :checked+label::after {
    display:block;
  }

  /* List field */
  formsey-list .options {
    overflow-y: auto;
    overflow-x: hidden;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
  }
  formsey-list formsey-option {
    flex-shrink: 0;
  }
  formsey-list .all {
    padding: 0 0 var(--formsey-space-narrow, 8px) calc(var(--formsey-space-narrow, 8px) + 1px);
  }
  .og {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }
  .oh {
    padding: var(--formsey-space-narrow, 8px);
    font-size: smaller;
    font-weight: bold;
  }
  formsey-list formsey-option>button {
    border-color: transparent;
  }
  formsey-list formsey-option>button:focus {
    border-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  formsey-list .empty {
    padding: var(--formsey-space-narrow, 8px);
    opacity: 0.8;
  }
  formsey-list formsey-option:not(:first-child)>button {
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }
  formsey-list formsey-option:not(:last-child)>button {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  /* Table: the rows share the columns of the grid */
  formsey-table {
    min-width: 0;
  }
  formsey-table>.lfw>section>.results {
    position: relative;
    margin-inline: calc(-1 * var(--formsey-table-bleed, 0px));
    box-sizing: border-box;
    border: var(--formsey-table-border, 1px solid var(--formsey-border, #80808099));
    border-radius: var(--formsey-border-radius, 4px);
    overflow: auto;
  }
  /* The color of a selected row is seen, so it ends where the other fields end */
  formsey-table>.lfw>section>.results.choosing {
    margin-inline: 0;
  }
  formsey-table>.lfw>section>.results.shrink {
    align-self: flex-start;
    max-width: 100%;
  }
  formsey-table>.lfw.lfi>section>.results {
    border-color: var(--formsey-error-text-color, #b91c1c);
  }
  /* The table may have no border. The outline lies on it if there is one, so that nothing moves */
  formsey-table>.lfw.lfi>section>.results:not(:focus-visible) {
    outline: 1px solid var(--formsey-error-text-color, #b91c1c);
    outline-offset: -1px;
  }
  formsey-table .rows {
    display: grid;
    transition: opacity 0.15s ease-out;
  }
  formsey-table .busy>.rows {
    opacity: 0.5;
  }
  formsey-table .busy>.rows>.row {
    pointer-events: none;
  }
  formsey-table :is(.head, .line, .row, .rows>.group, .fixed) {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: var(--fs-row-align, center);
  }
  /* Covers what is scrolled below it */
  formsey-table .fixed {
    position: sticky;
    left: 0;
    z-index: 1;
    align-self: stretch;
    background: inherit;
    border-right: 1px solid var(--formsey-shade, #80808040);
  }
  formsey-table .cell {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    min-width: 0;
    padding: var(--formsey-table-cell-padding, var(--formsey-input-padding, var(--formsey-space-narrow, 8px)));
  }
  formsey-table .editing .row .cell {
    padding-block: calc(var(--formsey-table-row-gap, .5em) / 2);
  }
  /* On a narrow screen the table is scrolled: inputs have to show what is entered */
  formsey-table .editing .row .cell.auto:has(.input, .trigger) {
    min-width: 5em;
  }
  formsey-table .editing .row .cell.auto:has(>:is(formsey-string, formsey-text, formsey-select, formsey-currency, formsey-timezone, formsey-locale, formsey-combobox) :is(.input, .trigger)) {
    min-width: 8em;
  }
  formsey-table .cell.center {
    justify-content: center;
    text-align: center;
  }
  formsey-table .cell.right {
    justify-content: flex-end;
    text-align: right;
  }
  formsey-table .editing .row .cell:not(.center, .right, .left, .actions, .move)>* {
    flex-grow: 1;
  }
  formsey-table .cell>.fs-check {
    flex-grow: 0 !important;
  }
  formsey-table .cell formsey-label .l, formsey-table .texts .l {
    padding: 0;
  }

  /* The header stays visible while the table is scrolled */
  formsey-table .head {
    position: sticky;
    top: 0;
    z-index: 2;
    border-bottom: var(--formsey-table-line, 1px solid var(--formsey-border, #80808099));
    border-bottom-color: transparent;
  }
  /* Opaque, because the rows are scrolled below it. The background of the header may be translucent and lies above this one */
  formsey-table .head, formsey-table .head .fixed {
    background: var(--formsey-background, Canvas);
  }
  /* Above the search fields of the columns that are scrolled below it */
  formsey-table .head .fixed {
    z-index: 5;
    border-right-color: transparent;
  }
  /* As large as the header with its border, which it draws */
  formsey-table .head::before, formsey-table .head .fixed::before {
    content: "";
    position: absolute;
    z-index: -1;
    top: 0;
    left: 0;
    box-sizing: content-box;
    width: 100%;
    height: 100%;
    background: var(--formsey-table-header-background, linear-gradient(color-mix(in srgb, currentColor 5%, transparent), color-mix(in srgb, currentColor 5%, transparent)));
  }
  formsey-table .head::before {
    border-bottom: var(--formsey-table-line, 1px solid var(--formsey-border, #80808099));
  }
  formsey-table .head .fixed::before {
    border-right: 1px solid var(--formsey-shade, #80808040);
  }
  formsey-table .head .line {
    min-height: 2.5em;
    align-items: center;
    font-size: .925em;
    font-weight: 600;
  }
  /* Only the texts: relative sizes must not multiply, and the boxes and icons keep their size */
  formsey-table .head :is(.cell, .fs-sort)>span, formsey-table .head .filters .input {
    font: var(--formsey-table-header-font, var(--formsey-font, inherit));
  }
  @media (pointer: coarse) {
    formsey-table .head :is(.cell, .fs-sort)>span, formsey-table .head .filters .input {
      font: var(--formsey-table-header-font, var(--formsey-font-coarse, inherit));
    }
    /* Phones enlarge the page if the text of an input is smaller */
    formsey-table .head .filters .input {
      font-size: max(16px, 1em);
    }
  }
  formsey-table .head .cell {
    position: relative;
    align-self: stretch;
  }
  /* A name never lies on the magnifiers beside it */
  formsey-table .head :is(.cell, .fs-sort)>span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* Such a table is scrolled if there is not enough room, so columns without a width of their own are as wide as the longest word */
  formsey-table .editing .head .cell.auto, formsey-table .editing .head .cell.auto>:is(.fs-sort, span), formsey-table .editing .head .cell.auto>.fs-sort>span {
    min-width: min-content;
  }
  /* The room for the magnifier, so that the name of the column stays in line with the cells below it. In pixels, because
     the font of the header may have another size. At the right there is nothing to move */
  formsey-table .cell.searchable:not(.above, .row .right) {
    margin-inline-start: 22px;
  }
  /* The search field lies on the name of its column and starts where the name does */
  formsey-table .filters {
    position: absolute;
    z-index: 1;
    inset-block: 0;
    inset-inline: calc(var(--fs-search-start, 0px) - var(--fs-search-shift, 0px)) var(--fs-search-shift, 0px);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: min(10em, var(--fs-search-room, 10em));
    max-width: var(--fs-search-room, none);
    padding: inherit;
    padding-block: 0;
    background: linear-gradient(var(--fs-search-line), var(--fs-search-line)) 0 100% / 100% 2px no-repeat content-box, var(--formsey-background, Canvas);
    --fs-search-line: var(--formsey-accent-color, #1d4ed8);
    animation: formsey-search-open 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  /* The one the user is in lies on the others */
  formsey-table .filters:focus-within {
    z-index: 3;
  }
  /* Behind the magnifier */
  formsey-table .filters::before {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-end: 100%;
    width: max(var(--fs-search-start, 0px), 22px);
    background: var(--formsey-background, Canvas);
  }
  formsey-table .cell.above {
    --fs-search-start: calc(1.5em + var(--formsey-space-narrow, 8px));
  }
  formsey-table .filters>formsey-search {
    flex: 1 1 0;
    min-width: 0;
  }
  formsey-table .head .filters .input {
    height: 1.75em;
    padding: 0;
    text-align: inherit;
    text-overflow: ellipsis;
    background: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  formsey-table .filters .input::-webkit-search-cancel-button {
    display: none;
  }
  /* The name cannot be reached below the field */
  formsey-table .cell:has(>.filters)>:is(.fs-sort, span) {
    visibility: hidden;
    transition: visibility 0s 0.22s;
  }
  @keyframes formsey-search-open {
    from {
      clip-path: inset(0 100% 0 -4em);
    }
    to {
      clip-path: inset(0 0 0 -4em);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    formsey-table .filters:dir(rtl) {
      animation-name: formsey-search-open-rtl;
    }
  }
  @keyframes formsey-search-open-rtl {
    from {
      clip-path: inset(0 -4em 0 100%);
    }
    to {
      clip-path: inset(0 -4em 0 0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    formsey-table .filters {
      animation: none;
    }
    formsey-table .cell:has(>.filters)>:is(.fs-sort, span) {
      transition: none;
    }
  }
  @media (forced-colors: active) {
    formsey-table .filters {
      --fs-search-line: Highlight;
    }
  }
  formsey-table :is(.fs-sort, .fs-search, .fs-close, .fs-check) {
    display: flex;
    align-items: center;
    height: auto;
    width: auto;
    min-width: 0;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: inherit;
    background: none;
    border: none;
    border-radius: var(--formsey-border-radius, 4px);
    cursor: pointer;
  }
  formsey-table :is(.fs-sort, .fs-search, .fs-close, .fs-check)::before {
    display: none;
  }
  formsey-table :is(.fs-sort, .fs-search, .fs-close, .fs-check):focus-visible {
    outline: 2px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: 2px;
  }
  /* The border of other buttons with the focus would move the columns */
  formsey-table :is(.fs-sort, .fs-search, .fs-close, .fs-check):focus:not([disabled]) {
    border: none;
  }
  formsey-table .fs-check:disabled {
    opacity: 0.5;
    cursor: default;
  }
  /* The arrow has a place of its own, so that nothing moves when it appears */
  formsey-table .fs-sort {
    justify-content: flex-start;
    gap: .35em;
    overflow: hidden;
    transition: color 0.12s ease-out;
  }
  formsey-table .right>.fs-sort {
    flex-direction: row-reverse;
  }
  formsey-table .fs-sort fs-icon {
    font-size: 1em;
    opacity: 0;
    transition: opacity 0.12s ease-out;
  }
  /* As long as it is not visible the name may have its place */
  formsey-table .fs-sort:not(.active) fs-icon {
    flex-shrink: 100000;
    min-width: 0;
  }
  formsey-table .fs-sort:is(:hover, :focus-visible) fs-icon {
    opacity: 0.5;
  }
  formsey-table :is(.fs-sort, .fs-search).active {
    color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-table .fs-sort.active fs-icon {
    opacity: 1;
  }
  formsey-table :is(.fs-search, .fs-close) {
    flex: none;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    opacity: 0.7;
    transition: background-color 0.12s ease-out, opacity 0.12s ease-out;
  }
  formsey-table :is(.fs-search, .fs-close) fs-icon {
    width: 16px;
    height: 16px;
  }
  @media (hover: hover) {
    formsey-table :is(.fs-search, .fs-close):hover {
      opacity: 1;
      background-color: color-mix(in srgb, currentColor 12%, transparent);
    }
  }
  /* In front of the place where the name starts. It does not make the header higher */
  formsey-table .fs-search {
    inset-inline-end: var(--fs-search-shift, 0px);
    margin-block: -4px;
    margin-inline: -26px calc(2px - var(--formsey-space-narrow, 8px));
  }
  formsey-table .above>.fs-search {
    margin-inline: calc(.75em - 12px);
  }
  formsey-table .fs-search.active {
    z-index: 2;
    opacity: 1;
  }
  formsey-table .cell:focus-within>.fs-search.active {
    z-index: 4;
  }
  /* If the name is not at the start the magnifier goes to the start of the field */
  formsey-table .center>.fs-search.active~:is(.fs-sort, span) {
    margin-inline: auto;
  }
  formsey-table .right>.fs-search.active~:is(.fs-sort, span) {
    margin-inline-start: auto;
  }
  /* Easier to hit with a finger */
  @media (pointer: coarse) {
    formsey-table :is(.fs-search, .fs-close)::after {
      content: "";
      position: absolute;
      inset: -8px -2px;
    }
  }

  /* Selection */
  formsey-table .fs-check {
    position: relative;
  }
  formsey-table .mark {
    box-sizing: border-box;
    flex: none;
    width: 1.25em;
    height: 1.25em;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
    color: var(--formsey-accent-contrast, #ffffff);
    background-color: var(--formsey-background, Canvas);
    transition: background-color 0.15s ease-out, border-color 0.15s ease-out;
  }
  formsey-table .fs-check:hover:not(:disabled) .mark {
    border-color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-table .mark.checked {
    border-color: var(--formsey-accent-color, #1d4ed8);
    background-color: var(--formsey-accent-color, #1d4ed8);
  }
  formsey-table .mark fs-icon {
    font-size: 1em;
  }
  formsey-table .mark .mixed {
    width: .6em;
    height: 2px;
    border-radius: 1px;
    background-color: currentColor;
  }
  /* The number of selected rows, at the corner of the box. The table cuts off what is higher than its first line,
     long numbers grow to the left, away from the name of the first column */
  formsey-table .count {
    position: absolute;
    right: -1em;
    bottom: calc(100% - .8em);
    box-sizing: border-box;
    min-width: 1.5em;
    padding: 0 .4em;
    font-size: .65em;
    line-height: 1.5em;
    text-align: center;
    border-radius: 1em;
    color: var(--formsey-accent-color, #1d4ed8);
    background-color: var(--formsey-background, Canvas);
    box-shadow: 0 0 0 1px var(--formsey-accent-color, #1d4ed8);
  }
  formsey-table .rows>.group>div {
    grid-column: 1 / -1;
    padding: var(--formsey-table-group-padding, var(--formsey-space-wide, 16px) var(--formsey-space-narrow, 8px) var(--formsey-space-narrow, 8px));
    color: var(--formsey-label-color, inherit);
    font-weight: var(--formsey-table-group-weight, bold);
  }
  formsey-table .row {
    min-height: var(--fs-row-height, 0);
    outline: none;
    background-color: var(--formsey-background, transparent);
    border-radius: var(--formsey-table-row-radius, 0);
    transition: background-color 0.15s ease-out;
  }
  formsey-table .row+.row {
    border-top: var(--formsey-table-line, 1px solid color-mix(in srgb, var(--formsey-border, #80808099) 40%, transparent));
  }
  formsey-table .row.selectable:not([aria-disabled]) {
    cursor: pointer;
  }
  @media (hover: hover) {
    formsey-table .row.selectable:hover:not([aria-disabled]) {
      background-color: color-mix(in srgb, currentColor 5%, var(--fs-row-background, var(--formsey-background, Canvas)));
    }
  }
  /* The color of a record. Opaque, because columns that stay visible cover the others */
  formsey-table .row.success {
    --fs-row-color: var(--formsey-success-color, #15803d);
  }
  formsey-table .row.warning {
    --fs-row-color: var(--formsey-warning-color, #b45309);
  }
  formsey-table .row.danger {
    --fs-row-color: var(--formsey-confirm-color, color-mix(in srgb, #b91c1c 75%, currentColor));
  }
  formsey-table .row:is(.success, .warning, .danger) {
    --fs-row-background: color-mix(in srgb, var(--fs-row-color) 10%, var(--formsey-background, Canvas));
    background-color: var(--fs-row-background);
    box-shadow: inset 3px 0 0 var(--fs-row-color);
  }
  formsey-table .row.muted .cell:not(.actions) {
    color: color-mix(in srgb, currentColor 75%, transparent);
  }
  formsey-table .row.muted .description {
    color: inherit;
  }
  formsey-table .row.selected.selected {
    color: var(--formsey-selected-color, inherit);
    background-color: var(--formsey-selected-background, color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 14%, var(--formsey-background, Canvas)));
    box-shadow: var(--formsey-table-selected-shadow, inset 3px 0 0 var(--fs-row-color, var(--formsey-accent-color, #1d4ed8)));
  }
  /* After a click the color of the selected row is enough */
  formsey-table .row.row:focus-visible {
    box-shadow: inset 0 0 0 2px var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  formsey-table .row[aria-disabled] {
    opacity: 0.5;
  }
  formsey-table .cell.move {
    align-self: stretch;
    padding: 0 0 0 .25em;
  }
  formsey-table .icon {
    flex: 0 0 1.5em;
    display: flex;
    justify-content: center;
  }
  formsey-table .icon img {
    display: block;
    width: 1.5em;
    height: 1.5em;
    object-fit: contain;
  }
  formsey-table .icon.colored img {
    border-radius: 50%;
    object-fit: cover;
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }
  formsey-table .texts {
    min-width: 0;
  }
  formsey-table .texts .l {
    padding: 0;
  }
  formsey-table .title {
    display: flex;
    align-items: baseline;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-table .title>.text {
    min-width: 0;
    overflow: hidden;
  }
  formsey-table .title>.text:not(.wrap, .lines) {
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  :is(formsey-table, formsey-tree) .badge {
    flex-shrink: 0;
    padding: 0 0.5em;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: 1em;
    font-size: smaller;
  }
  /* The badge in front of the description. If there is not enough room the description is in the next line */
  formsey-table .about {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--formsey-space-narrow, 8px);
  }
  formsey-table .about>.badge {
    box-sizing: border-box;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  formsey-table .description {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    font-size: smaller;
    color: color-mix(in srgb, currentColor 80%, transparent);
  }
  formsey-table .cell.actions {
    display: flex;
    justify-content: flex-end;
    --fs-rail: 1.5em;
    gap: var(--formsey-space-narrow, 8px);
  }
  /* The button to remove a row can always be reached, the other cells are scrolled below it */
  formsey-table .editing .cell.actions:has(>.fs-remove) {
    position: sticky;
    right: 0;
    z-index: 1;
    align-self: stretch;
    background: inherit;
  }
  /* It grows while the mouse is over it, and the table cuts off what is outside of it */
  formsey-table .actions>.fs-remove {
    margin-inline-end: 2px;
  }
  :is(formsey-table, formsey-tree, formsey-list, formsey-combobox) :is(.state, .failure) {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: var(--formsey-space-narrow, 8px);
    padding: var(--formsey-space-wide, 16px);
  }
  :is(formsey-table, formsey-tree) .state:empty, formsey-list .options[aria-busy]:not(:has(formsey-option)), formsey-list .options:has(~.failure):not(:has(formsey-option)) {
    display: none;
  }
  .failure {
    color: var(--formsey-error-text-color, #b91c1c);
  }
  :is(.dialog, formsey-pages>.container)>.failure {
    padding: var(--formsey-space-narrow, 8px) var(--formsey-space-wide, 16px) 0;
    white-space: pre-line;
    animation: fs-fade 0.2s ease-out;
  }
  formsey-pages>.container:not(.framed)>.failure {
    padding-inline: 0;
  }
  formsey-pages>.container.framed>.failure {
    padding-block: var(--formsey-space-narrow, 8px);
  }
  .spinner {
    flex-shrink: 0;
    box-sizing: border-box;
    width: 1.25em;
    height: 1.25em;
    border: 2px solid var(--formsey-border, #80808099);
    border-top-color: var(--formsey-accent-color, #1d4ed8);
    border-radius: 50%;
    animation: formsey-spin 0.8s linear infinite;
  }
  @keyframes formsey-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* The end is noticed before it is reached */
  formsey-table .end {
    height: 1px;
    margin-top: -1px;
  }
  formsey-table .footer {
    --fs-rail: 1.5em;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--formsey-space-narrow, 8px);
    padding: .5em 0 .25em 3px;
  }
  formsey-table .footer>.selection {
    font-size: smaller;
    color: var(--formsey-label-color, inherit);
  }
  formsey-table .footer>formsey-form-field {
    margin-left: auto;
  }

  /* Tree */
  formsey-tree {
    display: block;
    flex-grow: 1;
    min-width: 0;
  }
  formsey-tree>.lfw>.tree {
    box-sizing: border-box;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
    overflow: hidden;
  }
  formsey-tree .nodes {
    padding: var(--formsey-tree-padding, 0);
  }
  formsey-tree>.lfw>.tree.scroll {
    overflow-y: auto;
  }
  formsey-tree>.lfw.lfi>.tree {
    border-color: var(--formsey-error-text-color, #b91c1c);
  }
  formsey-tree .node {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    padding: calc(var(--formsey-space-narrow, 8px) / 2) var(--formsey-space-narrow, 8px);
    padding-left: calc(var(--formsey-level) * var(--formsey-tree-indent, 1.25em));
    border-radius: var(--formsey-tree-node-radius, 0);
    outline: none;
    user-select: none;
    transition: background-color 0.15s ease-out;
  }
  formsey-tree .node:not([aria-disabled]) {
    cursor: pointer;
  }
  @media (hover: hover) {
    formsey-tree .node:hover:not([aria-disabled]) {
      background-color: color-mix(in srgb, currentColor 5%, transparent);
    }
  }
  formsey-tree .node.selected.selected {
    color: var(--formsey-selected-color, inherit);
    background-color: var(--formsey-selected-background, color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 14%, transparent));
  }
  formsey-tree .node:focus-visible {
    box-shadow: inset 0 0 0 2px var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  formsey-tree .node[aria-disabled]:not(.pending) {
    opacity: 0.5;
  }
  formsey-tree .node.failed {
    color: var(--formsey-error-text-color, #b91c1c);
  }
  /* Larger than the arrow, so that it is easy to hit */
  formsey-tree .toggle {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2em;
    height: 1.75em;
    margin-right: calc(-1 * var(--formsey-space-narrow, 8px));
  }
  formsey-tree .toggle>.chevron {
    margin: 0;
    transform: rotate(-90deg);
  }
  formsey-tree [aria-expanded="true"]>.toggle>.chevron {
    transform: none;
  }
  formsey-tree .icon {
    flex-shrink: 0;
    display: flex;
  }
  formsey-tree .text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  @media (pointer: coarse) {
    formsey-tree .toggle {
      width: 2.75em;
      height: 2.75em;
    }
  }
  formsey-tree .node>.actions {
    display: flex;
    margin-left: auto;
  }
  formsey-tree .node>.actions button {
    height: 1.75em;
    min-width: 1.75em;
    justify-content: center;
    padding: 0 calc(var(--formsey-space-narrow, 8px) / 2);
    background: none;
  }
  formsey-tree .node>.actions button:not(:focus, :hover, .confirming) {
    border-color: transparent;
  }
  /* With a mouse or a keyboard only those of one line, which is also why the tree remains a single tab stop */
  @media (hover: hover) {
    formsey-tree .node:not(:hover, :focus-within)>.actions {
      visibility: hidden;
    }
  }
  @media (pointer: coarse) {
    formsey-tree .node>.actions button {
      height: 2.75em;
      min-width: 2.75em;
    }
  }
  formsey-tree .node[dragged] {
    outline: 1px dashed var(--formsey-border, #80808099);
    outline-offset: -1px;
  }
  /* The picture of the dragged item is next to the pointer, so that it does not cover the place below */
  formsey-tree>.dragging {
    position: fixed;
    inset: 0 auto auto 0;
    box-sizing: border-box;
    width: max-content;
    max-width: 16em;
    height: auto;
    margin: 12px 0 0 12px;
    padding: var(--formsey-space-narrow, 8px);
    overflow: hidden;
    pointer-events: none;
    color: var(--formsey-color, inherit);
    background: var(--formsey-background, Canvas);
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
    box-shadow: var(--formsey-elevation-2-shadow, none);
  }
  formsey-tree>.dragging:not(:popover-open) {
    display: none;
  }

  /* Sourcecode field */
  formsey-sourcecode .input {
    height: 150px;
    padding: 0;
    overflow: hidden;
  }

  /* Code editor with a button for full screen: place in the form, the part that covers the window, button */
  .ce {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
  }
  .cef {
    position: relative;
    display: flex;
    flex-grow: 1;
  }
  .cef:popover-open {
    position: fixed;
    inset: 0;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: none;
    color: inherit;
    background: var(--formsey-background, Canvas);
  }
  .cef:popover-open>.input {
    height: 100%;
    border-radius: 0;
  }
  button.ceb {
    position: absolute;
    /* Beside the scroll bar */
    inset: 1px 18px auto auto;
    z-index: 5;
    width: 26px;
    min-width: 0;
    height: 26px;
    padding: 4px;
    border-color: transparent;
    background: var(--formsey-background, Canvas);
    opacity: 0.7;
  }
  button.ceb:hover, button.ceb:focus-visible {
    opacity: 1;
  }

  /* Text with variables: a single line looks like other inputs */
  .input.template {
    background: var(--formsey-template-background, var(--formsey-shade, #80808040));
    overflow: hidden;
  }
  .input.template.line {
    display: flex;
    align-items: center;
  }

  /* Signature field: a sheet of paper in the middle, which is white in the dark mode as well */
  formsey-signature .input {
    height: auto;
    padding: var(--formsey-space-wide, 16px);
  }

  formsey-signature .paper {
    position: relative;
    box-sizing: border-box;
    max-width: 100%;
    margin: 0 auto;
    border-radius: 2px;
    color: #1f2937;
    background: #ffffff;
    box-shadow: 0 0 0 1px rgb(0 0 0 / 10%), 0 1px 4px rgb(0 0 0 / 25%);
    color-scheme: light;
    forced-color-adjust: none;
  }

  /* The line to sign on. It is not part of the picture */
  formsey-signature .paper::before {
    content: "";
    position: absolute;
    inset: auto 8% 22%;
    border-bottom: 1px solid rgb(0 0 0 / 30%);
  }

  formsey-signature .input:focus-within {
    border: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }

  formsey-signature canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    outline: none;
  }

  formsey-signature canvas:focus-visible {
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }

  formsey-signature .clear {
    position: absolute;
    right: 4px;
    top: 4px;
    height: auto;
    padding: 4px;
    background: none;
    border-color: transparent;
    color: var(--formsey-signature-clear-icon-color, #4b5563);
  }

  formsey-signature .clear svg {
    width: 16px;
    height: 16px;
  }
  @media (pointer: coarse) {
    formsey-signature .clear {
      padding: 10px;
    }
  }

  /* Image upload field: the picture fills the area, the buttons lie on it */
  formsey-image-upload .iu {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    overflow: hidden;
    border: 1px dashed var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
    background: var(--formsey-surface, #80808018);
    transition: border-color 0.15s ease-out, box-shadow 0.15s ease-out;
  }
  formsey-image-upload .iu.filled {
    border-style: solid;
  }
  @media (hover: hover) {
    formsey-image-upload .iu:hover:not(:has(input:disabled)) {
      border-color: var(--formsey-border-hover, color-mix(in srgb, currentColor 25%, var(--formsey-border, #80808099)));
    }
  }
  formsey-image-upload .iu:focus-within:focus-within {
    border-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    box-shadow: var(--formsey-focus-shadow, inset 0 0 0 1px var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8)));
  }
  formsey-image-upload .lfi.lfi>.iu.iu {
    border-color: var(--formsey-error-text-color, #b91c1c);
    background-image: linear-gradient(var(--formsey-error-background, color-mix(in srgb, var(--formsey-error-text-color, #b91c1c) 8%, transparent)) 0 100%);
  }
  formsey-image-upload .lfi.lfi>.iu:focus-within {
    box-shadow: var(--formsey-focus-shadow, inset 0 0 0 1px var(--formsey-error-text-color, #b91c1c));
  }
  formsey-image-upload .iu.over.over.over {
    border: 1px dashed var(--formsey-accent-color, #1d4ed8);
    background-image: linear-gradient(color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 15%, transparent) 0 100%);
  }
  /* The frame of the focus lies above the picture */
  formsey-image-upload .iu::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inherit;
    pointer-events: none;
  }

  formsey-image-upload .iu>:is(img, .broken, .target, .tools) {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
  }
  formsey-image-upload .default {
    opacity: 0.25;
  }
  formsey-image-upload .busy .picture, .lfd>.iu>.picture {
    opacity: 0.5;
  }
  formsey-image-upload :is(.broken, .target, .iu:not(.filled) .drop) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--formsey-space-narrow, 8px);
    height: 100%;
    padding: var(--formsey-space-narrow, 8px);
    box-sizing: border-box;
    text-align: center;
  }
  formsey-image-upload :is(.broken, .target, .drop)>svg {
    flex-shrink: 0;
    width: 2em;
    height: 2em;
    opacity: 0.7;
  }
  formsey-image-upload .target {
    z-index: 1;
    color: var(--formsey-accent-color, #1d4ed8);
    background: color-mix(in srgb, var(--formsey-background, Canvas) 75%, transparent);
    pointer-events: none;
  }
  formsey-image-upload .target>svg {
    width: 3em;
    height: 3em;
    opacity: 1;
  }

  formsey-image-upload input[type="file"] {
    width: 0.1px;
    height: 0.1px;
    opacity: 0;
    overflow: hidden;
    position: absolute;
    z-index: -1;
  }
  formsey-image-upload .drop {
    position: relative;
    cursor: pointer;
  }
  formsey-image-upload .drop:has(input:disabled) {
    opacity: 0.5;
    cursor: not-allowed;
  }

  formsey-image-upload .tools {
    container-type: inline-size;
  }
  formsey-image-upload .filled>.tools {
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    gap: calc(var(--formsey-space-narrow, 8px) / 2);
    padding: var(--formsey-space-narrow, 8px);
    pointer-events: none;
    transition: opacity 0.15s ease-out;
  }
  formsey-image-upload .filled>.tools>* {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
    box-sizing: border-box;
    height: 2em;
    min-width: 2em;
    padding: 0 0.5em;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: var(--formsey-border-radius, 4px);
    color: var(--formsey-color, inherit);
    background: var(--formsey-background, Canvas);
    box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
    pointer-events: auto;
  }
  formsey-image-upload .filled>.tools>*>svg {
    flex-shrink: 0;
    width: 1.2em;
    height: 1.2em;
    opacity: 1;
  }
  formsey-image-upload .filled>.tools>.drop:has(:focus-visible) {
    border-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  @media (hover: hover) {
    formsey-image-upload .filled>.tools>.drop:hover {
      background-image: linear-gradient(color-mix(in srgb, currentColor 5%, transparent) 0 100%);
    }
  }
  /* Always visible without a mouse and while there is something to cancel */
  @media (hover: hover) and (pointer: fine) {
    formsey-image-upload .filled:not(.busy, :hover, :focus-within)>.tools {
      opacity: 0;
    }
  }
  @media (pointer: coarse) {
    formsey-image-upload .filled>.tools>* {
      height: 2.75em;
      min-width: 2.75em;
    }
  }
  /* Only the icons if there is not enough room. Assistive technology still knows the texts */
  @container (max-width: 240px) {
    formsey-image-upload .filled>.tools span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
  @container (max-width: 110px) {
    formsey-image-upload .tools span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }

  formsey-image-upload progress {
    position: absolute;
    inset: auto var(--formsey-space-narrow, 8px) var(--formsey-space-narrow, 8px);
    width: calc(100% - 2 * var(--formsey-space-narrow, 8px));
    background: var(--formsey-background, Canvas);
    box-shadow: 0 0 0 1px var(--formsey-border, #80808099);
  }

  /* Upload field */
  formsey-upload input[type="file"] {
    width: 0.1px;
    height: 0.1px;
    opacity: 0;
    overflow: hidden;
    position: absolute;
    z-index: -1;
  }

  formsey-upload .input {
    display: flex;
    flex-direction: column;
    cursor: pointer;
    padding: 0;
    height: auto;
    min-height: var(--formsey-input-height, 2em);
  }

  formsey-upload .files, formsey-upload .prompt {
    line-height: initial;
    cursor: default;
    display: grid;
    grid-template-columns: 24px 1fr max-content 20px;
    grid-gap: 5px;
    align-items: center;
    /* Text and icons keep the distance to the border that the text of other fields has */
    padding-inline: var(--formsey-input-padding, var(--formsey-space-narrow, 8px));
  }

  formsey-upload .prompt {
    flex-grow: 1;
    grid-template-columns: 1fr max-content;
    cursor: pointer;
    min-height: calc( var(--formsey-input-height, 2em) - 2px);
  }
  formsey-upload svg {
    fill: currentColor;
  }

  formsey-upload .prompt svg {
    width: 1.2em;
    height: 1.2em;
  }

  formsey-upload .files {
    font-size: var(--formsey-files-font-size, smaller);
  }

  formsey-upload .preview, formsey-upload .preview svg {
    max-width: 1.6em;
    max-height: 1.6em;
    width: auto;
    height: auto;
    padding: 0.1em;
  }

  formsey-upload .over {
    border: 1px dashed var(--formsey-accent-color, #1d4ed8);
    color: var(--formsey-accent-contrast, #999);
  }

  formsey-upload .filename {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  formsey-upload .filename + div {
    white-space: nowrap;
  }

  formsey-upload progress {
    width: 5em;
  }

  formsey-upload .remove {
    width: 20px;
    height: 20px;
    padding: 2px;
    background: none;
    border-color: transparent;
  }

  formsey-upload .remove svg {
    fill: currentcolor;
  }

  /* Picker field: the picked records look like the text of an input */
  formsey-picker {
    --formsey-picker-height: min(26em, 55vh);
  }
  @media (max-width: 40em) {
    formsey-picker {
      --formsey-picker-height: min(16em, 32vh);
    }
  }
  formsey-picker>.lfw>.picked {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: var(--formsey-input-height, 2em);
    padding: 0;
  }
  formsey-picker .item {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    min-height: calc(var(--formsey-input-height, 2em) - 2px);
    min-width: 0;
  }
  formsey-picker .item:not(:last-of-type) {
    padding-left: var(--formsey-space-narrow, 8px);
    border-bottom: 1px solid var(--formsey-border, #80808099);
  }
  formsey-picker .item>button {
    height: calc(var(--formsey-input-height, 2em) - 2px);
    color: inherit;
    background: none;
    border: none;
    box-shadow: none;
    cursor: pointer;
  }
  formsey-picker .item>button:disabled {
    cursor: not-allowed;
  }
  formsey-picker .readonly .choose:disabled {
    opacity: 1;
    cursor: default;
  }
  formsey-picker .item>button:is(:focus, :hover, :active) {
    border: none;
    box-shadow: none;
  }
  formsey-picker .item fs-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 1.2em;
  }
  formsey-picker .choose {
    flex: 1 1 0;
    min-width: 0;
    align-items: center;
    font: inherit;
    text-align: left;
    outline: none;
  }
  formsey-picker .content {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    min-width: 0;
  }
  formsey-picker .item :is(.name, .prompt) {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  formsey-picker .prompt {
    color: color-mix(in srgb, currentColor 80%, transparent);
  }
  formsey-picker .item :is(svg, img) {
    display: block;
    width: 1.2em;
    height: 1.2em;
    object-fit: contain;
    fill: currentColor;
  }
  formsey-picker .item>.remove {
    flex-shrink: 0;
    justify-content: center;
    align-items: center;
    width: var(--formsey-input-height, 2em);
    padding: 0;
  }
  formsey-picker .item>.remove svg {
    width: 1.1em;
    height: 1.1em;
  }
  formsey-picker .item>.remove:focus-visible {
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: -4px;
  }

  /* Iframe field */
  formsey-iframe iframe {
    display: block;
    box-sizing: border-box;
    max-width: 100%;
    border: 0;
  }

  /* Duration field */
  formsey-duration .du {
    display: flex;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-duration .du>* {
    flex: 1 1 0;
    min-width: 0;
    max-width: 8em;
  }
  formsey-duration .du .lfl {
    font-size: smaller;
    padding-left: 0;
  }

  /* Timer field */
  formsey-timer .ti {
    display: flex;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
  }
  formsey-timer .ti>.input {
    width: 8em;
  }
  formsey-timer .ti>.input, formsey-timer output {
    font-variant-numeric: tabular-nums;
  }
  formsey-timer output {
    opacity: 0.8;
  }

  /* Scale field */
  formsey-scale .sc {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--formsey-space-narrow, 8px);
    overflow-x: auto;
    padding: 1px;
  }
  formsey-scale .sc>label {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    cursor: pointer;
    user-select: none;
  }
  formsey-scale .end {
    line-height: 1.5em;
    opacity: 0.8;
  }

  /* Grid field */
  formsey-grid .gr {
    overflow-x: auto;
  }
  formsey-grid .grt {
    display: grid;
    align-items: center;
    gap: var(--formsey-space-narrow, 8px);
    padding: 1px;
  }
  formsey-grid .grr {
    display: contents;
  }
  formsey-grid span.grc {
    text-align: center;
    opacity: 0.8;
  }
  formsey-grid div.grc {
    display: flex;
    justify-content: center;
  }
  formsey-grid label {
    cursor: pointer;
  }

  /* YouTube field */
  formsey-youtube {
    display: table;
    width: 100%;
  }

  formsey-youtube .fs-video {
    position: relative;
    overflow: hidden;
    max-width: 100%;
  }

  formsey-youtube iframe {
    border: 0;
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  /* Dialog section field: the dialog element covers the page, the box is placed in it */
  dialog.dialogWrapper {
    box-sizing: border-box;
    width: 100vw;
    height: 100vh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: none;
    color: inherit;
    background-color: transparent;
    overflow: hidden;
  }
  dialog.dialogWrapper[open] {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  dialog.dialogWrapper::backdrop {
    background-color: rgba(0, 0, 0, 0.4);
    animation: fs-fade 0.2s ease-out;
  }
  .dialog {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-height: 10em;
    min-width: 10em;
    max-width: 100vw;
    max-height: 100vh;
    overflow: hidden;
    color: var(--formsey-color, inherit);
    background-color: var(--formsey-background, Canvas);
    border: 1px solid var(--formsey-popup-border, var(--formsey-border, #80808099));
    border-radius: var(--formsey-popup-radius, var(--formsey-border-radius, 4px));
    box-shadow: var(--formsey-elevation-2-shadow, none);
  }
  /* The element is as large as the window: a frame for the focus would be around the whole page */
  dialog.dialogWrapper:focus {
    outline: none;
  }
  .dialog>header {
    font: var(--formsey-dialog-title-font, inherit);
    color: var(--formsey-dialog-title-color, var(--formsey-accent-contrast, #ffffff));
    background: var(--formsey-dialog-title-background, var(--formsey-accent-color, #1d4ed8));
    padding: var(--formsey-dialog-title-padding, var(--formsey-space-wide, 16px));
    cursor: move;
    touch-action: none;
    user-select: none;
  }
  .dialog>.form {
    flex-grow: 1;
    overflow-y: auto;
  }
  .dialog>footer {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    column-gap: var(--formsey-space-narrow, 8px);
    padding: var(--formsey-dialog-actions-padding, var(--formsey-space-wide, 16px));
  }
  .dialog>footer>formsey-button button {
    min-width: var(--formsey-dialog-button-width, 0);
  }

  /* Text field */
  formsey-text .lfw {
    height: 100%;
  }
  /* The height is the one of its rows */
  formsey-text .input {
    height: auto;
    min-height: 3em;
    flex-grow: 1;
  }

  /* Toggles */
formsey-toggle>.lfw>div {
    display: flex;
    flex-direction: row;
}
formsey-toggle>.lfw>div>button {
  border-radius: 0;
  border-right-color: transparent;
  flex-grow: 1;
}
formsey-toggle>.lfw>div>button:disabled {
  cursor: default;
  color: var(--formsey-color-disabled, inherit);
}
formsey-toggle>.lfw>div>button:first-child {
    border-top-left-radius: var(--formsey-border-radius, 4px);
    border-bottom-left-radius: var(--formsey-border-radius, 4px);
}
formsey-toggle>.lfw>div>button:last-child {
    border-top-right-radius: var(--formsey-border-radius, 4px);
    border-bottom-right-radius: var(--formsey-border-radius, 4px);
    border-right-color: var(--formsey-border, #80808099);
}
formsey-toggle>.lfw>div>button:last-child:last-child:focus-within {
    border-right-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
}
formsey-toggle>.lfw>div>button[selected]:not([disabled]) {
  color: var(--formsey-accent-contrast, #ffffff);
  background-color: var(--formsey-accent-color, #1d4ed8);
}
formsey-toggle>.lfw>div>button[selected]:not([disabled])::before {
  opacity: 0.1;
}

@media (pointer: coarse) {
  formsey-toggle {
        margin: 0.25em;
    }
}

  /* They would be squeezed or stretched while the height of the section changes */
  :is(formsey-optional-section, formsey-selectable-section)>section[resizing]>:not(.fbg) {
    flex-grow: 0;
    flex-shrink: 0;
  }

  /* Selectable section */
  formsey-selectable-section>section>.lfw {
    flex-grow: 0;
  }
  formsey-selectable-section>section>.form {
    flex-grow: 1;
  }

  /* Repeating section: the buttons are centered on a line that connects the entries */
  formsey-repeating-section>section {
    --fs-rail: 1.4em;
  }
  formsey-repeating-section>section>.lfw>div>.form {
    position: relative;
    box-sizing: border-box;
    /* Space for the buttons, the section cuts off what is outside of it */
    margin-left: 3px;
    padding: .25em 0 .25em calc(var(--fs-rail) + .5em);
  }
  formsey-repeating-section>section>.lfw>div>.form.fs-sortable {
    padding-left: calc(var(--fs-rail) + 1.5em);
  }
  formsey-repeating-section>section>.lfw>div>.form::before, formsey-repeating-section>section>.lfw>.fs-add::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(var(--fs-rail) / 2 - .5px);
    width: 1px;
    background-color: var(--formsey-border, #80808099);
  }
  formsey-repeating-section>section>.lfw>div>.form:first-child::before {
    top: .25em;
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-remove-wrapper {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    display: flex;
    align-items: center;
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-remove-wrapper>button, formsey-repeating-section>section>.lfw>.fs-add, formsey-table .footer>.fs-add, formsey-table .actions>.fs-remove {
    position: relative;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: var(--fs-rail);
    height: var(--fs-rail);
    padding: 0;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: 50%;
    color: inherit;
    background-color: var(--formsey-background, Canvas);
    transition: border-color 0.12s ease-out, transform 0.12s ease-out;
  }
  /* With a text next to the plus, which stays where it is without one */
  :is(formsey-repeating-section>section>.lfw, formsey-table .footer)>.fs-add:has(>span) {
    justify-content: flex-start;
    gap: .35em;
    width: fit-content;
    max-width: 100%;
    padding: 0 .75em 0 calc((var(--fs-rail) - 1em) / 2 - 1px);
    border-radius: calc(var(--fs-rail) / 2);
    font-family: inherit;
    line-height: 1;
  }
  .fs-add>span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 1.3;
  }
  :is(.fs-remove, .fs-add) fs-icon {
    flex-shrink: 0;
    width: 1em;
    height: 1em;
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-remove-wrapper>button:hover, formsey-repeating-section>section>.lfw>.fs-add:hover, formsey-table .footer>.fs-add:hover, formsey-table .actions>.fs-remove:hover {
    border-color: var(--formsey-color, currentColor);
    transform: scale(1.12);
  }
  :is(formsey-repeating-section>section>.lfw, formsey-table .footer)>.fs-add:has(>span):hover {
    transform: none;
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-remove-wrapper>button:focus, formsey-repeating-section>section>.lfw>.fs-add:focus, formsey-table .footer>.fs-add:focus, formsey-table .actions>.fs-remove:focus {
    outline: none;
    border-color: var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
  }
  formsey-repeating-section>section>.lfw>.fs-add {
    margin: .4em 0 .25em 3px;
  }
  /* The end of the line */
  formsey-repeating-section>section>.lfw>.fs-add::before {
    top: auto;
    bottom: 100%;
    /* The middle of the plus, seen from within the border */
    left: calc(var(--fs-rail) / 2 - 1.5px);
    height: calc(.4em + 1px);
    /* Other buttons only show it while the mouse is over them */
    opacity: 1;
  }
  formsey-repeating-section>section>.lfw>div:empty+.fs-add::before {
    display: none;
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-move {
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(var(--fs-rail) + .25em);
  }
  /* The buttons stay in the middle of the fields */
  .fs-separator {
    display: flex;
    align-items: center;
    gap: .5em;
    height: 1.75em;
    /* The same as above it: the space around the entries */
    margin-bottom: .5em;
    opacity: .7;
  }
  .fs-separator::after {
    content: "";
    flex: 1;
    height: 1px;
    background-color: var(--formsey-border, #80808099);
  }
  formsey-repeating-section>section>.lfw>div>.form>.fs-separator~:is(.fs-remove-wrapper, .fs-move) {
    top: 2.25em;
  }
  [sorting]>.form>.fs-separator {
    visibility: hidden;
  }
  .fs-move.fs-move {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1em;
    min-width: 0;
    height: auto;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    opacity: 0.35;
    cursor: grab;
    touch-action: none;
    transition: opacity 0.12s ease-out;
  }
  /* No background while the mouse is over it */
  .fs-move.fs-move::before {
    display: none;
  }
  .fs-move svg {
    flex: none;
    width: 1em;
    height: 1em;
  }
  .fs-move.fs-move:is(:hover, :focus-visible), [dragged] .fs-move.fs-move {
    opacity: 1;
  }
  .fs-move.fs-move:focus-visible {
    outline: 1px solid var(--formsey-border-focus, var(--formsey-accent-color, #1d4ed8));
    outline-offset: -1px;
  }
  formsey-repeating-section>section>.lfw>div[sorting]>.form, formsey-table .rows[sorting]>.row {
    user-select: none;
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
  }
  formsey-repeating-section>section>.lfw>div[sorting]>.form[dragged], formsey-table .rows[sorting]>.row[dragged] {
    position: relative;
    z-index: 1;
    border-radius: var(--formsey-border-radius, 4px);
    background-color: var(--formsey-background, Canvas);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    transition: none;
  }
  [dragged] .fs-move.fs-move {
    cursor: grabbing;
  }
  @media (prefers-reduced-motion: reduce) {
    formsey-repeating-section>section>.lfw>div[sorting]>.form, formsey-table .rows[sorting]>.row {
      transition: none;
    }
  }

  @media (pointer: coarse) {
    formsey-repeating-section>section, formsey-table .actions, formsey-table .footer {
      --fs-rail: 2em;
    }
    formsey-repeating-section>section>.lfw>div>.form.fs-sortable {
      padding-left: calc(var(--fs-rail) + 2.25em);
    }
    .fs-move.fs-move {
      width: 1.75em;
    }
  }

  /* Layouts, Toggled */
  formsey-layout {
    display: flex;
  }

  formsey-layout>.lfw>.toggles {
    display: flex;
    flex-direction: row;
    column-gap: var(--formsey-space-wide, 16px);
    row-gap: var(--formsey-space-narrow, 8px);
    flex-wrap: wrap;
  }

  formsey-layout fs-toggles {
    --fs-widget-background-color: initial;
    padding:0;
  }

  formsey-layout fs-toggles, formsey-toggles fs-toggles {
    height: var(--formsey-input-height, 2em);
  }

  formsey-layout fs-toggle, formsey-toggle fs-toggle {
    width: 100%;
    min-width: 2em;
    position: relative;
  }

  formsey-layout .ovl {
    position: absolute;
    top: 1px;
    right: 1px;
    width: .5em;
    height: .5em;
    border-radius: 50%;
    background-color: var(--formsey-token-function);
  }
  formsey-layout .ovl.d {
    background-color: var(--formsey-token-library);
  }

  /* A pill on the lower edge of the section. It takes no space, so that nothing moves when it appears or opens */
  formsey-layout:has(>.lfw>.pill) {
    display: block;
    position: relative;
    z-index: 2;
    height: 0;
    container-type: inline-size;
  }
  /* Forms cut off everything outside of them */
  :is(fs-theme, form, section, div, formsey-form-field, formsey-form-field-designer, formsey-repeating-section):has(formsey-layout>.lfw>.pill) {
    min-width: 0;
    overflow: visible;
  }
  formsey-layout .pill {
    --pill-height: calc(var(--formsey-input-height, 2em) + 2px);
    position: absolute;
    right: 8px;
    bottom: calc(var(--pill-height) / -2);
    display: flex;
    align-items: flex-end;
    box-sizing: border-box;
    border: 1px solid var(--formsey-border, #80808099);
    border-radius: calc(var(--pill-height) / 2);
    background-color: var(--fs-background-color, #fff);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
    visibility: hidden;
    opacity: 0;
    transform: scale(0.4);
    transform-origin: calc(100% - var(--pill-height) / 2) 100%;
    transition: transform 0.15s ease-in, opacity 0.15s, visibility 0.15s, box-shadow 0.25s, border-radius 0.3s;
  }
  formsey-layout .pill.active {
    visibility: visible;
    opacity: 1;
    transform: none;
    /* Pops up a little larger */
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.15s, visibility 0s, box-shadow 0.25s, border-radius 0.3s;
  }
  /* Round when closed, open it has a straight left edge */
  formsey-layout .pill.open, formsey-layout .pill.open>button {
    border-radius: 0 calc(var(--pill-height) / 2) calc(var(--pill-height) / 2) 0;
  }
  formsey-layout .pill.active.open {
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.3);
  }
  formsey-layout .pill>.row {
    display: grid;
    grid-template: 0fr / 0fr;
    visibility: hidden;
    transition: grid-template 0.3s cubic-bezier(0.3, 0, 0.1, 1), visibility 0.3s;
  }
  formsey-layout .pill.open>.row {
    grid-template: 1fr / 1fr;
    visibility: inherit;
  }
  formsey-layout .pill>.row>div {
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  formsey-layout .pill .toggles {
    --fs-border-radius: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    box-sizing: border-box;
    width: max-content;
    max-width: calc(100cqw - var(--pill-height) - 24px);
    padding-right: 4px;
    opacity: 0;
    transform: translateX(24px);
    transition: transform 0.3s cubic-bezier(0.3, 0, 0.1, 1), opacity 0.2s;
  }
  formsey-layout .pill.open .toggles {
    opacity: 1;
    transform: none;
  }
  /* As large as the toggles */
  formsey-layout .pill fs-button::part(button) {
    justify-content: center;
    box-sizing: border-box;
    width: var(--formsey-input-height, 2em);
    height: var(--formsey-input-height, 2em);
    margin: 0;
  }
  formsey-layout .pill>button {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: var(--formsey-input-height, 2em);
    height: var(--formsey-input-height, 2em);
    padding: 0;
    border: none;
    border-radius: calc(var(--pill-height) / 2);
    background: none;
    color: inherit;
    cursor: pointer;
    transition: border-radius 0.3s, background-color 0.2s, color 0.2s;
  }
  /* The buttons light up in the accent color and their icons grow a little */
  formsey-layout .pill fs-toggle {
    transition: background-color 0.2s, color 0.2s;
  }
  formsey-layout .pill fs-button {
    --fs-widget-background-color-hover: transparent;
    transition: background-color 0.2s;
  }
  formsey-layout .pill fs-button::part(button) {
    transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.2s;
  }
  formsey-layout .pill :is(fs-toggle, button)>fs-icon {
    transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  @media (hover: hover) {
    formsey-layout .pill :is(fs-toggle:not([selected]), fs-button):hover:not([disabled]), formsey-layout .pill>button:hover {
      background-color: color-mix(in srgb, var(--formsey-accent-color, #1d4ed8) 14%, transparent);
    }
    formsey-layout .pill :is(fs-toggle, button):hover:not([disabled]), formsey-layout .pill fs-button:hover:not([disabled])::part(button) {
      color: var(--formsey-accent-color, #1d4ed8);
    }
    formsey-layout .pill fs-button:hover:not([disabled])::part(button), formsey-layout .pill :is(fs-toggle, button):hover:not([disabled])>fs-icon {
      transform: scale(1.2);
    }
  }
  formsey-layout .pill>button:focus-visible {
    outline: 1px solid var(--formsey-border-focus, currentColor);
  }
  formsey-layout .pill>button fs-icon {
    width: 1.1em;
    height: 1.1em;
  }
  @media (prefers-reduced-motion: reduce) {
    formsey-layout .pill, formsey-layout .pill.active, formsey-layout .pill>.row, formsey-layout .pill .toggles, formsey-layout .pill>button {
      transition: none;
    }
  }

  /* No effects at all, only the background of autofilled inputs relies on a transition */
  @media (prefers-reduced-motion: reduce) {
    *:not(:autofill), ::before, ::after, ::backdrop {
      transition: none !important;
      animation: none !important;
    }
  }

  /* Login field */
  formsey-profile .photo {
      width: 2em;
      height: auto;
      margin-right: var(--formsey-space-wide, 16px);
      margin-left: -.25em;
  }

  /* Markdown field */
  pre {
    background: var(--formsey-shade, #80808040);
    border-radius: var(--formsey-border-radius, 4px);
    border: 1px solid var(--formsey-border, #80808099);
    padding: var(--formsey-space-wide, 16px);
    display:block;
    overflow-x:auto;
    white-space: pre-wrap;
  }
  formsey-markdown .content {
    padding: var(--formsey-markdown-padding, var(--formsey-space-narrow, 8px));
  }
  formsey-markdown pre {
    margin: var(--formsey-space-wide, 16px) 0;
  }
  formsey-markdown em {
    font-weight: bolder;
  }
  formsey-markdown :is(strong, b) {
    font-weight: bold;
  }
  formsey-markdown p, formsey-markdown ul {
    margin: var(--formsey-space-narrow, 8px) 0;
  }
  formsey-markdown h1, formsey-markdown h2, formsey-markdown h3, formsey-markdown h4 {
    margin: var(--formsey-space-wide, 16px) 0 var(--formsey-space-narrow, 8px) 0;
    font-weight: bolder;
  }
  /* Above the first line of the text and below the last one */
  formsey-markdown .content>:is(p, ul):first-child {
    margin-top: var(--formsey-markdown-margin, var(--formsey-space-narrow, 8px));
  }
  formsey-markdown .content>:is(h1, h2, h3, h4, pre):first-child {
    margin-top: var(--formsey-markdown-margin, var(--formsey-space-wide, 16px));
  }
  formsey-markdown .content>:is(p, ul, h1, h2, h3, h4):last-child {
    margin-bottom: var(--formsey-markdown-margin, var(--formsey-space-narrow, 8px));
  }
  formsey-markdown h3 {
    font-size: large;
  }
  formsey-markdown h4 {
    font-size: larger;
  }
  .hljs-subst{
    color:var(--formsey-text, inherit)
  }
  .hljs-comment{
    color:var(--formsey-palette-3)
  }
  .hljs-attribute,.hljs-doctag,.hljs-keyword,.hljs-meta-keyword,.hljs-name,.hljs-selector-tag{
    color:var(--formsey-palette-5)
  }
  .hljs-deletion,.hljs-number,.hljs-quote,.hljs-selector-class,.hljs-selector-id,.hljs-string,.hljs-tag,.hljs-template-tag,.hljs-type{
      color:var(--formsey-palette-1)
  }
  .hljs-section,.hljs-title{
      color:var(--formsey-palette-1);
      font-weight:700
  }
  .hljs-link,.hljs-regexp,.hljs-selector-attr,.hljs-selector-pseudo,.hljs-symbol,.hljs-template-variable,.hljs-variable{
      color: var(--formsey-palette-2);
  }
  .hljs-literal {
      color: var(--formsey-palette-3);
  }
  .hljs-addition,.hljs-built_in,.hljs-bullet,.hljs-code{
      color:var(--formsey-palette-3);
  }
  .hljs-meta{
      color:var(--formsey-palette-4);
  }
  .hljs-meta-string{
      color:var(--formsey-palette-4);
  }
  .hljs-emphasis{
      font-style:italic
  }
  .hljs-strong{
      font-weight:bold
  }`