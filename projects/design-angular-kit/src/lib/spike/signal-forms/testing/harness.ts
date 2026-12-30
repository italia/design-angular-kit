import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  EnvironmentProviders,
  ErrorHandler,
  NgZone,
  provideCheckNoChangesConfig,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  signal,
  Type,
  viewChild,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  NG_VALIDATORS,
  NgModel,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { disabled, form, FormField, FormRoot, required, SchemaPath, ValidationError } from '@angular/forms/signals';
import { tb_base } from '../../../../test';
import { ItCheckboxComponent } from '../../../components/form/checkbox/checkbox.component';
import { ItInputComponent } from '../../../components/form/input/input.component';
import { ItSpikeCheckboxAComponent } from '../hybrid/checkbox-a.component';
import { ItSpikeInputAComponent } from '../hybrid/input-a.component';
import { ItSpikeCheckboxBComponent } from '../pure/checkbox-b.component';
import { ItSpikeInputBComponent } from '../pure/input-b.component';

export const VARIANTS = ['attuale', 'A', 'B'] as const;
export const CONTROLS = ['checkbox', 'input'] as const;
export const APIS = ['formField', 'formControl', 'formControlName', 'ngModel'] as const;
export const ENVIRONMENTS = ['zoneless', 'zone'] as const;

export type Variant = (typeof VARIANTS)[number];
export type Control = (typeof CONTROLS)[number];
export type Api = (typeof APIS)[number];
export type Environment = (typeof ENVIRONMENTS)[number];

const COMPONENTS: Record<Variant, Record<Control, [selector: string, type: Type<unknown>]>> = {
  attuale: { checkbox: ['it-checkbox', ItCheckboxComponent], input: ['it-input', ItInputComponent] },
  A: { checkbox: ['it-spike-checkbox-a', ItSpikeCheckboxAComponent], input: ['it-spike-input-a', ItSpikeInputAComponent] },
  B: { checkbox: ['it-spike-checkbox-b', ItSpikeCheckboxBComponent], input: ['it-spike-input-b', ItSpikeInputBComponent] },
};

/** Angular has no `requiredTrue` for template-driven custom components */
@Directive({
  selector: '[itSpikeRequiredTrue]',
  providers: [{ provide: NG_VALIDATORS, useValue: Validators.requiredTrue, multi: true }],
})
class RequiredTrueDirective {}

export interface HostOptions {
  initial: unknown;
  /** Extra attributes for the component */
  attributes?: string;
  /** `required` defined by the form */
  required?: boolean;
  /** Wrap in a `<form>` (always true for `formControlName`) */
  wrap?: boolean;
  disabled?: boolean;
  validators?: ValidatorFn[];
  schema?: (path: SchemaPath<any>) => void;
}

/** What the tests need from each forms API */
interface Host {
  value(): unknown;
  set(value: unknown): void;
  setDisabled(isDisabled: boolean): void;
  touched(): boolean;
  dirty(): boolean;
  invalid(): boolean;
  errorKinds(): string[];
  reset(value: unknown): void;
  markAllAsTouched(): void;
  control?(): AbstractControl;
}

const fromControl = (control: () => AbstractControl): Host => ({
  control,
  value: () => control().value,
  set: value => control().setValue(value),
  setDisabled: isDisabled => (isDisabled ? control().disable() : control().enable()),
  touched: () => control().touched,
  dirty: () => control().dirty,
  invalid: () => control().invalid,
  errorKinds: () => Object.keys(control().errors ?? {}),
  reset: value => control().reset(value),
  markAllAsTouched: () => control().root.markAllAsTouched(),
});

abstract class HostBase {
  abstract readonly api: Host;
}

function createHost(variant: Variant, controlName: Control, api: Api, options: HostOptions): Type<HostBase> {
  const [selector, component] = COMPONENTS[variant][controlName];
  const base = { selector: 'it-spike-host', changeDetection: ChangeDetectionStrategy.OnPush };
  const element = (binding: string) => `<${selector} ${binding} label="Etichetta" ${options.attributes ?? ''}></${selector}>`;
  const wrap = (open: string, content: string, always = false) => (always || options.wrap ? `<form ${open}>${content}</form>` : content);

  if (api === 'formField') {
    @Component({
      ...base,
      imports: [FormField, FormRoot, component],
      template: wrap('[formRoot]="form"', element('[formField]="form.field"')),
    })
    class SignalHost extends HostBase {
      readonly model = signal<{ field: any }>({ field: options.initial });
      readonly isDisabled = signal(!!options.disabled);
      readonly form = form(this.model, path => {
        disabled(path.field, { when: () => this.isDisabled() });
        if (options.required) {
          required(path.field);
        }
        options.schema?.(path.field);
      });
      readonly api: Host = {
        value: () => this.model().field,
        set: value => this.form.field().value.set(value),
        setDisabled: isDisabled => this.isDisabled.set(isDisabled),
        touched: () => this.form.field().touched(),
        dirty: () => this.form.field().dirty(),
        invalid: () => this.form.field().invalid(),
        errorKinds: () =>
          this.form
            .field()
            .errors()
            .map((error: ValidationError) => error.kind),
        reset: value => this.form.field().reset(value),
        markAllAsTouched: () => this.form().markAsTouched(),
      };
    }
    return SignalHost;
  }

  if (api === 'ngModel') {
    const requiredAttribute = !options.required ? '' : controlName === 'checkbox' ? 'itSpikeRequiredTrue' : 'required';
    @Component({
      ...base,
      imports: [FormsModule, RequiredTrueDirective, component],
      template: wrap('', element(`name="field" [(ngModel)]="model" [disabled]="isDisabled()" ${requiredAttribute}`)),
    })
    class TemplateDrivenHost extends HostBase {
      readonly model = signal(options.initial);
      readonly isDisabled = signal(!!options.disabled);
      readonly ngModel = viewChild.required(NgModel);
      readonly api: Host = {
        ...fromControl(() => this.ngModel().control),
        value: () => this.model(),
        set: value => this.model.set(value),
        setDisabled: isDisabled => this.isDisabled.set(isDisabled),
      };
    }
    return TemplateDrivenHost;
  }

  const binding = api === 'formControl' ? '[formControl]="control"' : 'formControlName="field"';
  @Component({
    ...base,
    imports: [ReactiveFormsModule, component],
    template: wrap('[formGroup]="group"', element(binding), api === 'formControlName'),
  })
  class ReactiveHost extends HostBase {
    readonly control = new FormControl({ value: options.initial, disabled: !!options.disabled }, [
      ...(options.required ? [controlName === 'checkbox' ? Validators.requiredTrue : Validators.required] : []),
      ...(options.validators ?? []),
    ]);
    readonly group = new FormGroup({ field: this.control });
    readonly api = fromControl(() => this.control);
  }
  return ReactiveHost;
}

const CHANGE_DETECTION: Record<Environment, () => EnvironmentProviders> = {
  zoneless: () => provideZonelessChangeDetection(),
  zone: () => provideZoneChangeDetection(),
};

/** Never calls `detectChanges()`: the view must update by itself, as in an application. */
export class Harness<T = HostBase> {
  readonly problems: unknown[] = [];
  fixture!: ComponentFixture<T>;

  static async create<T>(environment: Environment, host: Type<T>): Promise<Harness<T>> {
    const harness = new Harness<T>();
    const record = (...args: unknown[]) => {
      // NG0914: the test builder always loads zone.js, also for the zoneless run
      if (!String(args[0]).includes('NG0914')) {
        harness.problems.push(args);
      }
    };
    vi.spyOn(console, 'error').mockImplementation(record);
    vi.spyOn(console, 'warn').mockImplementation(record);

    TestBed.configureTestingModule({
      rethrowApplicationErrors: false,
      providers: [
        ...tb_base.providers,
        CHANGE_DETECTION[environment](),
        provideCheckNoChangesConfig({ exhaustive: true }),
        { provide: ErrorHandler, useValue: { handleError: record } },
      ],
    });
    harness.fixture = TestBed.createComponent(host);
    harness.fixture.autoDetectChanges();
    await harness.settle();
    return harness;
  }

  get form(): Host {
    return (this.fixture.componentInstance as HostBase).api;
  }

  get host(): HTMLElement {
    return this.fixture.nativeElement;
  }

  get native(): HTMLInputElement {
    return this.host.querySelector('input')!;
  }

  get shownAs(): 'invalid' | 'valid' | 'none' {
    const classes = this.native.classList;
    if (classes.contains('is-invalid')) {
      return 'invalid';
    }
    return classes.contains('is-valid') || classes.contains('just-validate-success-field') ? 'valid' : 'none';
  }

  get feedback(): string | undefined {
    return this.host.querySelector('.form-feedback')?.textContent?.trim();
  }

  /** The value shown to the user */
  get shown(): unknown {
    return this.native.type === 'checkbox' ? this.native.checked : this.native.value;
  }

  async act(action: () => void): Promise<void> {
    TestBed.inject(NgZone).run(action);
    await this.settle();
  }

  /** User interaction: from native events only */
  enter(value: unknown): Promise<void> {
    return this.act(() => {
      if (this.native.type === 'checkbox') {
        if (this.native.checked !== value) {
          this.native.click();
        }
        return;
      }
      this.native.value = String(value);
      this.native.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  blur(): Promise<void> {
    return this.act(() => this.native.dispatchEvent(new Event('blur')));
  }

  async settle(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve)); // NgModel works in untracked promises
    await this.fixture.whenStable();
  }

  expectClean(): void {
    expect(this.problems.map(String).join('\n')).toBe('');
  }
}

export const mount = (environment: Environment, variant: Variant, control: Control, api: Api, options: HostOptions): Promise<Harness> =>
  Harness.create(environment, createHost(variant, control, api, options));
