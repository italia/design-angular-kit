import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItUploadDragDropComponent } from './upload-drag-drop.component';
import { tb_base } from '../../../../test';

describe('ItUploadDragDropComponent', () => {
  let component: ItUploadDragDropComponent;
  let fixture: ComponentFixture<ItUploadDragDropComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule(tb_base).compileComponents();

    fixture = TestBed.createComponent(ItUploadDragDropComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start the upload only of the files matching accept', () => {
    const started: File[] = [];
    component.fileStartUpload.subscribe(file => started.push(file));
    fixture.componentRef.setInput('accept', 'image/*,.pdf');

    const png = new File(['x'], 'foto.png', { type: 'image/png' });
    const pdf = new File(['x'], 'relazione.pdf', { type: 'application/pdf' });
    component.start(png);
    component.start(pdf);
    component.start(new File(['x'], 'note.txt', { type: 'text/plain' }));
    component.start(new File(['x'], 'dati.xyz'));

    expect(started).toEqual([png, pdf]);
  });

  it.each([
    ['relazione.pdf', 'relazione', 'PDF'],
    ['relazione.v2.pdf', 'relazione.v2', 'PDF'],
    ['LICENSE', 'LICENSE', ''],
    ['.env', '.env', ''],
  ])('should show name and extension of %s', (fullName, name, extension) => {
    component.start(new File(['x'], fullName));
    // In an application the listener of fileStartUpload marks the component for check
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('h5')?.textContent?.trim()).toBe(name);
    expect(element.querySelector('.upload-dragdrop-weight')?.textContent?.trim()).toBe(`${extension} (1 Bytes)`.trim());
  });
});
