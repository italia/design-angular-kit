import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, FormRoot } from '@angular/forms/signals';
import { TranslateModule } from '@ngx-translate/core';
import { ItButtonDirective, ItInputComponent } from 'projects/design-angular-kit/src/public_api';

import { SignalFormExampleComponent } from './signal-form-example.component';

describe('SignalFormExampleComponent', () => {
  let component: SignalFormExampleComponent;
  let fixture: ComponentFixture<SignalFormExampleComponent>;

  const submit = async () => {
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SignalFormExampleComponent],
      imports: [FormField, FormRoot, ItButtonDirective, ItInputComponent, TranslateModule.forRoot()],
    }).compileComponents();

    fixture = TestBed.createComponent(SignalFormExampleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the errors and not save when submitted with invalid data', async () => {
    expect(fixture.nativeElement.querySelectorAll('.is-invalid').length).toBe(0);
    await submit();

    expect(fixture.nativeElement.querySelectorAll('.is-invalid').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Il nome è obbligatorio');
    expect(fixture.nativeElement.textContent).toContain('Il CAP è obbligatorio');
    expect(component.savedValue()).toBeUndefined();
  });

  it('should save valid data', async () => {
    component.userModel.set({ name: 'Mario', cap: '00100' });
    await submit();

    expect(component.savedValue()).toEqual({ name: 'Mario', cap: '00100' });
  });
});
