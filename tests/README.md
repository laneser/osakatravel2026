# 測試

三層測試，由快到慢：

## 1. 資料層（`data.test.mjs`）

Node 內建 test runner，零依賴。驗證 `src/data.js` 結構完整性：欄位、id 不重複、category 關聯、Maps URL 可生成、Tabelog 分數範圍等。

```bash
nvm use              # 讀 .nvmrc，切到 Node 20
npm run test:data    # or: node --test tests/data.test.mjs
```

## 2. 渲染層（`render.test.mjs`）

jsdom + Node 內建 runner。在 Node 裡真的跑 `app.js` 的 DOM 渲染，抓 runtime bug（`Object.entries(null)`、`undefined.xxx` 這類）。無需瀏覽器也能跑，秒級完成。

```bash
npm run test:render
```

## 3. E2E 層（`e2e/*.spec.js`）

Playwright + headless Chromium，跑 desktop 與 Pixel 7 兩個 viewport。驗證 tab 切換、搜尋過濾、Maps 連結、渲染數量等。

```bash
npm install                         # 第一次需要
npx playwright install chromium     # 下載 Chromium（~112MB）
# WSL / Linux 第一次可能要裝系統 lib（需 sudo）：
sudo npx playwright install-deps chromium

npm run test:e2e           # headless
npm run test:e2e:headed    # 打開瀏覽器看
npm run test:e2e:ui        # Playwright UI mode
```

## 全部跑一次

```bash
npm test
```

## 為什麼不測 CSS / 視覺

純 vanilla 靜態頁面、無 build、無 framework，視覺 regression 用肉眼看比自動化划算太多。CSS bug 跑 mobile Chrome project 點幾下就看得出。
