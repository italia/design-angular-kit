import { expect, Locator, test } from '@playwright/test';
import { setChecked } from '../utils/form-controls';
import { scrollToCenter } from '../utils/viewport';

test.describe('Popover', () => {
  let example: Locator;
  let button: Locator;
  let popover: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/componenti/popover');
    example = page.locator('.bd-example').first();
    button = example.getByRole('button', { name: 'Bottone con popover' });
    popover = page.locator('.popover');
  });

  test('dovrebbe essere creato e visualizzato al click', async () => {
    await expect(popover).toHaveCount(0);

    await button.click();
    await expect(popover).toBeVisible();
    await expect(popover.locator('.popover-header')).toHaveText('Titolo del Popover');
    await expect(popover.locator('.popover-body')).toHaveText('Testo del Popover');
    await expect(popover).toHaveAttribute('data-popper-placement', 'right');
    await expect(example.getByText(/Ultima emissione dell'evento shown =/)).toBeVisible();
  });

  test('dovrebbe essere chiuso con un click successivo', async () => {
    await button.click();
    await expect(popover).toBeVisible();

    await button.click();
    await expect(popover).toHaveCount(0);
    await expect(example.getByText(/Ultima emissione dell'evento hidden =/)).toBeVisible();
  });

  // FIXME: ItPopoverDirective creates the Bootstrap Popover once in ngAfterViewInit, so later changes
  // to `popoverPlacement` only update `data-bs-placement` and are ignored by the existing instance.
  test.fixme('dovrebbe essere visualizzato a destra, poi in alto e successivamente a sinistra, ed infine in basso', async () => {
    const placements = [
      { label: 'Destra', placement: 'right' },
      { label: 'Sopra', placement: 'top' },
      { label: 'Sinistra', placement: 'left' },
      { label: 'Sotto', placement: 'bottom' },
    ];

    for (const { label, placement } of placements) {
      await setChecked(example.getByRole('radio', { name: label }), true);
      await button.click();
      await expect(popover).toHaveAttribute('data-popper-placement', placement);
      await button.click();
      await expect(popover).toHaveCount(0);
    }
  });

  // FIXME: same as above, changes to `itPopover`/`popoverTitle` after init are not applied to the existing instance.
  test.fixme('dovrebbe poter essere visualizzato senza titolo', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Rimuovi titolo' }), true);

    await button.click();
    await expect(popover.locator('.popover-body')).toHaveText('Popover senza nessun titolo');
    await expect(popover.locator('.popover-header')).toBeHidden();
  });

  test('non dovrebbe essere visualizzato se il bottone è disabilitato', async () => {
    await setChecked(example.getByRole('checkbox', { name: 'Disabilita bottone e popover' }), true);
    await expect(button).toBeDisabled();

    await button.click({ force: true });
    await expect(popover).toHaveCount(0);
  });

  test('non dovrebbe essere più visualizzato dopo essere stato distrutto', async () => {
    await button.click();
    await expect(popover).toBeVisible();

    await example.getByRole('button', { name: 'Distruggi il popover' }).click();
    await expect(popover).toHaveCount(0);

    await button.click();
    await expect(popover).toHaveCount(0);
  });
});

test.describe('Popover - le quattro direzioni', () => {
  const PLACEMENTS = [
    { label: 'Popover in alto', placement: 'top' },
    { label: 'Popover a destra', placement: 'right' },
    { label: 'Popover a sinistra', placement: 'left' },
    { label: 'Popover in basso', placement: 'bottom' },
  ];

  for (const { label, placement } of PLACEMENTS) {
    test(`dovrebbe essere visualizzato in posizione ${placement}`, async ({ page }) => {
      await page.goto('/#/componenti/popover');
      const button = page.getByRole('button', { name: label });
      await scrollToCenter(button);
      await button.click();

      const popover = page.locator('.popover');
      await expect(popover).toBeVisible();
      await expect(popover).toHaveAttribute('data-popper-placement', placement);
      await expect(popover.locator('.popover-body')).toHaveText('Vivamus sagittis lacus vel augue laoreet rutrum faucibus.');
    });
  }
});
