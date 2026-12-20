import { expect, test } from '@playwright/test';

test('the home page sends a visitor to the login page, which shows the app name', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page).toHaveTitle(/Sign in/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Change & X Fit CRM');
  await expect(page.locator('html')).toHaveAttribute('data-academy', 'change');
});

test('the login page has no sideways scrolling', async ({ page }) => {
  await page.goto('/login');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
