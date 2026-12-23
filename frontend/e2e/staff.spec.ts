import { test, expect, type Page } from '@playwright/test';

async function login(page: Page, role: 'team' | 'admin') {
  await page.goto('/staff/login', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /Staff Portal/i })).toBeVisible();
  await page.getByLabel('Staff email').fill(`${role}@dayangaram.in`);
  await page.getByRole('button', { name: 'Send one-time code' }).click();
  await page.getByLabel('6-digit email code').fill('123456');
  await page.getByRole('button', { name: 'Verify & sign in' }).click();
  if (role === 'admin') {
    await expect(page.getByRole('heading', { name: /Second Factor Required/i })).toBeVisible();
    await page.getByLabel('Authenticator code').fill('123456');
    await page.getByRole('button', { name: 'Verify MFA' }).click();
  }
}

test('admin monitors alerts, drills into sizes, exports a filtered CSV and visits every role', async ({
  page,
}) => {
  await login(page, 'admin');
  await expect(page).toHaveURL(/\/staff\/admin$/);
  await expect(page.getByRole('heading', { name: 'Store operations' })).toBeVisible();
  await page.getByRole('button', { name: /^Failed/ }).click();
  await expect(page.getByLabel('Order status')).toHaveValue('Failed');
  await expect(page.locator('.order-item').first()).toContainText('Failed');
  await page.getByRole('button', { name: 'Inventory' }).click();
  await page.getByRole('button', { name: /Limited Edition L,/ }).click();
  await expect(page.getByLabel('Product', { exact: true })).toHaveValue('limited-edition');
  await expect(page.getByLabel('Size', { exact: true })).toHaveValue('L');
  await page.getByRole('searchbox').fill('DG-7F3A91C2');
  await expect(page.locator('.order-item')).toHaveCount(1);
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /Filtered CSV/ }).click();
  expect((await downloading).suggestedFilename()).toBe('dayangaram-orders.csv');
  await page.locator('.order-item').click();
  await expect(page.getByRole('dialog')).toContainText('Arjun Karthik');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Controls' }).click();
  await expect(page.getByRole('heading', { name: 'Activity Audit Log' })).toBeVisible();
  for (const [link, heading] of [
    ['VJ Team', 'VJ Team · Drop overview'],
    ['Dispatch', 'Operations Dashboard'],
    ['Finance', 'Finance Dashboard'],
    ['Factory', 'Factory Dashboard'],
  ]) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('VJ Team can explore sales and paid orders without customer data or admin access', async ({
  page,
}) => {
  await login(page, 'team');
  await expect(page).toHaveURL(/\/staff\/film$/);
  await expect(page.getByRole('heading', { name: /VJ Team/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Store operations' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Controls' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Limited', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Limited', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByLabel('Sales period').selectOption('3');
  await page.getByRole('button', { name: 'View all' }).click();
  await page.getByRole('searchbox').fill('Arjun');
  await expect(page.getByText('No matching orders found.')).toBeVisible();
  await page.getByRole('searchbox').fill('Chennai');
  await page.locator('.order-item').first().click();
  await expect(page.getByRole('dialog')).not.toContainText(/Arjun|DG-|DEMO-|AWB|987654/);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Filtered CSV' })).toHaveCount(0);
  await page.evaluate(() => {
    history.pushState(null, '', '/staff/admin');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page).toHaveURL(/\/staff\/film$/);
  await expect(page.getByRole('heading', { name: /VJ Team/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBeTruthy();
});
