# 柯青 Climus ｜ CyanLitmus

柯青（遊戲程式／敘事設計）的個人網站與作品集：<https://cyanlitmus.github.io>

用 [Eleventy](https://www.11ty.dev/) 建置，GitHub Actions 發布到 GitHub Pages。HTML／CSS／JS，不用前端框架。

## 快速開始

```bash
npm install     # 第一次
npm start       # 本機預覽 http://localhost:8080（改檔自動重新整理）
npm run build   # 建置到 _site/
```

推上 `develop` 就會自動發布（`.github/workflows/pages.yml`）。
GitHub repo 的 Settings → Pages → Source 必須是 **GitHub Actions**。

### 分支

- `develop`：開發分支，也是發布分支：推上去就會部署。還沒準備好的東西先放在其他分支。
- `master`：預設分支，整理過的版本紀錄。一個 commit 代表一個版本，只從 `develop` squash merge 進來，不會觸發部署。

```sh
git checkout master && git merge --squash develop
git commit                        # 寫這次發布的重點
git push origin master
git checkout develop && git merge master && git push origin develop
```

最後一行把 `master` 併回 `develop`，讓兩邊保有共同祖先；少了這步，下次 squash merge 會出現假衝突。

## 頁面

| 網址 | 原始檔 | 內容 |
| --- | --- | --- |
| `/` | `src/index.html` | 作品集（給讀者、玩家）：Hero、遊戲、小說、關於、開發技能入口、聯絡 |
| `/developer/` | `src/developer/index.html` | 開發技能（給開發者同行）：技能矩陣、eraTCL 技術概要、語言、學歷 |
| `/logo/` | `src/logo/` | Logo 設計稿（含「08 舊圖標」，原檔在 `src/logo/legacy/`）。隱藏頁：`noindex`，主站不連過去 |
| `/palette/` | `src/palette/` | 配色規範：色卡與特殊輔助色、分工、使用規則、對比表、元件樣本、各段配色。隱藏頁，版面沿用 `/logo/` 的樣式 |
| 任何不存在的網址 | `src/404.html` | 找不到頁面 |

## 目錄

```
src/
├── *.html、*/index.html   頁面：front matter＋內容
├── _includes/
│   ├── layouts/base.njk   整頁骨架
│   └── partials/          head、header、footer、home-link（回首頁）、to-top（回到頁首）
├── _data/site.json        網址、選單項目、頁尾連結、分享預覽圖
├── css/style.css          全站共用
├── js/main.js             全站共用
├── assets/images/         網頁用圖片
└── favicon.ico／.svg       網站圖示（CL 標誌的「圓角方塊」版）
eleventy.config.js         複製靜態檔、快取版本號
```

`_site/`、`node_modules/` 是產生的，不進 git。`resourse/`（原始素材）只留本機，不進 git；但它以前被 commit 過，舊的歷史裡還找得到。

## 開發規則

- **共用部分只改一處**：`<head>`、頁首、頁尾、回首頁按鈕、回到頁首按鈕都在 `src/_includes/`。選單項目和頁尾連結改 `src/_data/site.json`。
- **頁面只寫內容**：front matter＋`<main id="main">…</main>`。

  ```html
  ---
  layout: layouts/base.njk
  permalink: /about/
  title: "標題 ｜ 柯青 Climus"
  description: "搜尋引擎描述"
  ogDescription: "社群分享描述（有寫才輸出 Open Graph）"
  bodyId: top
  toTop: true
  ---
  ```

  其他欄位：`ogType`（預設 `website`）、`bodyClass`、`robots`（如 `noindex`）、`styles`／`scripts`（這頁額外的 CSS／JS，如 `["/logo/logo.css"]`）。
- **CSS／JS 的位置**：全站共用放 `src/css/`、`src/js/`；單頁專用放在那頁的資料夾（如 `src/logo/logo.css`）。`src/` 的資料夾結構就是網址結構。
- **連結一律用 `/` 開頭的絕對路徑**，因為 404 頁會出現在任何深度的網址下。
- **回首頁按鈕**由模板自動加在首頁以外每一頁的最尾端，頁面裡不要再放。
- **快取版本號（`?v=`）**由 `v` filter 依檔案內容自動產生，不要手寫。
- **不要直接開 `src/` 的 HTML**，那是還沒套頁首、頁尾的原始檔。要看結果用 `npm start`。

## 設計

| 項目 | 規則 |
| --- | --- |
| 風格 | 工業機能風、構成主義、Swiss design；視覺語彙取自 eraTCL 主視覺 |
| 色彩 | 紙白 `#f4f3f6`（底）、黑 `#000`（文字、粗線）、深梅紫 `#3d3249`（色塊）、玫瑰粉 `#d4517e`（互動與標記）、鋼灰 `#66646f`（次要文字；標誌主案的圓環與平台）、細線灰 `#d3d1da`（細線；低可視度標誌）。另有輔助色霧灰 `#b8b6c4`（深底上的次要文字）、純白 `#fff`（白板：卡片、表格、展示框），以及只用在一個地方的特殊輔助色（暗灰、暗梅紫、鴿灰、淡紫灰）。全部寫在 `style.css` 的 `:root`，用途與規則見 `/palette/`；不在程式裡現場混色，CSS／JS／SVG 不寫死色碼。對比門檻：3.5 以上文字可用，3 以上大字與圖形 |
| 字型 | 中文 Noto Sans TC；英文 Archivo（用 `wdth` 軸做窄體標題）；明體 Noto Serif TC 只用在小說節錄與座右銘 |
| 版面 | 12 欄網格、靠左對齊；區塊標題在左欄 |
| 構成元素 | 用大構成圓、粗線、色塊。不用細弧線、細虛線、斜線網底、小套準記號；Hero 主視覺後方不放構成圓 |
| 動態 | 一律支援 `prefers-reduced-motion` |

## 內容規則

- 文字以「訪客在 2027 年 10 月瀏覽」為前提（學歷寫成已畢業）。內容中英並列。
- **技能矩陣**：先依程度高→低，同程度再依名稱短→長。程度符號：熟練 ■■■；主力／可實作／有經驗 ■■□；基礎 ■□□；規劃中 □□□。
- **小說**：一次顯示一部，預設第一部。成人向《這樣的行為就叫做愛》固定放最後，新作品插在它前面（`.novel-index` 加一格、下方加一篇 `.novel`；手機版目錄是 2×2）。
- **彩蛋「向宇宙發射愛的電波」**（聯絡區）：
  - 圖形是 CL 標誌，動畫的意象是「平台上的天線」，訊號有方向（沿 5:2 軸線從 C 的開口射出），不往四面八方炸：
    - 每按一次：天線蓄力彈起，射出粗圓弧；連按越疊越多。
    - 每 10 次：光束貫穿畫面、C 轉一整圈、計數器反白。
    - 50～450 宇宙回話：圓弧反方向飛回被 C 接住。逢百（100～400）接住時衝擊波掃過全畫面，天線頂端多亮一道充能訊號弧（4 道滿格）。
    - 第 500 次：聯絡區由下往上換成深梅紫底、標誌反白，之後天線每 2.4 秒自己發送一次。這是刻意的永久變化（重新整理才會恢復）。
  - 台詞在 `src/js/main.js` 的 `REPLIES`。
  - 第 500 次出現的 Rickroll 只顯示連結，由訪客自己點、新分頁開，不要改成自動跳轉。
  - 飛出去的圓弧必須放在固定於視窗的 `.fx-layer`，放回聯絡區會讓手機版頁面跳動。
- **彩蛋：鴿子**：連點頭像 3 次觸發。唯一的提示是自介裡的「尤其是鴿子」，請保留這句。
- **新增圖片**：先剝離 EXIF／XMP（Canva 匯出的 PNG 會帶作者名與帳號 ID）。
- **網站圖示與聯絡區圖形都是 CL 標誌**：規則以 `/logo/` 為準。`favicon.ico`、`favicon.svg`、`assets/images/apple-touch-icon.png` 用小尺寸版＋單色黑（紙白底、全黑標誌）；apple-touch-icon 不做圓角（iOS 會自己裁）。舊的「青」字圖標只留在 `/logo/`，不要刪。

## 待補

- [ ] eraTCL 遊戲截圖、gitgud repo 完整連結
- [ ] eraTCL Demo 釋出後：Demo 連結、授權方式
- [ ] 四部小說的 ESJ Zone 公開作品頁連結（`src/index.html` 每部小說裡註解掉的「在 ESJ Zone 閱讀」連結，填 `esjzone.cc/detail/數字.html`；不要用需登入的 /my/profile）
- [ ] （選填）小說英文書名
- [ ] 其他作品

## 授權

程式碼：MIT License。內容與圖片：© 柯青 Climus，保留所有權利。
