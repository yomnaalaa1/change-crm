import { expect, test } from '@playwright/test';

test.describe('style guide', () => {
  test('shows every part and has no sideways scrolling', async ({ page }) => {
    await page.goto('/styleguide');
    await expect(page.getByRole('heading', { level: 1, name: 'Style guide' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Target and stat tiles' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Members expiring soon' })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('every visible button and link is at least 44px tall', async ({ page }) => {
    await page.goto('/styleguide');
    const targets = await page.locator('button, a[href]').all();
    for (const target of targets) {
      if (!(await target.isVisible())) continue;
      const box = await target.boundingBox();
      expect(box?.height ?? 0, await target.innerText()).toBeGreaterThanOrEqual(43.5);
    }
  });

  test('switching to X Fit changes the look and is remembered', async ({ page }) => {
    await page.goto('/styleguide');
    await expect(page.locator('html')).toHaveAttribute('data-academy', 'change');

    await page
      .getByRole('group', { name: 'Academy' })
      .first()
      .getByRole('button', { name: 'X Fit' })
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-academy', 'xfit');
    await expect(page.getByText('Next ID — please confirm')).toBeVisible();
    await expect(page.getByText('x1', { exact: true }).first()).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-academy', 'xfit');
  });

  test('Change suggests cf600 and waits for confirmation', async ({ page }) => {
    await page.goto('/styleguide');
    await expect(page.getByRole('button', { name: 'Confirm cf600' })).toBeEnabled();
    await page.getByRole('button', { name: 'Confirm cf600' }).click();
    await expect(page.getByRole('button', { name: 'Confirm cf600' })).toBeDisabled();
  });
});
