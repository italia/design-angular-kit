import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, isDevMode } from '@angular/core';

/**
 * Navbar item.
 *
 * Use it as an attribute on a `<li>` (`<li itNavbarItem>`) so that the `<li>`
 * is a direct child of the navbar `<ul>`, as required by WCAG 1.3.1.
 * The `<it-navbar-item>` element selector is kept for backward compatibility
 * and will be deprecated because it is not accessible: in dev mode it logs a
 * deprecation warning.
 */
@Component({
  selector: 'it-navbar-item, li[itNavbarItem]',
  templateUrl: './navbar-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: {
    '[class.nav-item]': 'isHostElement',
  },
})
export class ItNavBarItemComponent implements OnInit {
  private readonly elRef = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly isHostElement = this.elRef.nativeElement.tagName.toLowerCase() === 'li';

  ngOnInit(): void {
    if (!this.isHostElement && isDevMode()) {
      console.warn(
        `L'utilizzo del componente attraverso il selettore it-navbar-item verrà deprecato in quanto non accessibile. Usa il selettore itNavbarItem invece. Consulta la documentazione del componente Header.`
      );
    }
  }
}
