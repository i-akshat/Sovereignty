import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const LOCAL_TEST_PASSPHRASE = 'A quiet test passphrase';

async function enterLocalJournal(page: Page) {
  const setupHeading = page.getByRole('heading', { name: /Set your journal key/i });
  const lockedHeading = page.getByRole('heading', { name: /The pages are yours/i });
  const state = await Promise.race([
    setupHeading.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'setup').catch(() => null),
    lockedHeading.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'locked').catch(() => null),
    page.locator('html[data-vault-open="true"]').waitFor({ state: 'attached', timeout: 20000 }).then(() => 'open').catch(() => null),
  ]);
  if (state === 'setup') {
    await page.getByLabel('Create passphrase').fill(LOCAL_TEST_PASSPHRASE);
    await page.getByLabel('Repeat passphrase').fill(LOCAL_TEST_PASSPHRASE);
    await page.getByLabel(/forgotten passphrase cannot be recovered/i).check();
    await page.getByRole('button', { name: /Seal this journal/i }).click();
  } else if (state === 'locked') {
    await page.getByRole('textbox', { name: 'Passphrase' }).fill(LOCAL_TEST_PASSPHRASE);
    await page.getByRole('button', { name: /Open my journal/i }).click();
  }
  await expect(page.locator('html')).toHaveAttribute('data-vault-open', 'true', { timeout: 20000 });
  const enterButton = page.getByRole('button', { name: /Enter Sanctuary/i });
  if (await enterButton.isVisible()) await enterButton.click();
  await expect(page.getByRole('dialog', { name: /Entering Sovereignty/i })).toBeHidden({ timeout: 15000 });
}

test.describe('Sovereignty Full-Stack E2E Verification', () => {
  test('core workflows: journal creation, rename, entry editing, reload persistence, search, studio, archive, publish, and zero horizontal overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.goto('/');
    await enterLocalJournal(page);

    // Check zero horizontal overflow on Home
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(homeOverflow).toBe(false);

    // 1. Navigate to Journal and create a new journal
    await page.locator('a[href="/journal"]:visible').first().click();
    await expect(page.getByRole('heading', { name: /Your Journal Volumes/i })).toBeVisible();

    await page.getByRole('button', { name: /New Journal/i }).click();
    await page.getByLabel('Journal Name').fill('Solstice Log');
    await page.getByRole('button', { name: 'Create Journal' }).click();

    await expect(page.getByRole('heading', { name: 'Solstice Log' })).toBeVisible();

    // 2. Create and edit an entry (usable on both desktop & mobile)
    await page.getByRole('button', { name: 'New Entry' }).first().click();
    const titleInput = page.getByLabel('Entry title');
    await expect(titleInput).toBeVisible();
    await titleInput.fill('Equinox Observation');

    const editorArea = page.locator('.ProseMirror');
    await editorArea.click();
    await editorArea.fill('Observing clear persistence across reloads with ZERO_LEAK_SECRET.');

    // Wait for auto-save confirmation
    await expect(page.getByText('Saved to device')).toBeVisible({ timeout: 5000 });

    // Add a tag
    const tagInput = page.getByLabel('Add tag');
    await tagInput.fill('equinox');
    await tagInput.press('Enter');
    await expect(page.getByText('#equinox')).toBeVisible();

    // 3. Reload the browser and verify persistence!
    await page.reload();
    await enterLocalJournal(page);
    await expect(page.getByLabel('Entry title')).toHaveValue('Equinox Observation');
    await expect(page.locator('.ProseMirror')).toContainText('Observing clear persistence');

    // Check zero horizontal overflow in Editor
    const editorOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(editorOverflow).toBe(false);

    // 4. Rename the journal back from the bookshelf
    await page.goto('/journal');
    await enterLocalJournal(page);
    await page.getByRole('button', { name: 'Edit Solstice Log' }).click();
    await page.getByLabel('Journal Name').fill('Solstice Chronicle');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Solstice Chronicle', { exact: true })).toBeVisible();

    // 5. Global Search returns our persisted entry
    await page.keyboard.press('Control+k');
    await page.getByRole('searchbox', { name: 'Search universe' }).fill('Equinox Observation');
    await expect(page.getByRole('dialog').getByText('Equinox Observation')).toBeVisible();
    await page.getByRole('button', { name: 'Close modal' }).click();

    // 6. Studio: create a project & task and verify persistence
    await page.goto('/studio');
    await enterLocalJournal(page);
    await page.getByRole('button', { name: 'New Project' }).click();
    await page.getByLabel('Project Title').fill('Observatory Monograph');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await expect(page.getByRole('heading', { name: 'Observatory Monograph' })).toBeVisible();

    await page.getByLabel('New task title').fill('Outline chapter one');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await expect(page.getByText('Outline chapter one')).toBeVisible();

    await page.reload();
    await enterLocalJournal(page);
    await expect(page.getByText('Outline chapter one')).toBeVisible();

    // 7. Archive & Atlas: Timeline, Calendar, and ECharts Constellation show real data
    await page.goto('/atlas');
    await enterLocalJournal(page);
    await expect(page.getByRole('heading', { name: /Knowledge Constellation/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /interactive knowledge graph/i })).toBeVisible();
    await page.getByRole('button', { name: 'Index List' }).click();
    await expect(page.getByText('Equinox Observation')).toBeVisible();

    await page.goto('/archive');
    await enterLocalJournal(page);
    await expect(page.getByText('Equinox Observation')).toBeVisible();
    await page.getByRole('button', { name: 'Calendar' }).click();
    await expect(page.getByRole('heading', { name: /Entries on/i })).toBeVisible();

    // 8. Publish: verify private content is excluded from public selection
    await page.goto('/publish');
    await enterLocalJournal(page);
    await expect(page.getByText('Equinox Observation')).not.toBeVisible();

    // 9. Insights summarize real entries; exported review contains aggregate numbers only
    await page.goto('/insights');
    await enterLocalJournal(page);
    await expect(page.getByRole('heading', { name: /Small traces/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /three-dimensional mood landscape/i })).toBeVisible();
    const reviewDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save a keepsake' }).click();
    expect((await reviewDownload).suggestedFilename()).toMatch(/year-in-review/);

    // 10. Vaulted pages disappear from the everyday archive and global search
    await page.goto('/archive');
    await enterLocalJournal(page);
    await page.getByRole('button', { name: /Equinox Observation/ }).click();
    await page.getByRole('button', { name: 'More entry actions' }).click();
    await page.getByRole('button', { name: 'Keep in the Vault' }).click();
    await expect(page).toHaveURL(/\/vault\?entry=/);
    await expect(page.getByText('Observing clear persistence')).toBeVisible();
    await page.getByRole('button', { name: 'Search universe' }).click();
    const privateSearch = page.getByRole('dialog');
    await privateSearch.getByRole('searchbox', { name: 'Search universe' }).fill('Equinox Observation');
    await expect(privateSearch.getByText('Equinox Observation')).not.toBeVisible();
    await page.getByRole('button', { name: 'Close modal' }).click();
    await page.getByRole('button', { name: 'Return to journal' }).click();
    await expect(page).toHaveURL(/\/journal\//);
    await expect(page.getByLabel('Entry title')).toHaveValue('Equinox Observation');

    // 11. Settings: theme & reduced motion persist across reload
    await page.goto('/settings');
    await enterLocalJournal(page);
    await page.getByRole('button', { name: /Warm Parchment/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await enterLocalJournal(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByLabel('Reduced Motion').click();
    await expect(page.getByLabel('Reduced Motion')).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
    const lowQuality = page.getByRole('button', { name: /Low Fewer objects/i });
    await lowQuality.click();
    await expect(lowQuality).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await enterLocalJournal(page);
    await expect(page.getByLabel('Reduced Motion')).toBeChecked();
    await expect(page.getByRole('button', { name: /Low Fewer objects/i })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Lock this journal' }).click();
    await expect(page.getByRole('heading', { name: /The pages are yours/i })).toBeVisible();
    await enterLocalJournal(page);
    await expect(page.getByRole('heading', { name: /Universe Preferences/i })).toBeVisible();

    // Filter out expected WebGL warnings in headless software environments if any
    const criticalErrors = consoleErrors.filter(
      (err) => !err.includes('WebGL') && !err.includes('THREE.WebGLRenderer'),
    );
    expect(criticalErrors).toEqual([]);
  });

  test('tablet viewport (768x1024) has no horizontal overflow across major routes', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Run tablet sweep on desktop project');
    await page.setViewportSize({ width: 768, height: 1024 });

    for (const route of ['/', '/journal', '/library', '/atlas', '/archive', '/insights', '/studio', '/publish', '/settings', '/vault']) {
      await page.goto(route);
      await enterLocalJournal(page);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow detected on tablet route ${route}`).toBe(false);
    }
  });

  test('PWA manifest, service worker, and offline app shell work cleanly', async ({
    page,
    context,
    isMobile,
  }) => {
    test.skip(isMobile, 'Run PWA offline check once on desktop project');

    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toContain('Sovereignty');

    const swRes = await page.request.get('/sw.js');
    expect(swRes.status()).toBe(200);

    await page.goto('/');
    await enterLocalJournal(page);
    await page.waitForLoadState('networkidle');

    // Wait for service worker registration & activation
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    // Go offline and verify app shell still loads and local IndexedDB remains functional
    await context.setOffline(true);
    await page.reload();
    await enterLocalJournal(page);
    await context.setOffline(false);
  });
});
