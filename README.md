# 柯青 Climus ｜ CyanLitmus

獨立遊戲開發者／小說家 柯青 的個人網站，作為獨立開發時的身份與作品集，部署於 GitHub Pages：<https://cyanlitmus.github.io>

單頁捲動式版面，白底細字、大量留白的藝廊風格，cyan × Blue Violet 作為點綴色，內容中英並列。

## 網站架構

```
首頁 (index.html)
├── Header        名字、導覽列
├── Hero          柯青 Climus、身分、eraTCL 主視覺
├── 關於我         頭像、自我介紹、RPG 狀態欄、基本資料
├── 技能           程式語言／遊戲引擎／後端／工具
├── 精選作品       eraTCL：介紹、專案資訊方塊、gitgud 連結
├── （其他作品）   目前註解保留，有新作品時再啟用
├── 歷程           時間軸
├── 聯絡           標語、Email、GitHub、GitGud
└── Footer        版權、回到頂端
```

### 導覽列

| 項目 | 連結 |
| --- | --- |
| 關於 About | `#about` |
| 技能 Skills | `#skills` |
| 作品 Works | `#project` |
| 歷程 Journey | `#experience` |
| 聯絡 Contact | `#contact` |

## 設計

| 項目 | 設定 |
| --- | --- |
| 風格 | 輕盈、留白、藝廊感；直角、無陰影、細線分隔 |
| 背景 | 白 `#ffffff`，交替區塊用冰青 `#f1f8fb` |
| 點綴色 | Blue Violet `#8a2be2`（連結、hover）、Cyan `#2ec4d6`（細線） |
| Hero | 左文右圖：插畫 eraTCL 為主視覺，背後襯青／紫／粉的柔和水彩漸層 |
| 插畫取色 | 灰紫 `#6b5487`、玫瑰粉 `#d4517e`，只用在細線與小方塊等極少量點綴 |
| 字型 | 中文 Noto Sans TC 300、英文 Nunito Sans 200–300 |
| 標題 | 大中文標題，下方接小英文副標 |

## 功能

- [x] 響應式版面（桌機／平板／手機）
- [x] 固定導覽列、錨點平滑捲動、目前區塊高亮
- [x] 手機版漢堡選單
- [x] 支援 `prefers-reduced-motion`
- [x] 基本 SEO 與 Open Graph
- [x] 無障礙：skip link、`aria` 標籤、鍵盤焦點樣式
- [ ] 作品詳細頁
- [ ] Open Graph 分享圖
- [ ] 深色／淺色模式切換

## 技術選擇

- 純 HTML / CSS / JavaScript，不需建置流程
- 直接由 GitHub Pages 從 `main` 分支根目錄發佈

## 目錄結構

```
.
├── index.html          首頁
├── css/
│   └── style.css       主題色、版面
├── js/
│   └── main.js         導覽列、區塊高亮、年份
├── assets/
│   └── images/         網頁用圖片（已壓縮的 WebP）
│       ├── eraTCL-900.webp   eraTCL 主視覺（Hero、精選作品）
│       ├── eraTCL-540.webp   手機版尺寸
│       └── avatar.jpg        頭像
├── resourse/           原始素材（未壓縮）
└── README.md
```

## 本機預覽

```bash
python -m http.server 8000
# 或
npx serve .
```

開啟 <http://localhost:8000>。

## 部署

推送到 `main` 分支後，GitHub Pages 會自動更新。
（Repository → Settings → Pages → Source 設為 `main` / `root`）

## 待補內容

- [ ] eraTCL 遊戲截圖、gitgud repo 的完整連結
- [ ] eraTCL Demo 釋出後：Demo 連結、授權方式
- [ ] 小說作品（如要放上）
- [ ] 其他作品（`index.html` 中已註解保留的區塊）

## 授權

網站程式碼：MIT License
內容與圖片：© 柯青 Climus，保留所有權利。
