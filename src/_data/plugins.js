// 首頁的插件。順序就是名冊與檔案夾的順序，第一筆是預設顯示的那一份。
// 建置時會檢查（tools/check-data.mjs）：缺欄位、拼錯欄位、缺圖都會讓建置失敗
//
// 目前全部都是佔位，還不是真正的插件。id 以 placeholder- 開頭的是以程式繪製的圖，資料欄寫的是圖本身。
// 換掉時，一併移除 assets/images/plugins 的圖
//
// id           頁內連結與圖檔名共用，只用小寫英文、數字、連字號
// title        名稱，寫在檔案夾的突片與名冊上
// lines        大標題的斷行，一個字串一行，接起來要等於 title
// kind         種類，標題上方的一行
// host、language、license、source  資料欄的環境、語言、授權、來源
// description  一到兩句說明
// url          儲存庫的網址，可省略。沒有時，主要按鈕是「詳細資訊」，旁邊註明未公開
// details      詳細頁（/plugins/{id}/）的分段說明，可省略。每段有 title 與 text，text 一個字串一個段落
// imageAlt     圖的替代文字。圖是 16:10 的 assets/images/plugins/{id}-{寬度}.webp，由 npm run cover 產生
export default [
  {
    id: "placeholder-city",
    title: "Cityscape",
    lines: ["Cityscape"],
    kind: "佔位圖：層城",
    host: "命令列",
    language: "C++",
    license: "保留權利",
    source: "自製",
    description: "用小方塊堆成的等角城市。每種材質的三個面各用一個顏色，光影因此分明。",
    imageAlt: "等角城市：運河穿過白色樓房，河邊立著一座紅色圓頂的高塔",
  },
  {
    id: "cyanlitmus",
    title: "cyanlitmus.github.io",
    lines: ["cyanlitmus.", "github.io"],
    kind: "個人網站",
    host: "瀏覽器",
    language: "Eleventy",
    license: "MIT",
    source: "自製",
    description: "柯青的個人網站與作品集。以 Eleventy 建置的靜態網站，透過 GitHub Actions 部署。",
    url: "https://github.com/cyanlitmus/cyanlitmus.github.io",
    imageAlt: "本站首屏的截圖：攤在桌面上的作品印樣與 eraTCL 的角色",
    details: [
      {
        title: "建置",
        text: [
          "需要 Node.js 24 以上版本。執行 npm install 安裝相依套件，npm start 啟動開發伺服器，npm run build 建置並輸出至 _site/。",
          "內容在建置時就輸出為 HTML，停用 JavaScript 時仍可完整閱讀。",
        ],
      },
      {
        title: "部署",
        text: [
          "推送至 develop 分支後，由 GitHub Actions 建置並發布至 GitHub Pages。作品資料有誤時，建置會失敗，不會發布。",
        ],
      },
      {
        title: "授權",
        text: ["程式碼採用 MIT License。文字內容與圖片之著作權為柯青 Climus 所有，保留一切權利。"],
      },
    ],
  },
  {
    id: "placeholder-movement",
    title: "Movement",
    lines: ["Movement"],
    kind: "佔位圖：機芯",
    host: "命令列",
    language: "Python",
    license: "保留權利",
    source: "自製",
    description: "攤開的機械錶機芯。齒輪的間距由半徑算出，齒與齒真的咬合。",
    imageAlt: "機械錶的機芯：群青底板上的金色齒輪、螺旋游絲與白色夾板，綴著紅色寶石軸承",
  },
  {
    id: "placeholder-foliage",
    title: "Foliage",
    lines: ["Foliage"],
    kind: "佔位圖：葉層",
    host: "命令列",
    language: "Python",
    license: "保留權利",
    source: "自製",
    description: "由後往前疊了三層的葉叢，越靠前顏色越深，空出來的地方開著一朵花。",
    imageAlt: "層層疊疊的青色、藍色與黑色葉片，圍著一朵紅色的重瓣花，後方是粉色的圓",
  },
];
