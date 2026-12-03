import { expect, Locator, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';

test.describe('Button', () => {
  let example: Locator;
  let button: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/componenti/button');
    example = page.locator('.bd-example').first();
    button = example.getByRole('button', { name: /Numero click eseguiti/ });
  });

  test('dovrebbe poter essere cliccato', async () => {
    await expect(button).toHaveText('Numero click eseguiti: 0');
    await button.click();
    await expect(button).toHaveText('Numero click eseguiti: 1');
    await button.click();
    await expect(button).toHaveText('Numero click eseguiti: 2');
  });

  test('dovrebbe poter essere disabilitato', async () => {
    const disabled = example.getByRole('checkbox', { name: 'Disabled' });

    await setChecked(disabled, true);
    await expect(button).toBeDisabled();

    await button.click({ force: true });
    await expect(button).toHaveText('Numero click eseguiti: 0');

    await setChecked(disabled, false);
    await expect(button).toBeEnabled();
    await button.click();
    await expect(button).toHaveText('Numero click eseguiti: 1');
  });

  test('dovrebbe poter essere un elemento a blocco', async () => {
    await expect(example).not.toHaveClass(/\bd-grid\b/);
    const inlineWidth = (await button.boundingBox())!.width;

    await setChecked(example.getByRole('checkbox', { name: 'Block' }), true);
    await expect(example).toHaveClass(/\bd-grid\b/);
    await expect.poll(async () => (await button.boundingBox())!.width).toBeGreaterThan(inlineWidth);
  });

  test('dovrebbe poter avere diverse dimensioni', async ({ page }) => {
    const sizes = example.locator('.form-check').filter({ has: page.getByRole('heading', { name: 'Dimensione' }) });

    for (const size of ['lg', 'sm', 'xs']) {
      await setChecked(sizes.getByRole('radio', { name: size, exact: true }), true);
      await expect(button).toHaveClass(new RegExp(`\\bbtn-${size}\\b`));
    }

    await setChecked(sizes.getByRole('radio', { name: 'None' }), true);
    await expect(button).not.toHaveClass(/\bbtn-(lg|sm|xs)\b/);
  });

  test('dovrebbe poter aver un colore diverso e poi avere un colore a contorno', async () => {
    await expect(button).toHaveClass(/\bbtn-primary\b/);

    await setChecked(example.getByRole('radio', { name: 'Danger' }), true);
    await expect(button).toHaveClass(/\bbtn-danger\b/);
    await expect(button).not.toHaveClass(/\bbtn-primary\b/);

    await setChecked(example.getByRole('checkbox', { name: 'Outline' }), true);
    await expect(button).toHaveClass(/\bbtn-outline-danger\b/);
    await expect(button).not.toHaveClass(/\bbtn-danger\b/);
  });
});
