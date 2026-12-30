import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ValidatorFn } from '@angular/forms';
import { form, SchemaPath, ValidationError } from '@angular/forms/signals';
import { ItValidators } from '../it-validators';
import {
  itCap,
  itConditional,
  itCustomPattern,
  itEmail,
  itIban,
  itIncludes,
  itPassword,
  ItPasswordOptions,
  itPasswordMatch,
  itPlate,
  itRegExp,
  ItRuleOptions,
  itTaxCode,
  itTel,
  itUrl,
  ItValidationError,
  itVatNumber,
} from './it-validators';

type TextPath = SchemaPath<string | null | undefined>;
type Rule = (path: TextPath, options?: ItRuleOptions) => void;

/** Errors of a field, without the references to the field */
const errorsOf = (field: () => { errors: () => readonly ValidationError[] }) =>
  field()
    .errors()
    .map(({ kind, message, context }: ItValidationError) => ({ kind, message, context }));

/** Errors returned by a rule for a value */
const errorsFor = (rule: (path: TextPath) => void, value: string | null) => {
  const model = signal({ field: value });
  return errorsOf(TestBed.runInInjectionContext(() => form(model, path => rule(path.field))).field);
};

/** Errors returned by the original validator, in the shape of the Signal Forms errors */
const originalErrors = (validator: ValidatorFn, value: string | null, message?: string) =>
  Object.entries(validator(new FormControl(value)) ?? {}).map(([kind, context]) => ({ kind, message, context }));

/** `undefined` is left out: Angular does not create the field, so no rule runs */
const EMPTY = ['', null];

describe('Signal Forms ItValidators', () => {
  const pattern = /^[a-c]+$/;
  const patternError = { invalidLetters: { allowed: 'abc' } };
  const values = ['Roma', 'Milano'];

  const cases: {
    name: string;
    rule: Rule;
    validator: ValidatorFn;
    kind: string;
    valid: string[];
    invalid: string[];
    emptyIsInvalid?: boolean;
  }[] = [
    {
      name: 'itTel',
      rule: itTel,
      validator: ItValidators.tel,
      kind: 'invalidTel',
      valid: ['3331234567', '+393331234567'],
      invalid: ['12', 'abc'],
    },
    { name: 'itUrl', rule: itUrl, validator: ItValidators.url, kind: 'invalidUrl', valid: ['https://www.italia.it'], invalid: ['italia'] },
    {
      name: 'itTaxCode',
      rule: itTaxCode,
      validator: ItValidators.taxCode,
      kind: 'invalidTaxCode',
      valid: ['RSSMRA80A01H501U', 'rssmra80a01h501u'],
      invalid: ['RSSMRA80A01H501', '123'],
    },
    {
      name: 'itVatNumber',
      rule: itVatNumber,
      validator: ItValidators.vatNumber,
      kind: 'invalidVatNumber',
      valid: ['12345678901'],
      invalid: ['1234567890', 'IT12345678901'],
    },
    { name: 'itCap', rule: itCap, validator: ItValidators.cap, kind: 'invalidCap', valid: ['00100'], invalid: ['0010', '001000', 'abcde'] },
    {
      name: 'itIban',
      rule: itIban,
      validator: ItValidators.iban,
      kind: 'invalidIban',
      valid: ['IT60X0542811101000000123456'],
      invalid: ['IT60X054281110100000012345', 'XX00'],
    },
    {
      name: 'itPlate',
      rule: itPlate,
      validator: ItValidators.plate,
      kind: 'invalidPlate',
      valid: ['AB123CD', 'ab123cd'],
      invalid: ['AB12CD', '123'],
    },
    { name: 'itRegExp', rule: itRegExp, validator: ItValidators.regExp, kind: 'invalidRegex', valid: ['^a+$'], invalid: ['(', '['] },
    {
      name: 'itCustomPattern',
      rule: (path, options) => itCustomPattern(path, pattern, patternError, options),
      validator: ItValidators.customPattern(pattern, patternError),
      kind: 'invalidLetters',
      valid: ['abc'],
      invalid: ['abd'],
    },
    {
      name: 'itIncludes',
      rule: (path, options) => itIncludes(path, values, options),
      validator: ItValidators.includes(values),
      kind: 'invalidSelection',
      valid: ['Roma'],
      invalid: ['roma', 'Torino'],
      emptyIsInvalid: true,
    },
  ];

  describe.each(cases)('$name', ({ rule, validator, kind, valid, invalid, emptyIsInvalid }) => {
    const accepted = [...valid, ...(emptyIsInvalid ? [] : EMPTY)];
    const rejected = [...invalid, ...(emptyIsInvalid ? EMPTY : [])];

    it.each(accepted)('should accept %j like the original', value => {
      expect(errorsFor(rule, value)).toEqual([]);
      expect(originalErrors(validator, value)).toEqual([]);
    });

    it.each(rejected)('should reject %j with the error of the original', value => {
      const errors = errorsFor(rule, value);
      expect(errors.map(error => error.kind)).toEqual([kind]);
      expect(errors).toEqual(originalErrors(validator, value));
      expect(errors[0].message).toBeUndefined();
    });

    it('should set the message', () => {
      const errors = errorsFor(path => rule(path, { message: 'Messaggio' }), invalid[0]);
      expect(errors).toEqual(originalErrors(validator, invalid[0], 'Messaggio'));
      expect(errors[0].message).toBe('Messaggio');
    });
  });

  it('itCustomPattern should keep the error data in the context', () => {
    expect(errorsFor(path => itCustomPattern(path, pattern, patternError), 'xyz')[0].context).toEqual({ allowed: 'abc' });
  });

  describe('itEmail', () => {
    it.each(['mario.rossi@example.it', ...EMPTY])('should accept %j like the original', value => {
      expect(errorsFor(itEmail, value)).toEqual([]);
      expect(ItValidators.email(new FormControl(value))).toBeNull();
    });

    it.each([
      { value: 'bad', original: ['email', 'invalidEmail'] },
      { value: 'a@b', original: ['invalidEmail'] },
      { value: 'a@b.it foo', original: ['email'] },
    ])('should return only invalidEmail for "$value"', ({ value, original }) => {
      expect(Object.keys(ItValidators.email(new FormControl(value)) ?? {})).toEqual(original);
      expect(errorsFor(itEmail, value)).toEqual([{ kind: 'invalidEmail', message: undefined, context: true }]);
      expect(errorsFor(path => itEmail(path, { message: 'Email errata' }), value)).toEqual([
        { kind: 'invalidEmail', message: 'Email errata', context: true },
      ]);
    });
  });

  describe('itPassword', () => {
    const passwordErrors = (value: string | null, options?: ItPasswordOptions) => errorsFor(path => itPassword(path, options), value);
    const kinds = (value: string, options?: ItPasswordOptions) => passwordErrors(value, options).map(error => error.kind);

    it.each(['Password1!', 'password', 'PASSWORD', '12345', 'aB1!', '          ', ...EMPTY])(
      'should have the defaults of the original for %j',
      value => {
        expect(passwordErrors(value)).toEqual(originalErrors(ItValidators.password(), value));
      }
    );

    it.each<{ option: ItPasswordOptions; value: string; kind: string }>([
      { option: { hasNumber: false }, value: 'Password!!', kind: 'hasNumber' },
      { option: { hasCapitalCase: false }, value: 'password1!', kind: 'hasCapitalCase' },
      { option: { hasSmallCase: false }, value: 'PASSWORD1!', kind: 'hasSmallCase' },
      { option: { hasSpecialCharacters: false }, value: 'Password12', kind: 'hasSpecialCharacters' },
      { option: { required: false }, value: '', kind: 'required' },
      { option: { minLength: 4 }, value: 'aB1!', kind: 'minlength' },
    ])('should check $kind only when requested', ({ option, value, kind }) => {
      expect(kinds(value)).toEqual([kind]);
      expect(kinds(value, option)).toEqual([]);
    });

    it('should keep the error data in the context', () => {
      expect(passwordErrors('aB1!')).toEqual([{ kind: 'minlength', message: undefined, context: { requiredLength: 10, actualLength: 4 } }]);
    });

    it('should return more errors, each with its message', () => {
      const messages = { minlength: 'Troppo corta', hasNumber: 'Manca un numero', hasCapitalCase: 'Manca una maiuscola' };
      expect(passwordErrors('abc', { messages }).map(({ kind, message }) => [kind, message])).toEqual([
        ['minlength', 'Troppo corta'],
        ['hasNumber', 'Manca un numero'],
        ['hasCapitalCase', 'Manca una maiuscola'],
        ['hasSpecialCharacters', undefined],
      ]);
    });
  });

  describe('itPasswordMatch', () => {
    interface Passwords {
      password: string | null;
      confirm: string | null;
    }
    const create = (password: string | null, confirm: string | null, options?: ItRuleOptions) => {
      const model = signal<Passwords>({ password, confirm });
      const tree = TestBed.runInInjectionContext(() => form(model, path => itPasswordMatch(path.password, path.confirm, options)));
      return { model, tree };
    };
    const error = { kind: 'noPasswordMatch', message: undefined as string | undefined, context: true };

    it.each<[string | null, string | null]>([
      ['abc', 'abc'],
      ['', ''],
      [null, null],
      [null, ''],
      ['', null],
    ])('should accept password %j and confirm %j', (password, confirm) => {
      expect(create(password, confirm).tree().valid()).toBe(true);
    });

    it.each<[string | null, string | null]>([
      ['abc', 'abd'],
      ['abc', ''],
      ['abc', null],
      ['', 'abc'],
      [null, 'abc'],
    ])('should set the error only on confirm for password %j and confirm %j', (password, confirm) => {
      const { tree } = create(password, confirm);
      expect(errorsOf(tree.confirm)).toEqual([error]);
      expect(errorsOf(tree.password)).toEqual([]);
      expect(tree.confirm().touched()).toBe(false);
    });

    it('should set the message', () => {
      expect(errorsOf(create('abc', 'abd', { message: 'Non coincidono' }).tree.confirm)).toEqual([{ ...error, message: 'Non coincidono' }]);
    });

    it('should update when either field changes', () => {
      const { tree } = create('abc', 'abc');
      expect(errorsOf(tree.confirm)).toEqual([]);

      tree.password().value.set('abcd');
      expect(errorsOf(tree.confirm)).toEqual([error]);

      tree.confirm().value.set('abcd');
      expect(errorsOf(tree.confirm)).toEqual([]);

      tree.confirm().value.set('abc');
      expect(errorsOf(tree.confirm)).toEqual([error]);

      tree.password().value.set('abc');
      expect(errorsOf(tree.confirm)).toEqual([]);
    });
  });

  describe('itConditional', () => {
    let model: WritableSignal<{ country: string; cap: string }>;
    const create = (country: string) => {
      model = signal({ country, cap: 'abc' });
      return TestBed.runInInjectionContext(() =>
        form(model, path =>
          itConditional(
            path.cap,
            ({ valueOf }) => valueOf(path.country) === 'IT',
            cap => itCap(cap)
          )
        )
      );
    };

    it('should apply the rules when the condition is true', () => {
      expect(errorsOf(create('IT').cap).map(error => error.kind)).toEqual(['invalidCap']);
    });

    it('should not apply the rules when the condition is false', () => {
      expect(errorsOf(create('FR').cap)).toEqual([]);
    });

    it('should follow the condition when it changes', () => {
      const tree = create('FR');
      expect(tree().valid()).toBe(true);

      tree.country().value.set('IT');
      expect(tree().valid()).toBe(false);

      tree.country().value.set('FR');
      expect(tree().valid()).toBe(true);
    });
  });
});
