# 柯青 Climus ｜ CyanLitmus

遊戲程式／敘事設計 柯青 的個人網站，作為獨立開發時的身份與作品集，部署於 GitHub Pages：<https://cyanlitmus.github.io>

內容中英並列。網站文字以「訪客在 2027 年 10 月瀏覽」為前提撰寫（學歷寫成已畢業）。

## 網站架構

兩頁式：首頁是給讀者與玩家的作品集，開發技能頁是給開發者同行的技術資料。

```
首頁 src/index.html（作品集）
├── Hero          直排「柯青」、Climus、身分、作品目錄（↓ 頁內）、GitHub / GitGud 按鈕（↗ 外連）、eraTCL 主視覺
├── 遊戲 #games    eraTCL：介紹、規格表
├── 小說 #novels   4 部作品：四欄目錄（.novel-index）切換作品面板（.novel）
├── 關於 #about    左：頭像＋座右銘；右：身分、自介、角色資料（稱號標籤／裝備／技能／掉落物）
├── 開發技能入口    黑色大區塊，連到 developer/
└── 聯絡 #contact  Email、「聯絡我」按鈕、信號圖形與「向宇宙發射愛的電波」玩具

開發技能 src/developer/index.html → 網址 /developer/
├── 頁首            現況一句話、GitHub / GitGud / Email、兩大區跳轉索引
├── 遊戲開發 #gamedev  技能矩陣＋ eraTCL 技術概要
├── 資訊工程 #cs       技能矩陣（程式語言／資工基礎／資料與 AI／Web 與後端／系統與 DevOps）
├── 語言能力           中文／英文／日文
└── 學歷與歷程         時間軸

src/404.html        找不到頁面（GitHub Pages 自動使用）
```

技能矩陣依「程度高→低，同程度再依名稱長度短→長」排序；程度共六種：
熟練 ■■■、主力／可實作／有經驗 ■■□、基礎 ■□□、規劃中 □□□

### 頁首、頁尾（共用模板）

`<head>`、頁首、回到頁首按鈕、回首頁按鈕、頁尾都只寫一份，放在 `src/_includes/`，由 Eleventy 在建置時套進每一頁。選單項目和頁尾連結寫在 `src/_data/site.json`，改那裡就會改到所有頁面。

**回首頁按鈕**：首頁以外的每一頁，都固定放在頁面最尾端（頁尾正上方、上方一條粗線），由 `partials/home-link.njk` 自動加上，頁面本身不要再另外放。

導覽列連結由模板自動決定：

| 項目 | 首頁內 | 其他頁 |
| --- | --- | --- |
| 柯青 Climus（回首頁） | `#top` | `/` |
| 遊戲／小說／關於／聯絡 | `#games` 等 | `/#games` 等 |
| 開發技能 Dev Skills | `/developer/` | `/developer/`（在開發技能頁會加上 `aria-current`） |

首頁內要用 `#games` 而不是 `/#games`，`main.js` 才能平滑捲動並標示目前段落。CSS、JS、圖示一律用 `/` 開頭的絕對路徑，因為 404 頁會出現在任何深度的網址下。

### 乾淨網址

- 頁內 `#` 連結由 JS 攔下，平滑捲動但不改網址。
- 從別頁帶 `#xxx` 進來，或網址是 `…/index.html` 時，載入後用 `history.replaceState` 改成乾淨的網址（例如 `/`、`/developer/`）。

## 設計

| 項目 | 設定 |
| --- | --- |
| 風格 | 工業機能風、構成主義、Swiss design；視覺語彙取自 eraTCL 主視覺 |
| 色彩 | 底色 `#f4f3f6`、純黑 `#000`、深梅紫 `#3d3249`、玫瑰粉 `#d4517e`、鋼灰 `#66646f`、細線 `#d3d1da` |
| 構成元素 | 大構成圓（淡灰細線大圓）、大型粗線與色塊；不用細弧線、細虛線、斜線網底、小套準記號點綴；Hero 主視覺後方不放構成圓 |
| 字型 | 中文 Noto Sans TC（900 標題／500／400 內文）；英文 Archivo，用 `wdth` 軸做窄體標題 |
| 版面 | 12 欄網格、靠左對齊；區塊標題在左欄，內容在右 |

### 動態

全部尊重 `prefers-reduced-motion`（減少動態時直接顯示結果）。

| 位置 | 動態 |
| --- | --- |
| Hero 入場 | 梅紫色塊縱向掃過揭開「柯青」、玫瑰色塊橫向掃過揭開 Climus；梅紫色塊升起，主視覺從色塊裡往上破出；資訊欄由左掃開 |
| 小說切換 | 目錄頂端玫瑰條由左畫出；封面後的色塊升起、封面破出；書名被玫瑰色塊掃過揭開；簡介由左掃開。封面在小說區接近畫面時預載，切換時會等封面解碼完（最多 0.7 秒）才播 |
| 開發技能入口 hover | 底色慢慢轉梅紫、構成圓緩緩轉動、上緣玫瑰條拉滿、箭頭前推（沉穩、慢） |
| 稱號標籤 | 點一下展開說明（一次一個），由左掃開 |

### 互動與彩蛋

- **向宇宙發射愛的電波**（聯絡區左下）：每按一次，信號圖形回彈、放出粗圓環與構成碎片。
  - 連按間隔 < 450ms 會累積連擊，爆發變大；每 10 次一次大爆發。
  - 宇宙回應連載：50／100／200／300／400／450 次會回一句話（台詞在 `js/main.js` 的 `REPLIES`）。
  - 每 100 次（到 400 為止），信號大圓裡多一圈同心圓（充能）。
  - 第 500 次：宇宙的回答，出現「▶ 收聽」連結（Never Gonna Give You Up），**由訪客自己點、新分頁開啟，不自動跳轉**。
  - 碎片放在固定於視窗的 `.fx-layer` 裡，不會撐大頁面（之前放在聯絡區裡會讓手機版上下亂跳）。
- **鴿子**：連點「關於」的頭像 3 次，幾何鴿子從畫面底部走過、中途啄地；點牠會「咕咕！」飛走。提示只有自介裡的「尤其是鴿子」，請保留那一句。

## 技術選擇

- HTML / CSS / JavaScript，不用前端框架
- 用 [Eleventy](https://www.11ty.dev/)（11ty）把共用的頁首、頁尾套進每一頁，輸出到 `_site/`
- 由 GitHub Actions 建置並發布到 GitHub Pages

## 目錄結構

```
.
├── src/                       網站原始檔（Eleventy 的輸入）
│   ├── index.html             首頁（作品）：開頭的 front matter 寫標題、描述等，下面只寫內容
│   ├── developer/
│   │   └── index.html         開發技能頁
│   ├── 404.html               找不到頁面
│   ├── logo/                  Logo 設計稿（隱藏頁、noindex，主站不連過去）
│   │   ├── index.html
│   │   ├── logo.css           這頁專用樣式
│   │   └── logo.js            這頁專用：尺寸測試、匯出 SVG／PNG
│   ├── _includes/
│   │   ├── layouts/base.njk   整頁骨架：<head>＋頁首＋內容＋頁尾＋script
│   │   └── partials/          head.njk、header.njk、footer.njk、to-top.njk、home-link.njk
│   ├── _data/
│   │   └── site.json          網址、選單項目、頁尾連結、分享預覽圖
│   ├── css/
│   │   └── style.css          主題色、版面、動態（全站共用）
│   ├── js/
│   │   └── main.js            導覽列、區塊高亮、乾淨網址、小說切換、稱號標籤、信號玩具、鴿子、年份（全站共用）
│   ├── assets/
│   │   └── images/            網頁用圖片（已壓縮、已剝離中繼資料）
│   │       ├── eraTCL-900.webp / eraTCL-540.webp   eraTCL 主視覺
│   │       ├── avatar-mark.png   頭像（「青」字標）
│   │       ├── og.jpg            社群分享預覽圖 1200×630
│   │       ├── apple-touch-icon.png
│   │       └── novels/           小說封面 {1-qunqing,2-meiyitian,3-ds,4-tcl}-{560,340}.webp
│   └── favicon.ico / favicon.png  分頁圖示
├── eleventy.config.js         Eleventy 設定（複製靜態檔、自動快取版本號）
├── .github/workflows/pages.yml  建置並發布到 GitHub Pages
├── package.json
├── .gitignore                 排除 resourse/、node_modules/、_site/
└── README.md
```

`_site/` 是建置結果，不要直接改，也不會進 git。

**CSS／JS 放哪裡**：`src/css/`、`src/js/` 只放全站共用的檔案；某一頁專用的，放在那一頁的資料夾裡（例如 `src/logo/logo.css`）。`src/` 底下的資料夾結構就是網址結構，所以 `src/logo/logo.css` 的網址是 `/logo/logo.css`。要刪一頁，刪掉它的資料夾就好。

### 新增一頁

在 `src/` 底下新增 HTML，開頭寫 front matter，下面只寫 `<main id="main">…</main>`，頁首、頁尾會自動套上：

```html
---
layout: layouts/base.njk
permalink: /about/
title: "標題 ｜ 柯青 Climus"
description: "給搜尋引擎的描述"
ogDescription: "社群分享時顯示的描述（有寫才會輸出 Open Graph 標籤）"
bodyId: top
toTop: true
---
<main id="main">
  …
</main>
```

可用的欄位：`title`、`description`、`ogDescription`、`ogType`（預設 `website`）、`bodyId`、`bodyClass`、`toTop`（顯示回到頁首按鈕）、`robots`（例如 `noindex`，不讓搜尋引擎收錄）、`styles`／`scripts`（這頁額外載入的 CSS／JS，例如 `["/logo/logo.css"]`，會自動加快取版本號）。要放進選單的話，在 `src/_data/site.json` 的 `nav` 加一項。

`resourse/`（高解析原檔、參考圖）只留在本機，已用 `.gitignore` 排除，不會公開到 GitHub Pages。注意：它曾經被 commit 過，舊的 git 歷史裡仍找得到。

## 發佈前檢查

1. **圖片中繼資料**：新增圖片前先剝離 EXIF／XMP（Canva 匯出的 PNG 會帶作者名與帳號 ID）。
2. `npm run build` 能成功，`node --check` 檢查每個 JS 檔，並在本機看一次桌機與手機版。

CSS、JS 的快取版本號（`?v=`）由建置時依檔案內容自動產生，不用手動改。

## 本機預覽

第一次先安裝：

```bash
npm install
```

之後每次：

```bash
npm start
```

開啟 <http://localhost:8080>。改檔案會自動重新建置並重新整理瀏覽器。不存在的網址會顯示 404 頁。
不要直接雙擊 `src/` 裡的 HTML：那些是還沒套上頁首、頁尾的原始檔。

## 部署

推送到 `main` 分支後，GitHub Actions（`.github/workflows/pages.yml`）會建置網站並發布到 GitHub Pages。
（Repository → Settings → Pages → Source 必須設為 **GitHub Actions**）

## 待補內容

- [ ] eraTCL 遊戲截圖、gitgud repo 的完整連結
- [ ] eraTCL Demo 釋出後：Demo 連結、授權方式
- [ ] 四部小說的 ESJ Zone 公開作品頁連結（`src/index.html` 每部的 `<!-- 預留 ESJ link -->`；不要用需登入的 /my/profile）
- [ ] （選填）小說英文書名
- [ ] 其他作品（`src/index.html` 中已註解保留的區塊）

小說區備註：一次顯示一部，預設第一部；成人向《這樣的行為就叫做愛》固定放最後。新增小說時在 `.novel-index` 加一格、下方加一篇 `.novel`，插在成人作品前面（手機版目錄是 2×2）。沒有 JS 時目錄變成錨點，作品依序列出。

## 授權

網站程式碼：MIT License
內容與圖片：© 柯青 Climus，保留所有權利。
