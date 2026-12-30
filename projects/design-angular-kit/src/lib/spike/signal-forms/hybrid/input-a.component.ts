import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { InputControlType } from '../../../interfaces/form';
import { incrementValue, InputValue, readNativeValue, syncNativeValue, toOptionalNumber, uniqueId } from '../shared/native';
import { ItSpikeTypeValidatorsDirective } from '../shared/type-validators.directive';
import { ItSpikeHybridControl } from './hybrid-control';

@Component({
  selector: 'it-spike-input-a',
  templateUrl: '../shared/input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule],
  hostDirectives: [{ directive: ItSpikeTypeValidatorsDirective, inputs: ['type', 'min', 'max', 'percentage'] }],
  host: { '[attr.id]': 'null' },
})
export class ItSpikeInputAComponent extends ItSpikeHybridControl<string | number> {
  readonly id = input(uniqueId('input'));
  readonly type = input<InputControlType>('text');
  readonly placeholder = input('');
  readonly description = input<string>();
  readonly minDate = input<string>();
  readonly maxDate = input<string | undefined>('9999-12-31');
  readonly step = input<number | 'any'>();
  readonly currency = input(false, { transform: booleanAttribute });
  readonly percentage = input(false, { transform: booleanAttribute });
  readonly symbol = input<string>();
  readonly adaptive = input(false, { transform: booleanAttribute });
  readonly autocomplete = input<string>();
  /** Not `input<number>()`: AOT checks them against the field type, and a string field would not compile */
  readonly min = input<string | number>();
  readonly max = input<string | number>();
  /** Same union as `it-input`. With `[formField]` the directive overwrites it with the field boolean: use `plaintext` there. */
  readonly readonly = input<boolean | 'plaintext' | undefined>();
  readonly plaintext = input(false, { transform: booleanAttribute });

  readonly value = signal<InputValue>(undefined);
  protected readonly nativeName = () => null;
  protected readonly isPlaintext = computed(() => this.plaintext() || this.readonly() === 'plaintext');
  protected readonly isReadonly = computed(() => this.isPlaintext() || !!this.readonly());

  protected readonly isActiveLabel = computed(
    () => !!this.value() || this.value() === 0 || !!this.placeholder() || ['date', 'time', 'color'].includes(this.type())
  );
  protected readonly minNumber = computed(() => toOptionalNumber(this.min()) ?? (this.percentage() ? 0 : undefined));
  protected readonly maxNumber = computed(() => toOptionalNumber(this.max()) ?? (this.percentage() ? 100 : undefined));

  private readonly native = viewChild<ElementRef<HTMLInputElement>>('native');

  constructor() {
    super();
    syncNativeValue(this.native, this.value);
  }

  protected onNativeInput(event: Event): void {
    this.commit(readNativeValue(event.target as HTMLInputElement));
  }

  protected incrementNumber(decrease = false): void {
    this.commit(incrementValue(this.value(), this.step(), decrease, this.minNumber(), this.maxNumber()));
  }
}
