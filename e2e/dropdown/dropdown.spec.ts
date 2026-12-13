import { expect, Locator, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';

test.describe('Dropdown', () => {
  let example: Locator;
  let toggle: Locator;
  let menu: Locator;

  const itemLink = (text: string) => menu.locator('a.list-item').filter({ hasText: text });

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/componenti/dropdown');
    example = page.locator('.bd-example').first();
    toggle = example.locator('.dropdown-toggle');
    menu = example.locator('.dropdown-menu');
  });

  test('dovrebbe aprire e chiudere il menu emettendo gli eventi', async () => {
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(example.getByText(/^Open: \S+/)).toBeVisible();

    await toggle.click();
    await expect(menu).toBeHidden();
    await expect(example.getByText(/^Close: \S+/)).toBeVisible();
  });

  test('dovrebbe passare da sfondo chiaro a scuro', async () => {
    await expect(menu).not.toHaveClass(/\bdark\b/);
    await setChecked(example.getByRole('checkbox', { name: 'Sfondo scuro' }), true);
    await expect(menu).toHaveClass(/\bdark\b/);
  });

  test('dovrebbe passare da disposizione standard/verticale a fullwidth/orizzontale', async () => {
    await expect(menu).not.toHaveClass(/\bfull-width\b/);
    await setChecked(example.getByRole('checkbox', { name: 'Disposizione orizzontale' }), true);
    await expect(menu).toHaveClass(/\bfull-width\b/);
  });

  test("dovrebbe mostrare o nascondere l'intestazione del menu", async () => {
    await toggle.click();
    await expect(menu.getByText('Intestazione Menu')).toBeVisible();

    await toggle.click();
    await setChecked(example.getByRole('checkbox', { name: 'Con intestazione' }), false);
    await toggle.click();
    await expect(menu.getByText('Intestazione Menu')).toHaveCount(0);
  });

  test('dovrebbe cambiare la direzione di apertura del menu', async () => {
    const dropdown = example.locator('.dropdown');

    for (const direction of ['Dropup', 'Dropstart', 'Dropend']) {
      await setChecked(example.getByRole('radio', { name: direction }), true);
      await expect(dropdown).toHaveClass(new RegExp(`\\b${direction.toLowerCase()}\\b`));
    }
  });

  test('dovrebbe cambiare il colore del bottone di apertura/chiusura', async () => {
    await expect(toggle).toHaveClass(/\bbtn-dropdown\b/);

    await setChecked(example.getByRole('radio', { name: 'Success' }), true);
    await expect(toggle).toHaveClass(/\bbtn-success\b/);
    await expect(toggle).not.toHaveClass(/\bbtn-dropdown\b/);

    await setChecked(example.getByRole('radio', { name: 'None' }), true);
    await expect(toggle).toHaveClass(/\bbtn-dropdown\b/);
  });

  test('dovrebbe cambiare il testo del bottone di apertura/chiusura', async () => {
    await expect(toggle).toHaveText('Click me');

    await setChecked(example.getByRole('radio', { name: 'Check', exact: true }), true);
    await expect(toggle).toHaveText('Check');

    await setChecked(example.getByRole('radio', { name: 'Hello world!' }), true);
    await expect(toggle).toHaveText('Hello world!');
  });

  test('dovrebbe mostrare gli item con stato attivo, disabilitato e testo ingrandito', async () => {
    await toggle.click();

    await expect(itemLink('Item 3')).toHaveClass(/\bactive\b/);
    await expect(itemLink('Item 1')).toHaveClass(/\bdropdown-item\b/);
    await expect(itemLink('Item 1')).not.toHaveClass(/\bactive\b/);

    await expect(itemLink('Item 2')).toHaveClass(/\bdisabled\b/);
    await expect(itemLink('Item 2')).not.toHaveAttribute('href');
    await expect(itemLink('Item 1')).toHaveAttribute('href', 'https://www.google.com');

    await expect(itemLink('Item 1')).toHaveClass(/\blarge\b/);
    await expect(itemLink('Item 2')).not.toHaveClass(/\blarge\b/);
  });

  test('dovrebbe mostrare la icona degli item nella posizione indicata', async () => {
    await toggle.click();

    await expect(itemLink('Item 1')).toHaveClass(/\bright-icon\b/);
    await expect(itemLink('Item 1').locator('svg.right use')).toHaveAttribute('href', /#it-star-outline$/);
    await expect(itemLink('Item 2').locator('svg.right use')).toHaveAttribute('href', /#it-link$/);
    await expect(itemLink('Item 3').locator('svg')).toHaveCount(0);
  });

  test('dovrebbe includere gli item attivi nella navigazione da tastiera', async () => {
    await toggle.focus();
    await toggle.press('Enter');

    await expect(menu).toBeVisible();

    await toggle.press('ArrowDown');
    await expect(itemLink('Item 1')).toBeFocused();

    await itemLink('Item 1').press('ArrowDown');
    await expect(itemLink('Item 3')).toBeFocused();

    await itemLink('Item 3').press('ArrowUp');
    await expect(itemLink('Item 1')).toBeFocused();

    await itemLink('Item 1').press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  });
});
