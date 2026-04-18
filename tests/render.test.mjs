// Render integration tests — 用 jsdom 在 Node 中跑 app.js
// 抓 Playwright 還沒跑起來時的 runtime bug（e.g. `Object.entries(null)`）

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

let dom;
let errors = [];

before(() => {
  const html = readFileSync(resolve(root, 'src/index.html'), 'utf8');
  dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });

  // 監聽 JS 錯誤
  dom.window.addEventListener('error', (e) => errors.push(e.error || e.message));
  const origConsoleError = dom.window.console.error;
  dom.window.console.error = (...args) => {
    errors.push(args.join(' '));
    origConsoleError.apply(dom.window.console, args);
  };

  // 依序載入 data.js 與 app.js（模擬瀏覽器順序）
  const dataJs = readFileSync(resolve(root, 'src/data.js'), 'utf8');
  const appJs = readFileSync(resolve(root, 'src/app.js'), 'utf8');
  dom.window.eval(dataJs);
  dom.window.eval(appJs);

  // 觸發 DOMContentLoaded — app.js 的 init() 綁在這個事件
  const event = new dom.window.Event('DOMContentLoaded');
  dom.window.document.dispatchEvent(event);
});

after(() => {
  // 關閉 jsdom window 以清理 setInterval / setTimeout，讓 node:test 能退出
  if (dom) dom.window.close();
});

describe('App 啟動', () => {
  test('DOMContentLoaded 後沒有 JS 錯誤', () => {
    assert.deepEqual(errors, [], `啟動時拋出錯誤：\n${errors.join('\n')}`);
  });

  test('TRIP_DATA 有正確載入', () => {
    assert.ok(dom.window.TRIP_DATA);
    assert.ok(dom.window.TRIP_DATA.DAYS.length === 6);
  });
});

describe('總覽頁渲染', () => {
  test('hero stats 有 3 個數字', () => {
    const stats = dom.window.document.querySelectorAll('#hero-stats .stat');
    assert.equal(stats.length, 3);
  });

  test('飯店資訊區有 Google Maps 連結', () => {
    const mapsLink = dom.window.document.querySelector('#hotel-info a[href*="google.com/maps"]');
    assert.ok(mapsLink, '找不到飯店的 Google Maps 連結');
    const href = mapsLink.getAttribute('href');
    assert.match(href, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  });

  test('summary-days 渲染 6 個日摘要', () => {
    const rows = dom.window.document.querySelectorAll('#summary-days .summary-day');
    assert.equal(rows.length, 6);
  });

  test('每個 summary-day 都有標題文字（不是空 div）', () => {
    const rows = dom.window.document.querySelectorAll('#summary-days .summary-day');
    for (const row of rows) {
      const theme = row.querySelector('.s-theme');
      assert.ok(theme && theme.textContent.trim().length > 0,
        `summary-day 缺標題：${row.outerHTML.slice(0, 200)}`);
    }
  });
});

describe('行程頁渲染', () => {
  test('day-cards 渲染 6 張卡片', () => {
    const cards = dom.window.document.querySelectorAll('#day-cards .day-card');
    assert.equal(cards.length, 6);
  });

  test('每張 day-card 都有 timeline 與 meals', () => {
    const cards = dom.window.document.querySelectorAll('#day-cards .day-card');
    for (const c of cards) {
      assert.ok(c.querySelector('.timeline li'), `day-${c.dataset.day} 缺 timeline`);
      assert.ok(c.querySelector('.meal'), `day-${c.dataset.day} 缺 meals`);
    }
  });
});

describe('美食頁渲染', () => {
  test('餐廳卡片數量 > 40', () => {
    const restos = dom.window.document.querySelectorAll('#food-list .resto');
    assert.ok(restos.length > 40, `只渲染了 ${restos.length} 間`);
  });

  test('每間餐廳都有 Google Maps 按鈕', () => {
    const restos = dom.window.document.querySelectorAll('#food-list .resto');
    let missing = 0;
    for (const r of restos) {
      if (!r.querySelector('.btn-map[href*="google.com/maps"]')) missing++;
    }
    assert.equal(missing, 0, `${missing} 間餐廳缺 Google Maps 按鈕`);
  });

  test('filter 類別按鈕數量 > 5', () => {
    const chips = dom.window.document.querySelectorAll('#filter-cat .chip');
    assert.ok(chips.length > 5, `類別 chip 只有 ${chips.length}`);
  });
});

describe('交通頁渲染', () => {
  test('四大交通區塊都有內容', () => {
    for (const id of ['kix-namba', 'metro-lines', 'osaka-kobe', 'osaka-nara', 'icoca-info', 'passes-info']) {
      const node = dom.window.document.getElementById(id);
      assert.ok(node && node.textContent.trim().length > 0, `#${id} 為空`);
    }
  });
});

describe('實用頁渲染', () => {
  test('天氣、打包、提醒、景點、早餐區塊都有內容', () => {
    for (const id of ['weather-info', 'packing-list', 'reminders-list', 'sights-list', 'rainy-list', 'breakfast-list']) {
      const node = dom.window.document.getElementById(id);
      assert.ok(node && node.children.length > 0, `#${id} 沒有子節點`);
    }
  });

  test('每個景點都有 Google Maps 按鈕', () => {
    const sights = dom.window.document.querySelectorAll('#sights-list .sight');
    for (const s of sights) {
      assert.ok(s.querySelector('.btn-map[href*="google.com/maps"]'),
        `景點「${s.querySelector('.sight-name')?.textContent}」缺 Maps 按鈕`);
    }
  });
});
