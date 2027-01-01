// 關於我的資料：首頁的「關於」與開發技能頁共用。名稱、信箱與帳號在 site.json
//
// level      等級，首頁會從 1 數上來
// bio        自介，一個字串一行
// titles     稱號，順序就是顯示的順序，預設選第一個。新增時加一筆即可，字磚超過一行會自動換行
// equipment  裝備：plus 是強化值
// skills     技能的名稱，不含括號
// drops      掉落物。可以寫 HTML（例如 <wbr>）
// languages  語言能力：note 是小字，可省略
// timeline   學歷與經歷，新的在後面。note 是年份旁的小字，isMuted 用灰色表示已結束
export default {
  level: 23,
  bio: [
    "寫程式也寫小說，最近則在研究怎麼把小說寫進程式裡。",
    "筆名的由來是喜歡的咖啡廳（倒了）。",
    "和小動物相處良好，尤其是鴿子。",
  ],
  titles: [
    { name: "咖哩飯不拌派", description: "醬和飯的混合，只能發生在我嘴裡。不接受反駁。不接受。" },
    {
      name: "巨大機器人擁護者",
      description: "那可是巨大機器人耶。真的有人不喜歡巨大機器人電影嗎？",
    },
    {
      name: "遊戲阿宅",
      description: "如果要分手遊和主機的話，毫無疑問是主機派。順便一提，單機遊戲就是該用手把對吧！",
    },
  ],
  equipment: [
    { plus: 5, name: "宅宅眼鏡" },
    { plus: 3, name: "宅宅鍵盤" },
  ],
  skills: ["垃圾話", "雜談上手"],
  drops: "擊敗後不會<wbr>掉落任何道具。",
  languages: [
    { name: "中文", level: "母語" },
    { name: "英文", level: "熟練" },
    { name: "日文", level: "N87", note: "Mine kept going down lol." },
  ],
  timeline: [
    {
      date: "2027",
      note: "B.S.",
      isMuted: true,
      title: "元智大學 資訊工程學系",
      description: "學士，2027 年畢業。",
    },
    { date: "2026–", title: "開始 eraTCL 的開發", description: "以 Emuera 引擎製作獨立遊戲。" },
  ],
};
