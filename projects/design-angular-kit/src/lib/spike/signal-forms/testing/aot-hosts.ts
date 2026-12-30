import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { ItSpikeCheckboxAComponent } from '../hybrid/checkbox-a.component';
import { ItSpikeInputAComponent } from '../hybrid/input-a.component';
import { ItSpikeCheckboxBComponent } from '../pure/checkbox-b.component';
import { ItSpikeInputBComponent } from '../pure/input-b.component';

/**
 * Strict AOT type-check of every binding of the matrix (the specs run in JIT, which does not check templates):
 * `npx ngc -p projects/design-angular-kit/src/lib/spike/signal-forms/tsconfig.aot.json`
 */
@Component({
  selector: 'it-spike-aot-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    FormsModule,
    ReactiveFormsModule,
    ItSpikeCheckboxAComponent,
    ItSpikeCheckboxBComponent,
    ItSpikeInputAComponent,
    ItSpikeInputBComponent,
  ],
  template: `
    <it-spike-checkbox-a [formField]="form.accept" validationMode="only-valid" />
    <it-spike-checkbox-b [formField]="form.accept" validationMode="only-valid" />
    <it-spike-input-a [formField]="form.name" plaintext />
    <it-spike-input-b [formField]="form.name" plaintext />

    <form [formGroup]="group">
      <it-spike-checkbox-a formControlName="accept" />
      <it-spike-checkbox-b formControlName="accept" />
      <it-spike-input-a formControlName="amount" type="number" [min]="0" />
      <it-spike-input-b formControlName="amount" type="number" [min]="0" />
      <it-spike-checkbox-a [formControl]="group.controls.accept" />
      <it-spike-checkbox-b [formControl]="group.controls.accept" />
      <it-spike-input-a [formControl]="group.controls.amount" />
      <it-spike-input-b [formControl]="group.controls.amount" />
    </form>

    <it-spike-checkbox-a [(ngModel)]="accept" [disabled]="true" />
    <it-spike-checkbox-b [(ngModel)]="accept" [disabled]="true" />
    <it-spike-input-a [(ngModel)]="name" required />
    <it-spike-input-b [(ngModel)]="name" required />
  `,
})
export class ItSpikeAotHostComponent {
  readonly form = form(signal({ accept: false, name: '' }));
  readonly group = new FormGroup({
    accept: new FormControl(false, { nonNullable: true }),
    amount: new FormControl<number | null>(null),
  });
  readonly accept = signal(false);
  readonly name = signal('');
}
