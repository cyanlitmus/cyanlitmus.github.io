# 柯青 Climus ｜ CyanLitmus

遊戲程式／敘事設計 柯青 的個人網站，作為獨立開發時的身份與作品集，部署於 GitHub Pages：<https://cyanlitmus.github.io>

內容中英並列。網站文字以「訪客在 2027 年 10 月瀏覽」為前提撰寫（學歷寫成已畢業）。

## 網站架構

兩頁式：首頁是給讀者與玩家的作品集，開發技能頁是給開發者同行的技術資料。

```
首頁 index.html（作品集）
├── Hero          直排「柯青」、Climus、身分、作品目錄（↓ 頁內）、GitHub / GitGud 按鈕（↗ 外連）、eraTCL 主視覺
├── 遊戲 #games    eraTCL：介紹、規格表
├── 小說 #novels   4 部作品：四欄目錄（.novel-index）切換作品面板（.novel）
├── 關於 #about    左：頭像＋座右銘；右：身分、自介、角色資料（稱號標籤／裝備／技能／掉落物）
├── 開發技能入口    黑色大區塊，連到 developer/
└── 聯絡 #contact  Email、「聯絡我」按鈕、信號圖形與「向宇宙發射愛的電波」玩具

開發技能 developer/index.html → 網址 /developer/
├── 頁首            現況一句話、GitHub / GitGud / Email、兩大區跳轉索引
├── 遊戲開發 #gamedev  技能矩陣＋ eraTCL 技術概要
├── 資訊工程 #cs       技能矩陣（程式語言／資工基礎／資料與 AI／Web 與後端／系統與 DevOps）
├── 語言能力           中文／英文／日文
└── 學歷與歷程         時間軸

404.html            找不到頁面（GitHub Pages 自動使用）
developer.html      舊網址轉址頁：把 /developer.html 轉到 /developer/，讓舊連結不失效
```

技能矩陣依「程度高→低，同程度再依名稱長度短→長」排序；程度共六種：
熟練 ■■■、主力／可實作／有經驗 ■■□、基礎 ■□□、規劃中 □□□

### 導覽列

| 項目 | 首頁內 | 開發技能頁 | 404 頁 |
| --- | --- | --- | --- |
| 遊戲 Games | `#games` | `../index.html#games` | `/#games` |
| 小說 Novels | `#novels` | `../index.html#novels` | `/#novels` |
| 關於 About | `#about` | `../index.html#about` | `/#about` |
| 聯絡 Contact | `#contact` | `../index.html#contact` | `/#contact` |
| 開發技能 Dev Skills | `developer/index.html` | `index.html` | `/developer/` |

404 頁會出現在任何路徑下，所以它的資源與連結一律用 `/` 開頭的絕對路徑。

### 乾淨網址

- 頁內 `#` 連結由 JS 攔下，平滑捲動但不改網址。
- 從別頁帶 `#xxx` 進來，或網址是 `…/index.html` 時，載入後用 `history.replaceState` 改成乾淨的網址（例如 `/`、`/developer/`）。
- 連結本身仍寫 `index.html`，這樣在本機直接開檔預覽也點得到；本機（`file://`）不做網址整理。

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

- 純 HTML / CSS / JavaScript，不需建置流程
- 直接由 GitHub Pages 從 `main` 分支根目錄發佈

## 目錄結構

```
.
├── index.html            首頁（作品）
├── developer/
│   └── index.html        開發技能頁
├── developer.html        舊網址轉址頁
├── 404.html              找不到頁面
├── css/
│   └── style.css         主題色、版面、動態
├── js/
│   └── main.js           導覽列、區塊高亮、乾淨網址、小說切換、稱號標籤、信號玩具、鴿子、年份
├── assets/
│   └── images/           網頁用圖片（已壓縮、已剝離中繼資料）
│       ├── eraTCL-900.webp / eraTCL-540.webp   eraTCL 主視覺
│       ├── avatar-mark.png   頭像（「青」字標）
│       ├── og.jpg            社群分享預覽圖 1200×630
│       ├── apple-touch-icon.png
│       └── novels/           小說封面 {1-qunqing,2-meiyitian,3-ds,4-tcl}-{560,340}.webp
├── favicon.ico / favicon.png  分頁圖示
├── .gitignore            排除 resourse/
└── README.md
```

`resourse/`（高解析原檔、參考圖）只留在本機，已用 `.gitignore` 排除，不會公開到 GitHub Pages。注意：它曾經被 commit 過，舊的 git 歷史裡仍找得到。

## 發佈前檢查

1. **快取版本號**：改到 `css/style.css` 或 `js/main.js` 時，把三個 HTML（`index.html`、`developer/index.html`、`404.html`）裡的 `?v=` 改成新值（日期，同日多次加 `-2`、`-3`）。否則訪客的瀏覽器可能沿用舊的 CSS/JS 配新的 HTML，造成跑版。
2. **圖片中繼資料**：新增圖片前先剝離 EXIF／XMP（Canva 匯出的 PNG 會帶作者名與帳號 ID）。
3. `node --check js/main.js`，並在本機看一次桌機與手機版。

## 本機預覽

```bash
python -m http.server 8000
# 或
npx serve .
```

開啟 <http://localhost:8000>。直接雙擊 HTML 也能看，但 404 頁（絕對路徑）與網址整理只在伺服器上有效。

## 部署

推送到 `main` 分支後，GitHub Pages 會自動更新。
（Repository → Settings → Pages → Source 設為 `main` / `root`）

## 待補內容

- [ ] eraTCL 遊戲截圖、gitgud repo 的完整連結
- [ ] eraTCL Demo 釋出後：Demo 連結、授權方式
- [ ] 四部小說的 ESJ Zone 公開作品頁連結（`index.html` 每部的 `<!-- 預留 ESJ link -->`；不要用需登入的 /my/profile）
- [ ] （選填）小說英文書名
- [ ] 其他作品（`index.html` 中已註解保留的區塊）

小說區備註：一次顯示一部，預設第一部；成人向《這樣的行為就叫做愛》固定放最後。新增小說時在 `.novel-index` 加一格、下方加一篇 `.novel`，插在成人作品前面（手機版目錄是 2×2）。沒有 JS 時目錄變成錨點，作品依序列出。

## 授權

網站程式碼：MIT License
內容與圖片：© 柯青 Climus，保留所有權利。
