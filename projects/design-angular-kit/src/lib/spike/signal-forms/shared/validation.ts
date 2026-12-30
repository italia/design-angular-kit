import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ControlContainer, FormGroup } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';

export type ValidationMode = boolean | 'only-valid' | 'only-invalid';

/**
 * Smallest shape shared by Signal Forms errors (`ValidationError`: data on the error itself) and
 * Reactive Forms errors (`kind` + `context`, same shape as `CompatValidationError`).
 */
export interface ControlError {
  readonly kind: string;
  readonly message?: string;
  readonly context?: any;
}

/** Same rules as `ItAbstractFormComponent.isInvalid` */
export const modeShowsInvalid = (mode: ValidationMode): boolean => mode !== 'only-valid' && !!mode;

/** Same rules as `ItAbstractFormComponent.isValid` */
export const modeShowsValid = (mode: ValidationMode): boolean => mode !== 'only-invalid' && !!mode;

/** `false` becomes `true` inside a `FormGroup`, as in `ItAbstractFormComponent.setValidationModeWhenInAForm` */
export function injectEffectiveValidationMode(mode: Signal<ValidationMode>): Signal<ValidationMode> {
  const container = inject(ControlContainer, { optional: true });
  return computed(() => mode() || container?.control instanceof FormGroup);
}

/** Error kind (Signal Forms, `Validators` and `ItValidators` spelling) -> existing i18n key */
const MESSAGES: Record<string, (error: any) => [key: string, params?: object]> = {
  required: () => ['required-field'],
  min: e => ['min-invalid', { min: e.min ?? e.context?.min }],
  max: e => ['max-invalid', { max: e.max ?? e.context?.max }],
  minLength: e => ['min-length-invalid', { min: e.minLength }],
  minlength: e => ['min-length-invalid', { min: e.context?.requiredLength }],
  maxLength: e => ['max-length-invalid', { max: e.maxLength }],
  maxlength: e => ['max-length-invalid', { max: e.context?.requiredLength }],
  pattern: e => ['pattern-invalid', { pattern: e.pattern?.source ?? e.context?.requiredPattern }],
  email: () => ['email-invalid'],
  invalidEmail: () => ['email-invalid'],
  invalidTel: () => ['tel-invalid'],
  invalidUrl: () => ['url-invalid'],
  invalidTaxCode: () => ['tax-code-invalid'],
  invalidVatNumber: () => ['vat-number-invalid'],
  invalidCap: () => ['cap-invalid'],
  invalidIban: () => ['iban-invalid'],
  invalidPlate: () => ['plate-invalid'],
  invalidRegex: () => ['regex-invalid'],
};

/** `ValidationError.message` first, then the existing i18n keys. Follows language changes. */
export function injectErrorMessage(errors: Signal<readonly ControlError[]>): Signal<string> {
  const translate = inject(TranslateService);
  const languageChange = toSignal(merge(translate.onLangChange, translate.onTranslationChange), { equal: () => false });

  return computed(() => {
    languageChange();
    const message = errors().find(error => error.message)?.message;
    if (message) {
      return message;
    }
    const known = errors().find(error => error.kind in MESSAGES);
    const [key, params] = known ? MESSAGES[known.kind](known) : ['invalid-field'];
    return translate.instant(`it.errors.${key}`, params);
  });
}
