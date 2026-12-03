import { expect, Locator } from '@playwright/test';

/**
 * Scrolls the element to the center of the viewport, so that Popper has room
 * for every placement and does not flip tooltips/popovers.
 *
 * Before scrolling it waits for:
 * - the Angular router scroll restoration (`scrollPositionRestoration: 'enabled'`), which runs
 *   asynchronously after the navigation (setTimeout/requestAnimationFrame) and would undo the scroll;
 * - web fonts, which shift the layout once loaded.
 */
export async function scrollToCenter(element: Locator): Promise<void> {
  const page = element.page();
  await expect(element).toBeVisible();
  await page.evaluate(() => new Promise<void>(resolve => setTimeout(() => requestAnimationFrame(() => resolve()))));
  await page.evaluate(() => document.fonts.ready);
  await element.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center' }));
}
