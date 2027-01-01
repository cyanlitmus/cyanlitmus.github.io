# 專案導覽

柯青 Climus 的個人網站：Eleventy（Nunjucks）靜態網站，沒有前端框架，CSS 與 JavaScript 不經打包。
專案說明、分支與部署見 `README.md`；設計規則見 `/design/`（`src/design/`）。

## 指令

```bash
npm start        # 開發伺服器 http://localhost:8080
npm run build    # 建置到 _site/
npm run cover    # 由原圖產生封面：npm run cover -- novels qunqing
npm run format   # Prettier
npm run lint     # Prettier 與 Stylelint，只在使用者要求時執行
npm test         # 資料檢查的測試，再以 Chrome 檢查設計規範（tests/），須先建置，提交前必須通過
```

推送到 `develop` 會直接部署到正式環境。

`master` 是版本紀錄，累積足夠的變更才發版。合併或推送到 `master` 之前，必須先列出版本內容，再得到使用者的明確確認。
使用者說「發版」、「merge」或「上線」時，只做到合併並推送 `develop`，不包含 `master`。

## 修改目標與檔案

| 要改什麼 | 檔案 |
| --- | --- |
| 作品、個人資料、技能、導覽與聯絡連結 | `src/_data/`（欄位說明在各檔開頭） |
| 資料的欄位與檢查規則 | `tools/check-data.mjs`，測試在 `tests/data.mjs` |
| Eleventy、Stylelint 的設定 | `config/`（Prettier 在 `package.json`） |
| 顏色、字級、間距、動畫時間、版面尺寸 | `src/css/tokens.css` |
| 導覽、頁尾、回到頁首、404 | `src/css/site.css`、`src/js/site.js` |
| 程度方塊 | `src/css/components.css` |
| 首頁的 HTML | `src/index.html`、`src/_includes/partials/` |
| 首屏與入場動畫 | `src/home/hero.css`、`hero.js`、`partials/hero-intro.njk` |
| 遊戲、小說、作品名冊 | `src/home/works.css`、`works.js`、`partials/works.njk` |
| 關於 | `src/home/about.css`、`about.js`、`pigeon.js` |
| 聯絡 | `src/home/contact.css`、`contact.js`、`signal.js` |
| 各段共用樣式、捲動進場的控制 | `src/home/home.css`、`home.js` |
| 開發技能頁 | `src/developer/` |
| 設計規範頁 | `src/design/`、圖例 `partials/design-concepts.njk`、數值表 `src/_data/tokens.js` |
| 設計規範與標誌頁的共用樣式 | `src/css/docs.css` |

根目錄只放工具規定要在那裡的檔案，其他設定放 `config/`、腳本放 `tools/`。
出現兩次以上、或成串的內容放 `_data`，只用一次的句子留在 HTML。
只有一頁使用的樣式與腳本放該頁的資料夾，兩頁以上使用才放 `src/css/`、`src/js/`。
頁面專屬的檔案列在 front matter 的 `styles`、`scripts`，順序就是載入順序。

## 命名與寫法

- CSS 變數：`--元件-部位-修飾-屬性`，例如 `--tabs-item-left-skew-offset`。class：`元件-部位-修飾`，狀態用 `is-`。
- 沿用現有的部位與屬性用詞，不要替同一件事另創說法。`-ratio` 是倍率，`-offset` 是位移的長度。
- 顏色優先使用 `--color-*`；沒有對應用途時才用 `--palette-*`。不寫死色碼。
- 間距用 `--space-*`，圖層用 `--z-index-*`，動畫時間與曲線用 `--duration-*`、`--easing-*`，腳本用 `site.js` 的 `EASING_*`。
  例外寫 `stylelint-disable-next-line 規則 -- 例外 編號：原因`。
- 斷點只用 720 與 1280。元件要在其他寬度調整時，用 `@container main`（扣掉導軌後的內容寬），只用 600、840、1200、1600；同時有高度條件時，外面包一層 `@media`。
  高度只用 480、600、720、900，寬高比只用 1/1、3/2、2/1、7/3。只差一點就放不下時，用 `clamp()` 隨寬度縮放，不另加切換值。
- JavaScript：camelCase；固定常數 UPPER_SNAKE_CASE，單位寫在結尾（`HOLD_MIN_MS`）；`matchMedia` 的結果以 `Query` 結尾。
- 註解用繁體中文，寫在程式碼上一行，說明原因而不是重複程式碼。
- 動畫時間表（`/* prettier-ignore */` 的 `@media`）一個元件一行，欄位對齊。
- 動態效果都要支援 `prefers-reduced-motion`。

## 必須同步修改

- `_data` 增減欄位時，同時改 `tools/check-data.mjs`：沒列出的欄位會讓建置失敗。
- 寬螢幕首屏的條件 `(min-width: 1280px) and (min-aspect-ratio: 3/2)`：共四處，列在 `hero.css` 的「切換」。
- 手機斷點 719px：CSS 各檔與 `site.js` 的 `phoneQuery`。
- `site.js` 的 `LINE_WIDTH`：與 `site.css` 選單軸線的粗細相同。
- 手機選單按鈕的寬度 20px：`site.css` 的 `.nav-button` 與 `home.css` 的 `menu-line`。
- `home.js` 要在 `works.js`、`about.js` 之後載入：進場要等第一部作品選好。
- `home.js` 的 `parts` 以 class 列出分批進場的部位，改 class 時要一起改。
- `signal.js` 的訊號弧高度：`contact.css` 的 `--signal-logo-scale` 為它留了位置。
- 遊戲標語固定三行，`works.css` 照三行排。
- 變數的用途寫在 `tokens.css` 同一行的註解，會直接顯示在 `/design/` 的數值表。
- `/design/` 展示的元件用首頁的樣式與片段，會自動更新；圖例的首屏座標（`design-concepts.njk`）是量出來的，首屏構圖大改時要重新量。
- `tests/spec.mjs` 新增或改變檢查時，更新 `/design/` 的「基本要求」。

## 驗證

修改途中只看受影響的畫面，不必每改一次就跑檢查。
commit 前做一次確認：`npm run build`、`npm test`；檢查後沒有再改程式碼，push 前不必重跑。只改文件時不用跑。
`npm run lint` 只在使用者要求時才跑，不是提交或部署的條件。

畫面以開發伺服器確認 390、820、1280、1536 px 寬，並各看一次開啟與關閉「減少動態效果」的結果。只改結構時，建置後的 HTML 與畫面應與修改前相同。
