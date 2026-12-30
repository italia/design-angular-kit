import { booleanAttribute, computed, DestroyRef, Directive, inject, input, signal, WritableSignal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { FORM_FIELD } from '@angular/forms/signals';
import { Subscription } from 'rxjs';
import {
  ControlError,
  injectEffectiveValidationMode,
  injectErrorMessage,
  modeShowsInvalid,
  modeShowsValid,
  ValidationMode,
} from '../shared/validation';

interface ControlState {
  readonly touched: boolean;
  readonly dirty: boolean;
  readonly invalid: boolean;
  readonly valid: boolean;
  readonly errors: readonly ControlError[];
}

/** Variant A: `ControlValueAccessor` on the outside, signals on the inside. */
@Directive()
export abstract class ItSpikeHybridControl<T> implements ControlValueAccessor {
  private readonly formField = inject(FORM_FIELD, { optional: true, self: true });
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  readonly label = input<string>();
  readonly validationMode = input<ValidationMode>(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  abstract readonly value: WritableSignal<T | null | undefined>;

  protected readonly touched = signal(false);
  private readonly _cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this._cvaDisabled());

  /** Bumped by the public `AbstractControl.events`: the control getters are not reactive by themselves */
  private readonly controlVersion = signal(0);
  private controlEvents?: Subscription;

  protected readonly state = computed<ControlState>(() => {
    if (this.formField) {
      const field = this.formField.state();
      return {
        touched: field.touched(),
        dirty: field.dirty(),
        invalid: field.invalid(),
        valid: field.valid(),
        errors: this.formField.errors(),
      };
    }

    this.controlVersion();
    const control = this.ngControl?.control;
    if (control) {
      const { touched, dirty, invalid, valid } = control;
      return { touched, dirty, invalid, valid, errors: Object.entries(control.errors ?? {}).map(([kind, context]) => ({ kind, context })) };
    }
    return { touched: this.touched(), dirty: false, invalid: false, valid: true, errors: [] };
  });

  private readonly mode = injectEffectiveValidationMode(this.validationMode);
  readonly showInvalid = computed(() => modeShowsInvalid(this.mode()) && this.state().touched && this.state().invalid);
  readonly showValid = computed(() => modeShowsValid(this.mode()) && this.state().touched && this.state().valid);
  readonly errorMessage = injectErrorMessage(computed(() => this.state().errors));

  private onChange: (value: T | null | undefined) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
    inject(DestroyRef).onDestroy(() => this.controlEvents?.unsubscribe());
  }

  writeValue(value: T | null | undefined): void {
    this.value.set(value);
    this.bumpVersion(); // `setValue(..., { emitEvent: false })` emits no event
  }

  /** Called every time the directive attaches a control: also the hook to follow a replaced control */
  registerOnChange(fn: (value: T | null | undefined) => void): void {
    this.onChange = fn;
    this.controlEvents?.unsubscribe();
    // The NgControl provided by [formField] is an interop object without `events`
    this.controlEvents = this.ngControl?.control?.events?.subscribe(() => this.bumpVersion());
    this.bumpVersion();
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._cvaDisabled.set(isDisabled);
  }

  protected commit(value: T | null | undefined): void {
    this.value.set(value);
    this.onChange(value);
  }

  protected markAsTouched(): void {
    this.touched.set(true);
    this.onTouched();
  }

  private bumpVersion(): void {
    this.controlVersion.update(version => version + 1);
  }
}
