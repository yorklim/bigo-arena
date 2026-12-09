import { expect, test, type Page } from '@playwright/test';

async function replaceEditorCode(page: Page, code: string) {
  const editor = page.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await page.keyboard.insertText(code);
}

test.describe('Big-O Arena UI & E2E flows', () => {
  test('renders Title Screen, Bestiary targets, and Failed-Run Damage toggle', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Big-O Arena/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Start Random 4-Boss Gauntlet/i })).toBeVisible();
    await expect(page.getByText('Hash Mimic')).toBeVisible();
    await expect(page.getByText('Memoization Dragon')).toBeVisible();
    await expect(page.getByText('T:O(n)').first()).toBeVisible();
    await expect(page.getByText('S:O(1)').first()).toBeVisible();

    const failToggle = page.getByRole('switch', { name: /Failed-Run Damage/i });
    await expect(failToggle).toHaveAttribute('aria-checked', 'true');
    await failToggle.click();
    await expect(failToggle).toHaveAttribute('aria-checked', 'false');

    await page.getByRole('button', { name: /Hash Mimic/i }).click();
    await expect(page.getByRole('switch', { name: /Fail Dmg: OFF/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('keeps damage tiers spoiler-free, deducts HP on hints, and indents 4 spaces on Tab', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Hash Mimic/i }).click();

    await expect(page.getByText('100% boss HP + 10 HP heal')).toBeVisible();
    await expect(page.getByText(/Single-pass dict/i)).toHaveCount(0);

    await page.getByRole('button', { name: /Hints \(-HP\)/i }).click();
    await page.getByRole('button', { name: /Unlock \(-10 HP\)/i }).click();
    await expect(page.getByText('90 / 100 HP')).toBeVisible();
    await expect(page.getByText(/target - x/i)).toBeVisible();

    const passLine = page.locator('.cm-line', { hasText: 'pass' }).first();
    await passLine.click();
    await page.keyboard.press('Home');
    await page.keyboard.press('Tab');

    await expect(page.locator('.cm-editor.cm-focused')).toHaveCount(1);
    const updatedLine = await page.locator('.cm-line', { hasText: 'pass' }).first().textContent();
    expect(updatedLine?.startsWith('        ')).toBe(true);
  });

  test('protects HP on failed run when Fail Dmg is OFF and trades damage on O(n^2) brute force', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('switch', { name: /Failed-Run Damage/i }).click();
    await page.getByRole('button', { name: /Hash Mimic/i }).click();

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    const missOverlay = page.getByTestId('vfx-overlay');
    await expect(missOverlay).toBeVisible();
    await expect(missOverlay).toHaveAttribute('data-vfx-style', 'fizzle');
    await expect(missOverlay).toHaveAttribute('data-counter-style', 'none');
    await expect(page.locator('.animate-hit-shake')).toHaveCount(0);
    await expect(page.locator('.animate-lunge-left')).toHaveCount(0);
    await expect(page.getByText(/Attack Missed \(0\/4 tests passed\)/i).first()).toBeVisible();
    await expect(page.getByText('100 / 100 HP')).toHaveCount(2);

    await replaceEditorCode(
      page,
      [
        'def two_sum(nums, target):',
        '    for i in range(len(nums)):',
        '        for j in range(i + 1, len(nums)):',
        '            if nums[i] + nums[j] == target:',
        '                return [i, j]',
        '    return []',
      ].join('\n')
    );

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    await expect(page.getByText(/GLANCING BLOW \(Time O\(n\^2\) Brute Force\)/i).first()).toBeVisible();
    await expect(page.getByText('60 / 100 HP')).toBeVisible();
    await expect(page.getByText('86 / 100 HP')).toBeVisible();
  });

  test('defeats Memoization Dragon with O(n) time / O(1) space and persists stats to SQLite', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: /Memoization Dragon/i }).click();

    await replaceEditorCode(
      page,
      [
        'def rob(nums):',
        '    prev2, prev1 = 0, 0',
        '    for x in nums:',
        '        prev2, prev1 = prev1, max(prev1, prev2 + x)',
        '    return prev1',
      ].join('\n')
    );

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    await expect(page.getByText(/OPTIMAL HIT\. Time O\(n\), Space O\(1\)/i).first()).toBeVisible();
    await expect(page.getByText('Space Profile')).toBeVisible();
    await expect(page.getByText('0 / 125 HP')).toBeVisible();

    await page.getByRole('button', { name: /Claim Victory/i }).first().click();
    await expect(page.getByText('Gauntlet Conquered')).toBeVisible();
    await expect(page.getByText('Run recorded to SQLite database')).toBeVisible();

    await page.getByRole('button', { name: /Arena Menu/i }).click();
    await expect(page.getByText(/100% optimal/i).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('opens Exit Battle dialog, previews optimal solution, resumes, and exits cleanly to Title Screen', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: /Hash Mimic/i }).click();

    await page.getByRole('switch', { name: /Fail Dmg: ON/i }).click();
    await expect(page.getByRole('switch', { name: /Fail Dmg: OFF/i })).toBeVisible();

    await page.getByRole('button', { name: /Exit Battle/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Exit Battle?')).toBeVisible();
    await expect(dialog.getByText('Hash Mimic')).toBeVisible();
    await expect(dialog.getByText('100 / 100 HP remaining').first()).toBeVisible();
    await expect(page.getByText('Paused', { exact: true })).toBeVisible();

    await expect(dialog.getByRole('button', { name: /Continue Battle/i })).toBeFocused();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      const focusedInsideDialog = await page.evaluate(() => {
        const dialogEl = document.querySelector('[role="dialog"]');
        return Boolean(dialogEl && document.activeElement && dialogEl.contains(document.activeElement));
      });
      expect(focusedInsideDialog).toBe(true);
    }

    await dialog.getByRole('button', { name: /Preview Optimal Solution/i }).click();
    await expect(dialog.getByText('def two_sum(nums: list[int], target: int) -> list[int]:')).toBeVisible();
    await expect(dialog.getByText('Time O(n)')).toBeVisible();
    await expect(dialog.getByText('Space O(n)')).toBeVisible();
    await expect(dialog.getByText(/single pass with a hash map/i)).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Copy$/i })).toBeVisible();

    await dialog.getByRole('button', { name: /Continue Battle/i }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Exit Battle/i })).toBeFocused();
    await expect(page.getByRole('button', { name: /Run & Attack/i })).toBeVisible();
    await expect(page.getByText('Boss Strike In')).toBeVisible();

    await page.getByRole('button', { name: /Exit Battle/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Exit to Menu/i }).click();

    await expect(page.getByRole('heading', { name: /Big-O Arena/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Start Random 4-Boss Gauntlet/i })).toBeVisible();
    const titleFailToggle = page.getByRole('switch', { name: /Failed-Run Damage: OFF/i });
    await expect(titleFailToggle).toBeVisible();
    await expect(titleFailToggle).toHaveAttribute('aria-checked', 'false');
    expect(errors).toEqual([]);
  });

  test('displays Optimal Solution panel on Defeat screen for the defeating boss', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: /Memoization Dragon/i }).click();

    await page.getByRole('button', { name: /Hints \(-HP\)/i }).click();
    await page.getByRole('button', { name: /Unlock \(-10 HP\)/i }).click();
    await page.getByRole('button', { name: /Unlock \(-20 HP\)/i }).click();
    await page.getByRole('button', { name: /Unlock \(-35 HP\)/i }).click();
    await expect(page.getByText('35 / 100 HP')).toBeVisible();

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    await expect(page.getByText('15 / 100 HP')).toBeVisible();

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    await expect(page.getByText('Defeated in the Arena')).toBeVisible();
    await expect(page.getByText(/Optimal Solution vs Memoization Dragon/i)).toBeVisible();
    await expect(page.getByText('def rob(nums: list[int]) -> int:')).toBeVisible();
    await expect(page.getByText('Time O(n)')).toBeVisible();
    await expect(page.getByText('Space O(1)')).toBeVisible();
    await expect(page.getByText(/Rolling dynamic programming/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Copy$/i })).toBeVisible();
    await expect(page.getByText('Run recorded to SQLite database')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('toggles SFX switch and renders complexity-scaled VFX, combat popups, and HP drain trails', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: /Hash Mimic/i }).click();

    const sfxToggle = page.getByRole('switch', { name: /SFX: ON/i });
    await expect(sfxToggle).toHaveAttribute('aria-checked', 'true');
    await sfxToggle.click();
    await expect(page.getByRole('switch', { name: /SFX: OFF/i })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    await expect(page.getByTestId('hp-trail')).toHaveCount(2);

    await replaceEditorCode(
      page,
      [
        'def two_sum(nums, target):',
        '    for i in range(len(nums)):',
        '        for j in range(i + 1, len(nums)):',
        '            if nums[i] + nums[j] == target:',
        '                return [i, j]',
        '    return []',
      ].join('\n')
    );

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    const bruteOverlay = page.getByTestId('vfx-overlay');
    await expect(bruteOverlay).toBeVisible();
    await expect(bruteOverlay).toHaveAttribute('data-vfx-style', 'brute_sparks');
    await expect(bruteOverlay).toHaveAttribute('data-counter-style', 'hash_burst');
    await expect(page.getByTestId('vfx-boss-popup')).toContainText('-40');
    await expect(page.getByTestId('vfx-player-popup')).toContainText('-14');
    await expect(page.getByTestId('hp-trail')).toHaveCount(2);

    await page.getByRole('button', { name: /Exit Battle/i }).click();
    await page.getByRole('button', { name: /Exit to Menu/i }).click();
    await page.getByRole('button', { name: /Memoization Dragon/i }).click();

    await replaceEditorCode(
      page,
      [
        'def rob(nums):',
        '    prev2, prev1 = 0, 0',
        '    for x in nums:',
        '        prev2, prev1 = prev1, max(prev1, prev2 + x)',
        '    return prev1',
      ].join('\n')
    );

    await page.getByRole('button', { name: /Run & Attack/i }).click();
    const optimalOverlay = page.getByTestId('vfx-overlay');
    await expect(optimalOverlay).toBeVisible();
    await expect(optimalOverlay).toHaveAttribute('data-vfx-style', 'optimal_beam');
    await expect(page.getByTestId('vfx-boss-popup')).toContainText('-125');
    await expect(page.getByTestId('vfx-player-popup')).toContainText('+15 HP');
    expect(errors).toEqual([]);
  });
});
