// 首頁的作品資料。新增作品：在對應的陣列加一筆，順序就是名冊上的順序。
// 建置時會檢查（tools/check-data.mjs）：缺欄位、拼錯欄位、缺封面都會讓建置失敗
//
// id        頁內連結與圖檔名共用，只用小寫英文、數字、連字號。不要放序號：順序由陣列決定
// title     完整名稱。遊戲的大標題直接用它，lang 是它的語言（中文不必寫）
// lines     名稱的斷行，一個字串一行：小說的大標題照著斷，名冊只在放不下時才從這裡斷
// synopsis  簡介，一個字串一段。可以寫 HTML（例如 <br>）
// links     外部連結，可省略：[{ label: "GitGud", url: "https://…" }]。目前只會檢查，頁面還沒有顯示的位置
// cover     封面：assets/images/games 或 novels 底下的 {id}-{寬度}.webp，由 npm run cover 產生
//             width   中尺寸的寬度，height 是它的高度
//             large   大尺寸的寬度（小尺寸固定是 340，名冊用的固定是 120）
//             alt     替代文字
//             cutout  有去背圖時寫 true，只有遊戲：{id}-cutout-{寬度}.webp，人物站在門前面。
//                     原圖是 {id}-cover-cutout.png，尺寸和封面的原圖相同。網點版 {id}-print.webp 由 npm run halftone 產生
//
// 只有遊戲
// status         開發狀態：首屏、資料欄、名冊都讀這裡
// engine、demo、started  資料欄的引擎、Demo、開始年份
// tagline        標語，可省略。固定三行（home/works.css 照三行排），一行一組 [文字, 行首微調 em]。
//                微調讓三行開頭的筆畫貼在同一條斜線上，改字要重新量
// taglineInline  美術資產集的標題組用的單行標語，可省略
// screen         左側文字牆的遊戲畫面，可省略。內容取自遊戲本身：
//                  version 引擎版本、place 開場的地點、bars 量條 [名稱, 上限]、
//                  attitudes 角色對主角的印象、commands 指令 [編號, 名稱]
//
// 只有小說
// genre     類型
// adult     成人作品：不出現在首屏，名冊的可讀名稱加註 18+。永遠排在最後，不會是預設顯示的作品
// scene     封面四周的字行（_includes/partials/works.njk 的 novelScene），文字都取自書名或簡介：
//             color     作品色，取自封面：css/tokens.css 的 --palette-{color}
//             quote     有顏色的那一行，約 8～16 字
//             excerpts  灰色的短句，剛好四句，每句 12 字以內
//             blurred   右緣失焦的黑字，四個字以上，看得到的是前兩三個字
export default {
  games: [
    {
      id: "eratcl",
      lang: "en",
      title: "eraTCL",
      lines: ["eraTCL"],
      status: "開發中",
      engine: "Emuera",
      demo: "尚未釋出",
      started: "2026",
      cover: {
        width: 560,
        height: 818,
        large: 832,
        alt: "eraTCL 封面：站在昏暗門口、抬頭望向鏡頭的短髮女孩",
        cutout: true,
      },
      tagline: [
        ["#And This,", -0.067],
        ["They Called", 0.05],
        ["Making Love.", 0],
      ],
      taglineInline: "#And this, they called making love.",
      synopsis: ["以基於 C# 的遊戲引擎 Emuera 開發中的獨立遊戲。"],
      screen: {
        version: "Emuera Ver. 1.824",
        place: "家",
        bars: [
          ["體力", 1000],
          ["氣力", 1000],
        ],
        attitudes: ["好感印象", "信賴印象", "敬畏印象"],
        commands: [
          [500, "對話"],
          [505, "送禮"],
          [510, "摸頭"],
          [511, "牽手"],
          [512, "擁抱"],
          [700, "休息"],
          [701, "就寢"],
          [710, "移動"],
        ],
      },
    },
  ],

  novels: [
    {
      id: "qunqing",
      title: "群青封鎖",
      lines: ["群青", "封鎖"],
      genre: "戀愛、旅行",
      cover: {
        width: 560,
        height: 894,
        large: 840,
        alt: "《群青封鎖》封面：背著背包的女孩站在藍天與海邊小鎮前",
      },
      scene: {
        color: "indigo-80",
        quote: "我所看見的天空，是群青色的蕩漾。",
        excerpts: [
          "該怎麼形容呢？",
          "像是水彩的顏色融合",
          "眼睛所見的整片空與海，",
          "最後還是決定這樣形容。",
        ],
        blurred: "是群青色",
      },
      synopsis: [
        "天氣晴朗的話，海的霧藍和天空微澀的青，會模糊得看不見界線。<br>──像是水彩的顏色融合在一起。不，那並不是漸層，而是眼睛所見的整片空與海，都幻化作同樣的顏色。<br>該怎麼形容呢？嗯、我思考了很久，最後還是決定這樣形容。<br>『蕩漾。』<br>──我所看見的天空，是群青色的蕩漾。",
      ],
    },
    {
      id: "meiyitian",
      title: "喜歡上妳的每一天",
      lines: ["喜歡上妳的", "每一天"],
      genre: "戀愛、喜劇",
      cover: {
        width: 560,
        height: 894,
        large: 840,
        alt: "《喜歡上妳的每一天》封面：戴圓框眼鏡、微笑回頭的長髮女孩",
      },
      scene: {
        color: "graphite",
        quote: "是喜歡上妳的每一天。",
        excerpts: ["是遇見妳的第一天。", "也是我的唯一。", "是被接住的那一天。", "然後，"],
        blurred: "第一天。",
      },
      synopsis: [
        "遇見她是我的幸運，能被如此深愛著，是曾經的我完全沒有想像過的。<br>是第一，也是我的唯一。<br>謹將這令人害羞的愛意獻給我的妳。",
        "是遇見妳的第一天。<br>是被接住的那一天。<br>然後，<br>——是喜歡上妳的每一天。",
      ],
    },
    {
      id: "ds",
      title: "D/s：無可救藥的我的一切",
      lines: ["D/s：", "無可救藥的", "我的一切"],
      genre: "實驗性小說",
      cover: {
        width: 560,
        height: 894,
        large: 840,
        alt: "《D/s：無可救藥的我的一切》封面：教室裡扶著眼鏡的制服女孩",
      },
      scene: {
        color: "brown-80",
        quote: "──請你，擁有我吧。",
        excerpts: ["如果你需要我的話，", "純愛，但並非戀愛", "該怎麼做，", "該喜歡什麼東西，"],
        blurred: "活下去不可",
      },
      synopsis: [
        "青梅竹馬，如同妹妹一樣的少女顏唯，父母出車禍去世了。<br>親戚都在國外的她，在頓失依靠、情緒崩潰而準備結束生命時，被前來關心的李子豫阻止。<br>「我已經沒有任何非活下去不可的理由了──但如果、如果你需要我的話，那我大概能......勉強再活著一下下。」",
        "「我會給你我的一切，不只是身體、心或是尊嚴，你會擁有我的一切。」<br>「小豫，請你告訴我、該怎麼做，該喜歡什麼東西，該討厭什麼東西。」<br>「──請你，擁有我吧。」",
        "兩人成為了互相擁有，互相渴求卻又互相限制的扭曲關係。<br>純愛，但並非戀愛的邪道戀愛喜劇。",
      ],
    },
    {
      id: "tcl",
      adult: true,
      title: "這樣的行為就叫做愛",
      lines: ["這樣的行為", "就叫做愛"],
      genre: "成人、喜劇、實驗型小說",
      cover: {
        width: 560,
        height: 894,
        large: 840,
        alt: "《這樣的行為就叫做愛》Vol.1 封面：短髮女孩站在門口",
      },
      scene: {
        color: "plum-80",
        quote: "這樣的行為就叫做愛",
        excerpts: ["作為社會的默契，", "這樣的約定成俗。", "不論高矮胖瘦美醜，", "最美好的一夜。"],
        blurred: "就叫做愛",
      },
      synopsis: [
        "為了解決少子化問題也好、單純作為社會風俗也罷──讓擅長於戀愛的孩子作為「初夜引領」帶領大家擺脫童貞，作為社會的默契，普通的產生出了這樣的約定成俗。<br>不論男性或是女性、不論高矮胖瘦美醜，初夜引領都會帶給你最美好的一夜。",
      ],
    },
  ],
};
