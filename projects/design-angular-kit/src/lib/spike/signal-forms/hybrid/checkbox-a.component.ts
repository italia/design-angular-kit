import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, input, linkedSignal, viewChild } from '@angular/core';
import { syncNativeChecked, uniqueId } from '../shared/native';
import { ItSpikeHybridControl } from './hybrid-control';

@Component({
  selector: 'it-spike-checkbox-a',
  templateUrl: '../shared/checkbox.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { '[attr.id]': 'null' },
})
export class ItSpikeCheckboxAComponent extends ItSpikeHybridControl<boolean> {
  readonly id = input(uniqueId('checkbox'));
  readonly toggle = input(false, { transform: booleanAttribute });
  readonly inline = input(false, { transform: booleanAttribute });
  readonly group = input(false, { transform: booleanAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly checked = input<boolean | undefined, unknown>(undefined, { transform: booleanAttribute });

  /** `checked` is the initial value; a bound form overwrites it through `writeValue` */
  readonly value = linkedSignal<boolean | null | undefined>(() => this.checked());
  protected readonly nativeName = () => null;

  private readonly native = viewChild<ElementRef<HTMLInputElement>>('native');

  constructor() {
    super();
    syncNativeChecked(this.native, this.value);
  }

  protected onNativeChange(event: Event): void {
    this.commit((event.target as HTMLInputElement).checked);
  }
}
