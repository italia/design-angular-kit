import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, input, model, viewChild } from '@angular/core';
import { FormCheckboxControl } from '@angular/forms/signals';
import { syncNativeChecked, uniqueId } from '../shared/native';
import { ItSpikePureControl } from './pure-control';

@Component({
  selector: 'it-spike-checkbox-b',
  templateUrl: '../shared/checkbox.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { '[attr.id]': 'null' },
})
export class ItSpikeCheckboxBComponent extends ItSpikePureControl implements FormCheckboxControl {
  readonly id = input(uniqueId('checkbox'));
  readonly toggle = input(false, { transform: booleanAttribute });
  readonly inline = input(false, { transform: booleanAttribute });
  readonly group = input(false, { transform: booleanAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });

  readonly checked = model(false);
  protected readonly nativeName = () => this.name() || null;

  private readonly native = viewChild<ElementRef<HTMLInputElement>>('native');

  constructor() {
    super();
    syncNativeChecked(this.native, this.checked);
  }

  protected onNativeChange(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }
}
