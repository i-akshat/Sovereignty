import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function enterLocalJournal(page: Page) {
  const setupHeading = page.getByRole('heading', { name: /Set your journal key/i });
  const lockedHeading = page.getByRole('heading', { name: /The pages are yours/i });
  const state = await Promise.race([
    setupHeading.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'setup').catch(() => null),
    lockedHeading.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'locked').catch(() => null),
    page.locator('html[data-vault-open="true"]').waitFor({ state: 'attached', timeout: 20000 }).then(() => 'open').catch(() => null),
  ]);
  if (state === 'setup') {
    await page.getByLabel('Create passphrase').fill('A quiet test passphrase');
    await page.getByLabel('Repeat passphrase').fill('A quiet test passphrase');
    await page.getByLabel(/forgotten passphrase cannot be recovered/i).check();
    await page.getByRole('button', { name: /Seal this journal/i }).click();
  } else if (state === 'locked') {
    await page.getByRole('textbox', { name: 'Passphrase' }).fill('A quiet test passphrase');
    await page.getByRole('button', { name: /Open my journal/i }).click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-vault-open', 'true', { timeout: 20000 });
  const enterButton = page.getByRole('button', { name: /Enter Sanctuary/i });
  if (await enterButton.isVisible()) await enterButton.click();
  await expect(page.getByRole('dialog', { name: /Entering Sovereignty/i })).toBeHidden({ timeout: 15000 });
}

test('capture Phase 1 responsive scenes and renderer metrics', async ({ page, isMobile }) => {
  const width = isMobile ? 390 : 1440;
  await page.setViewportSize({ width, height: 960 });
  const outputDir = path.join(process.cwd(), 'artifacts', 'final');
  await mkdir(outputDir, { recursive: true });

  await page.goto('/');
  await enterLocalJournal(page);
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
  await page.goto('/archive');
  await enterLocalJournal(page);
  await expect(page.getByRole('heading', { name: /Memory & Time/i })).toBeVisible();
  await page.screenshot({ path: path.join(outputDir, `archive-${width}.png`), fullPage: true });
  await page.goto('/insights');
  await enterLocalJournal(page);
  await expect(page.getByRole('heading', { name: /Small traces/i })).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(outputDir, `insights-${width}.png`), fullPage: true });
});
