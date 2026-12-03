import { expect, Locator } from '@playwright/test';

/**
 * Bootstrap Italia renders checkbox, radio and toggle inputs with `opacity: 0`
 * and draws them through the associated `<label>`, which intercepts pointer events.
 * Users interact with the label, so tests do the same.
 */
export function labelOf(control: Locator): Locator {
  return control.locator('xpath=ancestor::label[1] | following-sibling::label[1]').first();
}

/**
 * Clicks the label of the control, as a user would do.
 * Use `force: true` to attempt a click on a disabled control: Playwright treats the
 * label of a disabled input as disabled and would otherwise wait for it to become enabled.
 */
export async function clickLabel(control: Locator, options?: { force?: boolean }): Promise<void> {
  await labelOf(control).click(options);
}

/** Sets the checked state of a checkbox/toggle/radio by clicking its label, then waits for the new state. */
export async function setChecked(control: Locator, checked: boolean): Promise<void> {
  if ((await control.isChecked()) !== checked) {
    await clickLabel(control);
  }
  await expect(control).toBeChecked({ checked });
}
