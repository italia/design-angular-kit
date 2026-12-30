import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { ItSpikeInputAComponent } from '../hybrid/input-a.component';
import { ItSpikeCheckboxBComponent } from '../pure/checkbox-b.component';
import { ItSpikeInputBComponent } from '../pure/input-b.component';

/**
 * What the compiler rejects (three NG8022) and what it lets through:
 * `npx ngc -p projects/design-angular-kit/src/lib/spike/signal-forms/tsconfig.aot-forbidden.json`
 */
@Component({
  selector: 'it-spike-aot-forbidden',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, ReactiveFormsModule, ItSpikeInputAComponent, ItSpikeInputBComponent, ItSpikeCheckboxBComponent],
  template: `
    <!-- A is a ControlValueAccessor: these compile, although the field overwrites readonly -->
    <it-spike-input-a [formField]="form" readonly="plaintext" />
    <it-spike-input-a [formField]="form" [min]="3" />

    <!-- B is a FormUiControl: NG8022 -->
    <it-spike-input-b [formField]="form" readonly />
    <it-spike-input-b [formField]="form" [min]="3" />
    <it-spike-input-b [formField]="form" [disabled]="true" />

    <!-- Compiles, although the control is nullable and checked is a boolean model -->
    <it-spike-checkbox-b [formControl]="nullable" />
  `,
})
export class ItSpikeAotForbiddenComponent {
  readonly form = form(signal(''));
  readonly nullable = new FormControl(false);
}
