import { FormDefinition, getLibrary } from '@formsey/core';
import { html } from "lit";

export { CheckboxField } from './CheckboxField';
export { ColorField } from './ColorField';
export { DateField } from './DateField';
export { DateTimeField } from './DateTimeField';
export { EmailField } from './EmailField';
export { InputField } from './InputField';
export { ListField } from './ListField';
export { MonthField } from './MonthField';
export { MultipleChoiceField } from './MultipleChoiceField';
export { NumberField } from './NumberField';
export { PasswordField } from './PasswordField';
export { PhoneField } from './PhoneField';
export { RangeField } from './RangeField';
export { SearchField } from './SearchField';
export { SelectField } from './SelectField';
export { StringField } from './StringField';
export { StyledForm } from './StyledForm';
export { SwitchField } from './SwitchField';
export { TextField } from './TextField';
export { TimeField } from './TimeField';
export { URLField } from './URLField';
export { WeekField } from './WeekField';

export const ICON_MATERIAL = html`<svg viewBox="0 0 32 32"><path d="M15.938 0.063c-8.802 0.001-15.937 7.135-15.938 15.938 0.001 8.802 7.135 15.937 15.938 15.938 8.802-0.001 15.937-7.135 15.937-15.938h0c-0.001-8.803-7.135-15.937-15.938-15.938zM24.070 6.915l-8.132 16.779-8.132-16.779 16.265 0zM15.938 1.944c3.293 0 6.315 1.13 8.71 3.024h-17.421c2.396-1.894 5.418-3.024 8.71-3.024zM5.281 25.165c-2.119-2.462-3.399-5.66-3.399-9.165s1.28-6.703 3.399-9.165v18.33zM7.057 10.105l7.313 15.088h-7.313v-15.088zM15.938 30.056c-3.293-0-6.315-1.13-8.711-3.024h17.421c-2.396 1.894-5.418 3.024-8.71 3.024zM17.505 25.193l7.313-15.088v15.088h-7.313zM26.594 25.165v-18.33c2.119 2.462 3.399 5.66 3.399 9.165-0 3.505-1.28 6.703-3.399 9.165z"></path></svg>`

const library = getLibrary("material")
library.icon = ICON_MATERIAL
library.displayName = "Material Design"
library.settingsEditor = {
  type: "form",
  fields: [
    {
      type: "selectableSection", name: "theme", label: "Theme", helpText: "Select the theme for your form",
      selections: [
        { label: "Light", value: "light" },
        { label: "Dark", value: "dark" },
        {
          label: "Custom", value: "custom", name: "custom",
          layout: {
            xs: { formatter: "columns", columns: [1, 1], gaps: "narrow" },
            m: { formatter: "columns", columns: [1, 1, 1, 1], gaps: "narrow" }
          },
          fields: [
            { type: "color", name: "--md-sys-color-primary", label: "Primary color", helpText: "Focused and selected controls" },
            { type: "color", name: "--md-sys-color-on-primary", label: "Text on primary color", helpText: "Texts and icons on the primary color" },
            { type: "color", name: "--md-sys-color-surface", label: "Background color", helpText: "The background of the form" },
            { type: "color", name: "--md-sys-color-surface-container-highest", label: "Field color", helpText: "The background of the fields" },
            { type: "color", name: "--md-sys-color-secondary-container", label: "Selection color", helpText: "The background of selected options, rows and toggles" },
            { type: "color", name: "--md-sys-color-on-secondary-container", label: "Text on selection color", helpText: "Texts and icons of what is selected" }
          ]
        },
        { label: "None", value: "none" }
      ]
    }
  ] as any[]
} as FormDefinition
