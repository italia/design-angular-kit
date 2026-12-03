import { expect, Locator, test } from '@playwright/test';
import { clickLabel, setChecked } from '../utils/form-controls';

test.describe('Radio Group', () => {
  let example: Locator;
  let colori: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/form/radio');
    example = page.locator('.bd-example').filter({ has: page.getByRole('group', { name: 'Seleziona il tuo colore preferito' }) });
    colori = example.getByRole('group', { name: 'Seleziona il tuo colore preferito' });
  });

  test('dovrebbe iniziare con tutti i radio abilitati e Blu selezionato', async () => {
    await expect(colori.getByRole('radio')).toHaveCount(3);
    for (const radio of await colori.getByRole('radio').all()) {
      await expect(radio).toBeEnabled();
    }
    await expect(colori.getByRole('radio', { name: 'Blu' })).toBeChecked();
    await expect(example.getByText('Colore selezionato: Blu')).toBeVisible();
  });

  test("dovrebbe interagire con l'utente al cambio di selezione", async () => {
    await setChecked(colori.getByRole('radio', { name: 'Rosso' }), true);
    await expect(colori.getByRole('radio', { name: 'Blu' })).not.toBeChecked();
    await expect(example.getByText('Colore selezionato: Rosso')).toBeVisible();

    await setChecked(colori.getByRole('radio', { name: 'Giallo' }), true);
    await expect(colori.getByRole('radio', { name: 'Rosso' })).not.toBeChecked();
    await expect(example.getByText('Colore selezionato: Giallo')).toBeVisible();
  });

  test("dovrebbe permettere di modificare l'abilitazione del gruppo", async () => {
    const disabilitato = example.getByRole('checkbox', { name: 'Disabilitato' });

    await setChecked(disabilitato, true);
    for (const radio of await colori.getByRole('radio').all()) {
      await expect(radio).toBeDisabled();
    }

    await setChecked(disabilitato, false);
    for (const radio of await colori.getByRole('radio').all()) {
      await expect(radio).toBeEnabled();
    }
  });

  test('dovrebbe evitare di far modificare la spunta se disabilitato', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Disabilitato' }), true);

    await clickLabel(colori.getByRole('radio', { name: 'Rosso' }), { force: true });
    await expect(colori.getByRole('radio', { name: 'Blu' })).toBeChecked();
    await expect(colori.getByRole('radio', { name: 'Rosso' })).not.toBeChecked();
  });
});

test.describe('Radio in Reactive Form', () => {
  test('dovrebbe aggiornare il valore del form control', async ({ page }) => {
    await page.goto('/#/form/radio');
    const example = page.locator('.bd-example').filter({ has: page.getByRole('heading', { name: 'Radio in Reactive Form' }) });

    await expect(example.getByRole('radio', { name: 'Maschio' })).toBeChecked();
    await expect(example.getByText('Sesso selezionato: MALE')).toBeVisible();

    await setChecked(example.getByRole('radio', { name: 'Preferisco non dirlo' }), true);
    await expect(example.getByRole('radio', { name: 'Maschio' })).not.toBeChecked();
    await expect(example.getByText('Sesso selezionato: UNDEFINED')).toBeVisible();
  });
});

test.describe('Standalone Radio', () => {
  let example: Locator;
  let nazioni: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/form/radio');
    example = page.locator('.bd-example').filter({ has: page.getByRole('group', { name: 'Seleziona la nazionalità' }) });
    nazioni = example.getByRole('group', { name: 'Seleziona la nazionalità' });
  });

  test('dovrebbe iniziare con Italia selezionato', async () => {
    await expect(nazioni.getByRole('radio', { name: 'Italia' })).toBeChecked();
    await expect(nazioni.getByRole('radio', { name: 'USA' })).not.toBeChecked();
    await expect(nazioni.getByRole('radio', { name: 'Spagna' })).not.toBeChecked();
    await expect(example.getByText('Nazione selezionata: Italia')).toBeVisible();
  });

  test("dovrebbe interagire con l'utente al cambio di selezione", async () => {
    await setChecked(nazioni.getByRole('radio', { name: 'Spagna' }), true);
    await expect(nazioni.getByRole('radio', { name: 'Italia' })).not.toBeChecked();
    await expect(example.getByText('Nazione selezionata: Spagna')).toBeVisible();

    await setChecked(nazioni.getByRole('radio', { name: 'USA' }), true);
    await expect(nazioni.getByRole('radio', { name: 'Spagna' })).not.toBeChecked();
    await expect(example.getByText('Nazione selezionata: USA')).toBeVisible();
  });
});
