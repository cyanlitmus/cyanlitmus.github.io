# 柯青 Climus ｜ CyanLitmus

獨立遊戲開發者／寫作者 柯青 的個人網站，作為獨立開發時的身份與作品集，部署於 GitHub Pages：<https://cyanlitmus.github.io>

單頁捲動式版面，白底細字、大量留白的藝廊風格，cyan × Blue Violet 作為點綴色，內容中英並列。

## 網站架構

兩頁式：首頁是給讀者與玩家的作品集，開發者頁是給開發者同行的技術資料。

```
首頁 index.html（作品集）
├── Hero          直排「柯青」、Climus、身分、作品目錄、eraTCL 主視覺（深梅紫色塊）
├── 遊戲 #games    eraTCL：介紹、規格表
├── 小說 #novels   ESJ Zone 連載作品 4 部：四格目錄（.novel-index）切換作品面板（.novel）
├── 關於 #about    頭像、自我介紹、角色銘板
├── 開發技能入口    黑色大區塊，連到 developer.html
└── 聯絡 #contact  標語、Email

開發技能 developer.html（技術）
├── 頁首            現況一句話、GitHub / GitGud / Email、兩大區跳轉索引
├── 遊戲開發 #gamedev  技能矩陣（引擎與腳本／遊戲設計／敘事與寫作／美術製作）＋ eraTCL 技術概要
├── 資訊工程 #cs       技能矩陣（程式語言／資工基礎／資料與 AI／Web 與後端／系統與 DevOps）
├── 語言能力           中文／英文／日文
└── 學歷與歷程         時間軸

技能矩陣的資料在產生 developer.html 時集中管理；程度共六種：
熟練 ■■■、主力／可實作／有經驗 ■■□、基礎 ■□□、規劃中 □□□

兩頁共用：頂部導覽列（「開發技能」為框起來的入口）、頁尾（Email / GitHub / GitGud）
```

### 導覽列

| 項目 | 連結 |
| --- | --- |
| 遊戲 Games | `index.html#games` |
| 小說 Novels | `index.html#novels` |
| 關於 About | `index.html#about` |
| 聯絡 Contact | `index.html#contact` |
| 開發技能 Dev Skills | `developer.html` |

## 設計

| 項目 | 設定 |
| --- | --- |
| 風格 | 工業機能風、構成主義、Swiss design；視覺語彙取自 eraTCL 主視覺（十字註冊標記、構成圓、玫瑰粉小方塊） |
| 色彩 | 白 `#ffffff`、純黑 `#000000`、深梅紫 `#3d3249`（取自主視覺）、標記玫瑰粉 `#d4517e`（互動、分頁籤、年份）、鋼灰 `#6f6d7a`、細線 `#d9d8df` |
| 大膽之處 | 只有一處：Hero 的深梅紫色塊，插畫突破色塊上緣 |
| 字型 | 中文 Noto Sans TC（900 標題／400 內文）；英文 Archivo，用 `wdth` 軸做窄體工業標題 |
| 字級 | 1.333 倍率：12 / 16 / 21 / 28 / 38 / 50 / 67 / 90 / 120 |
| 版面 | 12 欄網格、靠左對齊；區塊標題固定在左欄，內容在右；規格表取代標籤與方塊 |
| 動態 | 只有一個：載入時色塊由下升起、插畫接著出現（尊重 reduced motion） |

## 功能

- [x] 響應式版面（桌機／平板／手機）
- [x] 固定導覽列、錨點平滑捲動、目前區塊高亮
- [x] 手機版漢堡選單
- [x] 支援 `prefers-reduced-motion`
- [x] 基本 SEO 與 Open Graph
- [x] 無障礙：skip link、`aria` 標籤、鍵盤焦點樣式
- [ ] 作品詳細頁
- [x] Open Graph 分享圖（assets/images/og.jpg）
- [ ] 深色／淺色模式切換

## 技術選擇

- 純 HTML / CSS / JavaScript，不需建置流程
- 直接由 GitHub Pages 從 `main` 分支根目錄發佈

## 目錄結構

```
.
├── index.html          首頁（作品）
├── developer.html      開發技能頁（技能、專案技術、學歷）
├── css/
│   └── style.css       主題色、版面
├── js/
│   └── main.js         導覽列、區塊高亮、年份
├── assets/
│   └── images/         網頁用圖片（已壓縮的 WebP）
│       ├── eraTCL-900.webp   eraTCL 主視覺（Hero、精選作品）
│       ├── eraTCL-540.webp   手機版尺寸
│       ├── avatar-mark.png   頭像（「青」字標）
│       ├── og.jpg            社群分享預覽圖 1200×630
│       ├── apple-touch-icon.png
│       └── novels/               小說封面 {1-qunqing,2-meiyitian,3-ds,4-tcl}-{560,340}.webp
├── favicon.ico / favicon.png  分頁圖示
├── resourse/           原始素材（未壓縮；小說封面原檔含 Canva 中繼資料，已用 .gitignore 排除，不公開）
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
- [ ] 四部小說的 ESJ Zone 公開作品頁連結（`index.html` 每部的 `<!-- 預留 ESJ link -->`；不要用需登入的 /my/profile）
- [ ] （選填）小說英文書名

小說區備註：一次顯示一部，預設第一部；成人向《這樣的行為就叫做愛》固定放最後，選到它才會出現封面。新增小說時在 `.novel-index` 加一格、下方加一篇 `.novel`，插在成人作品前面（手機版目錄是 2×2）。沒有 JS 時目錄變成錨點，作品依序列出。
- [ ] 其他作品（`index.html` 中已註解保留的區塊）

## 授權

網站程式碼：MIT License
內容與圖片：© 柯青 Climus，保留所有權利。
