import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItAutocompleteComponent } from './autocomplete.component';
import { tb_base } from '../../../../test';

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

  describe('source', () => {
    const search = async (query: string): Promise<string[]> => {
      const element = fixture.nativeElement as HTMLElement;
      const input = element.querySelector('input') as HTMLInputElement;
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 50));
      return Array.from(element.querySelectorAll('li[role="option"]')).map(option => option.firstChild?.textContent?.trim() ?? '');
    };

    it('should filter the elements ignoring the case', async () => {
      fixture.componentRef.setInput('source', ['Roma', 'Milano', 'Cremona']);
      fixture.detectChanges();
      expect(await search('rO')).toEqual(['Roma']);
      expect(await search('m')).toEqual(['Roma', 'Milano', 'Cremona']);
    });

    it('should use the elements received after the creation', async () => {
      fixture.componentRef.setInput('source', ['Roma']);
      fixture.detectChanges();
      expect(await search('r')).toEqual(['Roma']);

      fixture.componentRef.setInput('source', ['Torino', 'Bari']);
      fixture.detectChanges();
      expect(await search('ri')).toEqual(['Torino', 'Bari']);
    });

    it('should use a function received after the creation', async () => {
      fixture.componentRef.setInput('source', (query: string, populateResults: (results: string[]) => void) =>
        populateResults([`${query}!`])
      );
      fixture.detectChanges();
      expect(await search('ro')).toEqual(['ro!']);
    });
  });
});
