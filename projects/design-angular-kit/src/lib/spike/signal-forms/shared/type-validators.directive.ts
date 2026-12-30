import { booleanAttribute, Directive, input, OnChanges } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator, Validators } from '@angular/forms';
import { InputControlType } from '../../../interfaces/form';
import { ItValidators } from '../../../validators/it-validators';
import { toOptionalNumber } from './native';

/**
 * Validators that `it-input` adds by itself (number min/max, email, tel, url), as a host directive.
 *
 * It replaces `ItAbstractFormComponent.addValidators`, which mutates the parent control. The control
 * directive collects `NG_VALIDATORS` and removes them when it is destroyed. The provider can't live on the
 * component when the component injects `NgControl`: that is a circular dependency.
 */
@Directive({ providers: [{ provide: NG_VALIDATORS, useExisting: ItSpikeTypeValidatorsDirective, multi: true }] })
export class ItSpikeTypeValidatorsDirective implements Validator, OnChanges {
  readonly type = input<InputControlType>('text');
  readonly min = input(undefined, { transform: toOptionalNumber });
  readonly max = input(undefined, { transform: toOptionalNumber });
  readonly percentage = input(false, { transform: booleanAttribute });

  private revalidate = () => {};

  ngOnChanges(): void {
    this.revalidate();
  }

  registerOnValidatorChange(fn: () => void): void {
    this.revalidate = fn;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    switch (this.type()) {
      case 'number': {
        const min = this.min() ?? (this.percentage() ? 0 : undefined);
        const max = this.max() ?? (this.percentage() ? 100 : undefined);
        return (min === undefined ? null : Validators.min(min)(control)) ?? (max === undefined ? null : Validators.max(max)(control));
      }
      case 'email':
        return ItValidators.email(control);
      case 'tel':
        return ItValidators.tel(control);
      case 'url':
        return ItValidators.url(control);
      default:
        return null;
    }
  }
}
