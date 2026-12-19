import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ItSteppersContainerComponent } from './steppers-container.component';
import { ItSteppersItemComponent } from '../steppers-item/steppers-item.component';
import { tb_base } from '../../../../../test';

@Component({
  selector: 'it-steppers-host',
  imports: [ItSteppersContainerComponent, ItSteppersItemComponent],
  template: `
    <it-steppers-container [activeStep]="1" [showConfirmButton]="true" confirmedLabel="Invia" progressStyle="dots">
      <it-steppers-item label="Primo"></it-steppers-item>
      <it-steppers-item label="Secondo"></it-steppers-item>
    </it-steppers-container>
  `,
})
class SteppersHostComponent {}

describe('ItSteppersContainerComponent', () => {
  let component: ItSteppersContainerComponent;
  let fixture: ComponentFixture<ItSteppersContainerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule(tb_base).compileComponents();

    fixture = TestBed.createComponent(ItSteppersContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should use confirmedLabel only for the confirm button', () => {
    const hostFixture = TestBed.createComponent(SteppersHostComponent);
    hostFixture.detectChanges();
    const el: HTMLElement = hostFixture.nativeElement;

    expect(el.querySelector('.steppers-btn-confirm')?.textContent?.trim()).toBe('Invia');

    const confirmedStep = el.querySelector('.steppers-header li.confirmed');
    expect(confirmedStep).toBeTruthy();
    expect(confirmedStep?.outerHTML).not.toContain('Invia');

    const doneDot = el.querySelector('.steppers-dots li.done');
    expect(doneDot).toBeTruthy();
    expect(doneDot?.textContent).not.toContain('Invia');
  });
});
