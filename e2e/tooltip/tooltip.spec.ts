import { expect, test } from '@playwright/test';
import { scrollToCenter } from '../utils/viewport';

const PLACEMENTS = [
  { label: 'Tooltip in alto', placement: 'top' },
  { label: 'Tooltip a destra', placement: 'right' },
  { label: 'Tooltip a sinistra', placement: 'left' },
  { label: 'Tooltip in basso', placement: 'bottom' },
];

test.describe('Tooltip', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/componenti/tooltip');
  });

  // Note: ItTooltipDirective has no trigger input (the demo's `triggers="click"` attribute is ignored),
  // so Bootstrap's default `hover focus` triggers apply.
  test("dovrebbe essere visualizzato all'interazione e nascosto quando perde hover e focus", async ({ page }) => {
    const button = page.getByRole('button', { name: 'Clicca per attivare/disattivare il tooltip', exact: true });
    const tooltip = page.getByRole('tooltip');

    await expect(tooltip).toHaveCount(0);
    await button.click();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveText('Tooltip di esempio');
    await expect(button).toHaveAttribute('aria-describedby', (await tooltip.getAttribute('id'))!);

    await page.mouse.move(0, 0);
    await button.blur();
    await expect(tooltip).toHaveCount(0);
  });

  for (const { label, placement } of PLACEMENTS) {
    test(`dovrebbe essere visualizzato in posizione ${placement}`, async ({ page }) => {
      const button = page.getByRole('button', { name: label });
      await scrollToCenter(button);
      await button.hover();

      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveAttribute('data-popper-placement', placement);
    });
  }

  // FIXME: ItTooltipDirective creates the Bootstrap Tooltip once in ngAfterViewInit, so later changes
  // to `tooltipPlacement` only update `data-bs-placement` and are ignored by the existing instance.
  test.fixme('dovrebbe essere visualizzato a destra, poi in alto e successivamente a sinistra, ed infine in basso', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Clicca per il tooltip ricollocabile' });
    const changePlacement = page.getByRole('button', { name: 'Cambia il collocamento della tooltip' });
    const tooltip = page.getByRole('tooltip');

    for (const placement of ['right', 'top', 'left', 'bottom']) {
      await button.click();
      await expect(tooltip).toHaveAttribute('data-popper-placement', placement);
      await button.click();
      await expect(tooltip).toHaveCount(0);

      await changePlacement.click();
    }
  });

  test('dovrebbe emettere gli eventi e non essere più visualizzato dopo essere stato distrutto', async ({ page }) => {
    const example = page.locator('.bd-example').filter({ has: page.getByRole('button', { name: 'Distruggi il tooltip' }) });
    const button = example.getByRole('button', { name: 'Clicca per il tooltip distruttibile' });
    const tooltip = page.getByRole('tooltip');

    await button.hover();
    await expect(tooltip).toBeVisible();
    await expect(example.getByText(/Ultima emissione dell'evento shown =/)).toBeVisible();

    await example.getByRole('button', { name: 'Distruggi il tooltip' }).click();
    await expect(tooltip).toHaveCount(0);

    await button.hover();
    await expect(tooltip).toHaveCount(0);
  });
});
