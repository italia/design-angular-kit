import { expect, Locator, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';

test.describe('Breadcrumb', () => {
  let example: Locator;
  let breadcrumb: Locator;
  let items: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/menu-di-navigazione/breadcrumb');
    example = page.locator('.bd-example').first();
    breadcrumb = example.getByRole('navigation', { name: 'Percorso di navigazione' });
    items = breadcrumb.getByRole('listitem');
  });

  test('dovrebbe iniziare con uno sfondo chiaro per poi essere cambiato ad uno scuro', async () => {
    const sfondoScuro = example.getByRole('checkbox', { name: 'Sfondo scuro' });
    const list = breadcrumb.getByRole('list');

    await expect(list).not.toHaveClass(/\bdark\b/);
    await setChecked(sfondoScuro, true);
    await expect(list).toHaveClass(/\bdark\b/);
    await setChecked(sfondoScuro, false);
    await expect(list).not.toHaveClass(/\bdark\b/);
  });

  test("dovrebbe avere solo l'ultimo elemento attivo", async () => {
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).not.toHaveClass(/\bactive\b/);
    await expect(items.nth(1)).not.toHaveClass(/\bactive\b/);
    await expect(items.last()).toHaveClass(/\bactive\b/);
    await expect(items.last()).toHaveAttribute('aria-current', 'page');
    await expect(items.last().getByRole('link')).toHaveCount(0);
  });

  test('dovrebbe aggiungere e rimuovere elementi mantenendo attivo solo l’ultimo', async () => {
    const terzo = items.nth(2);

    await example.getByRole('button', { name: 'Aggiungi breadcrumb' }).click();
    await expect(items).toHaveCount(4);
    await expect(terzo).not.toHaveClass(/\bactive\b/);
    await expect(terzo.getByRole('link', { name: 'Crumb 3' })).toBeVisible();
    await expect(items.last()).toHaveClass(/\bactive\b/);
    await expect(items.last()).toContainText('Crumb 4');

    await example.getByRole('button', { name: 'Rimuovi breadcrumb' }).click();
    await expect(items).toHaveCount(3);
    await expect(items.last()).toContainText('Crumb 3');
  });

  test('dovrebbe poter cambiare il separatore per tutti i suoi elementi', async () => {
    const separators = breadcrumb.locator('.separator');
    await expect(separators).toHaveCount(2);
    await expect(separators).toHaveText(['/', '/']);

    await setChecked(example.getByRole('radio', { name: '>' }), true);
    await expect(separators).toHaveText(['>', '>']);

    await setChecked(example.getByRole('radio', { name: '~' }), true);
    await expect(separators).toHaveText(['~', '~']);
  });

  test("dovrebbe poter cambiare l'icona o disattivarla per tutti i suoi elementi", async () => {
    const icons = breadcrumb.locator('svg.icon use');
    await expect(icons).toHaveCount(3);
    for (const icon of await icons.all()) {
      await expect(icon).toHaveAttribute('href', /#it-star-outline$/);
    }

    await setChecked(example.getByRole('radio', { name: 'it-link' }), true);
    for (const icon of await icons.all()) {
      await expect(icon).toHaveAttribute('href', /#it-link$/);
    }

    await setChecked(example.getByRole('radio', { name: 'Nessuna' }), true);
    await expect(icons).toHaveCount(0);
  });
});
