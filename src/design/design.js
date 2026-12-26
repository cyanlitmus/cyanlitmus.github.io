// 設計規範頁：由資料產生色票、對比、元件狀態、字級、標題、字體、斷點，以及輔助圖
// 色碼、字級、行高都從 src/css/style.css 的 :root 即時讀出，這裡只寫名稱與用途

const $ = id => document.getElementById(id);
const raw = v => getComputedStyle(document.documentElement).getPropertyValue(`--${v}`).trim();
const table = (heads, rows) => `<thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody>`;

// ---------- 01 色票 ----------
// [變數, 名稱, 工作, 用在哪]
const CORE = [
  ["paper", "紙白", "底色", "全站底色；深底上的主要文字"],
  ["ink", "黑", "文字、粗線、操作塊", "所有主要文字；按鈕、狀態標籤、開發技能色帶、頁尾"],
  ["signal", "梅紫", "圖像與氣氛的色塊", "主視覺、封面底、頭像、宇宙的回答；404 大字"],
  ["marker", "玫瑰粉", "記號與互動", "標記、引線、箭頭、hover、焦點框；年份、數值、標誌的楔形"],
  ["steel", "鋼灰", "淺底上的次要文字", "欄名、說明、未選中的分頁；標誌的圓環與平台"],
  ["rule", "細線灰", "分隔與裝飾", "分列線、構成圓；低可視度標誌"],
];
const AUX = [
  ["mist", "霧灰", "深底上的次要文字", "跳轉卡 hover 的說明；宇宙回答後的英文標籤"],
  ["white", "純白", "白板", "浮在紙白上的卡片、表格、展示框；目前用在 /design/ 與 /logo/"],
];
// [變數, 名稱, 用途, 範圍]
const SPECIAL = [
  ["dim", "暗灰", "黑底上的構成圓", "開發技能色帶、頁尾"],
  ["dim-signal", "暗梅紫", "梅紫底上的構成圓", "開發技能色帶 hover、宇宙回答後的聯絡區"],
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
  "ink/white", "signal/white", "marker/white", "steel/white", "rule/white",
  "paper/ink", "marker/ink", "mist/ink", "paper/signal", "marker/signal", "mist/signal", "ink/marker", "paper/marker"]);
$("matrix").innerHTML = table(["文字 ＼ 底色", ...BG.map(b => `<i class="chip" style="background:var(--${b})"></i>${NAME[b]}`)],
  FG.map(f => `<tr><th><i class="chip" style="background:var(--${f})"></i>${NAME[f]}</th>${BG.map(b => {
    if (f === b) return `<td class="same">·</td>`;
    const r = ratio(raw(f), raw(b)), cls = r >= 3.5 ? "pass" : r >= 3 ? "large" : "fail";
    return `<td class="${cls}${OK.has(f + "/" + b) ? " used" : ""}${b === "ink" ? " on-black" : ""}" style="background:var(--${b});color:var(--${f})"><b>Aa</b><span>${r.toFixed(2)}</span></td>`;
  }).join("")}</tr>`));

// ---------- 04 元件狀態 ----------
// [元件, 平常的樣本, 平常的說明, 操作時的樣本, 操作時的說明]
const nav = (cls, zh, en) => `<span class="st-nav ${cls}">${zh}<small lang="en">${en}</small></span>`;
const STATES = [
  ["文字連結", `<span style="color:var(--ink);text-decoration:underline;text-underline-offset:.25em">文字連結</span>`, "底線 1px", `<span class="s-link">文字連結</span>`, "玫瑰粉，底線 2px"],
  ["導覽列", nav("", "小說", "Novels"), "英文鋼灰", nav("is-hover", "小說", "Novels") + nav("is-now", "小說", "Novels"), "hover 變粉；目前區段加小方塊"],
  ["黑底按鈕", `<span class="s-btn">GitHub <i>↗</i></span>`, "圖示玫瑰粉", `<span class="s-btn is-hover">GitHub <i>↗</i></span>`, "粉底，字與圖示變黑"],
  ["首頁作品目錄", `<span class="st-tile">eraTCL <i>↓</i></span>`, "箭頭鋼灰", `<span class="st-tile is-hover">eraTCL <i>↓</i></span>`, "字與箭頭變粉"],
  ["作品分頁、稱號", `<span class="st-tab">群青封鎖</span>`, "鋼灰字、黑頂線", `<span class="st-tab is-hover">群青封鎖</span><span class="st-tab is-on">群青封鎖</span>`, "hover 出現短標記；選中時拉滿"],
  ["跳轉卡", `<span class="st-jump">遊戲開發<small>引擎與腳本</small></span>`, "說明鋼灰", `<span class="st-jump is-hover">遊戲開發<small>引擎與腳本</small></span>`, "黑底，說明霧灰"],
  ["開發技能色帶", `<span class="st-band">開發技能</span>`, "黑底、暗灰構成圓", `<span class="st-band is-hover">開發技能</span>`, "梅紫底、暗梅紫構成圓，標記拉滿"],
  ["電波按鈕", `<span class="s-signal">發射電波</span>`, "粉色硬陰影", `<span class="s-signal is-hover">發射電波</span><span class="s-signal is-down">發射電波</span>`, "hover 黑底；按下時陰影收起"],
  ["鍵盤焦點", `<span style="color:var(--ink);font-size:var(--s-h);padding:.25rem .6rem">任何可操作的元件</span>`, "", `<span class="s-focus">任何可操作的元件</span>`, "粉框 2px，間距 3px"],
];
const cell = (label, s, note) => `<td class="nt" data-label="${label}"><div class="st">${s}</div>${note ? `<span class="st-note">${note}</span>` : ""}</td>`;
$("states").innerHTML = table(["元件", "平常", "hover／選中"], STATES.map(([el, a, an, b, bn]) =>
  `<tr><th>${el}</th>${cell("平常", a, an)}${cell("hover／選中", b, bn)}</tr>`));

// ---------- 05 字級與行高 ----------
// [變數, 名稱, 行高, 用在哪]
const SCALE = [
  ["s-1", "標註", "--lh-20", "規格標籤、欄名、圖說、分頁的類型、18+ 標章、電波按鈕"],
  ["s-h", "小字", "--lh-24", "選單、稱號與說明、技能備註、頁尾、宇宙回話"],
  ["s0", "內文", "--lh-28", "段落、作品類型、技能名稱、小說節錄"],
  ["s1", "強調", "--lh-28", "規格與角色資料的值、技能類別、經歷標題、email、次頁導言、色帶說明"],
  ["s2", "短標籤", "見 06", "項目標題的下限、首頁職稱、色帶的英文"],
  ["s3", "項目標題", "見 06", "項目標題的上限、首頁按鈕名稱、規格裡的英文與數字"],
  ["s4", "數據字下限", "見 06", "年份與色帶標題的下限"],
  ["s5", "區段標題下限", "見 06", "區段標題的下限、年份與色帶標題的上限"],
  ["s6", "備用", "—", "目前沒有元件使用"],
  ["s7", "區段標題上限", "見 06", "寬螢幕的區段標題"],
];
// 用隱藏的探針把 rem 換算成實際像素
const probe = document.createElement("span");
probe.style.cssText = "position:absolute;visibility:hidden;line-height:1";
document.body.append(probe);
const px = (prop, v) => { probe.style[prop] = `var(--${v})`; return Math.round(parseFloat(getComputedStyle(probe)[prop]) * 100) / 100; };
$("scale").innerHTML = table(["變數", "大小", "名稱", "行高", "用在哪", "樣本"], SCALE.map(([v, name, lh, uses]) => `<tr>
  <th><code>--${v}</code></th><td class="w1">${px("fontSize", v)}px<span class="rem">${raw(v)}</span></td>
  <td class="w1">${name}</td><td data-label="行高">${lh.startsWith("--") ? `${px("lineHeight", lh.slice(2))}px <code>${lh}</code>` : lh}</td>
  <td class="nt">${uses}</td>
  <td class="sample"><span style="font-size:var(--${v})">永<span class="latin"> Aa</span></span></td></tr>`));
probe.remove();

// ---------- 06 標題 ----------
// [名稱, 英文, 大小, 行高, 字距, 用在哪, 樣本, 樣本樣式]
const ROLES = [
  ["展示字", "Display", "次頁大標的筆畫貼齊版心左右緣；首頁名字以一個中文字高為單位，柯青 1 倍、Climus 1.3 倍；404 依構圖", ".74～1", "0～-.04em", "次頁大標、首頁名字、404 數字", "開發技能", "font-size:clamp(var(--s5), 9vw, var(--s7));letter-spacing:-.04em"],
  ["區段標題", "Section", "64～128，860px 以下固定 64；開發技能色帶降一級，48～64", "1", "-.04em", "左欄的區段標題、開發技能色帶", "小說", "font-size:clamp(var(--s5), 9.6vw, var(--s7));letter-spacing:-.04em"],
  ["項目標題", "Item", "24～32", "1.25", ".02em", "作品名、自我介紹、跳轉卡、404 標題", "群青封鎖", "font-size:clamp(var(--s2), 3vw, var(--s3));line-height:1.25;letter-spacing:.02em"],
  ["數據字", "Figure", "年份 48～64；規格裡的英文與數字 32", ".9～1", "-.02em～0", "年份、規格值、首頁按鈕名稱", "2026", "font-size:clamp(var(--s4), 5vw, var(--s5));letter-spacing:-.02em;color:var(--marker);font-family:var(--en);font-weight:800;font-variation-settings:'wdth' 62"],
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
  ["Noto Sans TC", "所有中文", "標題 900、粗體 700、標籤 500、內文 400", "遊戲程式", "font-weight:900"],
  ["Archivo", "英文與數字", "數據字與大型英文 800、寬度 62；規格標籤 700、寬度 100；其他短英文寬度 75～92", "eraTCL 2026", "font-family:var(--en);font-weight:800;font-variation-settings:'wdth' 62"],
  ["Noto Serif TC", "寫作者的聲音：只用在小說節錄與座右銘", "內文 400、座右銘 500", "群青色的蕩漾", "font-family:var(--serif)"],
];
$("faces").innerHTML = table(["字體", "用在哪", "字重與寬度", "樣本"], FACES.map(([n, use, w, s, css]) =>
  `<tr><th>${n}</th><td class="nt">${use}</td><td class="nt">${w}</td><td class="face"><span style="${css}">${s}</span></td></tr>`));

// ---------- 08 段落寬度的尺標：36 格，一格一個字 ----------
document.querySelector(".md-ruler").innerHTML = Array.from({ length: 36 }, (_, i) => `<i>${(i + 1) % 6 === 0 ? i + 1 : ""}</i>`).join("");

// ---------- 11 斷點 ----------
const BREAKS = [
  ["1100", "首頁的名字與面板縮到 1～8 欄，四個按鈕排成兩列"],
  ["1000", "技能表改成直排清單"],
  ["860", "選單收合；區段標題與內容疊成單欄；首頁索引在左、主視覺在右"],
  ["760", "作品改成小封面配資訊，簡介滿寬；關於改成單欄；區段標題取消斷行；跳轉卡維持並排"],
  ["640", "頁尾的構成圓不顯示"],
  ["520", "時間軸的年份移到標題上方"],
];
$("breaks").innerHTML = table(["寬度", "改變"], BREAKS.map(([w, t]) => `<tr><th>${w}px 以下</th><td class="nt">${t}</td></tr>`));

// =========================================================
// 輔助圖：用網站的變數即時畫出，標註一律用玫瑰粉
// =========================================================

// 正確／避免對照。[標題, 正確的圖, 正確說明, 避免的圖, 避免說明]
const pair = ([title, good, goodText, bad, badText]) => `
  <div class="dd"><p class="dd-title">${title}</p>
    <figure><div class="dd-stage">${good}</div><figcaption><b class="pass">正確</b>${goodText}</figcaption></figure>
    <figure><div class="dd-stage">${bad}</div><figcaption><b class="fail">避免</b>${badText}</figcaption></figure>
  </div>`;
const dots = c => `<span class="x-dots" style="--c:var(--${c})"><i class="on"></i><i class="on"></i><i></i></span>`;

// ---------- 02 用色比例 ----------
// 首頁 1440px 寬、整頁截圖的像素比例，不含插圖與封面。首頁大改版後要重新量
const SHARE = [["paper", 82.3], ["ink", 10.7], ["signal", 4.6], ["rule", .9], ["steel", .8], ["marker", .5]];
$("share").innerHTML = `<div class="share-bar">${SHARE.map(([k, v]) => `<i style="flex-grow:${v};background:var(--${k})"></i>`).join("")}</div>
  <ul>${SHARE.map(([k, v]) => `<li><i class="chip" style="background:var(--${k})"></i>${NAME[k]}<b>${v}%</b></li>`).join("")}</ul>`;

$("dd-colour").innerHTML = [
  ["粉色底上的按鈕", `<span class="s-btn is-hover">GitHub <i>↗</i></span>`, "黑字，5.28", `<span class="s-btn is-hover" style="color:var(--paper)">GitHub <i style="color:var(--paper)">↗</i></span>`, "白字，只有 3.60"],
  ["程度量表的空格", dots("steel"), "鋼灰外框，數得出三格", dots("rule"), "細線灰，第三格幾乎消失"],
  ["白板", `<span class="x-card is-framed">白板</span>`, "黑框把它和底色分開", `<span class="x-card">白板</span>`, "沒有框，邊界看不清楚"],
].map(pair).join("");

// ---------- 05 行高 ----------
const LEAD = [["lh-20", "s-1", "標註"], ["lh-24", "s-h", "小字"], ["lh-28", "s0", "內文"], ["lh-32", "s0", "小說節錄"]];
$("lead").innerHTML = LEAD.map(([lh, fs, n]) => `
  <div><p class="lead-name">${n}<span>${parseFloat(raw(lh)) * 16}px＝${parseFloat(raw(lh)) * 4} 格</span></p>
    <p class="lead-text" style="--lh:var(--${lh});font-size:var(--${fs})${lh === "lh-32" ? ";font-family:var(--serif)" : ""}">海的霧藍和天空微澀的青，會模糊得看不見界線。像是水彩的顏色融合在一起。</p></div>`).join("");

// ---------- 06 標題 ----------
$("dd-break").innerHTML = pair(["四個字的區段標題", `<p class="x-h">遊戲<br>開發</p>`, "斷成兩行，字級不變", `<p class="x-h is-small">遊戲開發</p>`, "縮小字級塞進一行"]);

// ---------- 09 線條 ----------
$("dd-line").innerHTML = pair(["緊鄰的兩條線", `<div class="x-lines"><span>era-like 遊戲</span><i class="ln-struct"></i><span>引擎</span></div>`, "只留較粗的結構線", `<div class="x-lines"><span>era-like 遊戲</span><i class="ln-group"></i><i class="ln-struct"></i><span>引擎</span></div>`, "分組線和結構線疊成雙線"]);

// ---------- 11 斷點：首頁線框 ----------
// 座標單位是 10px，四個畫面同一個比例。[樣式, x, y, 寬, 高]
const FRAMES = [
  [144, "1440px", "四個按鈕一列；標題在左欄", [
    ["l", 0, 5.6, 144, .3], ["k", 11, 2.2, 9, 1.4], ["g", 76, 2.2, 38, 1.2], ["o", 118, 1.2, 13, 3.2],
    ["k", 12, 23, 21, 45], ["k", 37, 24, 63, 21], ["l", 36, 45.2, 65, .3], ["k", 36, 47.5, 9.5, 5],
    ["o", 36, 54, 14.4, 14.2], ["o", 52.7, 54, 14.4, 14.2], ["k", 69.5, 54, 14.4, 14.2], ["k", 86.3, 54, 14.4, 14.2],
    ["s", 115.7, 33.5, 19.2, 34.6], ["f", 108, 25, 21, 43],
    ["l", 11.3, 83.8, 120, .3], ["m", 11.3, 83.8, 4, .8], ["k", 11.5, 91, 24.5, 12],
    ["m", 42, 87, 21, .7], ["s", 44.5, 106, 25.6, 31], ["f", 42, 98, 25.6, 37],
    ["k", 72.5, 99, 11, 3.2], ["l", 72.5, 108, 59, .2], ["t", 72.5, 112, 50, 6], ["l", 72.5, 121, 59, .3], ["k", 72.5, 125, 10, 2.6], ["k", 87, 125, 22, 2.6], ["k", 125.8, 125, 5.5, 2.6]]],
  [100, "1000px", "按鈕改成兩列", [
    ["l", 0, 5.6, 100, .3], ["k", 4, 2.2, 9, 1.4], ["g", 43, 2.2, 36, 1.2], ["o", 81.5, 1.2, 13, 3.2],
    ["k", 4.5, 22, 16, 33], ["k", 22.5, 25, 38, 13], ["l", 22, 38, 41.7, .3], ["k", 22, 40, 9.5, 5],
    ["o", 22, 46.6, 20, 11.2], ["o", 43.8, 46.6, 20, 11.2], ["k", 22, 59, 20, 9.6], ["k", 43.8, 59, 20, 9.6],
    ["s", 80, 30, 14.5, 38.6], ["f", 70.5, 23, 22, 45],
    ["l", 4, 83.8, 90.6, .3], ["m", 4, 83.8, 4, .8], ["k", 4.2, 91, 18, 8.8],
    ["m", 27, 87, 15.4, .7], ["s", 29.7, 104, 18.6, 23.7], ["f", 27, 98, 18.6, 27],
    ["k", 50, 98.6, 10.4, 2.8], ["l", 50, 107.4, 44.4, .2], ["t", 50, 111, 42, 8], ["l", 50, 122.8, 44.4, .3], ["k", 50, 127, 10, 2.6], ["k", 64, 127, 20, 2.6], ["k", 89, 127, 5.5, 2.6]]],
  [80, "800px", "標題疊到內容上方；索引在左、主視覺在右", [
    ["l", 0, 5.6, 80, .3], ["k", 3, 2.2, 9, 1.4], ["o", 69.6, .9, 5.8, 3.8],
    ["k", 3.6, 11.5, 18, 36.5], ["k", 24.2, 13.4, 47.5, 16], ["l", 23.5, 29.3, 51.9, .3], ["k", 23.5, 31.5, 7.8, 4.6],
    ["l", 3, 50.1, 43.2, .3], ["k", 8, 51.6, 6, 4], ["l", 3, 57.1, 43.2, .2], ["k", 8, 58.6, 8, 3.2], ["k", 3, 63.8, 43.2, 3.8], ["k", 3, 68.3, 43.2, 3.8],
    ["s", 56.7, 54, 18.7, 18], ["f", 55.2, 50.8, 10.3, 21.2],
    ["l", 3, 75.3, 72.4, .3], ["m", 3, 75.3, 4, .8], ["k", 3.3, 81.5, 12.4, 6.2],
    ["m", 3, 90.6, 16.7, .7], ["s", 5.7, 108.3, 20.4, 26], ["f", 3, 101.7, 20.4, 30],
    ["k", 27.7, 102, 8.6, 2.6], ["l", 27.7, 110.4, 47.7, .2], ["t", 27.7, 114, 46, 8], ["l", 27.7, 125.8, 47.7, .3], ["k", 27.7, 130, 10, 2.6], ["k", 41, 130, 22, 2.6], ["k", 70, 130, 5.4, 2.6]]],
  [39, "390px", "小封面配資訊，簡介滿寬", [
    ["l", 0, 5.6, 39, .3], ["k", 2, 2.2, 8.5, 1.4], ["o", 31.2, .9, 5.8, 3.8],
    ["k", 2.2, 10.3, 9, 18], ["k", 12.3, 11.5, 23, 7.7], ["l", 12.1, 19.2, 24.9, .3], ["k", 12.1, 21.2, 7.8, 4.6],
    ["l", 2, 30.4, 20.1, .3], ["k", 7, 31.9, 6, 4], ["l", 2, 37.4, 20.1, .2], ["k", 7, 39, 8, 3.2], ["k", 2, 44.2, 20.1, 3.8], ["k", 2, 48.6, 20.1, 3.8],
    ["s", 28, 34.3, 9, 18.1], ["f", 24, 30.8, 10.3, 21.6],
    ["l", 2, 55.6, 35, .3], ["m", 2, 55.6, 4, .8], ["k", 2.2, 61.8, 12.3, 6.2],
    ["m", 2, 70.9, 16.7, .7], ["s", 3.4, 83.4, 11.2, 14.2], ["f", 2, 79.8, 11.2, 16.4],
    ["k", 16.5, 80.3, 7, 2], ["l", 16.5, 85.7, 20.5, .3], ["k", 16.5, 89.4, 7.4, 2], ["k", 27.8, 89.4, 4, 2], ["l", 16.5, 92.6, 20.5, .2], ["k", 16.5, 96.6, 15.6, 1.3],
    ["t", 2, 102, 33, 8], ["l", 2, 116, 35, .3], ["m", 2, 116, 4, .8], ["k", 2.2, 122, 12.3, 6.2], ["m", 2, 131, 16.7, .7], ["l", 20.3, 131, 16.7, .3]]],
];
$("frames").innerHTML = FRAMES.map(([w, name, text, shapes]) => `
  <figure style="--w:${w}"><svg viewBox="0 0 ${w} 138" role="img" aria-label="${name}：${text}">${shapes.map(([c, x, y, sw, h]) =>
    c === "t" ? Array.from({ length: Math.round(h / 2.8) }, (_, i) => `<rect class="w-g" x="${x}" y="${y + i * 2.8}" width="${i % 2 ? sw * .7 : sw}" height=".9"/>`).join("")
      : c === "o" ? `<rect class="w-o" x="${x + .15}" y="${y + .15}" width="${sw - .3}" height="${h - .3}"/>`
      : `<rect class="w-${c}" x="${x}" y="${y}" width="${sw}" height="${h}"/>`).join("")}</svg>
    <figcaption><b>${name}</b>${text}</figcaption></figure>`).join("");

// ---------- 12 構成元素 ----------
const page = inner => `<svg class="x-page" viewBox="0 0 120 68" aria-hidden="true">${inner}</svg>`;
const body = `<path class="w-l" d="M8 9h104v.8H8z"/><path class="w-m" d="M8 9h9v2H8z"/><path class="w-k" d="M8 16h24v12H8z"/><path class="w-g" d="M46 17h62v1.6H46zM46 23h54v1.6H46zM46 29h60v1.6H46zM46 35h40v1.6H46z"/>`;
const ring = (x, y, r, w = .5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--rule)" stroke-width="${w}"/><path d="M${x - r} ${y}h${r * 2}" stroke="var(--rule)" stroke-width="${w}"/>`;
$("dd-form").innerHTML = [
  ["構成圓的位置", page(ring(14, 48, 24) + body), "放在標題下方的空白欄，部分超出版心", page(body + ring(74, 32, 24)), "壓在內文上，線條穿過文字"],
  ["裝飾的尺度", page(body + `<path class="w-s" d="M46 44h40v24H46z"/><path class="w-m" d="M82 47h7v7h-7z"/>`), "少量的大色塊", page(body + `<g fill="none" stroke="var(--steel)" stroke-width=".4"><path d="M46 50q12 -8 24 0t24 0" /><path d="M46 56h50" stroke-dasharray="1.5 1.5"/><path d="M98 44l10 10M98 48l6 6M102 44l6 6M98 52l2 2M106 44l2 2"/><path d="M12 40v6M9 43h6M26 52v6M23 55h6M34 38v6M31 41h6M104 60v6M101 63h6"/></g>`), "細弧線、虛線、斜線網底和小記號"],
].map(pair).join("");
