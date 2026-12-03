import { expect, Locator, Page, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';

const URL = '/#/componenti/tabs';

function exampleWithHeading(page: Page, heading: string): Locator {
  return page.locator('.bd-example').filter({ has: page.getByRole('heading', { name: heading }) });
}

test.describe('Tabs', () => {
  let example: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
    example = page.locator('.bd-example').filter({ has: page.getByRole('checkbox', { name: 'Disabilita tab custom' }) });
  });

  test('dovrebbe essere visualizzato il primo tab', async () => {
    await expect(example.getByRole('tab')).toHaveCount(4);
    await expect(example.getByRole('tab', { name: 'tab1' })).toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tabpanel', { name: 'tab1' })).toBeVisible();
    await expect(example.getByRole('tabpanel', { name: 'tab1' })).toHaveText('content1');
  });

  test('dovrebbe cambiare il contenuto visualizzato al click su un altro tab', async () => {
    await example.getByRole('tab', { name: 'tab2' }).click();

    await expect(example.getByRole('tab', { name: 'tab2' })).toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tab', { name: 'tab1' })).not.toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tabpanel', { name: 'tab2' })).toHaveText('content2');
    await expect(example.getByText('content1')).toBeHidden();
  });

  test('non dovrebbe cambiare il contenuto se si clicca su un tab disabilitato', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Disabilita tab custom' }), true);
    const custom = example.getByRole('tab', { name: 'custom' });
    await expect(custom).toHaveClass(/\bdisabled\b/);

    await custom.click({ force: true });
    await expect(custom).not.toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tabpanel', { name: 'tab1' })).toBeVisible();
  });

  test('dovrebbe applicare le varianti di stile del contenitore', async () => {
    const tablist = example.getByRole('tablist');

    await setChecked(example.getByRole('checkbox', { name: 'Tema scuro' }), true);
    await expect(tablist).toHaveClass(/\bnav-dark\b/);

    await setChecked(example.getByRole('checkbox', { name: 'Navigazione a card' }), true);
    await expect(tablist).toHaveClass(/\bnav-tabs-cards\b/);

    await setChecked(example.getByRole('checkbox', { name: 'Navigazione verticale' }), true);
    await expect(tablist).toHaveClass(/\bnav-tabs-vertical\b/);
    await expect(tablist).toHaveAttribute('aria-orientation', 'vertical');
  });
});

test.describe('Tabs dinamiche', () => {
  let example: Locator;
  let tabs: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
    example = exampleWithHeading(page, 'Risultato tabs').filter({ hasNot: page.getByRole('checkbox') });
    tabs = example.getByRole('tab');
  });

  test('dovrebbe aggiungere un nuovo tab senza cambiare quello selezionato', async () => {
    await expect(tabs).toHaveText(['Primo', 'Secondo', 'Terzo']);

    await example.getByRole('link', { name: 'Aggiungi un tab' }).click();
    await expect(tabs).toHaveText(['Primo', 'Secondo', 'Terzo', 'Nuovo']);
    await expect(example.getByRole('tab', { name: 'Primo' })).toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tab', { name: 'Nuovo' })).not.toHaveClass(/\bactive\b/);
  });

  test('dovrebbe permettere di selezionare il tab aggiunto', async () => {
    await example.getByRole('link', { name: 'Aggiungi un tab' }).click();
    await example.getByRole('tab', { name: 'Nuovo' }).click();

    await expect(example.getByRole('tab', { name: 'Nuovo' })).toHaveClass(/\bactive\b/);
    await expect(example.getByRole('tabpanel', { name: 'Nuovo' })).toHaveText('contenuto del Nuovo tab');
  });

  test('dovrebbe cancellare correttamente un tab', async ({ page }) => {
    // The close button has no accessible name: it is located by its Bootstrap Italia class.
    const closeButtonOf = (label: string) =>
      example
        .locator('.nav-item')
        .filter({ has: page.getByRole('tab', { name: label, exact: true }) })
        .locator('.nav-link-close');

    await closeButtonOf('Secondo').click();
    await expect(tabs).toHaveText(['Primo', 'Terzo']);
    await expect(example.getByRole('tab', { name: 'Primo' })).toHaveClass(/\bactive\b/);

    await closeButtonOf('Terzo').click();
    await expect(tabs).toHaveText(['Primo']);
  });
});
