import { APIS, CONTROLS, ENVIRONMENTS, Harness, HostOptions, mount, VARIANTS } from './testing/harness';
import { knownLimit } from './testing/known-limits';

const SAMPLES = {
  checkbox: { empty: false, filled: true, other: false },
  input: { empty: '', filled: 'ciao', other: 'mondo' },
} as const;

/**
 * `attuale` is the published component, measured with the same tests.
 * A cell listed in `known-limits.ts` runs with `it.fails`: the suite turns red if the limit disappears.
 */
describe.each(ENVIRONMENTS)('%s', environment => {
  describe.each(VARIANTS)('variante %s', variant => {
    describe.each(CONTROLS)('%s', control => {
      describe.each(APIS)('%s', api => {
        const { empty, filled, other } = SAMPLES[control];

        const check = (id: string, title: string, options: Partial<HostOptions>, body: (h: Harness) => Promise<void> | void) => {
          const run = knownLimit(variant, control, api, id) ? it.fails : it;
          run(`[${id}] ${title}`, async () => {
            const harness = await mount(environment, variant, control, api, { initial: empty, ...options });
            await body(harness);
            harness.expectClean();
          });
        };

        check('1a', 'mostra il valore iniziale', { initial: filled }, h => {
          expect(h.shown).toBe(filled);
        });

        check('1b', 'segue il modello', { initial: filled }, async h => {
          await h.act(() => h.form.set(other));
          expect(h.shown).toBe(other);
          await h.act(() => h.form.set(filled));
          expect(h.shown).toBe(filled);
        });

        check('2', "porta nel modello l'interazione utente", {}, async h => {
          await h.enter(filled);
          expect(h.form.value()).toBe(filled);
          expect(h.shown).toBe(filled);
        });

        check('3a', 'disabled iniziale', { disabled: true }, h => {
          expect(h.native.disabled).toBe(true);
        });

        check('3b', 'disabled e riabilitato dal form', {}, async h => {
          expect(h.native.matches(':disabled')).toBe(false);
          await h.act(() => h.form.setDisabled(true));
          expect(h.native.matches(':disabled')).toBe(true); // the native attribute is the ARIA state
          if (control === 'input') {
            expect(h.host.querySelector('.input-group')!.classList).toContain('disabled');
          }
          await h.act(() => h.form.setDisabled(false));
          expect(h.native.matches(':disabled')).toBe(false);
        });

        check('4a', 'touched solo dopo il blur', {}, async h => {
          await h.enter(filled);
          expect(h.form.touched()).toBe(false);
          await h.blur();
          expect(h.form.touched()).toBe(true);
        });

        check('4b', 'dirty solo dopo una modifica utente', {}, async h => {
          await h.act(() => h.form.set(filled));
          expect(h.form.dirty()).toBe(false);
          await h.enter(other);
          expect(h.form.dirty()).toBe(true);
        });

        // formControlName is always inside a FormGroup: there `false` becomes `true`
        const falseMode = api === 'formControlName' ? ['invalid', 'valid'] : ['none', 'none'];
        const modes = [
          ['false', falseMode],
          ['true', ['invalid', 'valid']],
          ["'only-valid'", ['none', 'valid']],
          ["'only-invalid'", ['invalid', 'none']],
        ] as const;
        for (const [mode, [whenInvalid, whenValid]] of modes) {
          check(`5-${mode}`, 'validationMode', { required: true, attributes: `[validationMode]="${mode}"` }, async h => {
            expect(h.form.invalid()).toBe(true);
            expect(h.shownAs).toBe('none'); // not touched yet
            await h.act(() => h.form.markAllAsTouched());
            expect(h.shownAs).toBe(whenInvalid);
            expect(h.feedback).toBe(whenInvalid === 'invalid' ? 'it.errors.required-field' : undefined);
            await h.enter(filled);
            expect(h.form.invalid()).toBe(false);
            expect(h.shownAs).toBe(whenValid);
            expect(h.feedback).toBeUndefined();
          });
        }

        check('5-auto', 'validationMode diventa true dentro un form', { required: true, wrap: true }, async h => {
          await h.act(() => h.form.markAllAsTouched());
          expect(h.shownAs).toBe('invalid');
        });

        if (control === 'input') {
          const errorKind = (h: Harness) => h.form.errorKinds();

          check('6-max', 'validator del componente: max (percentage)', { initial: 5, attributes: 'type="number" percentage' }, async h => {
            expect(h.form.invalid()).toBe(false);
            await h.enter(150);
            expect(errorKind(h)).toEqual(['max']);
            await h.act(() => h.form.set(50));
            expect(h.form.invalid()).toBe(false);
            await h.act(() => h.form.set(200));
            expect(errorKind(h)).toEqual(['max']);
          });

          check('6-email', 'validator del componente: type="email"', { attributes: 'type="email"' }, async h => {
            await h.enter('non-email');
            expect(errorKind(h)).toContain('invalidEmail'); // ItValidators.email also returns `email`
            await h.enter('nome@example.it');
            expect(h.form.invalid()).toBe(false);
          });
        }

        check('7a', 'reset() con valore pulisce stato e vista', { required: true, attributes: '[validationMode]="true"' }, async h => {
          await h.enter(filled);
          await h.act(() => h.form.markAllAsTouched());
          expect(h.shownAs).toBe('valid');
          await h.act(() => h.form.reset(empty));
          expect(h.form.touched()).toBe(false);
          expect(h.form.dirty()).toBe(false);
          expect(h.shown).toBe(empty);
          expect(h.shownAs).toBe('none');
        });

        check('7b', 'markAllAsTouched() mostra gli errori', { required: true, attributes: '[validationMode]="true"' }, async h => {
          await h.act(() => h.form.markAllAsTouched());
          expect(h.shownAs).toBe('invalid');
        });

        check('7c', "setValue() dopo una modifica dell'utente", { initial: filled }, async h => {
          await h.enter(other);
          await h.act(() => h.form.set(filled));
          expect(h.shown).toBe(filled);
          expect(h.form.value()).toBe(filled);
        });

        check('8', 'ciclo completo senza errori in console', { required: true, wrap: true }, async h => {
          await h.enter(filled);
          await h.blur();
          await h.act(() => h.form.setDisabled(true));
          await h.act(() => h.form.setDisabled(false));
          await h.act(() => h.form.set(empty));
          await h.act(() => h.form.reset(filled));
          expect(h.shown).toBe(filled);
        });
      });
    });
  });
});
