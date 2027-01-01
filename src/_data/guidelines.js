// 設計規範頁（/design/）的概念與基本要求：建置時讀 docs/DESIGN.md，文字只在那裡維護
import { readFile } from "node:fs/promises";

const readSection = (text, title) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${title}\n`));
  if (!section) {
    throw new Error(`docs/DESIGN.md 找不到「${title}」`);
  }
  return section;
};

const readConcept = (part) => {
  const [title, ...lines] = part.split("\n").filter(Boolean);
  return {
    title,
    text: lines.filter((line) => !line.startsWith("- ")).join(""),
    items: lines.filter((line) => line.startsWith("- ")).map((line) => line.slice(2)),
  };
};

export default async function () {
  const text = (await readFile("docs/DESIGN.md", "utf8")).replaceAll("\r\n", "\n");

  const concepts = readSection(text, "1. 設計概念").split(/^### /m).slice(1).map(readConcept);

  // 前兩列是表頭與分隔線
  const requirements = readSection(text, "7. 基本要求")
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) => {
      const [name, rule, codes] = line.split("|").slice(1, -1);
      return { name: name.trim(), rule: rule.trim(), codes: codes.trim() };
    });

  return {
    requirements,
    concepts,
    // 圖例以標題取用概念。標題改了或漏了段落，就讓建置失敗
    getConcept: (title) => {
      const concept = concepts.find((item) => item.title === title);
      if (!concept) {
        throw new Error(`docs/DESIGN.md 沒有「${title}」這個概念`);
      }
      return concept;
    },
  };
}
