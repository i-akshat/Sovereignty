import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

test('capture Phase 1 responsive scenes and renderer metrics', async ({ page, isMobile }) => {
  const width = isMobile ? 390 : 1440;
  await page.setViewportSize({ width, height: 960 });
  const outputDir = path.join(process.cwd(), 'artifacts', 'phase-1');
  await mkdir(outputDir, { recursive: true });

  await page.goto('/');
  const enterButton = page.getByRole('button', { name: /Enter Sanctuary/i });
  if (await enterButton.isVisible().catch(() => false)) await enterButton.click();
  await expect(page.getByText(/Welcome back/i)).toBeVisible();
  await expect(page.locator('.home-scene-card')).toBeVisible();
  await page.waitForTimeout(1800);
  if (isMobile) await page.locator('.home-scene-card').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outputDir, `home-${width}.png`) });
  await page.evaluate(() => {
    (window as unknown as { __phaseOneCanvas?: Element | null }).__phaseOneCanvas =
      document.querySelector('.universe-canvas canvas');
  });

  if (isMobile) await page.getByRole('button', { name: 'More' }).click();
  await page.locator('a[href="/observatory"]:visible').first().click();
  await expect(page.getByRole('heading', { name: /the observatory/i })).toBeVisible();
  await page.waitForTimeout(1800);
  expect(await page.evaluate(() =>
    (window as unknown as { __phaseOneCanvas?: Element | null }).__phaseOneCanvas ===
    document.querySelector('.universe-canvas canvas'),
  )).toBe(true);
  await page.screenshot({ path: path.join(outputDir, `observatory-${width}.png`) });
  if (!isMobile) {
    const sceneBounds = await page.locator('.observatory-spatial-view').boundingBox();
    if (sceneBounds) {
      await page.mouse.click(
        sceneBounds.x + sceneBounds.width * 0.83,
        sceneBounds.y + sceneBounds.height * 0.63,
      );
      await expect(page.getByRole('button', { name: /Open in World/i })).toBeVisible();
    }
  }

  if (isMobile) await page.getByRole('button', { name: 'More' }).click();
  await page.locator('a[href="/settings"]:visible').first().click();
  await expect(page.getByRole('heading', { name: /Scene performance/i })).toBeVisible();
  const metrics = await page.locator('dl').filter({ hasText: 'Frame rate' }).evaluate((list) =>
    Array.from(list.querySelectorAll('div')).map((item) => ({
      label: item.querySelector('dt')?.textContent?.trim() ?? '',
      value: item.querySelector('dd')?.textContent?.trim() ?? '',
    })),
  );
  await writeFile(
    path.join(outputDir, `performance-${width}.json`),
    JSON.stringify({ viewport: width, collectedAt: new Date().toISOString(), metrics }, null, 2),
  );
});
