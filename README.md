# 柯青 Climus ｜ CyanLitmus

柯青（程式設計／敘事設計）的個人網站與作品集：<https://cyanlitmus.github.io>

本站為靜態網站，以 [Eleventy](https://www.11ty.dev/) 建置，透過 GitHub Actions 部署至 GitHub Pages。

## 快速開始

需要 Node.js 24 以上版本。

```bash
npm install     # 安裝相依套件
npm start       # 啟動開發伺服器：http://localhost:8080
npm run build   # 建置並輸出至 _site/
npm run lint    # 檢查格式與樣式寫法
npm run format  # 整理格式
npm run cover   # 由原圖產生作品封面
npm run halftone  # 由人物圖產生首屏的網點版與失焦版
npm run desk    # 產生首屏的桌面（手機與平板）與電波
npm run fonts   # 產生網站的字型檔
```

| 目的 | 文件 |
| --- | --- |
| 更新作品、個人資料或新增頁面 | [內容維護](docs/content.md) |
| 修改樣式、腳本或模板 | [開發規範](CONTRIBUTING.md) |
| 設計或調整畫面 | [設計準則](docs/DESIGN.md)。實例為 `/design/`，以開發伺服器開啟 |
| 調整文字或首屏入口的大小 | [字級規範](docs/typography.md)。實例為 `/design/typography/` |

## 分支與部署

| 分支 | 用途 |
| --- | --- |
| `develop` | 開發與部署分支。**推送後自動部署至正式環境**，未完成的功能請於其他分支開發 |
| `master` | 預設分支，保存版本紀錄，每個 commit 對應一個版本。不觸發部署 |

部署時只執行建置，建置成功就會發布。作品與個人資料有誤時，建置會失敗，不會發布。測試即將重寫，現有測試保留於 `tests/legacy/`，以 `npm run test:legacy` 執行，須先建置並安裝 Chrome。

累積足夠的變更後才發布新版本，合併前須經網站作者確認。發布時以 squash merge 將 `develop` 合併至 `master`：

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
| `/` | `src/index.html` | 首頁：遊戲、小說、插件、關於、聯絡 |
| `/plugins/{id}/` | `src/plugins/` | 插件的詳細頁，每個插件一頁 |
| `/developer/` | `src/developer/` | 開發技能、語言、學歷與經歷 |
| `/design/` | `src/design/` | 設計準則的實例（未公開連結） |
| `/design/typography/` | `src/design/typography.html` | 字級規範的實例（未公開連結） |
| `/art/` | `src/art/` | 美術資產集：標誌規範、主視覺、封面與圖形的解說（未公開連結） |
| `/logo/` | `src/logo/` | 轉址至 `/art/#logo` |
| 404 | `src/404.html` | 錯誤頁面 |

標示「未公開連結」的頁面已設定 `noindex`，主站亦不提供公開連結。

## 待辦事項

- [ ] eraTCL：補上遊戲截圖與 GitGud 儲存庫連結
- [ ] eraTCL Demo 釋出後：補上下載連結與授權資訊
- [ ] 小說：補上四部作品的 ESJ Zone 公開頁面連結（格式為 `esjzone.cc/detail/{id}.html`；網址加在 `src/_data/works.js`，並於 `src/index.html` 的小說區輸出連結）
- [ ] 新增其他作品

## 授權

程式碼採用 [MIT License](LICENSE)。文字內容與圖片之著作權為柯青 Climus 所有，保留一切權利。範圍與第三方資源見 [NOTICE.md](NOTICE.md)。
