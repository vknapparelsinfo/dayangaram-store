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

    // Switch Edition & Back View toggle
    await page.getByRole('button', { name: /Switch shirt edition/i }).click();
    await expect(page.locator('.teeName')).toContainText(/Limited Edition/i, { timeout: 5_000 });

    await page.getByRole('button', { name: /Flip between front and back view/i }).click();
    await expect(page.locator('.dress')).toHaveClass(/flipped/);

    // Reverse scroll back to Act 1
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
    await expect(page.locator('.lead')).toHaveClass(/is-active/, { timeout: 20_000 });
  });

  test('has no blank frames at Act 1->2 and Act 2->3 midpoints, syncs whisper, and preserves manual edition', async ({ page }, testInfo) => {
    test.setTimeout(60_000);
    await page.goto('/');

    const skipBtn = page.locator('#vjs-skip');
    await skipBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await skipBtn.click();
    await expect(page.locator('#vjs-loader')).toBeHidden({ timeout: 10_000 });

    const scrollToStoryT = async (t: number) => {
      await page.evaluate((targetT) => {
        const section = document.querySelector<HTMLElement>('.story');
        const pin = document.querySelector<HTMLElement>('.pin');
        if (!section || !pin) return;
        const travel = Math.max(1, section.offsetHeight - pin.clientHeight);
        window.scrollTo({ top: (travel * targetT) / 3.85, behavior: 'instant' as ScrollBehavior });
      }, t);
      await page.waitForTimeout(900);
    };

    // Check critical transition points including the formerly blank t=2.12 gap
    for (const t of [0.62, 1.98, 2.08, 2.12, 2.2]) {
      await scrollToStoryT(t);
      const state = await page.evaluate(() => {
        const op = (sel: string) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return 0;
          const style = getComputedStyle(el);
          return style.visibility === 'hidden' ? 0 : parseFloat(style.opacity || '1');
        };
        return {
          lead: op('.lead'),
          gang: op('.gang'),
          finale: op('.finale'),
          actNum: document.querySelector('.actNum')?.textContent?.trim() ?? '',
          whisper: document.querySelector('.chapterWhisper')?.textContent?.trim() ?? '',
        };
      });
      const maxSceneOpacity = Math.max(state.lead, state.gang, state.finale);
      expect(maxSceneOpacity, `blank frame at t=${t}: ${JSON.stringify(state)}`).toBeGreaterThan(0.35);
      if (state.actNum === 'ACT 02') {
        expect(state.whisper).not.toMatch(/Switch Edition|numbered ivory/i);
      }
      if (state.actNum === 'ACT 03') {
        expect(state.whisper).toMatch(/Switch Edition|numbered ivory/i);
      }
    }

    // Drive forward to Act 3, manually choose Limited Edition, then scroll back & forth
    await scrollToStoryT(2.9);
    await expect(page.locator('.finale')).toHaveClass(/is-active/, { timeout: 20_000 });
    await page.getByRole('button', { name: /Switch shirt edition/i }).click();
    await expect(page.locator('.teeName')).toContainText(/Limited Edition/i, { timeout: 10_000 });

    await scrollToStoryT(2.35);
    if (testInfo.project.use.hasTouch) {
      await page.evaluate(() => window.scrollBy({ top: 600, behavior: 'instant' as ScrollBehavior }));
    } else {
      await page.mouse.wheel(0, 600);
    }
    await page.waitForTimeout(500);
    await scrollToStoryT(3.1);
    await expect(page.locator('.teeName')).toContainText(/Limited Edition/i);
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
    await expect(page.getByRole('heading', { name: 'Choose your tee' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
