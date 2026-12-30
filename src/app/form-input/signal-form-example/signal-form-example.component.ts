import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, minLength, required } from '@angular/forms/signals';
import { itCap } from 'design-angular-kit/validators/signals/it-validators';

interface UserData {
  name: string;
  cap: string;
}

@Component({
  selector: 'it-signal-form-example',
  templateUrl: './signal-form-example.component.html',
  styleUrls: ['./signal-form-example.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class SignalFormExampleComponent {
  readonly userModel = signal<UserData>({ name: '', cap: '' });
  readonly savedValue = signal<UserData | undefined>(undefined);

  readonly userForm = form(
    this.userModel,
    path => {
      required(path.name, { message: 'Il nome è obbligatorio' });
      minLength(path.name, 3, { message: 'Il nome deve avere almeno 3 caratteri' });
      required(path.cap, { message: 'Il CAP è obbligatorio' });
      itCap(path.cap, { message: 'Il CAP deve essere di 5 cifre' });
    },
    {
      submission: {
        // Eseguita solo se il form è valido
        action: async () => this.savedValue.set(this.userModel()),
      },
    }
  );
}
