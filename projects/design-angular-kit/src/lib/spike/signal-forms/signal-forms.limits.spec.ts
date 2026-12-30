import { ChangeDetectionStrategy, Component, inject, model, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AbstractControl, FormControl, FormGroup, NG_VALIDATORS, NgControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  debounce,
  form,
  FormField,
  FormValueControl,
  maxError,
  min,
  minLength,
  required,
  transformedValue,
  validate,
} from '@angular/forms/signals';
import { compatForm, SignalFormControl } from '@angular/forms/signals/compat';
import { TranslateService } from '@ngx-translate/core';
import { ItInputComponent } from '../../components/form/input/input.component';
import { ItSpikeInputAComponent } from './hybrid/input-a.component';
import { ItSpikeInputBComponent } from './pure/input-b.component';
import { ENVIRONMENTS, Harness, mount } from './testing/harness';

/** Built outside `@Component`: the lint rules can't parse an inline template with `${}` */
const tag = (selector: string, attributes: string) => `<${selector} ${attributes} />`;

const PROTOTYPES = ['A', 'B'] as const;
const changeDetection = ChangeDetectionStrategy.OnPush;

describe.each(ENVIRONMENTS)('%s: limiti e alternative', environment => {
  describe.each(PROTOTYPES)('readonly e plaintext, variante %s', variant => {
    it("l'input `plaintext` separato funziona con [formField]", async () => {
      const h = await mount(environment, variant, 'input', 'formField', { initial: 'ciao', attributes: 'plaintext' });
      expect(h.native.classList).toContain('form-control-plaintext');
      expect(h.native.readOnly).toBe(true);
      h.expectClean();
    });
  });

  it("A: readonly='plaintext' resta valido con [formControl], ma [formField] lo sovrascrive con false", async () => {
    const options = { initial: 'ciao', attributes: `readonly="plaintext"` };
    const reactive = await mount(environment, 'A', 'input', 'formControl', options);
    expect(reactive.native.classList).toContain('form-control-plaintext');

    TestBed.resetTestingModule();
    const signals = await mount(environment, 'A', 'input', 'formField', options);
    expect(signals.native.classList).not.toContain('form-control-plaintext');
    expect(signals.native.readOnly).toBe(false);
  });

  describe.each(PROTOTYPES)('vincoli definiti dal form, variante %s', variant => {
    it('schema min(): errore nel form e attributo nativo impostato dal campo', async () => {
      const h = await mount(environment, variant, 'input', 'formField', {
        initial: 5,
        attributes: 'type="number" [validationMode]="true"',
        schema: path => min(path, 3),
      });
      expect(h.native.min).toBe('3');
      await h.enter(1);
      await h.blur();
      expect(h.form.errorKinds()).toContain('min');
      expect(h.shownAs).toBe('invalid');
      expect(h.feedback).toBe('it.errors.min-invalid');
      h.expectClean();
    });

    it('Validators.min(): stesso errore, ma il valore del vincolo non arriva al componente', async () => {
      const h = await mount(environment, variant, 'input', 'formControl', {
        initial: 1,
        attributes: 'type="number" [validationMode]="true"',
        validators: [Validators.min(3)],
      });
      await h.blur();
      expect(h.feedback).toBe('it.errors.min-invalid');
      expect(h.native.min).toBe('');
      h.expectClean();
    });
  });

  it('min=0 del componente: ignorato oggi, applicato dalla host directive', async () => {
    const options = { initial: 5, attributes: 'type="number" [min]="0"' };
    const invalidWith = async (variant: 'attuale' | 'A' | 'B') => {
      TestBed.resetTestingModule();
      const h = await mount(environment, variant, 'input', 'formControl', options);
      await h.enter(-1);
      return h.form.invalid();
    };
    expect(await invalidWith('attuale')).toBe(false);
    expect(await invalidWith('A')).toBe(true);
    expect(await invalidWith('B')).toBe(true);
  });

  it('un componente non può fornire NG_VALIDATORS e iniettare NgControl: dipendenza circolare', async () => {
    @Component({
      selector: 'it-spike-circular',
      template: '',
      changeDetection,
      providers: [{ provide: NG_VALIDATORS, useExisting: CircularComponent, multi: true }],
    })
    class CircularComponent {
      readonly ngControl = inject(NgControl, { self: true });
      validate = () => null;
    }
    @Component({
      imports: [CircularComponent, ReactiveFormsModule],
      template: '<it-spike-circular [formControl]="control" />',
      changeDetection,
    })
    class HostComponent {
      readonly control = new FormControl('');
    }
    await expect(Harness.create(environment, HostComponent)).rejects.toThrow(/NG0?200/);
  });

  it("alternativa transformedValue: segnala solo l'input dell'utente, non i valori scritti dal modello", async () => {
    @Component({
      selector: 'it-spike-parsed',
      template: '<input [value]="raw()" (input)="raw.set($any($event.target).value)" />',
      changeDetection,
    })
    class ParsedComponent implements FormValueControl<number> {
      readonly value = model(0);
      readonly raw = transformedValue(this.value, {
        parse: (text: string) => ({ value: Number(text), error: Number(text) > 100 ? maxError(100) : undefined }),
        format: value => String(value),
      });
    }
    @Component({ imports: [ParsedComponent, FormField], template: '<it-spike-parsed [formField]="form" />', changeDetection })
    class HostComponent {
      readonly model = signal(5);
      readonly form = form(this.model);
    }
    const h = await Harness.create(environment, HostComponent);
    const field = h.fixture.componentInstance.form;
    await h.enter(150);
    expect(field().invalid()).toBe(true);
    await h.enter(50);
    expect(field().invalid()).toBe(false);
    await h.act(() => field().value.set(200));
    expect(field().invalid()).toBe(false);
    h.expectClean();
  });

  it('`touched` come model() non segna il campo come touched: serve l’output `touch`', async () => {
    @Component({ selector: 'it-spike-touched', template: '<input (blur)="touched.set(true)" />', changeDetection })
    class TouchedModelComponent implements FormValueControl<string> {
      readonly value = model('');
      readonly touched = model(false);
    }
    @Component({ imports: [TouchedModelComponent, FormField], template: '<it-spike-touched [formField]="form" />', changeDetection })
    class HostComponent {
      readonly form = form(signal(''));
    }
    const h = await Harness.create(environment, HostComponent);
    await h.blur();
    expect(h.fixture.componentInstance.form().touched()).toBe(false);
  });

  describe('reattività sul control esterno', () => {
    it.each([
      ['A', 'valid'], // stale: no event is emitted: nothing public tells A to read the control again
      ['B', 'invalid'], // the Angular directive reads internal signals of the control
    ] as const)('variante %s: setErrors({ emitEvent: false }) -> %s', async (variant, expected) => {
      const h = await mount(environment, variant, 'input', 'formControl', { initial: 'ciao', attributes: '[validationMode]="true"' });
      await h.act(() => h.form.markAllAsTouched());
      expect(h.shownAs).toBe('valid');
      await h.act(() => h.form.control!().setErrors({ server: true }, { emitEvent: false }));
      expect(h.shownAs).toBe(expected);
    });

    it.each([
      ['A', ItSpikeInputAComponent],
      ['B', ItSpikeInputBComponent],
    ] as const)('variante %s: segue un FormControl sostituito', async (variant, component) => {
      @Component({
        imports: [component, ReactiveFormsModule],
        template: tag(`it-spike-input-${variant.toLowerCase()}`, '[formControl]="control()" validationMode="only-invalid"'),
        changeDetection,
      })
      class HostComponent {
        readonly first = new FormControl('uno');
        readonly second = new FormControl('', Validators.required);
        readonly control = signal<FormControl>(this.first);
      }
      const h = await Harness.create(environment, HostComponent);
      const { first, second, control } = h.fixture.componentInstance;
      await h.act(() => control.set(second));
      expect(h.shown).toBe('');
      await h.blur();
      expect([first.touched, second.touched]).toEqual([false, true]);
      expect(h.shownAs).toBe('invalid');
      await h.enter('due');
      expect([first.value, second.value]).toEqual(['uno', 'due']);
      h.expectClean();
    });

    it.each([
      ['attuale', 'it-input', ItInputComponent, true],
      ['A', 'it-spike-input-a', ItSpikeInputAComponent, false],
      ['B', 'it-spike-input-b', ItSpikeInputBComponent, false],
    ] as const)(
      'variante %s: validator del componente ancora attivi dopo la distruzione? (attuale sì, A e B no)',
      async (_, selector, component, leaked) => {
        const template = '@if (visible()) {' + tag(selector, 'type="email" [formControl]="control"') + '}';
        @Component({
          imports: [component, ReactiveFormsModule],
          template,
          changeDetection,
        })
        class HostComponent {
          readonly visible = signal(true);
          readonly control = new FormControl('non-email');
        }
        const h = await Harness.create(environment, HostComponent);
        const { visible, control } = h.fixture.componentInstance;
        await h.act(() => visible.set(false));
        control.updateValueAndValidity();
        expect(control.invalid).toBe(leaked);
      }
    );
  });

  describe.each(PROTOTYPES)('altri comportamenti, variante %s', variant => {
    it("updateOn: 'blur' e debounce('blur')", async () => {
      const component = variant === 'A' ? ItSpikeInputAComponent : ItSpikeInputBComponent;
      const selector = `it-spike-input-${variant.toLowerCase()}`;
      @Component({ imports: [component, ReactiveFormsModule], template: tag(selector, '[formControl]="control"'), changeDetection })
      class ReactiveHostComponent {
        readonly control = new FormControl('', { updateOn: 'blur' });
        read = () => this.control.value;
      }
      @Component({ imports: [component, FormField], template: tag(selector, '[formField]="form"'), changeDetection })
      class SignalHostComponent {
        readonly model = signal('');
        readonly form = form(this.model, path => debounce(path, 'blur'));
        read = () => this.model();
      }
      for (const host of [ReactiveHostComponent, SignalHostComponent]) {
        TestBed.resetTestingModule();
        const h = await Harness.create<{ read(): string | null }>(environment, host);
        await h.enter('ciao');
        expect(h.fixture.componentInstance.read()).toBe('');
        await h.blur();
        expect(h.fixture.componentInstance.read()).toBe('ciao');
        h.expectClean();
      }
    });

    it.each(['checkbox', 'input'] as const)('%s: reset() senza valore scrive null in Reactive Forms', async control => {
      const h = await mount(environment, variant, control, 'formControl', { initial: control === 'checkbox' ? true : 'ciao' });
      await h.act(() => h.form.control!().reset());
      expect(h.form.value()).toBeNull();
      expect(h.shown).toBe(control === 'checkbox' ? false : '');
      h.expectClean();
    });

    it('usa ValidationError.message, poi le chiavi i18n con i parametri, e segue la lingua', async () => {
      const h = await mount(environment, variant, 'input', 'formField', {
        initial: '',
        attributes: '[validationMode]="true"',
        schema: path => {
          validate(path, ({ value }) => (value() === 'no' ? { kind: 'custom', message: 'Messaggio del form' } : undefined));
          minLength(path, 5);
          required(path);
        },
      });
      const translate = TestBed.inject(TranslateService);
      await h.act(() => {
        translate.setTranslation('it', { it: { errors: { 'min-length-invalid': 'minimo {{min}}' } } });
        translate.setTranslation('en', { it: { errors: { 'min-length-invalid': 'at least {{min}}' } } });
        translate.use('it');
      });
      await h.blur();
      await h.enter('si');
      expect(h.feedback).toBe('minimo 5');
      await h.act(() => translate.use('en'));
      expect(h.feedback).toBe('at least 5');
      await h.enter('no');
      expect(h.feedback).toBe('Messaggio del form');
    });

    it('minlength di Reactive Forms usa la stessa chiave i18n di minLength', async () => {
      const h = await mount(environment, variant, 'input', 'formControl', {
        initial: 'si',
        attributes: '[validationMode]="true"',
        validators: [Validators.minLength(5)],
      });
      await h.blur();
      expect(h.form.errorKinds()).toEqual(['minlength']);
      expect(h.feedback).toBe('it.errors.min-length-invalid');
    });

    it('compat: SignalFormControl in un FormGroup e compatForm con un FormControl', async () => {
      const component = variant === 'A' ? ItSpikeInputAComponent : ItSpikeInputBComponent;
      const selector = `it-spike-input-${variant.toLowerCase()}`;
      @Component({ imports: [component, FormField], template: tag(selector, 'type="number" [formField]="field"'), changeDetection })
      class SignalFormControlHostComponent {
        readonly control = new SignalFormControl<number | null>(5, path => min(path, 3));
        readonly group = new FormGroup<{ field: AbstractControl }>({ field: this.control });
        readonly field = this.control.fieldTree;
      }
      @Component({ imports: [component, FormField], template: tag(selector, 'type="number" [formField]="field"'), changeDetection })
      class CompatFormHostComponent {
        readonly control = new FormControl<number | null>(5, Validators.min(3));
        readonly group = this.control;
        readonly field = compatForm(signal({ field: this.control })).field;
      }
      for (const host of [SignalFormControlHostComponent, CompatFormHostComponent]) {
        TestBed.resetTestingModule();
        const h = await Harness.create<SignalFormControlHostComponent | CompatFormHostComponent>(environment, host);
        const { control, group } = h.fixture.componentInstance;
        expect(h.shown).toBe('5');
        await h.enter(1);
        expect(control.value).toBe(1);
        expect(group.invalid).toBe(true);
        await h.act(() => control.setValue(7));
        expect(h.shown).toBe('7');
        h.expectClean();
      }
    });

    it('pulsanti +/- rispettano min e max', async () => {
      const h = await mount(environment, variant, 'input', 'formControl', { initial: 99, attributes: 'type="number" percentage' });
      const add = h.host.querySelector<HTMLButtonElement>('.input-number-add')!;
      await h.act(() => add.click());
      await h.act(() => add.click());
      expect(h.form.value()).toBe(100);
      expect(h.shown).toBe('100');
      await h.act(() => h.form.setDisabled(true));
      expect(add.disabled).toBe(true);
    });
  });

  it('checkbox: required() rifiuta false in Signal Forms, Validators.required no', async () => {
    const signals = await mount(environment, 'B', 'checkbox', 'formField', { initial: false, schema: path => required(path) });
    expect(signals.form.invalid()).toBe(true);
    TestBed.resetTestingModule();
    const reactive = await mount(environment, 'B', 'checkbox', 'formControl', { initial: false, validators: [Validators.required] });
    expect(reactive.form.invalid()).toBe(false);
  });
});
