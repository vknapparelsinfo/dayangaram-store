import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Dayangaram Customer E2E Journey & Accessibility', () => {
  test('completes full purchase journey, survives reload, and passes Axe checks', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    // Skip intro if visible
    const skipBtn = page.locator('#vjs-skip');
    if (await skipBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await skipBtn.click();
    }

    // Navigate to drop
    await page.goto('/drop');
    await expect(page.getByRole('heading', { name: 'Choose your tee' })).toBeVisible();

    const dropAxe = await new AxeBuilder({ page }).disableRules(['region']).analyze();
    expect(dropAxe.violations.filter((v) => v.impact === 'critical')).toEqual([]);

    // Open Fan Tee product page
    await page.getByRole('link', { name: /Fan Tee/i }).first().click();
    await expect(page).toHaveURL(/\/products\/fan-tee/);

    // Cannot add without selecting size
    await page.getByRole('button', { name: /Add to bag/i }).click();
    await expect(page.getByRole('alert')).toContainText(/choose a size/i);

    // Select size L and add to bag
    await page.getByRole('button', { name: 'L', exact: true }).click();
    await page.getByRole('button', { name: /Add to bag/i }).click();
    await expect(page.locator('#bag-dialog-title')).toBeVisible();

    // Cart survives page reload
    await page.reload();
    await expect(page.locator('#count')).toHaveText('1');

    // Go to Checkout
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();

    // Fill delivery details
    await page.getByLabel('Full name').fill('Arjun Kumar');
    await page.getByLabel('Mobile number').fill('9876543210');
    await page.getByLabel('Email address').fill('arjun@example.com');
    await page.getByLabel('House, street and area').fill('42 Anna Salai, Teynampet');
    await page.getByLabel('City').fill('Chennai');
    await page.getByLabel('State or union territory').fill('Tamil Nadu');
    await page.getByLabel('PIN code').fill('600018');

    const submitBtn = page.getByRole('button', { name: /Continue to payment/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page).toHaveURL(/\/payment\//);
    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
    const savedPayment = await page.evaluate(() =>
      JSON.stringify([window.history.state, localStorage.getItem('dg.cart.v1'), sessionStorage.getItem('dg.mock.orders.v1')])
    );
    expect(savedPayment).not.toMatch(/orderAccessProof|accessProof|razorpayOrderId|proof-DG-/i);

    // Simulate mock payment success
    await page.getByRole('button', { name: /Simulate Paid/i }).click();

    await expect(page).toHaveURL(/\/confirmation\//);
    const confirmedOrderId = new URL(page.url()).pathname.split('/').pop() ?? '';
    expect(confirmedOrderId).toMatch(/^DG-[A-Z0-9]+$/);
    const main = page.locator('#main');
    await expect(main.getByRole('heading', { name: /Order confirmed/i })).toBeVisible();
    await expect(main.getByRole('heading', { name: confirmedOrderId })).toBeVisible();
    await expect(main.getByText(/Payment:\s*paid/i)).toBeVisible();
    await expect(main.getByText(/Fan Tee/i)).toBeVisible();
    await expect(main.getByText('₹499').first()).toBeVisible();

    await page.reload();
    await expect(main.getByRole('heading', { name: /Order confirmed/i })).toBeVisible();
    await expect(main.getByRole('heading', { name: confirmedOrderId })).toBeVisible();
    await expect(main.getByText(/Payment:\s*paid/i)).toBeVisible();
    await expect(main.getByText(/Fan Tee/i)).toBeVisible();
    await expect(main.getByText('₹499').first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('verifies Limited Edition certificate and order tracking pages', async ({ page }) => {
    await page.goto('/verify/0042');
    await expect(page.getByRole('heading', { name: /No\. 0042/i })).toBeVisible();

    const verifyAxe = await new AxeBuilder({ page }).disableRules(['region']).analyze();
    expect(verifyAxe.violations.filter((v) => v.impact === 'critical')).toEqual([]);

    await page.goto('/track');
    await expect(page.getByRole('heading', { name: /Track order/i })).toBeVisible();
  });
});
