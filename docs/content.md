# 內容維護

[專案首頁](../README.md) · [開發規範](../CONTRIBUTING.md)

更新文字與作品時，只需修改 `src/_data/`。欄位說明位於各檔開頭。欄位有誤或缺少圖片時，建置會失敗並列出位置。

| 內容 | 檔案 |
| --- | --- |
| 遊戲與小說 | `src/_data/works.js` |
| 插件 | `src/_data/plugins.js` |
| 等級、自介、稱號、裝備、語言、學歷與經歷 | `src/_data/profile.js` |
| 開發技能 | `src/_data/skills.js` |
| 導覽選單、聯絡連結、社群分享預覽圖 | `src/_data/site.json` |
| 美術資產的解說 | `src/_data/art.js` |

增減欄位時，同步修改 `tools/check-data.mjs` 的欄位定義。

## 新增作品

1. 在 `src/_data/works.js` 對應的陣列加一筆。`id` 使用小寫英文，成人作品排在最後。
2. 將原圖存成 `resources/originals/{games 或 novels}/{id}-cover.png`。此目錄不納入版本控制。
3. 執行 `npm run cover -- novels {id}`，產生各種尺寸的封面並移除中繼資料。
   - 首屏的桌面放置名冊上的前三部小說，不含成人作品。要更換時調整陣列的順序。
   - 遊戲可以另外準備去背的人物，尺寸與封面的原圖相同，存成 `{id}-cover-cutout.png`，並在 `cover` 寫上 `cutout: true`。產生封面後再執行 `npm run halftone`，產生人物的網點版。
   - 小說在 `scene` 寫上作品色與場景的文字：有色的一行、四句灰色的短句、失焦的黑字。文字必須取自書名或簡介。
   - 遊戲段落的文字牆由 `screen` 產生，內容必須取自遊戲本身。
4. 在 `src/_data/art.js` 的封面章節加一筆解說，以 `work` 對應作品的 `id`。
5. 執行 `npm run build` 確認資料與圖片。

## 新增插件

1. 在 `src/_data/plugins.js` 加一筆。陣列的順序就是名冊與檔案夾的順序。還沒有公開的儲存庫時不寫 `url`，主要按鈕會改為「詳細資訊」，並註明未公開。
   - 每個插件自動產生一頁 `/plugins/{id}/`。較長的說明寫在 `details`，分段列出標題與段落。沒有時只顯示說明與資料。
2. 將畫面截圖裁成 16:10、寬 1280px 以上，存成 `resources/originals/plugins/{id}-cover.png`。
3. 執行 `npm run cover -- plugins {id}`，產生各種尺寸的圖。灰階由樣式產生，不需另外準備。
4. 圖像或程式碼是別人的作品時，將來源與授權列於 [NOTICE.md](../NOTICE.md)。
5. 執行 `npm run build` 確認資料與圖片。

## 字型缺字

網站的字型檔收錄全站用到的字與 1000 個常用字。新文字用到其他字時，`npm run build` 會列出缺少的字，執行 `npm run fonts` 補上，並將 `tools/font-characters.txt` 與 `src/assets/fonts/` 一起提交。未補上時由 Google Fonts 提供，畫面相同，載入較慢。

## 新增美術資產

標誌、主視覺與圖形加入網站後，在[美術資產集](../src/_data/art.js)登記，頁面為 `/art/`。

1. 在對應的章節加一筆，寫明三件事：`what`（是什麼）、`why`（為什麼這樣設計）、`use`（怎麼用）。
2. 圖檔以 `files` 列出，格式、尺寸與大小在建置時讀取，不需手寫。以程式碼繪製的資產改寫 `source`，並在 `src/_includes/partials/art-previews.njk` 加入預覽圖。
3. 被取代的資產將 `status` 改為 `legacy`，並在 `why` 說明取代的原因。

本儲存庫是公開的，尚未公開的素材不得登記。

## 新增頁面

於 `src/` 建立目錄與 `index.html`，只需撰寫 front matter 與 `<main>`，頁首與頁尾由版型產生。

```html
---
layout: layouts/base.njk
permalink: /about/
title: "頁面標題 ｜ 柯青 Climus"
description: "頁面描述（供搜尋引擎使用）"
---
<main id="main">…</main>
```

選填欄位：

| 欄位 | 說明 |
| --- | --- |
| `ogDescription` | 社群分享描述。設定後才會輸出 Open Graph 標籤 |
| `ogType` | Open Graph 類型，預設為 `website` |
| `styles` | 頁面樣式的路徑陣列，依序載入 |
| `scripts` | 頁面進入點的路徑陣列。匯入的模組會自動預先載入 |
| `toTop` | 設為 `true` 時顯示「回到頁首」按鈕，須同時設定 `bodyId: top` |
| `menu` | 頁面的分區選單，格式為 `{ id, zh }` 陣列。未設定時使用全站選單 |
| `robots` | 搜尋引擎索引設定，例如 `noindex` |
| `bodyId`、`bodyClass` | `<body>` 的 `id` 與 `class` |

站內連結使用以 `/` 開頭的根目錄相對路徑。靜態資源以 `v` filter 輸出，版本參數於建置時產生。
