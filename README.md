# 🍣 關西優雅美食之旅 ｜ Osaka Travel 2026

2026/6/23–6/28 六天五夜大阪＋神戶美食旅行規劃與互動式網站。專為旅行中用手機瀏覽設計。

👉 **線上瀏覽**：啟用 GitHub Pages 後訪問 `https://<your-username>.github.io/OsakaTravel2026/`

## 📁 專案結構

```
OsakaTravel2026/
├── docs/                    # 原始規劃文件
│   ├── plan.md              # 六天行程主計畫
│   └── data.md              # 詳細餐廳／交通／景點資料
├── src/                     # 網站原始碼（GitHub Pages deploy 目標）
│   ├── index.html           # 主頁面（SPA）
│   ├── styles.css           # 樣式
│   ├── app.js               # 渲染 / 搜尋 / 篩選邏輯
│   ├── data.js              # 資料檔（從 docs 抽出結構化）
│   └── .nojekyll            # 告訴 Pages 不要用 Jekyll 處理
├── .github/workflows/
│   └── deploy.yml           # 推到 main 自動部署 Pages
├── CLAUDE.md                # 給 Claude Code 的專案守則
└── README.md                # 就是這份
```

## ✨ 網站功能

5 個主要分頁，全部針對手機瀏覽優化：

| 分頁 | 內容 |
|------|------|
| **總覽** | 倒數日、飯店、航班、六日行程快速總覽、預算 |
| **行程** | 六個日卡片，含時間軸、每餐推薦、當日美食類別快速跳轉 |
| **美食** | 52+ 間餐廳，可依日期／類別篩選＋關鍵字搜尋 |
| **交通** | 機場↔難波、大阪地鐵、大阪→神戶／奈良、ICOCA、票券策略 |
| **實用** | 天氣、打包清單、行前提醒、景點、雨天方案、早餐攻略 |

### 🗺️ 一鍵開啟 Google Maps

每個餐廳、景點、飯店都有 Google Maps 按鈕，手機點擊會直接跳到 Google Maps App 並定位店家 — 用的是 `google.com/maps/search/?api=1&query=` 這種官方 URL 格式，不需要 API key 也不會壞掉。

### 📞 一鍵撥號

有預約電話的餐廳會產生 `tel:` 連結，點擊直接撥出。

### 🔎 即時搜尋

美食頁搜尋欄會即時過濾店名、地區、類別、備註。

## 🚀 部署到 GitHub Pages

1. 推上 GitHub（branch：`main`）
2. Repo → Settings → Pages → **Source: GitHub Actions**
3. 等 workflow 跑完，URL 就是 `https://<username>.github.io/OsakaTravel2026/`

workflow 設定檔在 `.github/workflows/deploy.yml`，會自動把 `src/` 目錄當成網站內容部署。

## 🛠️ 本機預覽

純靜態網站沒有 build 步驟，用任何 HTTP server 都行：

```bash
cd src
python3 -m http.server 8000
# 或
npx serve .
```

然後開 `http://localhost:8000`。

## 📝 如何修改

- **改行程**：直接編輯 `docs/plan.md`
- **改餐廳／交通／景點細節**：`docs/data.md`
- **改網站上的資料**：編輯 `src/data.js`（一個檔案，裡面有 `TRIP` / `DAYS` / `RESTAURANTS` / `TRANSPORT` / `TIPS` / `SIGHTS` 各個物件）
- **改版面**：`src/styles.css`
- **改邏輯**：`src/app.js`

資料變動後重新載入網頁就會生效，不用 build。

## 🎨 設計說明

- **調色**：日本朱紅 #c8102e ＋ 和紙白 #fbf7f0 ＋ 金 #c99a3b
- **字體**：系統字體棧，優先 Hiragino Sans（日文好看）
- **無第三方 CDN**：所有資源都在專案內，在國外網路不穩時也能用
- **Safe area 支援**：iPhone 瀏海／Home indicator 不會擋到內容
- **可 hash 深連結**：`/#food`、`/#transport` 直接跳到對應分頁

## 📄 授權

自用旅行規劃，歡迎 fork 改成你自己的。
