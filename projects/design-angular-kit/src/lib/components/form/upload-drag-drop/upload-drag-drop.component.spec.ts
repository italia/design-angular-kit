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
});
