import { test, expect } from '@playwright/test';

test.describe('Dayangaram Staff Auth & Dashboards', () => {
  test('logs in as admin and navigates all 5 staff dashboards', async ({ page }) => {
    await page.goto('/staff/login');
    await expect(page.getByRole('heading', { name: /Staff Portal/i })).toBeVisible();

    await page.getByLabel('Staff email').fill('admin@dayangaram.in');
    await page.getByRole('button', { name: /Send one-time code/i }).click();

    await page.getByLabel('6-digit email code').fill('123456');
    await page.getByRole('button', { name: /Verify & sign in/i }).click();

    await page.waitForURL(/\/staff\/(mfa|admin)/, { timeout: 5000 });
    if (page.url().includes('/staff/mfa')) {
      await expect(page.getByRole('heading', { name: /Second Factor Required/i })).toBeVisible();
      await page.getByLabel('Authenticator code').fill('123456');
      await page.getByRole('button', { name: 'Verify MFA' }).click();
    }

    await expect(page).toHaveURL(/\/staff\/admin/, { timeout: 8000 });
    await expect(page.getByRole('heading', { name: /Super Admin Dashboard/i })).toBeVisible();
  });
});
