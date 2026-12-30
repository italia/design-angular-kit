import type { Api, Control, Variant } from './harness';

interface Limit {
  readonly variant: Variant;
  readonly api?: Api;
  readonly control?: Control;
  readonly ids: readonly string[];
  readonly reason: string;
}

/** Measured limits. The tests run with `it.fails`; docs/SPIKE-SIGNAL-FORM.md explains each row. */
const LIMITS: readonly Limit[] = [
  {
    variant: 'attuale',
    control: 'checkbox',
    ids: ['4a'],
    reason: 'The native blur only reaches the internal FormControl: onTouched is never called',
  },
  {
    variant: 'attuale',
    api: 'formField',
    ids: ['4b'],
    reason: 'setDisabledState -> control.enable() emits valueChanges, which is registered as onChange: the field becomes dirty',
  },
  {
    variant: 'attuale',
    api: 'formField',
    ids: ['5-true', "5-'only-invalid'", '7b'],
    reason: 'invalidMessage calls hasError() on the interop NgControl, which does not have it: TypeError',
  },
  {
    variant: 'attuale',
    api: 'formField',
    control: 'input',
    ids: ['6-max', '6-email'],
    reason: 'addValidators() does not exist on the interop NgControl: TypeError',
  },
  ...(['attuale', 'A', 'B'] as const).map((variant): Limit => ({
    variant,
    api: 'formField',
    ids: ['5-auto'],
    reason: 'Signal Forms has no ControlContainer/FormGroup to detect',
  })),
  {
    variant: 'B',
    api: 'formField',
    control: 'input',
    ids: ['6-max', '6-email'],
    reason: 'For a FormUiControl, [formField] ignores NG_VALIDATORS: rules belong to the schema',
  },
];

export const knownLimit = (variant: Variant, control: Control, api: Api, id: string): string | undefined =>
  LIMITS.find(
    limit =>
      limit.variant === variant &&
      (!limit.api || limit.api === api) &&
      (!limit.control || limit.control === control) &&
      limit.ids.includes(id)
  )?.reason;
