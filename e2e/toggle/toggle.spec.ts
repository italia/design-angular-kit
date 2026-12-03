import { expect, Locator, test } from '@playwright/test';
import { clickLabel, setChecked } from '../utils/form-controls';

test.describe('Toggle', () => {
  let example: Locator;
  let configurazione: Locator;
  let risultato: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/form/toggle');
    example = page.locator('.bd-example').first();
    configurazione = example.getByRole('group', { name: 'Seleziona le caratteristiche' });
    risultato = example.getByRole('checkbox', { name: 'Sono una toggle' });
  });

  test('dovrebbe essere renderizzato come toggle', async () => {
    await expect(example.locator('.toggles').getByRole('checkbox', { name: 'Sono una toggle' })).toHaveCount(1);
  });

  test('dovrebbe iniziare spuntato e abilitato', async () => {
    await expect(risultato).toBeChecked();
    await expect(risultato).toBeEnabled();
  });

  test("dovrebbe interagire con l'utente", async () => {
    await setChecked(risultato, false);
    await setChecked(risultato, true);
  });

  test('dovrebbe permettere di modificare la spunta', async () => {
    const spuntato = configurazione.getByRole('checkbox', { name: 'Spuntato' });

    await setChecked(spuntato, false);
    await expect(risultato).not.toBeChecked();
    await setChecked(spuntato, true);
    await expect(risultato).toBeChecked();
  });

  test("dovrebbe permettere di modificare l'abilitazione", async () => {
    const disabilitato = configurazione.getByRole('checkbox', { name: 'Disabilitato' });

    await setChecked(disabilitato, true);
    await expect(risultato).toBeDisabled();
    await setChecked(disabilitato, false);
    await expect(risultato).toBeEnabled();
  });

  test('dovrebbe evitare di far modificare la spunta se disabilitato', async () => {
    await setChecked(configurazione.getByRole('checkbox', { name: 'Disabilitato' }), true);
    await expect(risultato).toBeDisabled();

    await clickLabel(risultato, { force: true });
    await expect(risultato).toBeChecked();
  });
});
