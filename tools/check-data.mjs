// 檢查 src/_data 的作品、插件、個人資料、技能、美術資產，以及圖檔。有問題時建置會失敗，錯的資料不會上線。
// 建置時由 config/eleventy.config.js 執行
import { access, readdir } from "node:fs/promises";
import sharp from "sharp";

const IMAGES = "src/assets/images";
const ROSTER_WIDTH = 120;
const SMALL_WIDTH = 340;

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isInteger = (value) => Number.isInteger(value) && value > 0;
const isFlag = (value) => value === true;
const isList = (isItem) => (value) =>
  Array.isArray(value) && value.length > 0 && value.every(isItem);
const isHttps = (value) => URL.canParse(value) && new URL(value).protocol === "https:";
const isTaglineLine = (value) =>
  Array.isArray(value) && value.length === 2 && isText(value[0]) && Number.isFinite(value[1]);

const isNameFirst = (value) =>
  Array.isArray(value) && value.length === 2 && isText(value[0]) && isInteger(value[1]);
const isNumberFirst = (value) => Array.isArray(value) && isNameFirst(value.toReversed());

const ID = [(value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), "小寫英文、數字、連字號"];

// 每種資料有哪些欄位。[檢查, 應該是什麼]，名稱結尾的 ? 表示可省略。
// 沒列在這裡的欄位也算錯：拼錯的選填欄位（例如 adult）不會有其他徵兆
const TEXT = [isText, "文字，不可空白"];
const TEXTS = [isList(isText), "至少一段文字"];
const SIZE = [isInteger, "正整數"];

const COVER = { width: SIZE, height: SIZE, large: SIZE, alt: TEXT };
const LINK = { label: TEXT, url: [isHttps, "https:// 開頭的網址"] };
const WORK = {
  id: ID,
  title: TEXT,
  "lang?": TEXT,
  lines: TEXTS,
  synopsis: TEXTS,
  "links?": [LINK],
  cover: COVER,
};
const GAME = {
  ...WORK,
  cover: { ...COVER, "cutout?": [isFlag, "true，沒有去背圖就不寫"] },
  status: TEXT,
  engine: TEXT,
  demo: TEXT,
  started: [(value) => /^\d{4}$/.test(value), "四位數的年份"],
  "tagline?": [(value) => isList(isTaglineLine)(value) && value.length === 3, "三行 [文字, 微調]"],
  "taglineInline?": TEXT,
  "screen?": {
    version: TEXT,
    place: TEXT,
    bars: [isList(isNameFirst), "至少一筆 [名稱, 上限]"],
    attitudes: TEXTS,
    commands: [isList(isNumberFirst), "至少一筆 [編號, 名稱]"],
  },
};
const NOVEL = {
  ...WORK,
  genre: TEXT,
  "adult?": [isFlag, "true，不是成人作品就不寫"],
  scene: {
    color: [(value) => /^[a-z]+(?:-\d+)?$/.test(value), "色票的名稱，例如 indigo-80"],
    quote: TEXT,
    excerpts: [(value) => isList(isText)(value) && value.length === 4, "四句文字"],
    blurred: TEXT,
  },
};

const PLUGIN = {
  id: ID,
  title: TEXT,
  lines: TEXTS,
  kind: TEXT,
  host: TEXT,
  language: TEXT,
  license: TEXT,
  source: TEXT,
  description: TEXT,
  "url?": LINK.url,
  imageAlt: TEXT,
  "details?": [{ title: TEXT, text: TEXTS }],
};

const PROFILE = {
  level: SIZE,
  bio: TEXTS,
  titles: [{ name: TEXT, description: TEXT }],
  equipment: [{ plus: SIZE, name: TEXT }],
  skills: TEXTS,
  drops: TEXT,
  languages: [{ name: TEXT, level: TEXT, "note?": TEXT }],
  timeline: [
    { date: TEXT, "note?": TEXT, "isMuted?": [isFlag, "true"], title: TEXT, description: TEXT },
  ],
};

const SKILL = {
  "zh?": TEXT,
  en: TEXT,
  "note?": TEXT,
  rating: [(value) => [0, 1, 2, 3].includes(value), "0～3"],
  level: TEXT,
};
const SKILLS = {
  gamedev: [{ zh: TEXT, en: TEXT, skills: [SKILL] }],
  software: [{ zh: TEXT, en: TEXT, skills: [SKILL] }],
};

const PATHS = [isList((value) => /^\/[^\s]+$/.test(value)), "/ 開頭的路徑清單"];
const ART_ITEM = {
  id: ID,
  "name?": TEXT,
  "en?": TEXT,
  "work?": TEXT,
  status: [(value) => ["current", "legacy"].includes(value), "current 或 legacy"],
  what: TEXT,
  why: TEXT,
  use: TEXT,
  "usedIn?": TEXT,
  "files?": PATHS,
  "image?": TEXT,
  "alt?": TEXT,
  "source?": TEXT,
  "download?": [isFlag, "true"],
};
const ART = [{ id: ID, zh: TEXT, en: TEXT, items: [ART_ITEM] }];

// 規則有三種寫法：[函式, 說明] 檢查一個值，{…} 檢查物件的欄位，[{…}] 檢查清單裡的每一筆
const checkShape = (value, rule, path) => {
  if (Array.isArray(rule) && typeof rule[0] === "function") {
    const [isValid, expected] = rule;
    return isValid(value) ? [] : [`${path} 應該是${expected}`];
  }
  if (Array.isArray(rule)) {
    return Array.isArray(value) && value.length
      ? value.flatMap((item, i) => checkShape(item, rule[0], `${path}[${item?.id ?? i}]`))
      : [`${path} 應該是清單，而且不可以是空的`];
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [`${path} 應該是一組欄位`];
  }

  const fields = Object.entries(rule).map(([key, fieldRule]) => ({
    name: key.replace("?", ""),
    isOptional: key.endsWith("?"),
    fieldRule,
  }));
  const names = fields.map(({ name }) => name);
  return [
    ...Object.keys(value)
      .filter((name) => !names.includes(name))
      .map((name) => `${path}.${name} 不是已知的欄位，是不是拼錯了？`),
    ...fields.flatMap(({ name, isOptional, fieldRule }) => {
      if (Object.hasOwn(value, name)) {
        return checkShape(value[name], fieldRule, `${path}.${name}`);
      }
      return isOptional ? [] : [`${path} 缺少 ${name}`];
    }),
  ];
};

// 資產的編號不重複、每部作品剛好有一筆封面解說、其餘資產有名稱與出處
const checkArtLinks = (art, works) => {
  const items = art.flatMap((chapter) => chapter.items);
  const ids = [...art, ...items].map(({ id }) => id);
  const workIds = Object.values(works).flatMap((list) => list.map(({ id }) => id));
  const coverIds = items.flatMap(({ work }) => work ?? []);
  return [
    ...ids.filter((id, i) => ids.indexOf(id) !== i).map((id) => `art 有兩筆的 id 都是 ${id}`),
    ...coverIds
      .filter((id, i) => !workIds.includes(id) || coverIds.indexOf(id) !== i)
      .map((id) => `art 的 work: ${id} 不是作品的 id，或重複了`),
    ...workIds.filter((id) => !coverIds.includes(id)).map((id) => `art 缺少作品 ${id} 的封面解說`),
    ...items
      .filter(({ work, name, files, source }) => !work && !(name && (files || source)))
      .map(({ id }) => `art[${id}] 缺少 name，或 files 與 source 都沒有寫`),
    ...items
      .filter(({ image, alt }) => Boolean(image) !== Boolean(alt))
      .map(({ id }) => `art[${id}] 的 image 與 alt 要一起寫`),
  ];
};

// 回傳問題的清單，沒有問題就是空的
export const checkData = ({ works, plugins, profile, skills, art }) => {
  const problems = [
    ...checkShape(works, { games: [GAME], novels: [NOVEL] }, "works"),
    ...checkShape(plugins, [PLUGIN], "plugins"),
    ...checkShape(profile, PROFILE, "profile"),
    ...checkShape(skills, SKILLS, "skills"),
    ...checkShape(art, ART, "art"),
  ];
  // 欄位不對時，下面的比較沒有意義
  if (problems.length) {
    return problems;
  }

  for (const [type, list] of Object.entries(works)) {
    const ids = list.map(({ id }) => id);
    ids
      .filter((id, i) => ids.indexOf(id) !== i)
      .forEach((id) => problems.push(`works.${type} 有兩部作品的 id 都是 ${id}`));
  }

  const pluginIds = plugins.map(({ id }) => id);
  pluginIds
    .filter((id, i) => pluginIds.indexOf(id) !== i)
    .forEach((id) => problems.push(`plugins 有兩個插件的 id 都是 ${id}`));
  // 大標題照 lines 斷行，突片用 title，兩邊要是同一個名稱
  plugins
    .filter(({ title, lines }) => lines.join("") !== title.replaceAll(" ", ""))
    .forEach(({ id }) => problems.push(`plugins[${id}] 的 lines 接起來和 title 不同`));

  const { novels } = works;
  const firstAdult = novels.findIndex(({ adult }) => adult);
  if (firstAdult >= 0 && novels.slice(firstAdult).some(({ adult }) => !adult)) {
    problems.push(`works.novels[${novels[firstAdult].id}] 是成人作品，要排在最後`);
  }
  // 場景的文字不可以自己編，必須在書名或簡介裡找得到
  for (const { id, title, synopsis, scene } of novels) {
    const source = [title, ...synopsis].join("\n").replaceAll("<br>", "");
    [scene.quote, ...scene.excerpts, scene.blurred]
      .filter((text) => !source.includes(text))
      .forEach((text) => problems.push(`works.novels[${id}].scene 的「${text}」不在書名或簡介裡`));
  }
  return [...problems, ...checkArtLinks(art, works)];
};

// 封面的四種寬度，去背圖不需要名冊用的那一張。tools/cover.mjs 也用這一組。
// 名冊的小片不到 70px 寬，直接縮小 340px 的圖會出現雜點
export const getCoverWidths = ({ id, cover }, name) => [
  ...(name === id ? [ROSTER_WIDTH] : []),
  SMALL_WIDTH,
  cover.width,
  cover.large,
];

// 一部作品的圖檔名稱。去背圖和封面的尺寸相同
export const getCoverNames = ({ id, cover }) => (cover.cutout ? [id, `${id}-cutout`] : [id]);

// 遊戲人物的網點版，只有有去背圖的作品才有。tools/halftone.mjs 產生
export const getPrintName = ({ id, cover }) => (cover.cutout ? `${id}-print.webp` : null);

// 首屏桌面上的小說：名冊的前三部，不含成人作品。桌面有三個位置（src/home/hero.css）
export const getTableNovels = (novels) => novels.filter(({ adult }) => !adult).slice(0, 3);

// 封面都在、尺寸和資料相符，資料夾裡也沒有多餘的圖
export const checkCovers = async (works) => {
  const problems = [];
  for (const [type, list] of Object.entries(works)) {
    const folder = `${IMAGES}/${type}`;
    const files = new Set(await readdir(folder));
    for (const work of list) {
      const print = getPrintName(work);
      if (print && !files.delete(print)) {
        problems.push(`${folder}/${print} 不存在，用 npm run halftone 產生`);
      }
      const sizes = getCoverNames(work).flatMap((base) =>
        getCoverWidths(work, base).map((width) => ({ width, name: `${base}-${width}.webp` })),
      );
      for (const { width, name } of sizes) {
        if (!files.delete(name)) {
          problems.push(`${folder}/${name} 不存在，用 npm run cover 產生`);
          continue;
        }
        const size = await sharp(`${folder}/${name}`).metadata();
        const { cover } = work;
        if (size.width !== width || (width === cover.width && size.height !== cover.height)) {
          problems.push(`${folder}/${name} 實際是 ${size.width}×${size.height}，和 cover 不符`);
        }
      }
    }
    files.forEach((name) => problems.push(`${folder}/${name} 沒有作品使用`));
  }
  return problems;
};

// 插件的圖，一律 16:10：名冊用的一張，場景用的兩張。tools/cover.mjs 也用這一組
export const PLUGIN_IMAGE_RATIO = 1.6;
export const PLUGIN_IMAGE_WIDTHS = [240, 640, 1280];

export const checkPluginImages = async (plugins) => {
  const folder = `${IMAGES}/plugins`;
  const files = new Set(await readdir(folder));
  const problems = [];
  for (const { id } of plugins) {
    for (const width of PLUGIN_IMAGE_WIDTHS) {
      const name = `${id}-${width}.webp`;
      if (!files.delete(name)) {
        problems.push(`${folder}/${name} 不存在，用 npm run cover 產生`);
        continue;
      }
      const size = await sharp(`${folder}/${name}`).metadata();
      if (size.width !== width || size.height !== width / PLUGIN_IMAGE_RATIO) {
        problems.push(`${folder}/${name} 實際是 ${size.width}×${size.height}，應該是 16:10`);
      }
    }
  }
  files.forEach((name) => problems.push(`${folder}/${name} 沒有插件使用`));
  return problems;
};

// 資產的檔案都存在
export const checkArt = async (art) => {
  const paths = art
    .flatMap(({ items }) => items)
    .flatMap(({ files = [], image, source }) => [
      ...[...files, image ?? []].flat().map((url) => `src${url}`),
      ...(source ? [source] : []),
    ]);
  const results = await Promise.allSettled([...new Set(paths)].map((path) => access(path)));
  return [...new Set(paths)]
    .filter((_, i) => results[i].status === "rejected")
    .map((path) => `art 的檔案 ${path} 不存在`);
};
