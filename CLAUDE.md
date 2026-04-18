# CLAUDE.md

專案：2026/6/23–28 關西美食旅行規劃 + 互動網站。

## 核心文件與單一事實來源（SSOT）

- **`src/data.js` 是唯一 SSOT**。所有行程／餐廳／景點／交通資料的修改都從這裡進。
- `docs/references/*.md` 是規劃初期的原始研究資料，**已凍結**、不再更新，只作歷史紀錄參考。
- 詳見 `docs/README.md`。

**規則**：使用者要求修改行程或餐廳資訊：
1. 直接改 `src/data.js`
2. **不要**回頭改 `docs/references/` 下的 markdown（會製造漂移）
3. 跑 `npm run test:data && npm run test:render` 確認沒壞

## 網站架構（`src/`）

- 純靜態單頁 app，無 build 步驟
- `index.html` + `styles.css` + `app.js` + `data.js`，就這樣
- 不引任何外部 CDN（離線／弱網也能看）
- 部署目標：GitHub Pages，透過 `.github/workflows/deploy.yml`（把 `src/` 當 artifact）

### 分頁與 DOM 約定

5 個 `<section class="view">`：`overview`, `itinerary`, `food`, `transport`, `tips`。
對應 tab 按鈕在 header。切換透過 `.active` class，URL 以 hash 記錄（`#food` 等）。

### 資料流

```
src/data.js  →  window.TRIP_DATA  →  app.js 渲染
(docs/references/*.md 是凍結的原始研究，不進資料流)
```

`data.js` 裡的主要常量：
- `TRIP` — 基本資料（日期、人數、飯店、航班、預算）
- `DAYS` — 六個日行程（含 timeline、meals、categories）
- `CATEGORIES` — 美食類別字典（icon + label）
- `RESTAURANTS` — 所有餐廳／店家（52+ 筆）
- `TRANSPORT` — 交通資訊
- `TIPS` — 天氣、打包、提醒、雨天、早餐
- `SIGHTS` — 景點

### Google Maps 連結生成

**不要**用 iframe、API key、或試圖爬 place ID。統一用：

```js
function mapsUrl(name, address) {
  const query = encodeURIComponent(`${name} ${address || ""}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
```

這是 Google 官方 URL 規格，手機點了會直接開 Maps App 並搜尋／定位店家。穩定、零依賴、不用 API key。

## 修改網站時的指引

- **新增餐廳**：在 `data.js` 的 `RESTAURANTS` 陣列加一筆。必填 `id`（唯一）、`name`、`category`、`city`、`area`、`days`（陣列）。選填 `address`、`tabelog`、`price`、`highlight`、`note`、`hours`、`reservation`。
- **新增類別**：在 `CATEGORIES` 加一個 key + `{label, icon}`，然後在對應餐廳的 `category` 用這個 key。
- **改樣式**：`styles.css` 最上方有 CSS 變數（`--red`, `--paper` 等），改顏色從那裡下手。手機優先，寬度斷點在 640px。
- **改版面**：`index.html` 是骨架，動態資料都是 `app.js` 注入的。加新區塊記得建對應的 `render*()` 函式並在 `DOMContentLoaded` 呼叫。

## 不要做的事

- 不要引入 React / Vue / 任何 build 工具。保持 vanilla、零依賴、GitHub Pages 直出。
- 不要加 CDN 連結（Tailwind、字體 CDN 等） — 離線可用是重點。
- **不要修改 `docs/references/*.md`** — 已凍結，只讀。要改資料一律 `src/data.js`。
- 不要寫 markdown → JS 的 parser / build pipeline — 評估過不划算（見 `docs/README.md`）。
- 不要嘗試爬 Google Maps 真實 place URL — 用 search URL 就好，理由見上。

## 本機預覽

```bash
cd src && python3 -m http.server 8000
```

## 部署

推到 `main` branch，GitHub Actions 會自動部署。第一次要在 repo Settings → Pages 把 Source 設為 **GitHub Actions**。
