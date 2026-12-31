import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { ItAutocompleteComponent } from './autocomplete.component';
import { tb_base } from '../../../../test';

@Component({
  template: `<it-autocomplete [formControl]="control"></it-autocomplete>`,
  imports: [ItAutocompleteComponent, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class AutocompleteHostComponent {
  readonly control = new FormControl({ value: '', disabled: true });
}

describe('ItAutocompleteComponent', () => {
  let component: ItAutocompleteComponent;
  let fixture: ComponentFixture<ItAutocompleteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule(tb_base).compileComponents();

    fixture = TestBed.createComponent(ItAutocompleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render label with id matching id-label pattern when label is provided', () => {
    fixture.componentRef.setInput('label', 'Categoria');
    fixture.detectChanges();
    const labelEl = (fixture.nativeElement as HTMLElement).querySelector('label');
    expect(labelEl).toBeTruthy();
    expect(labelEl?.id).toBe(`${component.id}-label`);
    expect(labelEl?.textContent?.trim()).toBe('Categoria');
  });

  it('should NOT render label element when label is not provided', () => {
    fixture.componentRef.setInput('label', undefined);
    fixture.detectChanges();
    const labelEl = (fixture.nativeElement as HTMLElement).querySelector('label');
    expect(labelEl).toBeNull();
  });

  it('should clear visual input value when writeValue receives null', () => {
    // Simulate the internal _inputEl being set (as _findInput does after DOM init)
    const fakeInput = document.createElement('input');
    fakeInput.value = 'Roma';
    (component as any)._inputEl = fakeInput;

    component.writeValue(null);
    expect(fakeInput.value).toBe('');
  });

  it('should clear visual input value when writeValue receives empty string', () => {
    const fakeInput = document.createElement('input');
    fakeInput.value = 'Milano';
    (component as any)._inputEl = fakeInput;

    component.writeValue('');
    expect(fakeInput.value).toBe('');
  });

  it('should NOT clear visual input value when writeValue receives a non-empty string', () => {
    const fakeInput = document.createElement('input');
    fakeInput.value = 'Torino';
    (component as any)._inputEl = fakeInput;

    component.writeValue('Napoli');
    expect(fakeInput.value).toBe('Torino');
  });

  it('should toggle the input when the disabled attribute changes', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.disabled).toBe(false);

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(input.disabled).toBe(true);

    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(input.disabled).toBe(false);
  });

  it('should follow the disabled state of the form control', () => {
    const hostFixture = TestBed.createComponent(AutocompleteHostComponent);
    hostFixture.detectChanges();

    const input: HTMLInputElement = hostFixture.nativeElement.querySelector('input');
    expect(input.disabled).toBe(true);

    hostFixture.componentInstance.control.enable();
    expect(input.disabled).toBe(false);
  });
});
