import { test, expect } from '@playwright/test';

test.describe('Dayangaram Cinematic Scroll, Animation & Responsive Layout', () => {
  test('supports intro skip, 3-act fast & reverse scrolling, and Act 3 tee spin', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/');

    const skipBtn = page.locator('#vjs-skip');
    await skipBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await skipBtn.click();
    await expect(page.locator('#vjs-loader')).toBeHidden({ timeout: 10_000 });

    // No horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);

    // Jump / scroll to Act 3 (Wear the Film)
    const chapter3Btn = page.locator('.journeyNav button').nth(2);
    await chapter3Btn.click();
    await expect(page.locator('.finale')).toHaveClass(/is-active/, { timeout: 20_000 });

    // Spin Flavour & Back View toggle
    await page.getByRole('button', { name: /Spin to switch shirt edition/i }).click();
    await expect(page.locator('.teeName')).toContainText(/Limited Edition/i, { timeout: 5_000 });

    await page.getByRole('button', { name: /Flip between front and back view/i }).click();
    await expect(page.locator('.dress')).toHaveClass(/flipped/);

    // Reverse scroll back to Act 1
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
    await expect(page.locator('.lead')).toHaveClass(/is-active/, { timeout: 20_000 });
  });

  test('plays short VJ Siddhu Vlogs logo splash on reload', async ({ page }) => {
    await page.goto('/');
    const skipBtn = page.locator('#vjs-skip');
    await skipBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await skipBtn.click();
    await expect(page.locator('#vjs-loader')).toBeHidden({ timeout: 10_000 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#vjs-loader.short-intro')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.vjs-reload-logo img')).toBeVisible({ timeout: 5_000 });
  });

  test('deterministic layout check on /drop has no horizontal overflow', async ({ page }) => {
    await page.goto('/drop');
    await expect(page.getByRole('heading', { name: 'The drop' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
