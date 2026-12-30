import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { TranslateModule } from '@ngx-translate/core';
import { InputControlType } from '../../../interfaces/form';
import { incrementValue, InputValue, readNativeValue, syncNativeValue, toOptionalNumber, uniqueId } from '../shared/native';
import { ItSpikeTypeValidatorsDirective } from '../shared/type-validators.directive';
import { ItSpikePureControl } from './pure-control';

@Component({
  selector: 'it-spike-input-b',
  templateUrl: '../shared/input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule],
  hostDirectives: [{ directive: ItSpikeTypeValidatorsDirective, inputs: ['type', 'min', 'max', 'percentage'] }],
  host: { '[attr.id]': 'null' },
})
export class ItSpikeInputBComponent extends ItSpikePureControl implements FormValueControl<InputValue> {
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
  /** Replaces `readonly="plaintext"`: the contract wants `readonly: boolean` */
  readonly plaintext = input(false, { transform: booleanAttribute });

  // FormUiControl
  /** The contract types them as the value (`InputSignal` is invariant): `input<number>()` does not compile */
  readonly min = input<string | number>();
  readonly max = input<string | number>();
  readonly minLength = input<number>();
  readonly maxLength = input<number>();
  readonly pattern = input<readonly RegExp[]>([]);

  readonly value = model<InputValue>('');
  protected readonly nativeName = () => this.name() || null;
  protected readonly isPlaintext = this.plaintext;
  protected readonly isReadonly = computed(() => this.plaintext() || this.readonly());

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
    this.value.set(readNativeValue(event.target as HTMLInputElement));
  }

  protected incrementNumber(decrease = false): void {
    this.value.set(incrementValue(this.value(), this.step(), decrease, this.minNumber(), this.maxNumber()));
  }
}
