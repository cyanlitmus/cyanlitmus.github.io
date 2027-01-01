// 字級規範頁（/design/typography/）的內容：建置時讀 docs/typography.md，文字只在那裡維護
import { readFile } from "node:fs/promises";
import readTokens from "./tokens.js";

const PATH = "docs/typography.md";

const readRow = (line) =>
  line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

// 一段由空行分隔成區塊，區塊是表格、清單或段落
const readBlock = (block) => {
  const lines = block.split("\n");
  if (lines[0].startsWith("|")) {
    const [head, , ...rows] = lines.map(readRow); // 第二列是分隔線
    return { type: "table", head, rows };
  }
  if (lines[0].startsWith("- ")) {
    return { type: "list", items: lines.map((line) => line.slice(2)) };
  }
  return { type: "text", text: lines.join("") };
};

// 文件列出的 px 要和 tokens.css 相同
const checkSizes = (sections, title, tokens) => {
  const table = sections
    .find((section) => section.title === title)
    ?.blocks.find(({ type }) => type === "table");
  if (!table) {
    throw new Error(`${PATH} 的「${title}」找不到表格`);
  }
  const written = table.rows.map(([name, ...cells]) =>
    [name.replaceAll("`", ""), ...cells.slice(0, 3)].join(" "),
  );
  const expected = tokens.map(({ name, pixels }) => [`--${name}`, ...pixels].join(" "));
  const difference = [
    ...expected.filter((row) => !written.includes(row)).map((row) => `缺少 ${row}`),
    ...written.filter((row) => !expected.includes(row)).map((row) => `多出 ${row}`),
  ];
  if (difference.length) {
    throw new Error(
      `${PATH} 的「${title}」與 src/css/tokens.css 不一致：\n${difference.join("\n")}`,
    );
  }
};

export default async function () {
  const text = (await readFile(PATH, "utf8")).replaceAll("\r\n", "\n");
  const sections = text
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const [title, ...blocks] = part.trim().split(/\n{2,}/);
      return { title, blocks: blocks.map(readBlock) };
    });

  const { fontSizes, lineHeights } = await readTokens();
  checkSizes(sections, "級別", fontSizes);
  checkSizes(sections, "行高", lineHeights);

  return { sections };
}
