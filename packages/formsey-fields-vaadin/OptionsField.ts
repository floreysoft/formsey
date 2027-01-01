import { Option } from '@formsey/core';
import { optionValue } from '@formsey/fields-native/helpers';
import { ListField, toItems } from './ListField';

/** Base class of the fields with a fixed set of options: a dropdown with search. */
export abstract class OptionsField extends ListField {
  protected abstract get options(): Option[]

  private shown: { options: Option[], unknown: string | undefined, items: { label: string, value: string }[] } | undefined

  /**
   * The same list as long as nothing has changed, because there are hundreds of them. A value without an option is
   * shown as it is, so that it does not get lost unnoticed.
   */
  protected get items() {
    const { options, value } = this, unknown = value && !options.some(option => optionValue(option) === value) ? value : undefined
    if (this.shown?.options !== options || this.shown.unknown !== unknown) {
      this.shown = { options, unknown, items: toItems(unknown ? [{ label: unknown, value: unknown }, ...options] : options) }
    }
    return this.shown.items
  }
}
