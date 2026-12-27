// 設計規範頁：表格、色票、元件樣本與輔助圖都由這裡的資料產生
// 色碼、字級、行高從 src/css/tokens.css 的 :root 即時讀出，這裡只寫名稱與用途

const $ = id => document.getElementById(id);
const raw = v => getComputedStyle(document.documentElement).getPropertyValue(`--${v}`).trim();
const table = (heads, rows) => `<thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody>`;
// 一般的列：第一欄是名稱，最後一欄是說明（nt），中間是短欄位（w1）
const row = ([name, ...cells]) => {
  const last = cells.length - 1;
  return `<tr><th>${name}</th>${cells.map((c, i) => `<td class="${i === last ? "nt" : "w1"}">${c}</td>`).join("")}</tr>`;
};
const swatch = k => `<i class="chip" style="background:var(--${k})"></i>`;
const SIZES = ["手機", "分頁視窗", "全螢幕"];

// ---------- 規範用語 ----------
const LEVELS = [
  ["必須", "一定要做；違反即為錯誤，提交前要修正"],
  ["應該", "原則上要做；例外時寫出原因"],
  ["不得", "一定不能做"],
  ["可以", "允許，但不強制"],
  ["未使用以上詞語的敘述", "目前採用的規格。變更時必須同步更新本頁"],
];
$("levels").innerHTML = table(["用詞", "意義"], LEVELS.map(row));

// 條文用到、但從字面看不出範圍的名詞都要列在這裡；同一個東西只用一個名稱
const TERMS = [
  ["手機", "視窗寬 719px 以下"],
  ["分頁視窗", "視窗寬 720～1279px，包含平板"],
  ["全螢幕", "視窗寬 1280px 以上。只看寬度，與瀏覽器的全螢幕模式無關"],
  ["寬版構圖", "首屏的版面之一。視窗寬 1280px 以上，且寬高比 29:20 以上"],
  ["窄版構圖", "首屏的版面之一。用於不符合寬版構圖條件的所有視窗，包含寬高比低於 29:20 的全螢幕"],
  ["一屏", "視窗的可視高度，手機扣除頁首。下限：分頁視窗 620px，全螢幕 560px"],
  ["內容區", "視窗扣除導軌與捲軸後的範圍"],
  ["版心", "內容區扣除左右內距後的範圍。次頁的版心最寬 1200px，置中"],
  ["次頁", "首頁以外的頁面"],
  ["導軌", "固定於視窗左側的導覽列"],
  ["區段", "頁面中一個主題的範圍。首頁的區段為首屏、遊戲、小說、關於、聯絡"],
  ["首屏", "首頁的第一個畫面"],
  ["主視覺、人物", "主視覺為首屏的 eraTCL 插圖；人物為圖中的角色"],
  ["入口", "首屏的按鈕與連結列表，連往首頁的其他區段或開發技能頁"],
  ["資訊塊", "首屏的 eraTCL 名稱、狀態與標語，三者為一組"],
  ["欄名牌", "首頁各區段左上角的黑底標題"],
  ["主斜線", "分隔畫面兩側的玫瑰粉斜線"],
  ["地平線", "大型文字基線下方的 2px 橫線"],
  ["封面", "遊戲與小說的作品封面圖，不指首屏"],
  ["舞台、名冊", "舞台顯示目前選取的作品；名冊列出全部作品，用於切換"],
  ["狀態欄", "關於區的資料區塊，包含自我介紹、稱號、裝備、技能、掉落物"],
  ["字磚", "稱號使用的斜切按鈕"],
  ["開發技能色帶", "首頁底部的玫瑰粉區塊，連往開發技能頁"],
  ["構成圓", "次頁的裝飾用圓形線條"],
];
$("terms").innerHTML = table(["名詞", "定義"], TERMS.map(row));

// ---------- 01 色票 ----------
// [變數, 名稱, 工作, 用在哪]
const CORE = [
  ["palette-gray-10", "紙白", "底色", "全站底色"],
  ["palette-black", "黑", "主要文字、操作元件", "內文與標題；欄名牌、名冊、按鈕、頁尾"],
  ["palette-plum-80", "梅紫", "作品與情境色塊", "主斜線右側色面、遊戲區、狀態欄；404 頁的數字"],
  ["palette-rose-50", "玫瑰粉", "斜線、標記、互動狀態", "主斜線、選中狀態、目前位置、hover、焦點框、年份、開發技能色帶；標誌的天線"],
  ["palette-gray-60", "鋼灰", "淺底的次要文字", "欄名、說明文字；標誌的圓環與平台"],
  ["palette-gray-30", "細線灰", "分隔線、裝飾", "分列線、構成圓、導軌 hover；低可視度標誌"],
];
const AUX = [
  ["palette-gray-40", "霧灰", "深底的次要文字", "狀態欄的欄名、名冊的作品類型、頁尾"],
  ["palette-white", "純白", "深底的主要文字、面板底色", "遊戲區與狀態欄的文字；導軌、卡片、表格"],
];
// [變數, 名稱, 用途, 範圍]
const SPECIAL = [
  ["palette-plum-70", "暗梅紫", "未選中的元件", "稱號字磚；名冊的 hover 與「18+」格"],
  ["palette-gray-50", "鴿灰", "鴿子彩蛋", "首頁"],
  ["palette-gray-20", "淡紫灰", "程式碼與圖例的底色", "/design/ 與 /logo/"],
];
const NAME = Object.fromEntries([...CORE, ...AUX].map(([k, n]) => [k, n]));

const card = ([k, name, job, uses]) => `
  <figure class="tk"><i style="background:var(--${k})"></i>
    <figcaption><strong>${name}</strong><code>--${k}</code><span class="hex">${raw(k).toUpperCase()}</span><b>${job}</b><p>${uses}</p></figcaption></figure>`;
$("core").innerHTML = CORE.map(card).join("");
$("aux").innerHTML = AUX.map(card).join("");
$("special").innerHTML = table(["名稱", "色碼", "用途", "適用範圍"], SPECIAL.map(([k, name, use, where]) => `<tr>
  <th>${swatch(k)}${name}<code>--${k}</code></th><td class="w1">${raw(k).toUpperCase()}</td>
  <td class="w1">${use}</td><td>${where}</td></tr>`));

// ---------- 03 對比 ----------
// WCAG 的相對亮度與對比值
const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (light + 0.05) / (dark + 0.05);
};
const TEXT_MIN = 3.5;   // 文字的最低對比，低於此值只能用於圖形
// 底色由淺到深、文字由深到淺：網站使用的組合會聚成左上（淺底深字）和右下（深底淺字）兩區
const BG = ["palette-gray-10", "palette-white", "palette-rose-50", "palette-plum-80", "palette-black"];
const FG = ["palette-black", "palette-plum-80", "palette-gray-60", "palette-rose-50", "palette-gray-40", "palette-gray-30", "palette-gray-10", "palette-white"];
// 網站使用的組合：文字/底色
const OK = new Set(["palette-black/palette-gray-10", "palette-plum-80/palette-gray-10", "palette-rose-50/palette-gray-10", "palette-gray-60/palette-gray-10", "palette-gray-30/palette-gray-10",
  "palette-black/palette-white", "palette-rose-50/palette-white", "palette-gray-60/palette-white", "palette-gray-30/palette-white",
  "palette-gray-10/palette-black", "palette-white/palette-black", "palette-rose-50/palette-black", "palette-gray-40/palette-black", "palette-white/palette-plum-80", "palette-rose-50/palette-plum-80", "palette-gray-40/palette-plum-80",
  "palette-black/palette-rose-50", "palette-white/palette-rose-50", "palette-gray-10/palette-rose-50"]);
const matrixCell = (text, bg) => {
  if (text === bg) return `<td></td>`;
  const value = contrast(raw(text), raw(bg));
  const label = `<span>${value.toFixed(2)}</span>`;
  if (!OK.has(`${text}/${bg}`)) return `<td>${label}</td>`;
  return `<td class="mx ${value >= TEXT_MIN ? "is-text" : "is-shape"}" style="background-color:var(--${bg});color:var(--${text})"><b>Aa</b>${label}</td>`;
};
$("matrix").innerHTML = table(
  [`<span class="mx-corner">底色 →<br>文字 ↓</span>`, ...BG.map(bg => swatch(bg) + NAME[bg])],
  FG.map(text => `<tr><th>${swatch(text)}${NAME[text]}</th>${BG.map(bg => matrixCell(text, bg)).join("")}</tr>`),
);

// ---------- 15 操作與狀態 ----------
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const DOWN = icon("M12 3v17M5 13l7 7 7-7");
const RIGHT = icon("M3 12h17M13 5l7 7-7 7");
const UP = icon("M12 22V3M4 11l8-8 8 8");
const LEFT = icon("M21 12H4M11 5l-7 7 7 7");
// [元件, 預設的樣本, 預設的說明, 操作時的樣本, 操作時的說明]
const STATES = [
  ["文字連結", `<span style="color:var(--palette-black);text-decoration:underline;text-underline-offset:.25em">文字連結</span>`, "底線 1px", `<span class="s-link">文字連結</span>`, "玫瑰粉，底線 2px"],
  ["導軌", `<span class="st-nav">小說</span>`, "白底黑字", `<span class="st-nav is-hover">小說</span><span class="st-nav is-now">小說</span>`, "hover：細線灰底。目前位置：左緣加玫瑰粉線段"],
  ["手機選單項目", `<span class="st-axis"><span>小說</span></span>`, "鋼灰字，下方 2px 黑線", `<span class="st-axis is-now"><span>小說</span></span>`, "目前位置：黑字，加上與文字等寬的玫瑰粉線段"],
  ["首屏入口", `<span class="st-btn">遊戲${DOWN}</span><span class="st-btn is-line">開發技能${RIGHT}</span>`, "主要操作黑底，其餘黑框", `<span class="st-btn is-on">遊戲${DOWN}</span><span class="st-btn is-line is-on">開發技能${RIGHT}</span>`, "玫瑰粉底，文字與箭頭為黑色"],
  ["名冊", `<span class="st-cell">群青封鎖</span>`, "黑底白字，圖片降低飽和度", `<span class="st-cell is-hover">群青封鎖</span><span class="st-cell is-on">群青封鎖</span>`, "hover：暗梅紫底。選中：玫瑰粉底黑字，圖片恢復"],
  ["稱號", `<span class="st-chip">遊戲阿宅</span>`, "暗梅紫底白字", `<span class="st-chip is-hover">遊戲阿宅</span><span class="st-chip is-on">遊戲阿宅</span>`, "hover：純白底黑字。選中：玫瑰粉底黑字"],
  ["複製信箱", `<span class="st-btn">複製信箱</span>`, "黑底", `<span class="st-btn is-on">已複製</span>`, "玫瑰粉底黑字。複製後顯示「已複製」，2 秒後恢復"],
  ["聯絡的外部連結", `<span class="st-btn is-line">GitHub</span>`, "黑框黑字", `<span class="st-btn is-on">GitHub</span>`, "玫瑰粉底黑字，無框"],
  ["回到頁首", `<span class="st-tile">${UP}</span>`, "黑底，純白箭頭", `<span class="st-tile is-on">${UP}</span>`, "玫瑰粉底，黑色箭頭"],
  ["電波按鈕", `<span class="st-deck">發射電波</span>`, "黑底白字，形狀為標誌的平台", `<span class="st-deck is-hover">發射電波</span>`, "玫瑰粉字。按下時下移 3px"],
  ["開發技能色帶", `<span class="st-band"></span>`, "右側為黑色斜切區塊", `<span class="st-band is-hover"></span>`, "黑色區塊向左擴大"],
  ["跳轉卡", `<span class="st-jump">遊戲開發<small>引擎與腳本</small></span>`, "黑框，說明為鋼灰字", `<span class="st-jump is-hover">遊戲開發<small>引擎與腳本</small></span>`, "黑底，說明為霧灰字"],
  ["鍵盤焦點", `<span class="s-focus is-off">任何可操作的元件</span>`, "無焦點框", `<span class="s-focus">任何可操作的元件</span>`, "玫瑰粉框 3px，間距 3px。名冊與稱號改為純白底或加粗內框"],
];
const stateCell = (label, sample, note) =>
  `<td class="nt" data-label="${label}"><div class="st">${sample}</div><span class="st-note">${note}</span></td>`;
$("states").innerHTML = table(["元件", "預設", "hover／選中／焦點"], STATES.map(([name, idle, idleNote, active, activeNote]) =>
  `<tr><th>${name}</th>${stateCell("預設", idle, idleNote)}${stateCell("hover／選中／焦點", active, activeNote)}</tr>`));

// ---------- 04 字級與行高 ----------
// 三種畫面的值直接從 tokens.css 的三段 :root 讀出，改了那邊，這裡就跟著變。順序和 SIZES 相同
const ROOTS = [{}, {}, {}];
const readRoot = (rule, size) => {
  if (rule.selectorText !== ":root") return;
  for (const name of rule.style) {
    if (name.startsWith("--")) ROOTS[size][name] = rule.style.getPropertyValue(name).trim();
  }
};
const siteCss = [...document.styleSheets].find(sheet => (sheet.href || "").includes("/css/tokens.css"));
for (const rule of siteCss ? siteCss.cssRules : []) {
  const media = rule.media && rule.media.mediaText;
  if (!media) readRoot(rule, 0);
  else if (media === "(min-width: 720px)") [...rule.cssRules].forEach(inner => readRoot(inner, 1));
  else if (media === "(min-width: 1280px)") [...rule.cssRules].forEach(inner => readRoot(inner, 2));
}
// 某個變數在某種畫面的值：這一段沒寫，就沿用較窄的那一段
const valueAt = (name, size) => {
  let from = size;
  while (from > 0 && !(name in ROOTS[from])) from -= 1;
  const value = ROOTS[from][name] || "";
  const alias = value.match(/^var\((--[\w-]+)\)$/);   // 直接引用另一個變數，例如手機的「小字」等於內文
  return alias ? valueAt(alias[1], size) : value;
};
// 換算成 px。clamp 只取上下限，例如 clamp(48px, 4.2vw, 104px) → 48～104
const toPx = value => {
  const lengths = [...value.matchAll(/([\d.]+)(px|rem)/g)].map(([, n, unit]) => unit === "rem" ? n * 16 : Number(n));
  return [...new Set(lengths)].join("～");
};
// [變數, 名稱, 行高變數, 用在哪]
const SCALE = [
  ["font-size-label", "標籤", "line-height-label", "欄名、欄名牌的英文、圖說"],
  ["font-size-body-small", "小字", "line-height-body-small", "說明文字、選單、技能備註、手機的作品類型"],
  ["font-size-body", "內文", "line-height-body", "段落、小說節錄、技能名稱"],
  ["font-size-body-large", "強調", "line-height-body-large", "次頁導言、連結、技能類別、手機的欄位值"],
  ["font-size-heading-small", "區段", "line-height-heading-small", "欄名牌、欄位值、作品類型、404 頁標題"],
  ["font-size-heading", "大標題", "", "次頁區段標題、開發技能色帶、年份"],
];
const scaleCell = (font, leading, size) => {
  const lineHeight = leading ? `<span>／${toPx(valueAt(`--${leading}`, size))}</span>` : "";
  return `<td class="num" data-label="${SIZES[size]}"><b>${toPx(valueAt(`--${font}`, size))}</b>${lineHeight}</td>`;
};
$("scale").innerHTML = table(["變數", "名稱", ...SIZES, "適用範圍", "樣本"], SCALE.map(([font, name, leading, uses]) => `<tr>
  <th><code>--${font}</code></th><td class="w1">${name}</td>
  ${SIZES.map((_, size) => scaleCell(font, leading, size)).join("")}
  <td class="nt">${uses}</td>
  <td class="sample"><span style="font-size:var(--${font})">永<span class="latin"> Aa</span></span></td></tr>`));

// 手機的五級：[名稱, 變數, 行高變數, 排列, 適用]。數值同樣讀自 tokens.css
const PHONE_SCALE = [
  ["標籤", "font-size-label", "line-height-label", "單行", "欄名、欄名牌的英文、圖說、頁尾"],
  ["內文", "font-size-body", "line-height-body", "每行 26 字", "段落、小說內文、說明、技能名稱、作品類型、按鈕、選單、字磚"],
  ["強調", "font-size-body-large", "line-height-body-large", "單行", "欄位值、裝備與技能、首屏入口、技能類別"],
  ["區段", "font-size-heading-small", "line-height-heading-small", "單行", "欄名牌、首屏職稱、跳轉卡、404 頁標題"],
  ["大標題", "font-size-heading", "", "單行", "次頁區段標題、開發技能色帶、年份、等級的前後文"],
];
$("phone-scale").innerHTML = table(["名稱", "字級／行高", "排列", "適用範圍"], PHONE_SCALE.map(([name, font, leading, lines, uses]) =>
  `<tr><th>${name}</th>${scaleCell(font, leading, 0).replace(/ data-label="[^"]*"/, "")}<td class="w1">${lines}</td><td class="nt">${uses}</td></tr>`));

// ---------- 05 標題 ----------
// [名稱, 英文, 大小, 行高, 字距, 用在哪, 樣本, 樣本樣式]
const EN = "font-family:var(--font-family-latin);font-weight:800";
const ROLES = [
  ["展示字", "Display", "遊戲名、等級、次頁頁面標題填滿版心寬度；首頁名稱與 404 依構圖計算", "中文 1～1.06，英文與數字 .74～.8", "-.045～0em", "首頁名稱、遊戲名、等級、次頁頁面標題、404", "eraTCL", `${EN};font-size:clamp(4rem, 11vw, 9rem);line-height:.74;letter-spacing:-.035em`],
  ["書名", "Title", "全螢幕 44～120px，分頁視窗 40～84px，手機 28～80px", "1.1～1.16", "-.02～0em", "小說區", "群青封鎖", "font-size:clamp(2.5rem, 5.3vw, 5rem);line-height:1.1;letter-spacing:-.02em"],
  ["標語", "Tagline", "全螢幕 44～104px，分頁視窗 40～84px，手機 19～40px", "1.2", "-.02em", "遊戲區的標語", "Making Love.", `${EN};font-size:clamp(2.1rem, 4.2vw, 4.5rem);line-height:1.2;letter-spacing:-.02em`],
  ["數據字", "Figure", "裝備 72～220px；年份使用「大標題」字級；連擊數與信箱依所在區塊計算", ".86～1.08", "-.03～-.012em", "裝備的數值、年份、連擊數、信箱", "+5", `${EN};font-variation-settings:'wdth' 62;font-size:clamp(5rem, 9vw, 8rem);line-height:.86;letter-spacing:-.03em`],
];
$("roles").innerHTML = ROLES.map(([name, en, size, leading, spacing, uses, sample, css]) => `
  <div class="role-row">
    <div class="role-meta"><strong>${name}<span lang="en">${en}</span></strong>
      <dl><dt>適用</dt><dd>${uses}</dd><dt>字級</dt><dd>${size}</dd><dt>行高</dt><dd>${leading}</dd><dt>字距</dt><dd>${spacing}</dd></dl></div>
    <p class="role-sample" style="${css}">${sample}</p>
  </div>`).join("");

// ---------- 06 字體與字重 ----------
// [字體, 用在哪, 字重與寬度, 樣本, 樣本樣式]
const FACES = [
  ["Noto Sans TC", "所有中文", "標題、欄位值 900；選單、按鈕 700；欄名 500；內文 400", "遊戲程式", "font-weight:900"],
  ["Archivo", "英文與數字", "遊戲名、標語、等級：800，寬度 100。Climus、信箱、數值：800，寬度 62。標籤：600～700。次頁的技能名稱與連結：500～700，寬度 88～92", "eraTCL 2026", "font-family:var(--font-family-latin);font-weight:800"],
];
$("faces").innerHTML = table(["字體", "適用範圍", "字重與寬度", "樣本"], FACES.map(([name, uses, weights, sample, css]) =>
  `<tr><th>${name}</th><td class="nt">${uses}</td><td class="nt">${weights}</td><td class="face"><span style="${css}">${sample}</span></td></tr>`));

// ---------- 07 段落寬度的尺標：36 格，一格一個字，每 6 格標一次數字 ----------
const RULER = Array.from({ length: 36 }, (_, i) => i + 1);
document.querySelector(".md-ruler").innerHTML = RULER.map(n => `<i>${n % 6 === 0 ? n : ""}</i>`).join("");

// ---------- 08 線條 ----------
// [樣式, 名稱, 規格, 用在哪]
const LINES = [
  ["slash", "主斜線", "寬 <code>28～76px</code> 玫瑰粉，手機 <code>16px</code>", "寬版構圖、遊戲區、小說區。粗細隨內容區寬度變化"],
  ["cut", "小斜線", "寬 <code>5～8px</code> 玫瑰粉", "分隔裝備的數值"],
  ["ground", "地平線", "<code>2px</code> 黑，梅紫底使用純白", "首頁名稱、遊戲名、等級"],
  ["struct", "結構線", "<code>2px</code> 黑", "導軌、首屏入口的框線；次頁的區段、表格、外框"],
  ["gap", "格線", "<code>3px</code> 間隙，手機 <code>4px</code>，顯示底色", "名冊各格之間"],
  ["under", "底線", "<code>4～10px</code> 玫瑰粉", "信箱、次頁區段上緣、手機選單的目前位置。導軌的目前位置為垂直方向"],
  ["thin", "細線", "<code>1px</code> 黑", "窄版構圖的入口列表；技能表的類別之間、時間軸"],
  ["row", "分列線", "<code>1px</code> 細線灰", "技能表的同一類別內"],
];
$("lines").innerHTML = table(["樣本", "名稱", "規格", "適用範圍"], LINES.map(([style, name, spec, uses]) =>
  `<tr><td class="ln-cell"><i class="ln ln-${style}"></i></td><th>${name}</th><td class="w1">${spec}</td><td class="nt">${uses}</td></tr>`));

// 斜率示意：左邊數格子（高 5、寬 2，一格 50），右邊是職稱的退階。兩張分開，窄的視窗才不用把字縮小
const rowsOfGrid = [0, 1, 2, 3, 4, 5].map(i => `<path d="M30 ${10 + i * 50}h100"/>`).join("");
const colsOfGrid = [0, 1, 2].map(i => `<path d="M${30 + i * 50} 10v250"/>`).join("");
$("slope").innerHTML = `
  <figure class="sl-count"><svg viewBox="0 0 220 304" role="img" aria-label="斜線每升高 5 格，往右移 2 格">
    <g class="sl-grid">${rowsOfGrid}${colsOfGrid}</g>
    <path class="w-m" d="M6 260 106 10h24L30 260z"/>
    <path class="sl-mark" d="M142 10h8v250h-8M30 268v8h100v-8"/>
    <text x="160" y="141">高 5</text><text x="80" y="297" text-anchor="middle">寬 2</text>
  </svg><figcaption>斜率：高 5、寬 2</figcaption></figure>
  <figure class="sl-step"><svg viewBox="76 0 404 304" role="img" aria-label="職稱分在斜線兩側，第二行往左退，和斜線平行">
    <path class="w-s" d="M210 290 322 10H480V290z"/><path class="w-m" d="M182 290 294 10h28L210 290z"/>
    <text x="246" y="112" text-anchor="end" class="is-big">遊戲</text><text x="214" y="192" text-anchor="end" class="is-big">程式</text>
    <text x="304" y="112" class="is-big is-white">敘事</text><text x="272" y="192" class="is-big is-white">設計</text>
  </svg><figcaption>第二行向左位移，兩行邊緣與斜線平行</figcaption></figure>`;

// =========================================================
// 輔助圖：用網站的變數即時畫出
// =========================================================

// 正確／錯誤對照。[標題, 正確的圖, 正確說明, 錯誤的圖, 錯誤說明]
const pair = ([title, good, goodText, bad, badText]) => `
  <div class="dd"><p class="dd-title">${title}</p>
    <figure><div class="dd-stage">${good}</div><figcaption><b class="pass">正確</b>${goodText}</figcaption></figure>
    <figure><div class="dd-stage">${bad}</div><figcaption><b class="fail">錯誤</b>${badText}</figcaption></figure>
  </div>`;
const fill = (bg, words) => `<span class="x-fill" style="background:var(--${bg})">${words}</span>`;

// ---------- 02 用色比例 ----------
// 首頁 1440×900、整頁截圖的像素比例，不含插圖與封面。首頁大改版後要重新量
const SHARE = [["palette-gray-10", 52.5], ["palette-plum-80", 25.7], ["palette-black", 11.3], ["palette-rose-50", 7.3], ["palette-white", 3.2]];
const shareBar = SHARE.map(([k, percent]) => `<i style="flex-grow:${percent};background:var(--${k})"></i>`).join("");
const shareList = SHARE.map(([k, percent]) => `<li>${swatch(k)}${NAME[k]}<b>${percent}%</b></li>`).join("");
$("share").innerHTML = `<div class="share-bar">${shareBar}</div><ul>${shareList}</ul>`;

const colourWord = (k, words) => `<b style="color:var(--${k})">${words}</b>`;
$("dd-colour").innerHTML = [
  ["玫瑰粉底上的字",
    fill("palette-rose-50", `<b>黑</b>` + colourWord("palette-white", "純白") + colourWord("palette-gray-10", "紙白")), "黑、純白、紙白",
    fill("palette-rose-50", colourWord("palette-gray-60", "鋼灰") + colourWord("palette-gray-40", "霧灰")), "鋼灰與霧灰，對比低於 2"],
  ["梅紫底上的字",
    fill("palette-plum-80", `<b style="color:var(--palette-white)" lang="en">Called</b>`), "整個單字使用同一顏色",
    fill("palette-plum-80", `<b style="color:var(--palette-white)" lang="en"><em>C</em>alled</b>`), "字首改用玫瑰粉，產生大小不一的錯覺"],
].map(pair).join("");

// ---------- 08 斜線的正確與錯誤 ----------
const page = inner => `<svg class="x-page" viewBox="0 0 120 68" aria-hidden="true">${inner}</svg>`;
$("dd-slash").innerHTML = [
  ["斜線的數量",
    page(`<path class="w-s" d="M72.2 0H120v68H45z"/><path class="w-m" d="M65.2 0h7L45 68h-7z"/><path class="w-k" d="M8 12h36v8H8zM8 24h24v8H8z"/>`), "一條，分隔兩個面",
    page(`<path class="w-s" d="M96 0h24v68H69z"/><path class="w-m" d="M35.2 0h7L15 68H8zM62.2 0h7L42 68h-7zM89 0h7L69 68h-7z"/>`), "多條，失去分隔作用"],
  ["切邊的方向",
    `<span class="x-cuts"><i></i><i></i><i></i></span>`, "方向與角度一致",
    `<span class="x-cuts is-bad"><i></i><i></i><i></i></span>`, "方向或角度不一致"],
].map(pair).join("");

// ---------- 11 首屏：縮圖 ----------
// 從實際頁面量出的位置，單位 10px，各畫面同一個比例。改了首屏構圖要重新量
// line：地平線 [左, 上, 寬]。zh、en、art、field、lock：柯青、Climus、主視覺、梅紫方塊、資訊塊的 [左, 上, 寬, 高]
// slash（只有寬版構圖）：斜線底端的右緣、寬、上緣、高、位移。role：職稱的大字 [左, 基線, 字]。jobs（窄版構圖）：職稱 [左, 基線, 斜線的左]
// rows：用線分列的入口；ent：方塊入口 [字, 箭頭, 左, 上, 寬, 高]
const FRAMES = [
  ["1440 × 810", "寬版構圖", { vw: 144, vh: 81, rail: 8.8, slash: [58.8, 5.2, 24.1, 56.9, 22.8], line: [37.2, 24.1, 106.8], zh: [14.8, 3.4, 20.7, 41.4], en: [37.2, .5, 58.5, 29.3],
    role: [[56.4, 32.3, "遊戲"], [53.5, 39.6, "程式"], [83.2, 32.3, "敘事"], [80.3, 39.6, "設計"]], art: [97.6, 1.3, 45.4, 96.9], lock: [65.4, 70.3, 31.2, 7.1],
    ent: [["遊戲", "down", 14.8, 48.4, 37.4, 9.1], ["小說", "down", 14.8, 58.4, 37.4, 9.1], ["開發技能", "right", 14.8, 68.3, 37.4, 9.1]] }],
  ["1024 × 690", "窄版構圖，平板橫向", { vw: 102.4, vh: 69, rail: 6.4, line: [27.9, 26.9, 40.6], zh: [10.2, 10.6, 16.3, 32.6], en: [27.9, 11.9, 37.2, 18.6],
    jobs: [27.9, 30.9, 38.4], art: [74.9, 11.6, 21.6, 46.1], field: [84.5, 19.3, 14, 38.4], lock: [29.1, 39.3, 16.7, 3.8],
    rows: [[27.9, 35.6, 19.3, 11.2], [49.1, 35.6, 19.3, 11.2, "小說"]], ent: [["聯絡", "down", 27.9, 48.1, 19.3, 9.6], ["開發技能", "right", 49.1, 48.1, 19.3, 9.6]] }],
  ["820 × 1180", "窄版構圖，平板直向", { vw: 82, vh: 118, rail: 6.4, line: [29, 39.8, 50], zh: [9.4, 21.7, 18.1, 36.3], en: [29, 21.1, 46.2, 23.2],
    jobs: [29, 43.4, 37.8], art: [51.9, 44.2, 21, 44.9], field: [58.2, 55.2, 20.8, 33.9], lock: [9.4, 62.1, 24.6, 5.6],
    rows: [[9.4, 59.9, 37.8, 9.8], [9.4, 69.7, 37.8, 8.1, "小說"]], ent: [["聯絡", "down", 9.4, 78.6, 37.8, 4.8], ["開發技能", "right", 9.4, 84.2, 37.8, 4.8]] }],
  ["390 × 780", "窄版構圖，手機", { vw: 39, vh: 78, bar: 5.8, line: [12.1, 27.4, 24.9], zh: [2, 18, 9.4, 18.7], en: [12.1, 18.1, 23, 11.5],
    jobs: [12.1, 30.9, 20.1], art: [21.2, 31.7, 14.4, 30.8], field: [26.5, 40.1, 10.5, 22.4], lock: [2, 40, 18.3, 4.2],
    rows: [[2, 38.7, 18.4, 6.7], [2, 45.3, 18.4, 6, "小說"]], ent: [["聯絡", "down", 2, 52.1, 18.4, 4.8], ["開發技能", "right", 2, 57.7, 18.4, 4.8]] }],
];
// 畫圖的零件。色塊與線條的 class（w-k、w-s…）見 design.css
const word = (t, x, y, size, cls = "", more = "") => `<text class="w-t ${cls}" x="${x}" y="${y}" font-size="${size}" ${more}>${t}</text>`;
const CENTERED = `text-anchor="middle"`;
const rect = (c, [x, y, w, h]) => `<rect class="w-${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const hline = ([x, y, w]) => `<path class="w-e" d="M${x} ${y}h${w}"/>`;
// 箭頭：右緣 x、中線 y、大小 a、顏色 c
const arrow = (dir, x, y, a, c) => {
  const wing = a * .4;
  const d = dir === "down"
    ? `M${x - a / 2} ${y - a / 2}v${a}m${-wing} ${-wing}l${wing} ${wing}l${wing} ${-wing}`
    : `M${x - a} ${y}h${a}m${-wing} ${-wing}l${wing} ${wing}l${-wing} ${wing}`;
  return `<path class="w-a" style="stroke:var(--${c})" stroke-width="${a * .14}" d="${d}"/>`;
};
// 導覽：有 rail 的畫左側導軌，其餘畫手機頁首
const drawNav = ({ vw, vh, rail, bar }) => {
  if (rail) {
    const items = ["遊戲", "小說", "關於", "聯絡", "開發"].map((t, i) => word(t, rail / 2, vh / 2 + (i - 2) * 5.2 + .5, 1.6, "", CENTERED));
    return rect("w", [0, 0, rail, vh]) + `<path class="w-e" d="M${rail} 0v${vh}"/>` + items.join("");
  }
  return word("柯青", 2, 3.5, 1.6) + word("Climus", 5.8, 3.5, 1.6, "is-en")
    + `<path class="w-m" d="M35 2.35h2M35 2.86h2M35 3.37h2"/>`
    + hline([0, bar, vw]);
};
// 資訊塊：em 是整塊寬度的 1/16.4，尺寸和 hero.css 的 .lock 相同。colour：字與色塊的顏色，on：色塊上的字
const drawLock = ([x, y, w], colour, on) => {
  const em = w / 16.4;
  const h = 2.114 * em;           // 第一行的高度，等於大寫字高
  const state = x + 11.1 * em;    // 「開發中」色塊的左下角
  return word("eraTCL", x, y + h, 3.02 * em, `is-lock is-${colour}`)
    + `<path class="w-${colour}" d="M${state + .77 * em} ${y}H${x + w}v${h}H${state}z"/>`
    + word("開發中", (state + x + w) / 2 + .25 * em, y + h * .5 + .4 * em, 1.1 * em, `is-${on}`, CENTERED)
    + word("#And this, they called making love.", x, y + h + 1.45 * em, em, `is-tag is-${colour}`, `textLength="${w}"`);
};

// 首屏的零件：兩種構圖各自的色面、職稱、入口
const drawSlash = ([x, w, top, h, dx], vw) => ({
  field: `<path class="w-s" d="M${x + dx} ${top}H${vw}V${top + h}H${x}z"/>`,
  slash: `<path class="w-m" d="M${x + dx - w} ${top}h${w}L${x} ${top + h}h${-w}z"/>`,
});
const drawJobs = ([x, y, slash], size) =>
  word("遊戲程式", x, y, size) + word("敘事設計", x, y + 2.8, size)
  + `<path class="w-m" d="M${slash + .6} ${y + 3.1}l2.2 -5.5h.6l-2.2 5.5z"/>`;
const drawRow = ([x, y, w, h, t]) => {
  const label = t ? word(t, x, y + h / 2 + .8, 2) + arrow("down", x + w - .4, y + h / 2, 1.8, "palette-gray-60") : "";
  return hline([x, y, w]) + label;
};
const drawEntry = ([t, dir, x, y, w, h], size, outlined) => {
  const box = outlined ? rect("o", [x + .1, y + .1, w - .2, h - .2]) : rect("k", [x, y, w, h]);
  return box + word(t, x + 1.6, y + h / 2 + size * .37, size, outlined ? "" : "is-w")
    + arrow(dir, x + w - 1.4, y + h / 2, size * .75, outlined ? "palette-black" : "palette-rose-50");
};
const drawFrame = f => {
  const wide = !!f.slash;
  const { field, slash } = wide ? drawSlash(f.slash, f.vw) : { field: rect("s", f.field), slash: "" };
  const [artX, artY, artW, artH] = f.art;
  const [zhX, zhY, , zhH] = f.zh;
  const ch = zhH / 2;   // 一個中文字的大小
  const role = wide
    ? f.role.map(([x, y, t], i) => word(t, x, y, 6.9, i > 1 ? "is-w" : "")).join("")
    : drawJobs(f.jobs, f.bar ? 1.8 : f.vh > 100 ? 2 : 2.4);
  // 後面的蓋住前面的
  return [
    field, hline(f.line), slash,
    `<image href="/assets/images/eraTCL-hero${wide ? "-plum" : ""}.webp" x="${artX}" y="${artY}" width="${artW}" height="${artH}"/>`,
    word("柯", zhX, zhY + ch * .88, ch), word("青", zhX, zhY + ch * 1.88, ch),
    word("Climus", f.en[0], f.line[1] - .1, f.en[3] / 1.088, "is-en is-name"),
    role,
    ...(f.rows || []).map(drawRow),
    wide ? drawLock(f.lock, "w", "k") : drawLock(f.lock, "k", "w"),
    ...f.ent.map((entry, i) => drawEntry(entry, wide ? 3.4 : f.bar ? 2 : 2.6, wide && i > 0)),   // 寬版只有第一塊是黑底
    drawNav(f),
  ].join("");
};
$("frames").innerHTML = FRAMES.map(([size, name, f]) => `<figure style="--w:${f.vw}">
  <svg viewBox="0 0 ${f.vw} ${f.vh}" role="img" aria-label="${name}的首屏構圖">${drawFrame(f)}</svg>
  <figcaption><b>${name}</b>${size}</figcaption></figure>`).join("");

// ---------- 10 手機選單展開的三格：收合、展開中、展開 ----------
const MENU_ICON = `<svg class="mn-btn" viewBox="0 0 20 12" aria-hidden="true"><path d="M0 .875h20M0 6h20M0 11.125h20"/></svg>`;
const CLOSE_ICON = `<svg class="mn-btn" viewBox="0 0 20 12" aria-hidden="true"><path d="M2.93 -1.07l14.14 14.14M2.93 13.07L17.07 -1.07"/></svg>`;
const menuStep = (state, button, inner = "") => `<div class="mn is-${state}">
  <div class="mn-top"><span class="mn-brand">柯青<span lang="en">Climus</span></span>${button}</div>${inner}</div>`;
const MENU_AXIS = `<div class="mn-axis"><span>遊戲</span><span class="is-now">小說</span><span>關於</span><span>聯絡</span><span>開發技能</span></div>`;
$("menu-steps").innerHTML = [
  [menuStep("closed", MENU_ICON), "收合", "頁首僅顯示名稱與按鈕"],
  [menuStep("short", CLOSE_ICON, `<i class="mn-short"></i>`), "展開中", "下緣線縮短至按鈕寬度，再展開並下移"],
  [menuStep("open", CLOSE_ICON, MENU_AXIS), "展開", "線條成為選單的軸線，玫瑰粉線段標示目前位置"],
].map(([html, name, note]) => `<figure>${html}<figcaption><b>${name}</b>${note}</figcaption></figure>`).join("");

// ---------- 11 資訊塊 ----------
$("lock").innerHTML = `<span class="lock-demo">
  <span class="ld-top"><b>eraTCL</b><i lang="zh-Hant">開發中</i></span>
  <span class="ld-tag">#And this, they called making love.</span></span>
  <span class="lock-w">寬 16.4em</span>`;

// ---------- 12 遊戲與小說：縮圖 ----------
// 位置同樣量自實際頁面（1440 × 810、390 × 780），單位 10px
let clips = 0;   // 每個裁切要有自己的 id
const clipped = (d, inner) => {
  clips += 1;
  return `<clipPath id="c${clips}"><path d="${d}"/></clipPath><g clip-path="url(#c${clips})">${inner}</g>`;
};
const photo = (src, [x, y, w, h], more = "") => `<image href="/assets/images/${src}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
const BRIGHTER = `style="filter:brightness(1.35) contrast(1.08)"`;   // 和 works.css 的遊戲封面相同
// 內文：一條線代表一行。lines 直接給每行的長度，textLines 畫 n 行長短不一的
const lines = ([x, y], lengths, c) => lengths.map((length, i) =>
  `<path d="M${x} ${y + i * 3.2}h${length}" stroke="var(--${c})" stroke-width=".7"/>`).join("");
const textLines = ([x, y, w], n, c) => lines([x, y], Array.from({ length: n }, (_, i) => w * [1, .92, .97, .55][i % 4]), c);
const plate = (t, w) => rect("k", [8.8, 0, w, 6.4]) + word(t, 14.8, 4.2, 2.8, "is-w");
const phonePlate = (t, w) => rect("k", [0, 0, w, 4.6]) + word(t, 2, 3.05, 2, "is-w");

// 名冊的格子：[封面, 倍率, 臉的 x, 臉的 y, 書名]，和 works.js 相同。最後一格是成人作品
const CELLS = [
  ["1-qunqing", 2.25, .39, .5, "群青封鎖"],
  ["2-meiyitian", 1.6, .38, .21, "喜歡上妳的每一天"],
  ["3-ds", 2.35, .51, .49, "D/s"],
  [null, 0, 0, 0, "18+"],
];
// 斜切的格子：left、right 是左右兩邊的位移，0 是直邊
const slanted = ([x, y, w, h], left, right) => `M${x + left} ${y}H${x + w}L${x + w - right} ${y + h}H${x}z`;
// 寬螢幕的格子左邊是圖（寬 picW）、右邊是書名；手機不給 picW，圖佔滿整格
const drawCells = (boxes, picW) => boxes.map((box, i) => {
  const [file, zoom, faceX, faceY, title] = CELLS[i];
  const [x, y, w, h] = box;
  const slant = h * .4, frameW = picW || w;
  const left = i === 0 ? 0 : slant, right = i === boxes.length - 1 ? 0 : slant;   // 頭尾兩格的外側切直
  const selected = i === 0;

  const imgW = frameW * zoom, imgH = imgW * 894 / 560;
  const pic = file
    ? photo(`novels/${file}-340`, [x + frameW / 2 - imgW * faceX, y + h / 2 - imgH * faceY, imgW, imgH])
    : rect("d", [x, y, frameW, h]) + word("18+", x + frameW / 2, y + h / 2 + .8, 2.2, "is-lock is-w", CENTERED);
  const base = `<path d="${slanted(box, left, right)}" fill="var(--${selected ? "palette-rose-50" : "palette-black"})"/>`;
  if (picW) {
    const label = file ? word(title, x + picW + 1, y + h / 2 + .7, 1.9, selected ? "" : "is-w") : "";
    return base + clipped(slanted([x, y, picW, h], left, slant), pic) + label;
  }
  const edge = selected ? .6 : .2;   // 圖的四周露出底色；選中的那格露得比較多。第一格貼齊畫面左緣
  const inner = i === 0 ? [x, y + edge, w - edge, h - 2 * edge] : [x + edge, y + edge, w - edge * 2, h - 2 * edge];
  return base + clipped(slanted(inner, left, right), pic);
}).join("");

const ERATCL = `style="letter-spacing:-.035em"`;
const gamesFull = [
  rect("s", [0, 0, 144, 81]),
  clipped("M8.8 0H93.3L53.4 81H8.8z", photo("games/1-eratcl-560", [3.4, -9.6, 95.6, 139.7], BRIGHTER)),
  `<path class="w-s" d="M89.3 0H144V81H56.9z"/><path class="w-m" d="M85.8 0h3.5L56.9 81h-3.5z"/>`,
  `<path d="M65.4 59.9H144" stroke="var(--palette-white)" stroke-width=".3"/>`,
  word("#And This,", 87.4, 10.9, 5.68, "is-lock is-w"),
  word("They Called", 85.3, 17.7, 5.68, "is-lock is-w"),
  word("Making Love.", 82.3, 24.5, 5.68, "is-lock is-w"),
  word("eraTCL", 79.8, 59.8, 16.75, "is-lock is-w", ERATCL),
  word("Emuera", 80.3, 67.2, 2.8, "is-w"),
  word("開發中", 98, 67.2, 2.8, "is-w"),
  word("尚未釋出", 113.1, 67.2, 2.8, "is-w"),
  word("2026", 131.1, 67.2, 2.8, "is-w"),
  textLines([80.3, 71.4, 40], 1, "palette-gray-40"),
  plate("遊戲", 21),
].join("");
const gamesPhone = [
  rect("s", [0, 5.8, 39, 72.2]),
  `<g transform="translate(0 5.8)">`,
  `<svg y="18.8" width="39" height="41.2" viewBox="0 18.8 39 41.2">`,
  photo("games/1-eratcl-340", [.4, 13.7, 61.7, 90.2], BRIGHTER),
  `<path class="w-s" d="M0 18.8H30.5L14 60H0z"/><path class="w-m" d="M28.9 18.8h1.6L14 60h-1.6z"/></svg>`,
  word("eraTCL", 1.6, 18.6, 10.2, "is-lock is-w", ERATCL),
  `<path d="M0 18.7H39" stroke="var(--palette-white)" stroke-width=".2"/>`,
  word("#And This,", 4.2, 23.1, 2.5, "is-lock is-w"),
  word("They Called", 3.3, 26.1, 2.5, "is-lock is-w"),
  word("Making Love.", 2, 29.1, 2.5, "is-lock is-w"),
  word("Emuera", 2, 65.5, 1.6, "is-w"),
  word("開發中", 12.8, 65.5, 1.6, "is-w"),
  word("尚未釋出", 22.1, 65.5, 1.6, "is-w"),
  word("2026", 33.1, 65.5, 1.6, "is-w"),
  textLines([2, 68.6, 30], 1, "palette-gray-40"),
  phonePlate("遊戲", 14.5),
  `</g>`,
].join("");
const novelsFull = [
  `<path class="w-s" d="M100.2 0H144V70.3H72.1z"/><path class="w-m" d="M96.7 0h3.5L72.1 70.3h-3.5z"/>`,
  photo("novels/1-qunqing-560", [99.9, 0, 44.1, 70.3]),
  word("群青", 14.8, 15.2, 7.17), word("封鎖", 14.8, 23.1, 7.17), word("戀愛、旅行", 14.8, 30.2, 2.8),
  textLines([14.8, 35, 58], 6, "palette-gray-60"),
  rect("k", [134, 70.6, 10, 11.2]),   // 名冊最右邊留給箭頭方塊的位置
  drawCells([[8.8, 70.6, 34.2, 11.2], [38.8, 70.6, 36.4, 11.2], [71, 70.6, 36.4, 11.2], [103.2, 70.6, 34.5, 11.2]], 15.9),
  word("這樣的行為就叫做愛", 120.1, 77, 1.6, "is-w"),
  plate("小說", 21.6),
].join("");
const novelsPhone = [
  `<g transform="translate(0 5.8)">`,
  `<path class="w-s" d="M30.4 0H39V25.7H20.1z"/><path class="w-m" d="M28.8 0h1.6L20.1 25.7h-1.6z"/>`,
  photo("novels/1-qunqing-340", [22.9, 0, 16.1, 25.7]),
  word("群青", 2, 10.5, 3.9), word("封鎖", 2, 15, 3.9), word("戀愛、旅行", 2, 18.1, 1.4),
  lines([2, 29.4], [34.9, 4, 34.9, 28.2, 34.9, 4, 6, 24], "palette-gray-60"),
  drawCells([[0, 63.4, 11.5, 8.8], [8, 63.4, 13.3, 8.8], [17.7, 63.4, 13.3, 8.8], [27.5, 63.4, 11.5, 8.8]]),
  phonePlate("小說", 15.2),
  `</g>`,
].join("");
const FULL = { vw: 144, vh: 81, rail: 8.8 }, PHONE = { vw: 39, vh: 78, bar: 5.8 };
$("works").innerHTML = [
  ["遊戲", "全螢幕", FULL, gamesFull],
  ["遊戲", "手機", PHONE, gamesPhone],
  ["小說", "全螢幕", FULL, novelsFull],
  ["小說", "手機", PHONE, novelsPhone],
].map(([name, size, view, art]) => `<figure style="--w:${view.vw}">
  <svg viewBox="0 0 ${view.vw} ${view.vh}" role="img" aria-label="${name}區在${size}的版面">${art}${drawNav(view)}</svg>
  <figcaption><b>${name}</b>${size}</figcaption></figure>`).join("");

// ---------- 12 名冊的欄數 ----------
const ROSTER_HEADS = ["2～4 部", "5～10 部", "11 部以上"];
const ROSTERS = [
  ["手機", "依數量平分", "5 欄", "6 欄", "僅圖片。格高依序為 88／64／60px"],
  ["720～899px", "2 欄", "3 欄", "3 欄", "圖和名稱"],
  ["900～1279px", "2 欄；視窗高 760px 以下為單列", "4 欄", "4 欄", "圖和名稱"],
  ["1280px 以上", "依數量平分", "6 欄", "6 欄", "圖和名稱"],
];
$("rosters").innerHTML = table(["視窗寬度", ...ROSTER_HEADS, "顯示內容"], ROSTERS.map(([width, few, mid, many, shows]) => `<tr>
  <th>${width}</th>${[few, mid, many].map((t, i) => `<td class="w1" data-label="${ROSTER_HEADS[i]}">${t}</td>`).join("")}
  <td class="nt">${shows}</td></tr>`));

// ---------- 09 斷點 ----------
const BREAKS = [
  ["寬 719px 以下", "手機級距。導軌改為頂端頁首，名冊僅顯示圖片"],
  ["寬 720～1279px", "分頁視窗級距。遊戲封面在上、內文在下，狀態欄為兩欄"],
  ["寬 1280px 以上", "全螢幕級距。遊戲封面與內文左右並排，狀態欄為四欄"],
  ["寬 1279px 以下", "小說封面移至主斜線前方。書名與封面在上，內文在下，使用整行寬度"],
  ["寬 600～1279px，且寬度不小於高度", "小說的書名與內文排在封面左側"],
  ["寬 1280px 以上，且寬高比 29:20 以上", "首屏使用寬版構圖。其餘均使用窄版構圖"],
  ["寬版構圖，且寬高比 17:10 以下；或寬 1799px 以下，且寬高比 15:8 以下", "首屏的三個入口由並排改為上下排列"],
  ["寬 1600px 以上、高 640px 以上，且寬高比 47:20 以上", "首屏名稱放大至接近視窗高度，入口移至職稱下方"],
  ["窄版構圖，內容區寬 861px 以上", "首屏入口移至名稱下方，排成兩欄。內容區寬 1101px 以上時為四欄"],
  ["寬 720～1279px，且寬高比 5:6 以下", "首頁欄名、關於與聯絡的內文，字級依視窗高度放大"],
  ["寬 1280px 以上，且高 890px 以下", "小說書名改為 44～64px，內文改為 16px"],
  ["寬 720～1279px，且高 920px 以下，或寬度不小於高度", "小說書名改為兩行，內文行高改為 1.6"],
  ["寬 800～999px，且高 880px 以下；或寬 1000～1279px，且高 940px 以下", "聯絡區改為左右兩欄，信箱在左，標誌在右"],
  ["寬 1000px 以下", "開發技能頁的技能表改為直向清單"],
  ["寬 860px 以下", "次頁的區段標題移至內容上方"],
];
$("breaks").innerHTML = table(["條件", "版面變化"], BREAKS.map(row));

// 尺寸變數：和字級一樣，從 tokens.css 的三段 :root 讀出
const SPACE = [
  ["page-padding-inline", "內距", "內容區邊緣至版心的距離"],
  ["page-column-gap", "欄距", "12 欄網格的欄間距"],
  ["nav-width", "導軌", "寬度"],
  ["nav-height", "頁首", "高度"],
  ["back-to-top-width", "回到頁首按鈕", "邊長"],
];
$("space").innerHTML = table(["變數", "名稱", ...SIZES, "說明"], SPACE.map(([v, name, uses]) => `<tr>
  <th><code>--${v}</code></th><td class="w1">${name}</td>
  ${SIZES.map((label, size) => `<td class="num" data-label="${label}"><b>${toPx(valueAt(`--${v}`, size))}</b></td>`).join("")}
  <td class="nt">${uses}</td></tr>`));

// 12 欄網格：照實際的欄位擺成縮圖
// [標題, 條件, 區塊：[名稱, 起始欄, 結束欄, 起始列, 結束列, 樣式], 補充]
const GRIDS = [
  ["狀態欄：全螢幕", "1280px 以上", [
    ["自我介紹", 1, 3, 1, 2], ["稱號", 4, 7, 1, 2], ["裝備", 8, 10, 1, 2], ["技能", 11, 12, 1, 1], ["掉落物", 11, 12, 2, 2],
  ]],
  ["狀態欄：分頁視窗", "720～1279px", [
    ["自我介紹", 1, 6, 1, 1], ["稱號", 7, 12, 1, 1], ["裝備", 1, 6, 2, 3], ["技能", 7, 12, 2, 2], ["掉落物", 7, 12, 3, 3],
  ]],
  ["開發技能頁", "1001px 以上", [
    ["區段標題", 1, 3, 1, 3, "is-head"], ["區段內容", 4, 12, 1, 1],
    ["類別", 4, 5, 2, 3, "is-sub"], ["技術", 6, 9, 2, 3, "is-sub"], ["程度", 10, 12, 2, 3, "is-sub"],
  ], "技能表位於「區段內容」的範圍，分為三欄"],
];
const COLUMNS = Array.from({ length: 12 }, (_, i) => i + 1);
const gridNumbers = COLUMNS.map(n => `<i>${n}</i>`).join("");
const gridStripes = COLUMNS.map(n => `<i style="grid-column:${n}"></i>`).join("");
const gridBlock = ([name, from, to, top, bottom, cls = ""]) =>
  `<span class="${cls}" style="grid-area:${top}/${from}/${bottom + 1}/${to + 1}"><b>${name}</b><small>${to - from + 1} 欄</small></span>`;
const gridFigure = ([title, when, blocks, note]) => {
  const rows = Math.max(...blocks.map(([, , , , bottom]) => bottom));
  return `<figure><figcaption><b>${title}</b>${when}</figcaption>
  <div class="gd">
    <div class="gd-row gd-num" aria-hidden="true">${gridNumbers}</div>
    <div class="gd-row gd-map" style="--rows:${rows}">${gridStripes}${blocks.map(gridBlock).join("")}</div>
  </div>
  ${note ? `<p>${note}</p>` : ""}</figure>`;
};
const phoneStack = ["自我介紹", "稱號", "裝備", "技能", "掉落物"].map(t => `<span><b>${t}</b></span>`).join("");
$("grids").innerHTML = GRIDS.map(gridFigure).join("")
  + `<figure><figcaption><b>手機</b>719px 以下</figcaption><div class="gd is-phone">${phoneStack}</div><p>不使用網格，單欄由上至下排列</p></figure>`;

// ---------- 16 動態 ----------
// 時間和 hero.css 的入場動畫一致（寬版構圖，已乘上 1.3 倍），那邊改了這裡要跟著改
// [名稱, 延遲, 長度, 方式, 顏色, 看得到動作的起訖比例（省略時為 VISIBLE）]
const MOTION = [
  ["柯青", 0, .65, "由上往下", "palette-plum-80"],
  ["地平線", .13, .65, "由左往右", "palette-plum-80"],
  ["主斜線", .2, .78, "由上往下", "palette-rose-50"],
  ["Climus", .52, .65, "由地平線往上", "palette-plum-80"],
  ["梅紫色面", .81, .91, "由主斜線往右", "palette-plum-80"],
  ["職稱", .91, .65, "由主斜線往兩側", "palette-plum-80"],
  ["主視覺", 1.1, 1.17, "由上往下", "palette-plum-80"],
  ["入口", 1.23, .73, "由左往右，依序", "palette-plum-80"],
  ["eraTCL", 1.62, .59, "由左往右", "palette-plum-80"],
  ["開發中", 2.34, 1.17, "玫瑰粉底短暫顯示", "palette-rose-50", [0, 1]],
];
// [操作, 時間, 動作]
const FEEDBACK = [
  ["按鈕、連結的 hover", "0～0.2 秒", "改變顏色"],
  ["按下電波按鈕", "0 秒", "下移 3px，放開後復位"],
  ["選取稱號", "0.2 秒", "說明文字由左往右顯示"],
  ["目前位置標示", "導軌 0.2 秒，手機 0.25 秒", "導軌：由左緣展開。手機：沿軸線水平移動"],
  ["回到頁首按鈕", "0.35 秒", "由視窗下緣移入、移出"],
  ["開發技能色帶", "0.35 秒", "黑色區塊向左擴大，箭頭向右位移"],
  ["手機選單", "展開 0.42 秒，收合 0.34 秒", "過程見 10，收合時反向播放"],
];
$("feedback").innerHTML = table(["操作", "時間", "動作"], FEEDBACK.map(row));

const END = 3.6;                // 時間軸的長度（秒）
const VISIBLE = [.21, .76];     // 緩動的頭尾幾乎看不出移動，長條只畫看得到動作的這一段
const toPercent = seconds => `${seconds / END * 100}%`;
const motionRow = ([name, delay, length, how, colour, [from, to] = VISIBLE]) =>
  `<div><b>${name}</b><span class="tl-bar"><i style="left:${toPercent(delay + length * from)};width:${toPercent(length * (to - from))};background:var(--${colour})"></i></span><span>${how}</span></div>`;
const ticks = [0, 1, 2, 3].map(t => `<em style="left:${toPercent(t)}">${t}</em>`).join("");
$("timeline").innerHTML = MOTION.map(motionRow).join("")
  + `<div class="tl-axis" aria-hidden="true"><b></b><span class="tl-bar">${ticks}</span><span></span></div>`;

// ---------- 14 圖片與圖示 ----------
// [圖片, 檔案寬度, 處理]
const IMAGES = [
  ["首屏主視覺", "543", "使用無臉版本。寬版構圖用梅紫底版，窄版構圖用淺底版"],
  ["封面", "340、560、832～840", "提供三種寬度，由瀏覽器依顯示尺寸選擇"],
  ["名冊縮圖", "560，與封面共用", "以臉部為中心放大裁切。倍率與位置記錄於 <code>works.js</code>"],
  ["頭像", "440", "貼齊關於區右上角"],
];
$("images").innerHTML = table(["圖片", "寬度 px", "處理"], IMAGES.map(row));
$("icons").innerHTML = [
  [DOWN, "向下", "前往本頁區段"],
  [RIGHT, "向右", "前往其他頁面"],
  [UP, "向上", "回到頁首"],
  [LEFT, "向左", "回首頁"],
].map(([svg, name, meaning]) => `<li>${svg}<b>${name}</b>${meaning}</li>`).join("");

// ---------- 17 彩蛋 ----------
// [名稱, 怎麼觸發, 會發生什麼]
const EGGS = [
  ["電波", "每次按下", "由天線發射一道電波，波形與尺寸隨機。連續按下時改為等速的同心電波，張角依序起伏，粗細與顏色按固定節奏排列，互不交叉"],
  ["波形", "每次隨機一種：圓弧 70%、煙圈 22%、電碼 8%", "圓弧：顏色與粗細隨機，深色只使用細線。電碼：四列摩斯電碼，由外到內為 L、O、V、E；連續按下時改為每次一個字母。煙圈：灰色，速度較慢"],
  ["蓄力", "按住 0.25 秒以上，1.1 秒蓄滿", "天線下沉，電波向內收攏；放開後發射，距離與粗細隨蓄力增加"],
  ["大招", "每 10 次", "電波向內收攏後發射，圓環旋轉一圈。光束 85%、大型電碼 15%；連續按下時固定為光束"],
  ["宇宙的回話", "第 50、100、200、300、400、450 次", "電波返回標誌，回話文字取代座右銘"],
  ["充能", "第 100、200、300、400 次", "衝擊波掃過畫面，天線增加一道訊號弧，最多四道"],
  ["宇宙的回答", "第 500 次", "聯絡區底色變為梅紫，重新整理後恢復"],
  ["鴿子", "連點頭像 3 次", "鴿子由畫面下緣走過"],
  ["隱藏入口", "連點首屏人物 5 次，再連點「柯青」5 次", "顯示標誌與設計規範的連結。重複操作後隱藏"],
];
$("eggs").innerHTML = table(["名稱", "觸發", "效果"], EGGS.map(row));
