import { booleanAttribute, computed, Directive, input, output } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';
import { injectEffectiveValidationMode, injectErrorMessage, modeShowsInvalid, modeShowsValid, ValidationMode } from '../shared/validation';

/** Variant B: only the `FormUiControl` contract. The form directive writes the inputs. No `ControlValueAccessor`. */
@Directive()
export abstract class ItSpikePureControl {
  readonly label = input<string>();
  readonly validationMode = input<ValidationMode>(false);

  // FormUiControl. Transforms must accept `unknown`: `inputToBoolean` does not fit the contract.
  // `touched` is an input: the control reports the blur with the `touch` output.
  readonly name = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false);
  readonly pending = input(false);
  readonly touched = input(false);
  readonly dirty = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();

  protected readonly isDisabled = this.disabled;

  private readonly mode = injectEffectiveValidationMode(this.validationMode);
  readonly showInvalid = computed(() => modeShowsInvalid(this.mode()) && this.touched() && this.invalid());
  /** The contract has no `valid`: a disabled control is neither valid nor invalid, as in Reactive Forms */
  readonly showValid = computed(
    () => modeShowsValid(this.mode()) && this.touched() && !this.invalid() && !this.pending() && !this.disabled()
  );
  readonly errorMessage = injectErrorMessage(this.errors);

  protected markAsTouched(): void {
    this.touch.emit();
  }
}
