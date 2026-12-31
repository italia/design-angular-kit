import { expect, test } from '@playwright/test';

test.describe('Language switcher', () => {
  test('dovrebbe cambiare lingua da tastiera senza cambiare pagina', async ({ page }) => {
    await page.goto('/#/componenti/language-switcher');
    const example = page.locator('.bd-example').first();
    const toggle = example.locator('.dropdown-toggle');
    const languages = example.locator('.dropdown-menu a.list-item');
    const english = languages.filter({ hasText: 'ENG' });
    const url = page.url();

    await toggle.focus();
    await toggle.press('Enter');
    await toggle.press('ArrowDown');
    await expect(languages.first()).toBeFocused();
    await languages.first().press('ArrowDown');
    await expect(english).toBeFocused();

    await english.press('Enter');
    await expect(toggle).toContainText('ENG');
    expect(page.url()).toBe(url);
  });
});
