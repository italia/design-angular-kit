import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { tb_base } from '../../../../../test';
import { ItNavBarComponent } from '../navbar/navbar.component';
import { ItNavBarItemComponent } from './navbar-item.component';

@Component({
  template: `
    <it-navbar>
      <ng-container navItems>
        <li itNavbarItem><a class="nav-link" href="#" data-testid="link-1">Link 1</a></li>
        <li itNavbarItem><a class="nav-link" href="#" data-testid="link-2">Link 2</a></li>
      </ng-container>
    </it-navbar>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ItNavBarComponent, ItNavBarItemComponent],
})
class HostAttributeComponent {}

@Component({
  template: `
    <it-navbar>
      <ng-container navItems>
        <it-navbar-item><a class="nav-link" href="#" data-testid="link-1">Link 1</a></it-navbar-item>
      </ng-container>
    </it-navbar>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ItNavBarComponent, ItNavBarItemComponent],
})
class HostElementComponent {}

describe('ItNavBarItemComponent', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await TestBed.configureTestingModule({
      ...tb_base,
      imports: [HostAttributeComponent, HostElementComponent],
    }).compileComponents();
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  describe('used as li[itNavbarItem]', () => {
    let fixture: ComponentFixture<HostAttributeComponent>;

    beforeEach(() => {
      fixture = TestBed.createComponent(HostAttributeComponent);
      fixture.detectChanges();
    });

    it('should render only <li> elements as direct children of ul.navbar-nav (#787)', () => {
      const ul: HTMLUListElement = fixture.nativeElement.querySelector('ul.navbar-nav');
      const children = Array.from(ul.children);

      expect(children).toHaveLength(2);
      expect(children.every(el => el.tagName.toLowerCase() === 'li')).toBe(true);
    });

    it('should apply the nav-item class to the host <li>', () => {
      const items: HTMLLIElement[] = Array.from(fixture.nativeElement.querySelectorAll('li[itNavbarItem]'));

      expect(items).toHaveLength(2);
      items.forEach(li => expect(li.classList.contains('nav-item')).toBe(true));
    });

    it('should not render a nested <li>', () => {
      expect(fixture.nativeElement.querySelectorAll('li[itNavbarItem] li')).toHaveLength(0);
    });

    it('should project the content inside the host <li>', () => {
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector('[data-testid="link-1"]');

      expect(link.parentElement?.matches('li[itNavbarItem].nav-item')).toBe(true);
    });

    it('should not warn about deprecation', () => {
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('used as <it-navbar-item>', () => {
    let fixture: ComponentFixture<HostElementComponent>;

    beforeEach(() => {
      fixture = TestBed.createComponent(HostElementComponent);
      fixture.detectChanges();
    });

    it('should wrap the content in an inner li.nav-item', () => {
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector('[data-testid="link-1"]');

      expect(link.parentElement?.matches('it-navbar-item > li.nav-item')).toBe(true);
    });

    it('should not apply the nav-item class to the host element', () => {
      const host: HTMLElement = fixture.nativeElement.querySelector('it-navbar-item');

      expect(host.classList.contains('nav-item')).toBe(false);
    });

    it('should warn about the deprecated it-navbar-item element selector', () => {
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0][0]).toContain('it-navbar-item');
    });
  });
});
