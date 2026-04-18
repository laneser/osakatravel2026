// 資料完整性驗證（node --test）
// 載入 src/data.js 於 sandbox 中，確保網站資料不會漂移

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataJsPath = resolve(__dirname, '../src/data.js');

function loadData() {
  const code = readFileSync(dataJsPath, 'utf8');
  const sandbox = { window: {} };
  const ctx = createContext(sandbox);
  new Script(code, { filename: dataJsPath }).runInContext(ctx);
  if (!sandbox.window.TRIP_DATA) {
    throw new Error('data.js 沒有設定 window.TRIP_DATA');
  }
  return sandbox.window.TRIP_DATA;
}

const { TRIP, DAYS, CATEGORIES, RESTAURANTS, TRANSPORT, TIPS, SIGHTS } = loadData();

// ============================================================
describe('TRIP 基本資料', () => {
  test('日期格式正確且 end > start', () => {
    assert.match(TRIP.dates.start, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(TRIP.dates.end, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(new Date(TRIP.dates.end) > new Date(TRIP.dates.start));
  });

  test('人數 = 4', () => {
    assert.equal(TRIP.people, 4);
  });

  test('飯店資訊完整', () => {
    assert.ok(TRIP.hotel.name);
    assert.ok(TRIP.hotel.area);
    assert.ok(TRIP.hotel.address);
    assert.ok(Array.isArray(TRIP.hotel.walking));
    assert.ok(TRIP.hotel.walking.length >= 4);
  });

  test('航班至少有去回程', () => {
    assert.ok(TRIP.flights.length >= 2);
    const labels = TRIP.flights.map((f) => f.label);
    assert.ok(labels.includes('去程'));
    assert.ok(labels.includes('回程'));
  });

  test('預算數字合理', () => {
    assert.ok(TRIP.budget.perPerson.min > 0);
    assert.ok(TRIP.budget.perPerson.max > TRIP.budget.perPerson.min);
  });
});

// ============================================================
describe('DAYS 行程', () => {
  test('剛好 6 天', () => {
    assert.equal(DAYS.length, 6);
  });

  test('每一天都有必要欄位', () => {
    for (const d of DAYS) {
      assert.ok(d.day, `day 編號缺失`);
      assert.match(d.date, /^\d{4}-\d{2}-\d{2}$/, `Day ${d.day} 日期格式錯誤`);
      assert.ok(d.theme, `Day ${d.day} 沒有主題`);
      assert.ok(d.city, `Day ${d.day} 沒有城市`);
      assert.ok(Array.isArray(d.timeline), `Day ${d.day} timeline 不是陣列`);
      assert.ok(d.timeline.length > 0, `Day ${d.day} timeline 為空`);
      assert.ok(Array.isArray(d.meals), `Day ${d.day} meals 不是陣列`);
      assert.ok(d.meals.length > 0, `Day ${d.day} meals 為空`);
      assert.ok(Array.isArray(d.categories), `Day ${d.day} categories 不是陣列`);
    }
  });

  test('日期依序且連續', () => {
    for (let i = 1; i < DAYS.length; i++) {
      const prev = new Date(DAYS[i - 1].date);
      const curr = new Date(DAYS[i].date);
      const diff = (curr - prev) / 86_400_000;
      assert.equal(diff, 1, `Day ${DAYS[i].day} 日期不連續（差 ${diff} 天）`);
    }
  });

  test('每一天的 categories 都存在於 CATEGORIES', () => {
    for (const d of DAYS) {
      for (const cat of d.categories) {
        assert.ok(CATEGORIES[cat], `Day ${d.day} 使用未知分類 "${cat}"`);
      }
    }
  });

  test('每個 meal 有 type 和 title', () => {
    for (const d of DAYS) {
      for (const m of d.meals) {
        assert.ok(m.type, `Day ${d.day} meal 缺 type`);
        assert.ok(m.title, `Day ${d.day} meal 缺 title`);
      }
    }
  });
});

// ============================================================
describe('RESTAURANTS 餐廳', () => {
  test('數量至少 40 間（目前應為 ~52）', () => {
    assert.ok(RESTAURANTS.length >= 40, `只有 ${RESTAURANTS.length} 間餐廳`);
  });

  test('每一間都有必要欄位', () => {
    for (const r of RESTAURANTS) {
      assert.ok(r.id, `餐廳缺 id: ${r.name || JSON.stringify(r)}`);
      assert.ok(r.name, `${r.id} 缺 name`);
      assert.ok(r.category, `${r.id} 缺 category`);
      assert.ok(r.city, `${r.id} 缺 city`);
      assert.ok(Array.isArray(r.days), `${r.id} days 不是陣列`);
      assert.ok(r.days.length > 0, `${r.id} days 為空`);
    }
  });

  test('id 不重複', () => {
    const ids = RESTAURANTS.map((r) => r.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.equal(dup.length, 0, `重複 id: ${[...new Set(dup)].join(', ')}`);
  });

  test('所有 category 都存在於 CATEGORIES', () => {
    for (const r of RESTAURANTS) {
      assert.ok(CATEGORIES[r.category], `${r.id} 未知分類 "${r.category}"`);
    }
  });

  test('所有 day 在 1–6 範圍', () => {
    for (const r of RESTAURANTS) {
      for (const d of r.days) {
        assert.ok(Number.isInteger(d) && d >= 1 && d <= 6,
          `${r.id} 含無效 day=${d}`);
      }
    }
  });

  test('每一天的每個 category 至少有一間餐廳', () => {
    const missing = [];
    for (const day of DAYS) {
      for (const cat of day.categories) {
        const hit = RESTAURANTS.some(
          (r) => r.category === cat && r.days.includes(day.day)
        );
        if (!hit) missing.push(`Day ${day.day} / ${cat}`);
      }
    }
    assert.equal(missing.length, 0, `缺餐廳：${missing.join('；')}`);
  });

  test('Tabelog 評分（若有）在合理範圍', () => {
    for (const r of RESTAURANTS) {
      if (r.tabelog != null) {
        assert.ok(
          typeof r.tabelog === 'number' && r.tabelog >= 3.0 && r.tabelog <= 5.0,
          `${r.id} tabelog=${r.tabelog} 不合理`
        );
      }
    }
  });
});

// ============================================================
describe('Google Maps URL 產生', () => {
  const mapsUrl = (name, addr) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${name} ${addr || ''}`.trim()
    )}`;

  test('每一間餐廳都能產生合法 URL 且包含店名', () => {
    for (const r of RESTAURANTS) {
      const url = mapsUrl(r.name, r.address);
      assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=.+/);
      const decoded = decodeURIComponent(url.split('query=')[1]);
      assert.ok(decoded.includes(r.name), `${r.id}: URL 不含店名`);
    }
  });

  test('每個景點都能產生 URL', () => {
    for (const s of SIGHTS) {
      const url = mapsUrl(s.name, s.city);
      assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    }
  });

  test('飯店 URL 可生成', () => {
    const url = mapsUrl(TRIP.hotel.name, TRIP.hotel.address);
    assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  });
});

// ============================================================
describe('TRANSPORT 交通', () => {
  test('主要路線都有資料', () => {
    assert.ok(TRANSPORT.kixNamba.length >= 2, '機場→難波選項不足');
    assert.ok(TRANSPORT.metroLines.length >= 3, '地鐵路線不足');
    assert.ok(TRANSPORT.osakaKobe.length >= 3, '大阪→神戶路線不足');
    assert.ok(TRANSPORT.osakaNara.length >= 1, '大阪→奈良路線不足');
    assert.ok(TRANSPORT.icoca);
    assert.ok(TRANSPORT.passes.length >= 6, '票券策略天數不足');
  });

  test('每條路線都有時間與票價', () => {
    for (const r of [...TRANSPORT.kixNamba, ...TRANSPORT.osakaKobe, ...TRANSPORT.osakaNara]) {
      assert.ok(r.time, `${r.name || r.route} 缺時間`);
      assert.ok(r.fare, `${r.name || r.route} 缺票價`);
    }
  });
});

// ============================================================
describe('TIPS 實用資訊', () => {
  test('天氣／打包／提醒／雨天／早餐資訊皆存在', () => {
    assert.ok(TIPS.weather.highTemp);
    assert.ok(TIPS.weather.lowTemp);
    assert.ok(TIPS.packing.length >= 5);
    assert.ok(TIPS.reminders.length >= 4);
    assert.ok(TIPS.rainyPlan.length >= 3);
    assert.ok(TIPS.breakfast.length >= 3);
  });

  test('每個提醒都有標題和內容', () => {
    for (const r of TIPS.reminders) {
      assert.ok(r.title);
      assert.ok(r.body);
    }
  });
});

// ============================================================
describe('SIGHTS 景點', () => {
  test('每個景點有必要欄位且 day 在範圍內', () => {
    for (const s of SIGHTS) {
      assert.ok(s.name);
      assert.ok(s.city);
      assert.ok(Number.isInteger(s.day) && s.day >= 1 && s.day <= 6,
        `${s.name} day=${s.day} 不合理`);
      assert.ok(s.note);
    }
  });
});
