// 產生網站自己的字型檔：全站用到的字，加上常用字。其餘的罕用字由 Google Fonts 補上（src/_includes/partials/head.njk）
//
// npm run fonts
//
// 字型裡有哪些字，由 tools/font-characters.txt 決定。執行時會把網站新用到的字補進去，不會刪掉原有的字，
// 也可以自己加字。建置時發現用了字表以外的字會提醒（findMissingCharacters）。
// 字型的原始檔第一次執行時下載，存在 node_modules/.cache/fonts/
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const CHARACTERS = "tools/font-characters.txt";
const OUTPUT = "src/assets/fonts";
const CACHE = "node_modules/.cache/fonts";

// 固定在同一個版本，重新產生時字形才不會改變
const SOURCE =
  "https://raw.githubusercontent.com/google/fonts/3be1884c48c3e45b52ecc725676a08f87776373e/ofl";

const getRange = (first, last) =>
  Array.from({ length: last - first + 1 }, (_, index) => String.fromCodePoint(first + index)).join(
    "",
  );

// 英文、數字與西文標點，和 Google Fonts 的 latin 切片大致相同
const LATIN = getRange(0x20, 0x7e) + getRange(0xa0, 0xff) + getRange(0x2010, 0x2026) + "€™←↑→↓−";

// 設計規範頁在建置時讀取這三份檔案，tokens.css 連註解都會顯示
const DESIGN_SOURCES = ["docs/DESIGN.md", "docs/typography.md", "src/css/tokens.css"];
const TEXT_EXTENSIONS = /\.(html|njk|js|json|css)$/;
const COMMENTS = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\{#[\s\S]*?#\}|^\s*\/\/.*$/gm;

const readCharacters = async () =>
  new Set((await readFile(CHARACTERS, "utf8")).replace(/[\r\n]/g, ""));

// 網站用到、但字型裡沒有的字
export const findMissingCharacters = async () => {
  const files = (await readdir("src", { recursive: true }))
    .filter((file) => TEXT_EXTENSIONS.test(file))
    .map((file) => `src/${file}`);
  const readAll = (paths) => Promise.all(paths.map((path) => readFile(path, "utf8")));
  const texts = [
    ...(await readAll(files)).map((text) => text.replace(COMMENTS, "")),
    ...(await readAll(DESIGN_SOURCES)),
  ];
  const available = new Set([...LATIN, ...(await readCharacters())]);
  return [...new Set(texts.join(""))].filter(
    (character) => character.codePointAt(0) > 0xff && !available.has(character),
  );
};

const readSource = async (path, name) => {
  const cached = `${CACHE}/${name}`;
  try {
    return await readFile(cached);
  } catch {
    const response = await fetch(`${SOURCE}/${path}`);
    if (!response.ok) {
      throw new Error(`下載字型失敗（${response.status}）：${response.url}`);
    }
    const font = Buffer.from(await response.arrayBuffer());
    await mkdir(CACHE, { recursive: true });
    await writeFile(cached, font);
    return font;
  }
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // 只有產生字型時才需要，建置時不載入
  const { default: subsetFont } = await import("subset-font");

  const added = await findMissingCharacters();
  const characters = [...(await readCharacters()), ...added].sort(
    (a, b) => a.codePointAt(0) - b.codePointAt(0),
  );
  const lines = characters.join("").match(/.{1,50}/gu);
  await writeFile(CHARACTERS, `${lines.join("\n")}\n`);

  // 字重與字寬的範圍要和 src/css/site.css 的 @font-face 相同
  const fonts = [
    {
      name: "noto-sans-tc-core",
      path: "notosanstc/NotoSansTC%5Bwght%5D.ttf",
      text: LATIN + characters.join(""),
      variationAxes: { wght: { min: 400, max: 900 } },
    },
    {
      name: "archivo",
      path: "archivo/Archivo%5Bwdth,wght%5D.ttf",
      text: LATIN,
      variationAxes: { wght: { min: 300, max: 900 }, wdth: { min: 62, max: 125 } },
    },
  ];

  await mkdir(OUTPUT, { recursive: true });
  for (const { name, path, text, variationAxes } of fonts) {
    const source = await readSource(path, `${name}.ttf`);
    const font = await subsetFont(source, text, { targetFormat: "woff2", variationAxes });
    await writeFile(`${OUTPUT}/${name}.woff2`, font);
    console.log(`${OUTPUT}/${name}.woff2　${Math.round(font.length / 1024)} KB`);
  }
  console.log(
    `字表 ${characters.length} 字${added.length ? `，新增 ${added.length} 字：${added.join("")}` : ""}`,
  );
}
