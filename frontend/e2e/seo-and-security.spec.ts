import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Dayangaram SEO, Security, Bundle Isolation & Accessibility', () => {
  test('serves unique initial HTML metadata without JavaScript for public routes', async ({ request }) => {
    // Request built directory index files directly; extensionless routes map to these via vercel.json rewrites.
    const routes = [
      { path: '/index.html', title: /Dayangaram — Official Film Merchandise/i },
      { path: '/drop/index.html', title: /The Drop — Dayangaram/i },
      { path: '/products/fan-tee/index.html', title: /Fan Tee — Dayangaram/i },
      { path: '/products/limited-edition/index.html', title: /Limited Edition — Dayangaram/i },
      { path: '/film/index.html', title: /The Film — Dayangaram/i },
      { path: '/gallery/index.html', title: /Gallery — Dayangaram/i },
    ];
    const seenTitles = new Set<string>();
    for (const route of routes) {
      const res = await request.get(route.path);
      expect(res.ok(), `GET ${route.path}`).toBe(true);
      const html = await res.text();
      const titles = html.match(/<title>([^<]+)<\/title>/gi) ?? [];
      expect(titles, `duplicate <title> on ${route.path}`).toHaveLength(1);
      expect(titles[0]).toMatch(route.title);
      seenTitles.add(titles[0]);
      expect(html.match(/meta name="description"/gi) ?? []).toHaveLength(1);
      expect(html).toContain('property="og:image:alt"');
      expect(html).toContain('name="twitter:card"');
      expect(html).toContain('id="dg-jsonld"');
    }
    expect(seenTitles.size).toBe(routes.length);
  });

  test('normalizes product aliases, marks private routes noindex, and fixes /contact', async ({ page }) => {
    await page.goto('/products/fan');
    await expect(page).toHaveURL(/\/products\/fan-tee$/);

    await page.goto('/products/limited');
    await expect(page).toHaveURL(/\/products\/limited-edition$/);

    await page.goto('/contact');
    await expect(page.getByRole('heading', { name: /Contact & Seller Details/i })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');

    for (const privatePath of ['/cart', '/track', '/verify/0042', '/staff/login', '/does-not-exist']) {
      await page.goto(privatePath);
      await expect(page.locator('meta[name="robots"]'), privatePath).toHaveAttribute(
        'content',
        'noindex, nofollow'
      );
    }
  });

  test('isolates staff, scanner, and Sentry chunks from storefront routes and has zero missing alt', async ({ page }) => {
    const requestedAssets: string[] = [];
    page.on('response', (res) => {
      const url = res.url();
      if (url.includes('/assets/')) requestedAssets.push(url);
    });

    for (const path of ['/drop', '/products/fan-tee', '/film', '/contact']) {
      await page.goto(path);
      await expect(page.locator('#main')).toBeVisible();
      const missingAlt = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img')).filter((img) => !img.hasAttribute('alt')).length
      );
      expect(missingAlt, `missing alt on ${path}`).toBe(0);
    }

    expect(
      requestedAssets.filter((u) => /StaffDashboards|ScanToPackPanel|mockStaffHistory|StaffShell/i.test(u))
    ).toEqual([]);
  });

  test('passes Escape focus restoration, keyboard navigation, and serious/critical Axe checks', async ({ page }) => {
    await page.goto('/drop');
    await expect(page.getByRole('heading', { name: 'Choose your tee' })).toBeVisible();

    const bagBtn = page.getByRole('button', { name: 'Open bag' });
    await bagBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#bag-dialog-title')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#bag-dialog-title')).toBeHidden();
    await expect(bagBtn).toBeFocused();

    const dropAxe = await new AxeBuilder({ page }).disableRules(['region']).analyze();
    expect(dropAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    await page.goto('/products/fan-tee');
    await expect(page.getByRole('heading', { name: 'Fan Tee' })).toBeVisible();
    const pdpAxe = await new AxeBuilder({ page }).disableRules(['region']).analyze();
    expect(pdpAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  });
});
