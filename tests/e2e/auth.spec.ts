import { expect, test } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe('private pages', () => {
  for (const path of [
    '/',
    '/leads',
    '/members',
    '/members/new',
    '/renewals',
    '/money',
    '/money/packages',
  ]) {
    test(`${path} sends a visitor to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    });
  }
});

test.describe('login form', () => {
  test('asks for a valid email', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByLabel('Password').fill('x');
    await page.getByRole('button', { name: 'Sign in' }).click();
    // Inside the form only: Next.js adds its own hidden role="alert" route announcer.
    await expect(page.locator('form').getByRole('alert')).toHaveText('Type a valid email address.');
  });

  test('asks for the password', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('yomna@example.com');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.locator('form').getByRole('alert')).toHaveText('Type your password.');
  });

  test('touch targets are at least 44px', async ({ page }) => {
    await page.goto('/login');
    // Only what a person can see and tap: hidden inputs have no size.
    for (const target of await page.locator('button:visible, input:visible').all()) {
      const box = await target.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(43.5);
    }
  });
});

// These need a real login. Set E2E_EMAIL and E2E_PASSWORD in your terminal to run them.
test.describe('signed in', () => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run the signed-in tests');

  test('sign in, see the menu, switch academy, sign out', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email ?? '');
    await page.getByLabel('Password').fill(password ?? '');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();

    // The phone shows the bottom bar. The laptop shows the sidebar.
    const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
    await expect(nav.getByRole('link')).toHaveCount(5);
    await nav.getByRole('link', { name: 'Leads' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Leads' })).toBeVisible();

    const academy = page.getByRole('group', { name: 'Academy' }).filter({ visible: true });
    await academy.getByRole('button', { name: 'X Fit' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-academy', 'xfit');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-academy', 'xfit');

    await page.getByRole('button', { name: 'Sign out' }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
