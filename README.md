# 柯青 Climus ｜ CyanLitmus

柯青（遊戲程式／敘事設計）的個人網站與作品集：<https://cyanlitmus.github.io>

本站為靜態網站，以 [Eleventy](https://www.11ty.dev/) 建置，透過 GitHub Actions 部署至 GitHub Pages。

## 快速開始

```bash
npm install     # 安裝相依套件
npm start       # 啟動開發伺服器：http://localhost:8080（支援即時重新載入）
npm run build   # 建置並輸出至 _site/
npm run format  # 以 Prettier 整理 CSS 與 JS 的格式
npm run lint    # 檢查格式（Prettier）與 CSS 寫法（Stylelint）
npm test        # 以 Chrome 檢查對比、點按範圍、鍵盤焦點等設計規範，須先建置
```

`src/` 內的 HTML 為模板原始檔，不含共用的頁首與頁尾，請透過開發伺服器預覽。

## 分支與部署

| 分支 | 用途 |
| --- | --- |
| `develop` | 開發與部署分支。**推送後自動部署至正式環境**，未完成的功能請於其他分支開發 |
| `master` | 預設分支，保存版本紀錄，每個 commit 對應一個版本。不觸發部署 |

推送到 `develop` 或對它發 pull request 時，會自動執行 `npm test`；沒有通過就不會部署。`npm run lint` 只在提交前於本機執行。

發布新版本時，以 squash merge 將 `develop` 合併至 `master`：

```bash
git checkout master && git merge --squash develop
git commit                        # 撰寫版本摘要
git push origin master
git checkout develop && git merge master && git push origin develop
```

最後一行將 `master` 合併回 `develop`，使兩個分支保有共同祖先，避免下次合併時產生不必要的衝突。

> 部署前置條件：儲存庫的 Settings → Pages → Source 須設為 **GitHub Actions**。

## 頁面

| 路徑 | 原始檔 | 內容 |
| --- | --- | --- |
| `/` | `src/index.html` | 首頁：遊戲、小說、關於、聯絡 |
| `/developer/` | `src/developer/` | 開發技能、語言、學歷與經歷 |
| `/design/` | `src/design/` | 設計規範（未公開連結） |
| `/logo/` | `src/logo/` | 標誌設計稿（未公開連結） |
| 404 | `src/404.html` | 錯誤頁面 |

標示「未公開連結」的頁面已設定 `noindex`，主站亦不提供公開連結。

## 專案結構

| 項目 | 位置 |
| --- | --- |
| 導覽選單、聯絡連結、社群分享預覽圖 | `src/_data/site.json` |
| 遊戲與小說的作品 | `src/_data/works.js` |
| 稱號 | `src/_data/titles.js` |
| 開發技能 | `src/_data/skills.js` |
| 共用模板：`<head>`、頁首、頁尾、導覽按鈕、標誌、作品名冊、技能表 | `src/_includes/` |
| 全站樣式與腳本 | `src/css/site.css`、`src/js/site.js`；多頁共用的元件在 `src/css/components.css`，設計規範與標誌頁共用的樣式在 `src/css/docs.css` |
| 首頁首屏 | `src/home/hero.css`、`src/home/hero.js` |
| 首頁其他段落 | `src/home/`：`home` 共用與進場、`works` 遊戲與小說、`about` 關於、`contact` 聯絡（另有 `signal.js` 電波玩具、`pigeon.js` 鴿子彩蛋） |
| 頁面專屬樣式與腳本 | 各頁面目錄，例如 `src/developer/developer.css`、`src/logo/logo.css` |
| 圖片資源 | `src/assets/images/` |
| 設計變數（色彩、字級、行高、間距、圖層、動態、版面尺寸） | `src/css/tokens.css` |

## 開發指南

### 新增頁面

於 `src/` 建立對應目錄與 `index.html`，內容僅需 front matter 與 `<main>`，其餘由模板產生。以 `src/about/index.html` 為例：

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
| `styles`、`scripts` | 頁面專屬的 CSS、JS 路徑陣列，例如 `["/logo/logo.css"]` |
| `toTop` | 設為 `true` 時顯示「回到頁首」按鈕，須同時設定 `bodyId: top` |
| `menu` | 頁面自己的分區選單，格式為 `{ id, zh }` 陣列；`id` 對應頁內區段。未設定時使用全站選單 |
| `robots` | 搜尋引擎索引設定，例如 `noindex` |
| `bodyId`、`bodyClass` | `<body>` 元素的 `id` 與 `class` |

### 開發規範

- **格式**：CSS 與 JS 由 Prettier 統一格式，提交前執行 `npm run format` 與 `npm run lint`。HTML 模板不在範圍內。
- **命名**：CSS 變數為 `--元件-部位-修飾-屬性`，class 為 `元件-部位-修飾`，狀態以 `is-` 開頭；JavaScript 使用 camelCase，固定常數使用 UPPER_SNAKE_CASE。
- **顏色**：元件使用語意變數（`--color-*`），沒有對應用途時才直接使用色票（`--palette-*`）。
- **路徑**：站內連結一律使用以 `/` 開頭的根目錄相對路徑，確保 404 頁面在任何層級的網址下皆能正確載入資源。
- **快取**：靜態資源的版本參數（`?v=`）於建置時依檔案內容自動產生，請勿手動設定。
- **設計**：設計時參考 `/design/` 的設計概念，並須符合其中的基本要求。數值表於建置時由 `src/css/tokens.css` 產生，變數的用途取自同一行的註解。
- **無障礙**：所有動態效果須支援 `prefers-reduced-motion`。

## 待辦事項

- [ ] eraTCL：補上遊戲截圖與 GitGud 儲存庫連結
- [ ] eraTCL Demo 釋出後：補上下載連結與授權資訊
- [ ] 小說：補上四部作品的 ESJ Zone 公開頁面連結（格式為 `esjzone.cc/detail/{id}.html`；網址加在 `src/_data/works.js`，並於 `src/index.html` 的小說區輸出連結）
- [ ] 新增其他作品

## 授權

程式碼採用 MIT License。文字內容與圖片之著作權為柯青 Climus 所有，保留一切權利。
