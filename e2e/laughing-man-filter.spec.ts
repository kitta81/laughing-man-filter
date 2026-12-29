import { expect, test } from '@playwright/test';

test('タイトルとカメラ開始・GIF選択が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '笑い男フィルター' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'カメラを開始' })).toBeVisible();
  await expect(page.getByLabel('GIFファイルを選択', { exact: true })).toBeVisible();
  await expect(page.getByLabel('カメラ映像', { exact: true })).toBeVisible();
  await expect(page.getByText(/GIFは保存されません/)).toBeVisible();
});
