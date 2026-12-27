// 開發技能頁的技能表。一組是一個類別，順序就是表格上的順序
//
// zh、en  名稱。只有英文名稱的技術不寫 zh
// note    小字備註（中文），可省略
// rating  程度方塊的格數：3 熟練、2 主力／可實作／有經驗、1 基礎、0 規劃中
// level   方塊旁的文字
export default {
  gamedev: [
    {
      zh: "引擎與腳本",
      en: "Engines & scripting",
      skills: [
        { en: "Emuera", note: "用於 eraTCL", rating: 2, level: "主力" },
        { zh: "GDScript / Ren'Py 腳本", en: "GDScript / Ren'Py script", rating: 1, level: "基礎" },
        { en: "Ren'Py, Godot", note: "下一步的引擎", rating: 0, level: "規劃中" },
      ],
    },
    {
      zh: "遊戲設計",
      en: "Game design",
      skills: [
        {
          zh: "遊戲系統、數值設計",
          en: "Game systems & balance design",
          rating: 2,
          level: "有經驗",
        },
        {
          zh: "分支劇情、對話系統設計",
          en: "Branching narrative & dialogue systems",
          rating: 2,
          level: "有經驗",
        },
      ],
    },
    {
      zh: "敘事與寫作",
      en: "Narrative & writing",
      skills: [
        { zh: "遊戲劇本、編劇", en: "Game scripts & scriptwriting", rating: 2, level: "有經驗" },
        { zh: "小說寫作、連載", en: "Fiction writing & serialization", rating: 2, level: "有經驗" },
        {
          zh: "世界觀、角色設定",
          en: "Worldbuilding & character design",
          rating: 2,
          level: "有經驗",
        },
        {
          zh: "企劃書、技術文件撰寫",
          en: "Proposals & technical writing",
          rating: 2,
          level: "有經驗",
        },
      ],
    },
    {
      zh: "美術製作",
      en: "Art production",
      skills: [
        {
          zh: "AI 繪圖工具（Stable Diffusion 等）",
          en: "AI image generation (Stable Diffusion, etc.)",
          rating: 2,
          level: "可實作",
        },
      ],
    },
  ],

  software: [
    {
      zh: "程式語言",
      en: "Languages",
      skills: [
        { en: "C++", rating: 3, level: "熟練" },
        { en: "Python", rating: 3, level: "熟練" },
        { en: "C", rating: 1, level: "基礎" },
        { en: "C#", rating: 1, level: "基礎" },
        { en: "JavaScript / TypeScript", rating: 1, level: "基礎" },
      ],
    },
    {
      zh: "資工基礎",
      en: "CS fundamentals",
      skills: [
        { zh: "作業系統", en: "Operating systems", rating: 3, level: "熟練" },
        { zh: "資料結構與演算法", en: "Data structures & algorithms", rating: 3, level: "熟練" },
        {
          zh: "計算機組織與架構",
          en: "Computer organization & architecture",
          rating: 3,
          level: "熟練",
        },
        { zh: "計算機網路", en: "Computer networks", rating: 2, level: "可實作" },
      ],
    },
    {
      zh: "資料與 AI",
      en: "Data & AI",
      skills: [
        { zh: "OpenCV、影像處理", en: "OpenCV, image processing", rating: 3, level: "熟練" },
        {
          zh: "提示詞工程、LLM 應用",
          en: "Prompt engineering, LLM applications",
          rating: 3,
          level: "熟練",
        },
        {
          zh: "本地端 LLM（Ollama 等）",
          en: "Local LLMs (Ollama, etc.)",
          rating: 2,
          level: "可實作",
        },
      ],
    },
    {
      zh: "Web 與後端",
      en: "Web & backend",
      skills: [
        { en: "SQL", rating: 2, level: "可實作" },
        { en: "FastAPI", rating: 2, level: "可實作" },
        { en: "HTML / CSS", rating: 2, level: "可實作" },
      ],
    },
    {
      zh: "系統與 DevOps",
      en: "Systems & DevOps",
      skills: [{ en: "Git, Docker, Linux, CI/CD", rating: 2, level: "可實作" }],
    },
  ],
};
