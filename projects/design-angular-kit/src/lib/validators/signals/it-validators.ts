import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { applyWhen, LogicFn, SchemaOrSchemaFn, SchemaPath, validate, ValidationError } from '@angular/forms/signals';
import { ItValidators } from '../it-validators';

/**
 * Text field the rules can be applied to.
 * For optional fields (`name?: string` or `string | undefined`) Angular types the path itself as possibly undefined: use `path.name!`.
 * While the value of a field is `undefined` Angular does not create the field, so none of its rules run
 */
type ItTextPath = SchemaPath<string | null | undefined>;

export interface ItRuleOptions {
  /**
   * The message of the error
   */
  message?: string;
}

/**
 * Error returned by the `it*` rules
 * @example
 * const { context } = field().errors()[0] as ItValidationError;
 */
export interface ItValidationError extends ValidationError {
  /**
   * The value that the `ItValidators` validator associates with the error code,
   * e.g. `{ requiredLength: 10, actualLength: 3 }` for `minlength`
   */
  readonly context?: unknown;
}

export type ItPasswordErrorKind = 'required' | 'minlength' | 'hasNumber' | 'hasCapitalCase' | 'hasSmallCase' | 'hasSpecialCharacters';

export interface ItPasswordOptions {
  /**
   * Minimum password length - default 10
   */
  minLength?: number;
  /**
   * Check whether the entered password has a number - default true
   */
  hasNumber?: boolean;
  /**
   * Check whether the entered password has upper case letter - default true
   */
  hasCapitalCase?: boolean;
  /**
   * Check whether the entered password has a lower-case letter - default true
   */
  hasSmallCase?: boolean;
  /**
   * Check whether the entered password has a special character - default true
   */
  hasSpecialCharacters?: boolean;
  /**
   * The field is required - default true
   */
  required?: boolean;
  /**
   * The message of each error
   */
  messages?: Partial<Record<ItPasswordErrorKind, string>>;
}

/**
 * Apply a Reactive Forms validator to a Signal Forms field.
 * Only for validators that read nothing but `control.value`
 * @param path the field to validate
 * @param validator the validator to apply
 * @param getMessage returns the message for an error code
 */
function fromValidator(path: ItTextPath, validator: ValidatorFn, getMessage: (kind: string) => string | undefined): void {
  validate(path, ({ value }): ItValidationError[] => {
    const errors = validator({ value: value() } as AbstractControl);
    return Object.entries(errors ?? {}).map(([kind, context]) => ({ kind, message: getMessage(kind), context }));
  });
}

/**
 * Static pattern rule with custom error - Signal Forms version of `ItValidators.customPattern`
 * @param path the field to validate
 * @param regex the pattern
 * @param error the error, its key becomes the `kind` and its value the `context`
 * @param options the rule options
 */
export function itCustomPattern(path: ItTextPath, regex: RegExp, error: ValidationErrors, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.customPattern(regex, error), () => options?.message);
}

/**
 * Apply a schema if the condition is satisfied - Signal Forms version of `ItValidators.conditional`
 *
 * It is an alias of Angular `applyWhen`. Differences from the original: it takes a schema instead of a validator,
 * and it also works on the root field (the original ignores controls without a parent)
 * @param path the field to apply the schema to
 * @param condition the condition, re-evaluated when the signals it reads change
 * @param schema the rules to apply if the condition is true
 * @example
 * itConditional(path.cap, ({ valueOf }) => valueOf(path.country) === 'IT', cap => itCap(cap));
 */
export function itConditional<TValue>(
  path: SchemaPath<TValue>,
  condition: LogicFn<TValue, boolean>,
  schema: NoInfer<SchemaOrSchemaFn<TValue>>
): void {
  applyWhen(path, condition, schema);
}

/**
 * Check whether password and confirm password are a match - Signal Forms version of `ItValidators.passwordMatch`
 *
 * The `noPasswordMatch` error is set on the confirm password field. Differences from the original: the confirm password
 * field is not marked as touched, because a rule must not change the form state, and the error is updated when either field changes
 * @param passwordPath the password field
 * @param confirmPath the confirm password field
 * @param options the rule options
 */
export function itPasswordMatch(passwordPath: ItTextPath, confirmPath: ItTextPath, options?: ItRuleOptions): void {
  validate(confirmPath, ({ value, valueOf }): ItValidationError | undefined => {
    const password = valueOf(passwordPath);
    const confirmPassword = value();

    if ((password && !confirmPassword) || (confirmPassword && password !== confirmPassword)) {
      return { kind: 'noPasswordMatch', message: options?.message, context: true };
    }
    return undefined;
  });
}

/**
 * Password rule - Signal Forms version of `ItValidators.password`
 *
 * It can return more than one error. The `required` option only adds the error, as in the original: to also set the
 * `required` state of the field, use `itPassword(path, { required: false })` together with Angular `required(path)`
 * @param path the field to validate
 * @param options the password criteria and the message of each error
 */
export function itPassword(path: ItTextPath, options: ItPasswordOptions = {}): void {
  const { minLength, hasNumber, hasCapitalCase, hasSmallCase, hasSpecialCharacters, required, messages } = options;
  fromValidator(
    path,
    // the default of the omitted options is the one of ItValidators.password
    ItValidators.password(minLength, hasNumber, hasCapitalCase, hasSmallCase, hasSpecialCharacters, required),
    kind => messages?.[kind as ItPasswordErrorKind]
  );
}

/**
 * Email rule - Signal Forms version of `ItValidators.email`
 *
 * Difference from the original: it always returns the `invalidEmail` error only,
 * while the original can return `email`, `invalidEmail` or both
 * @param path the field to validate
 * @param options the rule options
 */
export function itEmail(path: ItTextPath, options?: ItRuleOptions): void {
  const validator = ItValidators.email;
  fromValidator(
    path,
    control => (validator(control) ? { invalidEmail: true } : null),
    () => options?.message
  );
}

/**
 * Phone number rule - Signal Forms version of `ItValidators.tel`
 * @param path the field to validate
 * @param options the rule options
 */
export function itTel(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.tel, () => options?.message);
}

/**
 * Check whether the value is one of the possible values - Signal Forms version of `ItValidators.includes`
 *
 * As in the original, an empty field is not valid unless its value is one of the possible values
 * @param path the field to validate
 * @param possibleValues the possible values
 * @param options the rule options
 */
export function itIncludes(path: ItTextPath, possibleValues: readonly string[], options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.includes(possibleValues as string[]), () => options?.message);
}

/**
 * URL rule - Signal Forms version of `ItValidators.url`
 * @param path the field to validate
 * @param options the rule options
 */
export function itUrl(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.url, () => options?.message);
}

/**
 * Italian Tax Code rule - Signal Forms version of `ItValidators.taxCode`
 * @param path the field to validate
 * @param options the rule options
 */
export function itTaxCode(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.taxCode, () => options?.message);
}

/**
 * VAT Number rule - Signal Forms version of `ItValidators.vatNumber`
 * @param path the field to validate
 * @param options the rule options
 */
export function itVatNumber(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.vatNumber, () => options?.message);
}

/**
 * Italian Postal Code rule (CAP) - Signal Forms version of `ItValidators.cap`
 * @param path the field to validate
 * @param options the rule options
 */
export function itCap(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.cap, () => options?.message);
}

/**
 * IBAN rule - Signal Forms version of `ItValidators.iban`
 * @param path the field to validate
 * @param options the rule options
 */
export function itIban(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.iban, () => options?.message);
}

/**
 * Italian plate rule - Signal Forms version of `ItValidators.plate`
 * @param path the field to validate
 * @param options the rule options
 */
export function itPlate(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.plate, () => options?.message);
}

/**
 * Check if value is a valid RegExp - Signal Forms version of `ItValidators.regExp`
 * @param path the field to validate
 * @param options the rule options
 */
export function itRegExp(path: ItTextPath, options?: ItRuleOptions): void {
  fromValidator(path, ItValidators.regExp, () => options?.message);
}
