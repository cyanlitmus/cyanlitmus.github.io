# 柯青 Climus ｜ CyanLitmus

柯青（遊戲程式／敘事設計）的個人網站與作品集：<https://cyanlitmus.github.io>

用 [Eleventy](https://www.11ty.dev/) 建置，由 GitHub Actions 發布到 GitHub Pages。

## 快速開始

```bash
npm install     # 第一次
npm start       # 本機預覽 http://localhost:8080，改檔自動更新
npm run build   # 建置到 _site/
```

`src/` 的 HTML 還沒套上頁首和頁尾，直接打開會不完整，請用 `npm start` 預覽。

## 發布

| 分支 | 用途 |
| --- | --- |
| `develop` | 開發與發布。**推上去就會更新網站**，還沒準備好的東西先放其他分支 |
| `master` | 預設分支，只放版本紀錄，一個 commit 是一個版本。不會觸發發布 |

要記錄一個新版本時，把 `develop` 壓成一個 commit 放進 `master`：

```bash
git checkout master && git merge --squash develop
git commit                        # 寫這個版本的重點
git push origin master
git checkout develop && git merge master && git push origin develop
```

最後一行不能省，否則下次合併會出現假衝突。

> 換新的 repo 時，要先把 Settings → Pages → Source 設成 **GitHub Actions**。

## 頁面

| 網址 | 原始檔 | 內容 |
| --- | --- | --- |
| `/` | `src/index.html` | 首頁：遊戲、小說、關於、聯絡 |
| `/developer/` | `src/developer/` | 開發技能、語言、學歷與經歷 |
| `/design/` | `src/design/` | 設計規範（隱藏頁） |
| `/logo/` | `src/logo/` | 標誌設計稿（隱藏頁） |
| 404 | `src/404.html` | 找不到頁面 |

隱藏頁不給搜尋引擎收錄，主站也不連過去。

## 要改什麼，去哪裡改

| 要改的東西 | 位置 |
| --- | --- |
| 選單、頁尾連結、分享預覽圖 | `src/_data/site.json` |
| `<head>`、頁首、頁尾、回首頁與回頁首按鈕 | `src/_includes/` |
| 全站樣式與程式 | `src/css/style.css`、`src/js/main.js` |
| 單頁專用的樣式與程式 | 那一頁的資料夾，例如 `src/logo/logo.css` |
| 圖片 | `src/assets/images/` |
| 顏色、字級、間距 | `style.css` 的 `:root`，並同步更新 `/design/` |

### 新增頁面

建立 `src/about/index.html`，只寫設定和 `<main>`，其餘由模板套上：

```html
---
layout: layouts/base.njk
permalink: /about/
title: "標題 ｜ 柯青 Climus"
description: "給搜尋引擎的描述"
---
<main id="main">…</main>
```

選填欄位：

| 欄位 | 用途 |
| --- | --- |
| `ogDescription` | 社群分享的描述，有寫才會輸出分享資訊 |
| `ogType` | 分享類型，預設 `website` |
| `styles`、`scripts` | 這頁額外的 CSS、JS，例如 `["/logo/logo.css"]` |
| `toTop` | 設為 `true` 會顯示回頁首按鈕 |
| `robots` | 例如 `noindex` |
| `bodyId`、`bodyClass` | `<body>` 的 id 與 class |

### 注意事項

- 連結一律用 `/` 開頭的絕對路徑，404 頁才不會壞掉。
- 不要手寫 `?v=` 版本號，建置時會自動產生。
- 動態效果都要支援 `prefers-reduced-motion`。

## 待補

- [ ] eraTCL：遊戲截圖、GitGud repo 連結
- [ ] eraTCL Demo 釋出後：Demo 連結、授權方式
- [ ] 四部小說的 ESJ Zone 連結：填進 `src/index.html` 裡註解掉的「在 ESJ Zone 閱讀」，用公開的 `esjzone.cc/detail/數字.html`
- [ ] 其他作品

## 授權

程式碼採 MIT License。文字內容與圖片 © 柯青 Climus，保留所有權利。
