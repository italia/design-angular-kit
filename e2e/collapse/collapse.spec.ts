import { expect, Locator, test } from '@playwright/test';

test.describe('Collapse', () => {
  let example: Locator;
  let toggleButton: Locator;
  let content: Locator;
  let panel: Locator;

  /** Bootstrap ignores clicks while the panel is animating (`.collapsing`): wait for the transition to end. */
  const expectExpanded = async (expanded: boolean) => {
    await expect(panel).toHaveClass(expanded ? /\bcollapse\b.*\bshow\b|\bshow\b.*\bcollapse\b/ : /^(?!.*\bshow\b).*\bcollapse\b/);
  };

  test.beforeEach(async ({ page }) => {
    await page.goto('/#/componenti/collapse');
    example = page.locator('.bd-example').first();
    toggleButton = example.getByRole('button', { name: 'Apri/chiudi contenuto' });
    content = example.getByText(/^\s*Anim pariatur cliche reprehenderit/);
    panel = example.locator('it-collapse > div');
  });

  test('dovrebbe essere inizialmente non visibile', async () => {
    await expect(content).toBeHidden();
  });

  test('dovrebbe essere effettuato il toggle quando si clicca il bottone', async () => {
    await toggleButton.click();
    await expectExpanded(true);
    await expect(content).toBeVisible();

    await toggleButton.click();
    await expectExpanded(false);
    await expect(content).toBeHidden();
  });

  test('dovrebbe emettere gli eventi shown e hidden', async () => {
    const shown = example.getByText(/Ultima emissione dell'evento shown =/);
    const hidden = example.getByText(/Ultima emissione dell'evento hidden =/);
    const isoDate = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

    await expect(shown).not.toHaveText(isoDate);
    await expect(hidden).not.toHaveText(isoDate);

    await toggleButton.click();
    await expectExpanded(true);
    await expect(shown).toHaveText(isoDate);
    await expect(hidden).not.toHaveText(isoDate);

    await toggleButton.click();
    await expectExpanded(false);
    await expect(hidden).toHaveText(isoDate);
  });
});
