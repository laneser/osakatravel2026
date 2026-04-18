// E2E smoke tests - 用 Playwright 真的開瀏覽器驗證網站
import { test, expect } from '@playwright/test';

test.describe('網站載入', () => {
  test('首頁有正確標題與品牌', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/關西/);
    await expect(page.locator('.brand-title')).toContainText('關西優雅美食之旅');
  });

  test('倒數日顯示', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#countdown')).not.toBeEmpty();
  });

  test('飯店資訊含 Google Maps 連結', async ({ page }) => {
    await page.goto('/');
    const hotelLink = page.locator('#hotel-info a[href*="google.com/maps"]').first();
    await expect(hotelLink).toBeVisible();
    const href = await hotelLink.getAttribute('href');
    expect(href).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  });
});

test.describe('Tab 切換', () => {
  test('5 個 tab 都能切換', async ({ page }) => {
    await page.goto('/');
    const tabs = ['overview', 'itinerary', 'food', 'transport', 'tips'];
    for (const t of tabs) {
      await page.click(`.tab[data-tab="${t}"]`);
      await expect(page.locator(`#view-${t}`)).toBeVisible();
    }
  });

  test('hash URL 可直接跳到 tab', async ({ page }) => {
    await page.goto('/#food');
    await expect(page.locator('#view-food')).toBeVisible();
    await expect(page.locator('#view-overview')).not.toBeVisible();
  });
});

test.describe('行程頁', () => {
  test('渲染 6 個日卡片', async ({ page }) => {
    await page.goto('/#itinerary');
    await expect(page.locator('.day-card')).toHaveCount(6);
  });

  test('day filter 只顯示指定日', async ({ page }) => {
    await page.goto('/#itinerary');
    await page.click('.day-btn[data-day="3"]');
    await expect(page.locator('.day-card:visible')).toHaveCount(1);
    await expect(page.locator('.day-card:visible .day-no')).toContainText('DAY 3');
  });
});

test.describe('美食頁', () => {
  test('顯示超過 40 間餐廳', async ({ page }) => {
    await page.goto('/#food');
    const count = await page.locator('.resto').count();
    expect(count).toBeGreaterThan(40);
  });

  test('每間餐廳都有 Google Maps 按鈕與正確 URL', async ({ page }) => {
    await page.goto('/#food');
    const hrefs = await page.locator('.btn-map').evaluateAll((els) =>
      els.map((e) => e.getAttribute('href'))
    );
    expect(hrefs.length).toBeGreaterThan(40);
    for (const href of hrefs) {
      expect(href).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=.+/);
    }
  });

  test('搜尋可過濾餐廳', async ({ page }) => {
    await page.goto('/#food');
    const before = await page.locator('.resto').count();
    await page.fill('#food-search', '神戶牛');
    await expect(page.locator('#food-count')).toContainText(/間餐廳/);
    const after = await page.locator('.resto').count();
    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThan(0);
    const names = await page.locator('.resto-name').allTextContents();
    expect(names.some((n) => n.includes('神戶牛') || n.includes('神戸牛'))).toBeTruthy();
  });

  test('搜尋清除按鈕能 reset', async ({ page }) => {
    await page.goto('/#food');
    const before = await page.locator('.resto').count();
    await page.fill('#food-search', 'xxxyyyzzz');
    await expect(page.locator('#food-list .empty-state')).toBeVisible();
    await page.click('#search-clear');
    const after = await page.locator('.resto').count();
    expect(after).toBe(before);
  });

  test('類別篩選只顯示該類', async ({ page }) => {
    await page.goto('/#food');
    await page.click('[data-filter-cat="kobe"]');
    const names = await page.locator('.resto-name').allTextContents();
    expect(names.length).toBeGreaterThan(0);
    // Kobe beef 類別的所有店名都應該含「神戶」或「神戸」或相關字
    for (const n of names) {
      expect(n).toMatch(/神[戶戸]|ステーキ|モーリヤ|カワムラ/);
    }
  });

  test('Day 篩選只顯示該天餐廳', async ({ page }) => {
    await page.goto('/#food');
    await page.click('[data-filter-day="4"]');
    const restos = page.locator('.resto');
    const count = await restos.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const days = await restos.nth(i).locator('.day-dot').allTextContents();
      expect(days).toContain('4');
    }
  });

  test('餐廳卡片有電話則產生 tel: 連結', async ({ page }) => {
    await page.goto('/#food');
    const telHrefs = await page.locator('a[href^="tel:"]').evaluateAll((els) =>
      els.map((e) => e.getAttribute('href'))
    );
    expect(telHrefs.length).toBeGreaterThan(5);
    for (const href of telHrefs) {
      expect(href).toMatch(/^tel:\+?\d+$/);
    }
  });
});

test.describe('交通頁', () => {
  test('含四大交通表', async ({ page }) => {
    await page.goto('/#transport');
    await expect(page.locator('#kix-namba')).toBeVisible();
    await expect(page.locator('#metro-lines')).toBeVisible();
    await expect(page.locator('#osaka-kobe')).toBeVisible();
    await expect(page.locator('#osaka-nara')).toBeVisible();
    await expect(page.locator('#icoca-info')).toBeVisible();
    await expect(page.locator('#passes-info')).toBeVisible();
  });
});

test.describe('實用頁', () => {
  test('天氣、打包、提醒、景點都有', async ({ page }) => {
    await page.goto('/#tips');
    await expect(page.locator('#weather-info')).toBeVisible();
    await expect(page.locator('#packing-list li').first()).toBeVisible();
    await expect(page.locator('#reminders-list .reminder').first()).toBeVisible();
    await expect(page.locator('#sights-list .sight').first()).toBeVisible();
  });

  test('每個景點有 Google Maps 連結', async ({ page }) => {
    await page.goto('/#tips');
    const hrefs = await page.locator('#sights-list .btn-map').evaluateAll((els) =>
      els.map((e) => e.getAttribute('href'))
    );
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    }
  });
});
