import { expect, Locator, Page, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';

const URL = '/#/form/form-input';

function exampleWithHeading(page: Page, heading: string): Locator {
  return page.locator('.bd-example').filter({ has: page.getByRole('heading', { name: heading }) });
}

test.describe('Form Input', () => {
  let example: Locator;
  let input: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
    example = page.locator('.bd-example').filter({ has: page.getByRole('heading', { name: 'Tipo Input' }) });
    input = example.getByLabel("Label dell'input");
  });

  test('dovrebbe iniziare avvalorato per poi essere riavvalorato', async () => {
    await expect(input).toHaveValue('myNgModel');
    await expect(input).toHaveAttribute('placeholder', 'Testo di esempio');

    await input.fill('nuovo valore');
    await expect(input).toHaveValue('nuovo valore');
  });

  test('dovrebbe poter essere disabilitato', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Disabled' }), true);
    await expect(input).toBeDisabled();

    await setChecked(example.getByRole('checkbox', { name: 'Disabled' }), false);
    await expect(input).toBeEnabled();
  });

  test('dovrebbe poter essere in sola lettura', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Readonly' }), true);
    await expect(input).not.toBeEditable();
    await expect(input).toHaveValue('myNgModel');

    await setChecked(example.getByRole('checkbox', { name: 'Readonly' }), false);
    await expect(input).toBeEditable();
  });

  test('dovrebbe poter nascondere label e placeholder', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Placeholder' }), false);
    await expect(input).not.toHaveAttribute('placeholder', 'Testo di esempio');

    await setChecked(example.getByRole('checkbox', { name: 'Label' }), false);
    await expect(example.getByLabel("Label dell'input")).toHaveCount(0);
    await expect(example.getByRole('textbox')).toHaveValue('myNgModel');
  });

  test('dovrebbe poter avere una nota opzionale sotto il campo', async () => {
    const note = example.getByText('non condivideremo mai i tuoi dati');
    await expect(note).toHaveCount(0);

    await setChecked(example.getByRole('checkbox', { name: 'Note' }), true);
    await expect(note).toBeVisible();
    await expect(input).toHaveAccessibleDescription('non condivideremo mai i tuoi dati');
  });

  test('dovrebbe essere cambiato a campo numero per poi essere riavvalorato', async () => {
    await setChecked(example.getByRole('radio', { name: 'number', exact: true }), true);
    await expect(input).toHaveAttribute('type', 'number');

    await input.fill('42');
    await expect(input).toHaveValue('42');
  });

  test('dovrebbe poter passare da password nascosta a password visibile', async () => {
    await setChecked(example.getByRole('radio', { name: 'password', exact: true }), true);
    await expect(input).toHaveAttribute('type', 'password');

    const toggle = example.locator('.password-icon');
    await toggle.click();
    await expect(input).toHaveAttribute('type', 'text');

    await toggle.click();
    await expect(input).toHaveAttribute('type', 'password');
  });
});

test.describe('Form Input con icona', () => {
  test("dovrebbe poter cambiare l'icona del form", async ({ page }) => {
    await page.goto(URL);
    const example = exampleWithHeading(page, 'Icona');
    const icons = example.locator('it-input svg.icon use');

    await expect(icons).toHaveCount(3);
    for (const icon of await icons.all()) {
      await expect(icon).toHaveAttribute('href', /#it-pencil$/);
    }

    await setChecked(example.getByRole('radio', { name: 'it-link' }), true);
    for (const icon of await icons.all()) {
      await expect(icon).toHaveAttribute('href', /#it-link$/);
    }

    await setChecked(example.getByRole('radio', { name: 'Nessuna' }), true);
    await expect(icons).toHaveCount(0);
  });
});

test.describe('Form Input - validazione template driven', () => {
  test('dovrebbe poter sfruttare la validazione template driven', async ({ page }) => {
    await page.goto(URL);
    const example = page
      .locator('.bd-example')
      .filter({ has: page.locator('form') })
      .first();
    const input = example.getByRole('textbox');
    const save = example.getByRole('button', { name: 'Salva' });

    await expect(save).toBeDisabled();

    await input.fill('a');
    await input.blur();
    await expect(example.getByText('La lunghezza minima per questo campo è: 3')).toBeVisible();
    await expect(input).toHaveClass(/\bis-invalid\b/);

    await input.fill('abc');
    await expect(example.getByText('Il campo deve avere il pattern ^[ab]+$')).toBeVisible();

    await input.fill('');
    await expect(example.getByText('Questo campo è obbligatorio')).toBeVisible();

    await input.fill('abba');
    await expect(input).not.toHaveClass(/\bis-invalid\b/);
    await expect(save).toBeEnabled();

    await save.click();
    await expect(example.getByText('Salvato `abba`')).toBeVisible();
  });
});

test.describe('Form Input - validazione model driven', () => {
  let example: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
    example = page.locator('.bd-example').filter({ has: page.getByRole('button', { name: 'Valida' }) });
  });

  test('dovrebbe mostrare gli errori personalizzati', async () => {
    const input = example.getByRole('textbox', { name: 'Custom' });

    await input.fill('a');
    await input.blur();
    await expect(example.getByText('Deve essere almeno di lunghezza 3')).toBeVisible();

    await input.fill('abcdefghijkl');
    await expect(example.getByText('Deve essere massimo di lunghezza 10')).toBeVisible();
    await expect(example.getByText('Non corrisponde al pattern [ab]+')).toBeVisible();

    await input.fill('');
    await expect(example.getByText('Il campo è obbligatorio')).toBeVisible();

    await input.fill('abab');
    await expect(input).not.toHaveClass(/\bis-invalid\b/);
  });

  test('dovrebbe mostrare gli errori predefiniti dei validatori italiani', async () => {
    const taxCode = example.getByRole('textbox', { name: 'Codice fiscale' });
    await taxCode.fill('ABC');
    await taxCode.blur();
    await expect(example.getByText('Inserisci un codice fiscale valido')).toBeVisible();

    const cap = example.getByRole('textbox', { name: 'Cap' });
    await cap.fill('12');
    await cap.blur();
    await expect(example.getByText('Inserisci un CAP valido')).toBeVisible();

    await cap.fill('00100');
    await expect(example.getByText('Inserisci un CAP valido')).toHaveCount(0);
  });

  test('dovrebbe validare tutti i campi al click su Valida', async () => {
    await expect(example.getByRole('button', { name: 'Salva' })).toBeDisabled();
    await expect(example.locator('.is-invalid')).toHaveCount(0);

    await example.getByRole('button', { name: 'Valida' }).click();
    await expect(example.locator('.is-invalid').first()).toBeVisible();
    await expect(example.getByText('Il campo è obbligatorio')).toBeVisible();
  });
});

test.describe('Form Input - validazione con Signal Forms', () => {
  let example: Locator;
  let name: Locator;
  let cap: Locator;
  let save: Locator;
  let errors: string[];

  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
        errors.push(message.text());
      }
    });
    await page.goto(URL);
    example = page.locator('it-signal-form-example .bd-example');
    name = example.getByRole('textbox', { name: 'Nome' });
    cap = example.getByRole('textbox', { name: 'CAP' });
    save = example.getByRole('button', { name: 'Salva' });
  });

  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test('dovrebbe mostrare gli errori al salvataggio del form vuoto', async () => {
    await expect(example.locator('.is-invalid')).toHaveCount(0);

    await save.click();
    await expect(example.getByText('Il nome è obbligatorio')).toBeVisible();
    await expect(example.getByText('Il CAP è obbligatorio')).toBeVisible();
    await expect(example.getByText('Salvato')).toHaveCount(0);
  });

  test('dovrebbe validare i campi e salvare i dati validi', async () => {
    await name.fill('Ma');
    await name.blur();
    await expect(example.getByText('Il nome deve avere almeno 3 caratteri')).toBeVisible();

    await cap.fill('12');
    await cap.blur();
    await expect(example.getByText('Il CAP deve essere di 5 cifre')).toBeVisible();

    await name.fill('Mario');
    await cap.fill('00100');
    await expect(example.locator('.is-invalid')).toHaveCount(0);

    await save.click();
    await expect(example.getByText('Salvato `Mario - 00100`')).toBeVisible();
  });
});
