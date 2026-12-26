// 設計規範頁：由資料產生色票、對比、元件狀態、字級、標題、字體、斷點，以及輔助圖
// 色碼、字級、行高都從 src/css/style.css 的 :root 即時讀出，這裡只寫名稱與用途

const $ = id => document.getElementById(id);
const raw = v => getComputedStyle(document.documentElement).getPropertyValue(`--${v}`).trim();
const table = (heads, rows) => `<thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody>`;

// ---------- 01 色票 ----------
// [變數, 名稱, 工作, 用在哪]
const CORE = [
  ["paper", "紙白", "底色", "全站底色"],
  ["ink", "黑", "文字與操作塊", "所有主要文字；欄名牌、名冊、箭頭方塊、按鈕、頁尾"],
  ["signal", "梅紫", "作品與氣氛的色塊", "斜線右側的色面、遊戲區、狀態欄、宇宙的回答；404 大字"],
  ["marker", "玫瑰粉", "斜線、記號與互動", "主斜線、選中的格子、目前位置、hover、焦點框；標誌的天線"],
  ["steel", "鋼灰", "淺底上的次要文字", "欄名、說明；標誌的圓環與平台"],
  ["rule", "細線灰", "分隔與裝飾", "分列線、構成圓、選單 hover；低可視度標誌"],
];
const AUX = [
  ["mist", "霧灰", "深底上的次要文字", "狀態欄的欄名、名冊的類型、頁尾"],
  ["white", "純白", "深底上的主要文字、白板", "遊戲區與狀態欄的文字；導軌、卡片、表格"],
];
// [變數, 名稱, 用途, 範圍]
const SPECIAL = [
  ["dim-signal", "暗梅紫", "還沒選中的塊", "稱號字磚、名冊的 hover 與 18+ 格"],
  ["pigeon", "鴿灰", "鴿子彩蛋的身體", "首頁"],
  ["code-bg", "淡紫灰", "程式碼的底色", "/design/ 與 /logo/"],
];
const NAME = Object.fromEntries([...CORE, ...AUX].map(([k, n]) => [k, n]));

const card = ([k, n, job, uses]) => `
  <figure class="tk"><i style="background:var(--${k})"></i>
    <figcaption><strong>${n}</strong><code>--${k}</code><span class="hex">${raw(k).toUpperCase()}</span><b>${job}</b><p>${uses}</p></figcaption></figure>`;
$("core").innerHTML = CORE.map(card).join("");
$("aux").innerHTML = AUX.map(card).join("");
$("special").innerHTML = table(["名稱", "色碼", "用途", "範圍"], SPECIAL.map(([k, n, use, where]) => `<tr>
  <th><i class="chip" style="background:var(--${k})"></i>${n}<code>--${k}</code></th><td class="w1">${raw(k).toUpperCase()}</td>
  <td class="w1">${use}</td><td>${where}</td></tr>`));

// ---------- 03 對比 ----------
const lum = h => {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const BG = ["paper", "white", "ink", "signal", "marker"];
const FG = ["ink", "paper", "white", "signal", "marker", "steel", "rule", "mist"];
const OK = new Set(["ink/paper", "signal/paper", "marker/paper", "steel/paper", "rule/paper",
  "ink/white", "marker/white", "steel/white", "rule/white",
  "paper/ink", "white/ink", "marker/ink", "mist/ink", "white/signal", "marker/signal", "mist/signal", "ink/marker"]);
$("matrix").innerHTML = table(["文字 ＼ 底色", ...BG.map(b => `<i class="chip" style="background:var(--${b})"></i>${NAME[b]}`)],
  FG.map(f => `<tr><th><i class="chip" style="background:var(--${f})"></i>${NAME[f]}</th>${BG.map(b => {
    if (f === b) return `<td class="same">·</td>`;
    const r = ratio(raw(f), raw(b)), cls = r >= 3.5 ? "pass" : r >= 3 ? "large" : "fail";
    return `<td class="${cls}${OK.has(f + "/" + b) ? " used" : ""}${b === "ink" ? " on-black" : ""}" style="background:var(--${b});color:var(--${f})"><b>Aa</b><span>${r.toFixed(2)}</span></td>`;
  }).join("")}</tr>`));

// ---------- 04 元件狀態 ----------
// [元件, 平常的樣本, 平常的說明, 操作時的樣本, 操作時的說明]
const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M5 13l7 7 7-7"/></svg>`;
const STATES = [
  ["文字連結", `<span style="color:var(--ink);text-decoration:underline;text-underline-offset:.25em">文字連結</span>`, "底線 1px", `<span class="s-link">文字連結</span>`, "玫瑰粉，底線 2px"],
  ["導軌、手機頁首", `<span class="st-nav">小說</span>`, "", `<span class="st-nav is-hover">小說</span><span class="st-nav is-now">小說</span>`, "hover 墊細線灰；目前位置加玫瑰粉記號，手機的記號在下緣"],
  ["入口清單", `<span class="st-tile">${arrow}</span>`, "黑色方塊；第一項固定玫瑰粉", `<span class="st-tile is-on">${arrow}</span>`, "玫瑰粉底、黑色圖示"],
  ["名冊", `<span class="st-cell">群青封鎖</span>`, "黑底，圖壓暗", `<span class="st-cell is-hover">群青封鎖</span><span class="st-cell is-on">群青封鎖</span>`, "hover 暗梅紫；選中玫瑰粉底黑字，圖恢復原色"],
  ["稱號", `<span class="st-chip">遊戲阿宅</span>`, "暗梅紫", `<span class="st-chip is-hover">遊戲阿宅</span><span class="st-chip is-on">遊戲阿宅</span>`, "hover 純白；選中玫瑰粉底黑字"],
  ["複製信箱", `<span class="st-btn">複製信箱</span>`, "黑底", `<span class="st-btn is-on">已複製</span>`, "玫瑰粉底黑字，文字換成結果，兩秒後恢復"],
  ["箭頭方塊", `<span class="st-tile is-big">${arrow}</span>`, "黑底", `<span class="st-tile is-big is-on">${arrow}</span>`, "玫瑰粉底、黑色圖示"],
  ["電波按鈕", `<span class="st-deck">發射電波</span>`, "標誌的平台", `<span class="st-deck is-hover">發射電波</span>`, "字變玫瑰粉；按下時往下 3px"],
  ["開發技能色帶", `<span class="st-band"></span>`, "右側黑色斜切塊", `<span class="st-band is-hover"></span>`, "黑色塊往左擴大"],
  ["跳轉卡", `<span class="st-jump">遊戲開發<small>引擎與腳本</small></span>`, "說明鋼灰", `<span class="st-jump is-hover">遊戲開發<small>引擎與腳本</small></span>`, "黑底，說明霧灰"],
  ["鍵盤焦點", `<span style="color:var(--ink);font-size:var(--fs-small);padding:.25rem .6rem">任何可操作的元件</span>`, "", `<span class="s-focus">任何可操作的元件</span>`, "粉框 3px，間距 3px。名冊與稱號改成純白底"],
];
const cell = (label, s, note) => `<td class="nt" data-label="${label}"><div class="st">${s}</div>${note ? `<span class="st-note">${note}</span>` : ""}</td>`;
$("states").innerHTML = table(["元件", "平常", "hover／選中"], STATES.map(([el, a, an, b, bn]) =>
  `<tr><th>${el}</th>${cell("平常", a, an)}${cell("hover／選中", b, bn)}</tr>`));

// ---------- 05 字級與行高 ----------
// 三種畫面的值直接從 style.css 的三段 :root 讀出，改了那邊，這裡就跟著變
const ROOTS = [{}, {}, {}];
[...document.styleSheets].filter(s => (s.href || "").includes("/css/style.css")).forEach(s => {
  const take = (rule, n) => { if (rule.selectorText === ":root") for (const p of rule.style) if (p.startsWith("--")) ROOTS[n][p] ??= rule.style.getPropertyValue(p).trim(); };
  [...s.cssRules].forEach(r => {
    if (r.selectorText) return take(r, 0);
    const n = ["(min-width: 720px)", "(min-width: 1280px)"].indexOf(r.media?.mediaText);
    if (n >= 0) [...r.cssRules].forEach(q => take(q, n + 1));
  });
});
const at = (name, n) => { while (n > 0 && !(name in ROOTS[n])) n -= 1; return ROOTS[n][name] || ""; };
const px = v => {
  const [lo, hi] = v.startsWith("clamp") ? [v.match(/\(([\d.]+)rem/), v.match(/([\d.]+)rem\)/)] : [v.match(/([\d.]+)rem/)];
  return [lo, hi].filter(Boolean).map(m => +(m[1] * 16).toFixed(1)).join("～");
};
// [變數, 名稱, 行高變數, 用在哪]
const SCALE = [
  ["fs-label", "標籤", "lh-label", "欄名、欄名牌的英文、圖說、導軌的選單"],
  ["fs-small", "小字", "lh-small", "說明、技能備註、手機的作品類型"],
  ["fs-body", "內文", "lh-body", "段落、小說節錄、技能名稱"],
  ["fs-lead", "強調", "lh-lead", "次頁導言、連結、技能類別"],
  ["fs-sub", "區段", "lh-sub", "欄名牌、欄位的值、作品類型、404 標題"],
  ["fs-title", "大標題", "", "次頁的區段標題、開發技能色帶、年份"],
];
$("scale").innerHTML = table(["變數", "名稱", "手機", "分頁視窗", "全螢幕", "用在哪", "樣本"], SCALE.map(([v, name, lh, uses]) => `<tr>
  <th><code>--${v}</code></th><td class="w1">${name}</td>
  ${["手機", "分頁視窗", "全螢幕"].map((l, n) => `<td class="num" data-label="${l}"><b>${px(at(`--${v}`, n))}</b>${lh ? `<span>／${px(at(`--${lh}`, n))}</span>` : ""}</td>`).join("")}
  <td class="nt">${uses}</td>
  <td class="sample"><span style="font-size:var(--${v})">永<span class="latin"> Aa</span></span></td></tr>`));

const LEAD = [["lh-label", "fs-label", "標籤"], ["lh-small", "fs-small", "小字"], ["lh-body", "fs-body", "內文"], ["lh-lead", "fs-lead", "強調"]];
$("lead").innerHTML = LEAD.map(([lh, fs, n]) => `
  <div><p class="lead-name">${n}<span>${parseFloat(raw(lh)) * 16}px＝${parseFloat(raw(lh)) * 4} 格</span></p>
    <p class="lead-text" style="--lh:var(--${lh});font-size:var(--${fs})">海的霧藍和天空微澀的青，會模糊得看不見界線。像是水彩的顏色融合在一起。</p></div>`).join("");

// ---------- 06 標題 ----------
// [名稱, 英文, 大小, 行高, 字距, 用在哪, 樣本, 樣本樣式]
const EN = "font-family:var(--en);font-weight:800";
const ROLES = [
  ["展示字", "Display", "由版心寬度反推，一行撐滿", "中文 1，英文與數字 .74", "-.05～-.02em", "首頁名字、遊戲名、等級、次頁大標、404", "eraTCL", `${EN};font-size:clamp(4rem, 11vw, 9rem);line-height:.74;letter-spacing:-.035em`],
  ["作品名", "Title", "全螢幕 60～120，分頁視窗 40～76，手機 22～26", "1.1～1.22", "-.02～0em", "小說的書名", "群青封鎖", "font-size:clamp(2.5rem, 5.3vw, 5rem);line-height:1.1;letter-spacing:-.02em"],
  ["標語", "Tagline", "全螢幕 44～104，分頁視窗 40～84，手機 19～40", "1.2", "-.02em", "遊戲區的標語", "Making Love.", `${EN};font-size:clamp(2.1rem, 4.2vw, 4.5rem);line-height:1.2;letter-spacing:-.02em`],
  ["數據字", "Figure", "依欄寬計算，72～220", ".74～.9", "-.03em", "裝備的數值、年份、連擊數、信箱", "+5", `${EN};font-variation-settings:'wdth' 62;font-size:clamp(5rem, 9vw, 8rem);line-height:.86;letter-spacing:-.03em`],
];
$("roles").innerHTML = ROLES.map(([name, en, size, lh, ls, uses, sample, css]) => `
  <div class="role-row">
    <div class="role-meta"><strong>${name}<span lang="en">${en}</span></strong>
      <dl><dt>用在哪</dt><dd>${uses}</dd><dt>大小</dt><dd>${size}</dd><dt>行高</dt><dd>${lh}</dd><dt>字距</dt><dd>${ls}</dd></dl></div>
    <p class="role-sample" style="${css}">${sample}</p>
  </div>`).join("");

// ---------- 07 字體與字重 ----------
// [字體, 用在哪, 字重與寬度, 樣本, 樣本樣式]
const FACES = [
  ["Noto Sans TC", "所有中文", "標題、值 900；選單、按鈕 700；欄名 500；內文 400", "遊戲程式", "font-weight:900"],
  ["Archivo", "英文與數字", "作品名、標語、等級 800，寬度 100；Climus、信箱、數值 800，寬度 62；標籤 600", "eraTCL 2026", "font-family:var(--en);font-weight:800"],
];
$("faces").innerHTML = table(["字體", "用在哪", "字重與寬度", "樣本"], FACES.map(([n, use, w, s, css]) =>
  `<tr><th>${n}</th><td class="nt">${use}</td><td class="nt">${w}</td><td class="face"><span style="${css}">${s}</span></td></tr>`));

// ---------- 08 段落寬度的尺標：36 格，一格一個字 ----------
document.querySelector(".md-ruler").innerHTML = Array.from({ length: 36 }, (_, i) => `<i>${(i + 1) % 6 === 0 ? i + 1 : ""}</i>`).join("");

// ---------- 09 線條 ----------
// [樣式, 名稱, 規格, 用在哪]
const LINES = [
  ["slash", "主斜線", "寬 28～76px 玫瑰粉", "首屏、遊戲、小說各一條，隨畫面寬度變粗"],
  ["ground", "地平線", "<code>2px</code> 黑或純白", "巨字站的線：首頁名字、遊戲名、等級"],
  ["struct", "結構線", "<code>2px</code> 黑", "導軌、入口清單；次頁的區段、表格與框"],
  ["gap", "格線", "<code>3px</code> 露出底色", "名冊的格與格之間"],
  ["under", "底線", "<code>6～10px</code> 玫瑰粉", "信箱、手機選單的目前位置、次頁區段的起點"],
  ["row", "分列線", "<code>1px</code> 細線灰", "技能表同一組裡的列"],
];
$("lines").innerHTML = table(["樣本", "名稱", "規格", "用在哪"], LINES.map(([c, n, spec, use]) =>
  `<tr><td class="ln-cell"><i class="ln ln-${c}"></i></td><th>${n}</th><td class="w1">${spec}</td><td class="nt">${use}</td></tr>`));

// 斜率示意：高 5 格、寬 2 格
$("slope").innerHTML = `<svg viewBox="0 0 640 270" role="img" aria-label="斜線每升高 5 格，往右移 2 格">
  <g class="sl-grid">${Array.from({ length: 6 }, (_, i) => `<path d="M60 ${10 + i * 50}h100"/>`).join("")}${Array.from({ length: 3 }, (_, i) => `<path d="M${60 + i * 50} 10v250"/>`).join("")}</g>
  <path class="w-m" d="M36 260 136 10h24L60 260z"/>
  <text x="172" y="140">高 5</text><text x="82" y="8" text-anchor="middle"></text>
  <path class="w-s" d="M330 260 430 10h200v250z"/><path class="w-m" d="M306 260 406 10h24L330 260z"/>
  <text x="262" y="68" class="is-big">遊戲</text><text x="240" y="122" class="is-big">程式</text>
  <text x="432" y="68" class="is-big is-white">敘事</text><text x="410" y="122" class="is-big is-white">設計</text>
  <text x="110" y="268" dy="0" text-anchor="middle"></text></svg>
  <p class="dg-note">左：一格一格數，高 5 格、往右 2 格。右：兩行大字跟著斜線退階。</p>`;

// =========================================================
// 輔助圖：用網站的變數即時畫出
// =========================================================

// 正確／避免對照。[標題, 正確的圖, 正確說明, 避免的圖, 避免說明]
const pair = ([title, good, goodText, bad, badText]) => `
  <div class="dd"><p class="dd-title">${title}</p>
    <figure><div class="dd-stage">${good}</div><figcaption><b class="pass">正確</b>${goodText}</figcaption></figure>
    <figure><div class="dd-stage">${bad}</div><figcaption><b class="fail">避免</b>${badText}</figcaption></figure>
  </div>`;
const dots = c => `<span class="x-dots" style="--c:var(--${c})"><i class="on"></i><i class="on"></i><i></i></span>`;
const plum = s => `<span class="x-plum">${s}</span>`;

// ---------- 02 用色比例 ----------
// 首頁 1440×900、整頁截圖的像素比例，不含插圖與封面。首頁大改版後要重新量
const SHARE = [["paper", 53.8], ["signal", 24.6], ["ink", 11.2], ["marker", 6.7], ["white", 3.1]];
$("share").innerHTML = `<div class="share-bar">${SHARE.map(([k, v]) => `<i style="flex-grow:${v};background:var(--${k})"></i>`).join("")}</div>
  <ul>${SHARE.map(([k, v]) => `<li><i class="chip" style="background:var(--${k})"></i>${NAME[k]}<b>${v}%</b></li>`).join("")}</ul>`;

$("dd-colour").innerHTML = [
  ["梅紫底上的字", plum(`<b>Called</b>`), "整個字都是白色，每個字母看起來一樣大", plum(`<b><em>C</em>alled</b>`), "字首換成玫瑰粉，看起來變小、變形"],
  ["程度量表的空格", dots("steel"), "鋼灰外框，數得出三格", dots("rule"), "細線灰，第三格幾乎消失"],
  ["白板", `<span class="x-card is-framed">白板</span>`, "黑框把它和底色分開", `<span class="x-card">白板</span>`, "沒有框，邊界看不清楚"],
].map(pair).join("");

// ---------- 09 斜線的正確與避免 ----------
const page = inner => `<svg class="x-page" viewBox="0 0 120 68" aria-hidden="true">${inner}</svg>`;
$("dd-slash").innerHTML = [
  ["斜線的數量", page(`<path class="w-s" d="M72.2 0H120v68H45z"/><path class="w-m" d="M65.2 0h7L45 68h-7z"/><path class="w-k" d="M8 12h36v8H8zM8 24h24v8H8z"/>`), "一條，分開兩個面",
    page(`<path class="w-s" d="M96 0h24v68H69z"/><path class="w-m" d="M35.2 0h7L15 68H8zM62.2 0h7L42 68h-7zM89 0h7L69 68h-7z"/>`), "好幾條，變成背景花紋"],
  ["切邊的方向", `<span class="x-cuts"><i></i><i></i><i></i></span>`, "都往右上", `<span class="x-cuts is-bad"><i></i><i></i><i></i></span>`, "角度和方向不一"],
].map(pair).join("");

// ---------- 10 首屏：線框 ----------
// 從實際頁面量出的位置，單位 10px，五個畫面同一個比例。改了首屏構圖要重新量
// x、bw、ly、fh、dx：斜線底端的右緣、寬、上緣、高、位移；x0、y0：內容區的左上角
const FRAMES = [
  ["1440 × 810", "全螢幕", { vw: 144, vh: 81, x0: 8.8, y0: 0, x: 57, bw: 5.2, ly: 28.1, fh: 52.9, dx: 21.2, zh: [14.8, 5.3, 22.8, 45.7], en: [39.5, 7.2, 64.5, 20.9], ra: [59.8, 30.2, 15.1, 14], rb: [88.8, 30.2, 15.1, 14], art: [109.5, 6, 34.5, 75], lock: [73, 68.4, 30.2, 6.9], ent: [[14.8, 54.1, 37.4], [14.8, 61.3, 37.4], [14.8, 68.5, 37.4]], fly: [61.3, 74.6, 6.4, 6.4] }],
  ["1024 × 690", "平板橫放", { vw: 102.4, vh: 69, x0: 6.4, y0: 0, x: 37.1, bw: 4, ly: 20.2, fh: 48.8, dx: 19.5, zh: [10.4, 3.5, 16.7, 33.4], en: [28.4, 4.9, 47.2, 15.3], ra: [42.9, 22, 11, 10.3], rb: [64.4, 22, 11, 10.3], art: [76, 11.5, 26.4, 57.5], lock: [49.1, 59.9, 24.9, 5.7], ent: [[10.4, 47.5, 23.6], [10.4, 53.5, 23.6], [10.4, 59.5, 23.6]], fly: [39.6, 62.6, 6.4, 6.4] }],
  ["960 × 945", "半個螢幕", { vw: 96, vh: 94.5, x0: 6.4, y0: 0, x: 17, bw: 3.7, ly: 17.8, fh: 67.9, dx: 27.2, zh: [10.4, 4.7, 13, 26.1], en: [24.5, 5.8, 36.8, 12], ra: [32.8, 20.2, 9.4, 9], rb: [51.1, 20.2, 9.4, 9], art: [62.3, 7.6, 33.7, 78.1], lock: [28.6, 75, 30.4, 6.9], ent: [[6.4, 85.9, 29.9, 8.6], [36.3, 85.9, 29.9, 8.6], [66.2, 85.9, 29.8, 8.6]], fly: [19.6, 79.3, 6.4, 6.4] }],
  ["820 × 1180", "平板直放", { vw: 82, vh: 118, x0: 6.4, y0: 0, x: 21.4, bw: 4, ly: 22.2, fh: 86.2, dx: 34.5, zh: [10.4, 5.6, 16.6, 33.1], en: [28.3, 7, 46.7, 15.2], ra: [40.9, 25, 11.6, 11], rb: [63.4, 25, 11.6, 11], art: [46.9, 39.5, 35.1, 58.5], lock: [42.9, 99.2, 36.1, 8.2], ent: [[6.4, 108.6, 25.2, 9.4], [31.6, 108.6, 25.2, 9.4], [56.8, 108.6, 25.2, 9.4]], fly: [23.9, 102, 6.4, 6.4] }],
  ["390 × 780", "手機", { vw: 39, vh: 78, x0: 0, y0: 5.8, x: 3.5, bw: 3.4, ly: 10.6, fh: 61.6, dx: 24.6, zh: [2, 7.4, 9, 17.9], en: [11.7, 8.2, 25.3, 8.2], ra: [13.2, 17.8, 6.9, 6.6], rb: [30.1, 17.8, 6.9, 6.6], art: [18.5, 27, 20.5, 39.8], lock: [16.5, 68.2, 21.3, 4.9], ent: [], fly: null }],
];
const rect = (c, [x, y, w, h]) => `<rect class="w-${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
$("frames").innerHTML = FRAMES.map(([size, name, f]) => {
  const top = f.y0 + f.ly, bottom = top + f.fh, X = f.x0 + f.x, nav = f.x0 ? [0, 0, f.x0, f.vh] : [0, 0, f.vw, f.y0];
  return `<figure style="--w:${f.vw}"><svg viewBox="0 0 ${f.vw} ${f.vh}" role="img" aria-label="${name}的首屏構圖">
    <path class="w-s" d="M${X + f.dx} ${top}H${f.vw}V${bottom}H${X}z"/>
    <path class="w-m" d="M${X + f.dx - f.bw} ${top}h${f.bw}L${X} ${bottom}h${-f.bw}z"/>
    ${rect("w", nav)}<path class="w-e" d="${f.x0 ? `M${f.x0} 0v${f.vh}` : `M0 ${f.y0}h${f.vw}`}"/>
    <path class="w-e" d="M${f.en[0]} ${top}H${f.vw}"/>
    ${rect("f", f.art)}
    <text class="w-t" x="${f.zh[0]}" y="${f.zh[1] + f.zh[3] * .43}" font-size="${f.zh[3] / 2}">柯</text><text class="w-t" x="${f.zh[0]}" y="${f.zh[1] + f.zh[3] * .93}" font-size="${f.zh[3] / 2}">青</text>
    <text class="w-t is-en" x="${f.en[0]}" y="${top - .4}" textLength="${f.en[2]}" lengthAdjust="spacingAndGlyphs" font-size="${f.en[3] * 1.34}">Climus</text>
    ${rect("k", [f.ra[0], f.ra[1], f.ra[2], f.ra[3]])}${rect("p", [f.rb[0], f.rb[1], f.rb[2], f.rb[3]])}${rect("p", f.lock)}
    ${f.ent.map(e => e[3] ? `<path class="w-e" d="M${e[0]} ${e[1]}h${e[2]}M${e[0] + e[2]} ${e[1]}v${e[3]}"/>${rect("k", [e[0] + 3, e[1] + 3, 9, 3.2])}` : `<path class="w-e" d="M${e[0]} ${e[1]}h${e[2]}"/>${rect("k", [e[0], e[1] + 2, 8, 2.4])}`).join("")}
    ${f.fly ? rect("k", f.fly) : `<path class="w-a" d="M19.5 75v2M18.6 76.2l.9.9.9-.9"/>`}
  </svg><figcaption><b>${name}</b>${size}</figcaption></figure>`;
}).join("");

// 資訊塊：同一段 HTML，只改 --k
const lock = k => `<span class="lock-demo" style="--k:${k}"><span class="ld-top"><b>eraTCL</b><i lang="zh-Hant">開發中</i></span><span class="ld-tag">#And this, they called making love.</span></span>`;
$("locks").innerHTML = ["clamp(12px, 2.4cqw, 26px)", "clamp(11px, 1.5cqw, 17px)", "10px"].map(lock).join("");

// ---------- 11 名冊與斷點 ----------
const ROSTERS = [
  ["手機", "依數量平分", "5 欄", "6 欄", "只有圖，格子高 104／84／76"],
  ["720～899px", "2 欄", "3 欄", "3 欄", "圖和名稱"],
  ["900～1279px", "2 欄，矮的視窗排成一列", "4 欄", "4 欄", "圖和名稱"],
  ["1280px 以上", "依數量平分", "6 欄", "6 欄", "圖和名稱"],
];
$("rosters").innerHTML = table(["畫面", "2～4 部", "5～10 部", "11 部以上", "格子的內容"], ROSTERS.map(([w, ...c]) =>
  `<tr><th>${w}</th>${c.map((t, i) => `<td class="${i === 3 ? "nt" : "w1"}" data-label="${["2～4 部", "5～10 部", "11 部以上", ""][i]}">${t}</td>`).join("")}</tr>`));
const BREAKS = [
  ["1280px 以上", "全螢幕。導軌 88px，遊戲封面在左、名字在右，狀態欄分成四欄"],
  ["720～1279px", "分頁視窗。導軌 64px，封面和內文上下排，狀態欄分成兩欄，首屏的入口排成底部一列"],
  ["900px 以上，而且比 5:4 更寬", "平板橫放。首屏的入口放回左下，和全螢幕相同"],
  ["1279px 以下，而且比 5:6 更窄", "平板直放。名字撐滿版寬，人物移到名字下面，內文跟著高度放大"],
  ["720～1279px，而且高 880px 以下", "聯絡改成左右兩欄：信箱在左，標誌在右。寬 1000px 以上時，高 940px 以下就改"],
  ["719px 以下", "手機。導軌換成頂端的頁首，名冊只留圖"],
  ["719px 以下，而且視窗偏矮", "首屏的人物移到右側。479px 以下看比例（比 13:20 寬），480px 以上看高度（740px 以下），600px 以上是 800px 以下"],
  ["1000px 以下", "開發技能頁的技能表改成直排清單"],
  ["860px 以下", "開發技能頁的標題疊到內容上方"],
];
$("breaks").innerHTML = table(["條件", "改變"], BREAKS.map(([w, t]) => `<tr><th>${w}</th><td class="nt">${t}</td></tr>`));

// ---------- 12 動態 ----------
// [名稱, 延遲, 長度, 方式, 看得到動作的起訖比例]，延遲和長度跟 home.css 的首屏入場一致
const MOTION = [
  ["斜線", 0, .85, "由上往下劈"], ["地平線、入口", .61, .75, "由左往右"], ["梅紫色面", 1.1, 1, "從斜線往右展開"],
  ["Climus", 1.8, .9, "從地平線往上長"], ["職稱", 2.43, .85, "從斜線兩側滑出"], ["主視覺", 2.91, 1.6, "由上往下", [.18, .79]], ["eraTCL", 4.11, .9, "由左往右"], ["箭頭", 4.79, .6, "由上往下"],
];
const END = 5.4;
$("timeline").innerHTML = MOTION.map(([n, s, d, how, [a, b] = [.21, .76]]) => `<div><b>${n}</b><span class="tl-bar"><i style="left:${(s + d * a) / END * 100}%;width:${d * (b - a) / END * 100}%"></i></span><span>${how}</span></div>`).join("")
  + `<div class="tl-axis" aria-hidden="true"><b></b><span class="tl-bar">${[0, 1, 2, 3, 4, 5].map(t => `<em style="left:${t / END * 100}%">${t}</em>`).join("")}</span><span></span></div>`;
