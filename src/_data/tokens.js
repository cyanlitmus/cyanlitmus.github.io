// 設計規範頁（/design/）的數值表：建置時讀 css/tokens.css，值與用途都來自那裡，不必另外維護
import { readFile } from "node:fs/promises";

const REM_PX = 16;

// 一個區塊裡的變數。說明是同一行後面的註解
const readTokens = (css) =>
  [...css.matchAll(/--([a-z0-9-]+):\s*([^;]+);[ \t]*(?:\/\*\s*(.*?)\s*\*\/)?/g)].map(
    ([, name, value, note = ""]) => ({ name, value: value.replace(/\s+/g, " ").trim(), note }),
  );

const readBlock = (css, start) => {
  const from = css.indexOf(start);
  if (from < 0) {
    throw new Error(`tokens.css 找不到「${start}」`);
  }
  return css.slice(from, css.indexOf("\n}", from));
};

export default async function () {
  const css = (await readFile("src/css/tokens.css", "utf8")).replaceAll("\r\n", "\n");
  const base = readBlock(css, ":root {");
  const tokens = readTokens(base);
  const mediaBlock = (query) => {
    const from = css.indexOf(`@media ${query} {`);
    return new Map(
      readTokens(readBlock(css.slice(from), ":root {")).map(({ name, value }) => [name, value]),
    );
  };
  const phone = new Map(tokens.map(({ name, value }) => [name, value]));
  const tablet = new Map([...phone, ...mediaBlock("(min-width: 720px)")]);
  const desktop = new Map([...tablet, ...mediaBlock("(min-width: 1280px)")]);

  // 換算成 px。clamp() 寫成「最小～最大」
  const toPixels = (values, name) => {
    const value = values.get(name);
    const reference = value.match(/^var\(--([a-z0-9-]+)\)$/);
    if (reference) {
      return toPixels(values, reference[1]);
    }
    const sizes = [...value.matchAll(/([\d.]+)rem/g)].map(([, size]) => size * REM_PX);
    return value.startsWith("clamp(") ? `${sizes[0]}～${sizes.at(-1)}` : `${sizes[0]}`;
  };

  // 名稱開頭相同的是一組。找不到就讓建置失敗，不要產生空白的表
  const pick = (prefix) => {
    const found = tokens.filter(({ name }) => name.startsWith(prefix));
    if (!found.length) {
      throw new Error(`tokens.css 沒有 --${prefix}* 的變數`);
    }
    return found;
  };
  const withPixels = (prefix) =>
    pick(prefix).map((token) => ({
      ...token,
      note: token.note.replace(/^[^｜]+(?:｜[\d～]+)+\s*/, ""), // 註解開頭的三個數字，表格自己會算
      pixels: [phone, tablet, desktop].map((values) => toPixels(values, token.name)),
    }));

  // 色票的說明是「名稱：補充」
  const palette = pick("palette-").map((token) => {
    const [title, detail = ""] = token.note.split("：");
    return { ...token, title, detail };
  });
  const colors = (prefix) =>
    pick(prefix).map((token) => {
      const source = palette.find(({ name }) => token.value === `var(--${name})`);
      if (!source) {
        throw new Error(`--${token.name} 沒有引用色票`);
      }
      return { ...token, source: source.title };
    });

  return {
    palette,
    colors: [
      { title: "底色與面板", tokens: [...colors("color-background"), ...colors("color-layer")] },
      { title: "文字與圖示", tokens: colors("color-text") },
      { title: "線與框", tokens: [...colors("color-border"), ...colors("color-focus")] },
    ],
    fontSizes: withPixels("font-size-").sort(
      (a, b) => parseFloat(a.pixels[2]) - parseFloat(b.pixels[2]),
    ),
    lineHeights: withPixels("line-height-"),
    spaces: withPixels("space-"),
    layers: pick("z-index-"),
    durations: pick("duration-"),
    // 曲線畫成 100×100 的圖：起點在左下，終點在右上
    easings: pick("easing-").map((token) => {
      const [x1, y1, x2, y2] = token.value.match(/[\d.]+/g).map((number) => number * 100);
      return { ...token, path: `M0 100C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0` };
    }),
  };
}
