// 設計規範頁：配色（色卡、分工、對比表、各段配色）與排版（字級、行高、標題角色）
// 色碼、字級、行高的正本在 src/css/style.css 的 :root；這裡要同步

// ---------- 色卡 ----------
// 對比門檻：3.5 以上文字可用（本站標準），3 以上大字與圖形
// 核心＋輔助：[token, 色碼, 名稱, 層級, 工作, 用在哪]
const NEED = [
  ["paper", "#f4f3f6", "紙白", "核心", "底色", ["全站底色", "深底上的主要文字"]],
  ["ink", "#000000", "黑", "核心", "文字與粗線", ["所有文字", "Swiss 粗線、黑按鈕、開發技能色帶、頁尾", "粉色上的字"]],
  ["signal", "#3d3249", "梅紫", "核心", "唯一的深色塊", ["Hero 色塊、封面底、頭像", "宇宙的回答、404 大字", "開發技能色帶 hover"]],
  ["marker", "#d4517e", "玫瑰粉", "核心", "記號與互動", ["區塊粗條、分頁籤、選中小方塊", "按鈕箭頭、hover、焦點框", "首頁職稱斜線、主視覺掃描線", "標誌楔形、信號玩具、年份大字"]],
  ["steel", "#66646f", "鋼灰", "核心", "淺底上的次要文字", ["欄名標籤、說明文字、類型", "標誌圓環與平台", "程度量表的空格外框"]],
  ["rule", "#d3d1da", "細線灰", "核心", "裝飾線", ["細分隔線、構成圓", "低可視度標誌"]],
  ["mist", "#b8b6c4", "霧灰", "輔助", "深底上的次要文字", ["宇宙回答後聯絡區的英文標籤", "跳轉索引 hover 時的說明"]],
  ["white", "#ffffff", "純白", "輔助", "白板", ["紙白上再浮一層的卡片、表格、展示框", "設計稿頁的色卡、對比表、構成圖底"]],
];
// 特殊輔助色：只在一個地方用。[token, 色碼, 名稱, 用途, 範圍]
const SPECIAL = [
  ["dim", "#262626", "暗灰", "黑底上的構成圓", "開發技能色帶、頁尾"],
  ["dim-signal", "#5a4e66", "暗梅紫", "梅紫底上的構成圓", "開發技能色帶 hover、宇宙回答後的聯絡區"],
  ["pigeon", "#9b98a6", "鴿灰", "鴿子彩蛋的身體", "連點頭像 3 次出現的鴿子"],
  ["code-bg", "#e8e6ed", "淡紫灰", "code 底色", "只在設計稿頁"],
];
const T = Object.fromEntries([...NEED, ...SPECIAL].map(([k, h]) => [k, h]));

document.getElementById("named").innerHTML = NEED.map(([k, h, n, , role]) => `
  <figure class="tk"><i style="background:${h}"></i>
    <figcaption><strong>${n}</strong><code>--${k}</code><span class="hex">${h.toUpperCase()}</span><p>${role}</p></figcaption></figure>`).join("");
document.getElementById("special").innerHTML =
  `<thead><tr><th>特殊輔助色</th><th>色碼</th><th>用途</th><th>範圍</th></tr></thead><tbody>` +
  SPECIAL.map(([k, h, n, use, where]) => `<tr>
    <th><i class="chip" style="background:${h}"></i>${n}<code>--${k}</code></th><td class="w1">${h.toUpperCase()}</td>
    <td class="w1">${use}</td><td>${where}</td></tr>`).join("") + "</tbody>";

// ---------- 分工 ----------
document.getElementById("six").innerHTML = NEED.map(([k, h, n, tier, role, jobs]) => `
  <div class="six-row${tier === "核心" ? "" : " is-aux"}">
    <i style="background:${h}"></i>
    <div><strong>${n}</strong><code>--${k} ${h.toUpperCase()}</code><span class="tier">${tier}</span></div>
    <div class="role">${role}</div>
    <ul>${jobs.map(j => `<li>${j}</li>`).join("")}</ul>
  </div>`).join("") + `
  <div class="six-row is-mix">
    <i style="background:linear-gradient(90deg,${SPECIAL.map(([, h], i, a) => `${h} ${i / a.length * 100}% ${(i + 1) / a.length * 100}%`).join(",")})"></i>
    <div><strong>特殊輔助色</strong><code>${SPECIAL.length} 個</code><span class="tier">各只用在一個地方</span></div>
    <div class="role">見 01 的表格</div>
    <ul>${SPECIAL.map(([, , n, use]) => `<li>${n}：${use}</li>`).join("")}</ul>
  </div>`;

// ---------- 對比 ----------
const lum = h => {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const BG = ["paper", "white", "ink", "signal", "marker"];
const FG = ["ink", "paper", "white", "signal", "marker", "steel", "rule", "mist"];
const OK = new Set(["ink/paper", "signal/paper", "marker/paper", "steel/paper", "rule/paper",
  "ink/white", "signal/white", "marker/white", "steel/white", "rule/white", "white/ink",
  "paper/ink", "marker/ink", "mist/ink", "paper/signal", "marker/signal", "mist/signal", "ink/marker"]);
document.getElementById("matrix").innerHTML =
  `<thead><tr><th>前景 ＼ 底色</th>${BG.map(b => `<th><i class="chip" style="background:${T[b]}"></i>${b}</th>`).join("")}</tr></thead><tbody>` +
  FG.map(f => `<tr><th><i class="chip" style="background:${T[f]}"></i>${f}</th>${BG.map(b => {
    if (f === b) return `<td class="same">·</td>`;
    const r = ratio(T[f], T[b]), cls = r >= 3.5 ? "pass" : r >= 3 ? "large" : "fail";
    return `<td class="${cls}${OK.has(f + "/" + b) ? " used" : ""}" style="background:${T[b]};color:${T[f]}"><b>Aa</b><span>${r.toFixed(2)}</span></td>`;
  }).join("")}</tr>`).join("") + "</tbody>";

// ---------- 各段配色 ----------
// [元素, 底色, 顏色, 說明]
const SECTIONS = [
  ["全站", "Site-wide", [
    ["區塊標題粗條、導覽列選中小方塊", "紙白", "marker", ""],
    ["連結、導覽列 hover", "紙白", "marker 文字", "3.60，過 3.5"],
    ["焦點框", "紙白", "marker", "3.60，圖形需要 3"],
    ["回頁首按鈕", "黑", "marker 箭頭；hover：marker 底＋ink 箭頭", "粉色上用黑"],
    ["頁尾", "黑", "paper 文字；構成圓 dim", ""],
  ]],
  ["Hero", "Hero", [
    ["名字、地平線", "紙白", "ink", "Climus 坐在地平線上"],
    ["職稱斜線", "紙白", "marker", "原有的「／」放大"],
    ["主視覺窄柱、右上小方塊", "—", "signal／marker", ""],
    ["主視覺掃描線", "紙白", "marker", "只在入場時出現"],
    ["「開發中」標籤", "黑", "paper 字；入場時閃 marker 底＋ink 字", "粉色上用黑"],
    ["作品目錄", "紙白", "副標 steel；hover：marker 文字與箭頭", ""],
    ["外部連結按鈕", "黑", "paper 字、marker 箭頭；hover：marker 底＋ink 字", "粉色上用黑"],
  ]],
  ["小說", "Novels", [
    ["分頁籤選中條、書名揭幕", "紙白", "marker", ""],
    ["封面底色塊", "—", "signal", ""],
    ["18+ 標章", "紙白", "marker 底＋ink 字", "最小的字，又是內容警示"],
  ]],
  ["關於", "About", [
    ["頭像「青」字標", "—", "signal 底、paper 字、marker 方塊", "點陣圖，換色要重新輸出"],
    ["座右銘左條、稱號選中條", "紙白", "marker", ""],
    ["年份", "紙白", "marker", "大字"],
  ]],
  ["開發技能色帶", "Dev band", [
    ["底色", "—", "ink；hover：signal", ""],
    ["粗條、英文標題、箭頭", "黑", "marker", "黑底上 5.28；梅紫上 3.01，大字"],
    ["構成圓", "黑", "dim；hover：dim-signal", "底色換梅紫時跟著換"],
  ]],
  ["聯絡", "Contact", [
    ["標誌", "紙白", "steel 圓環與平台＋marker 楔形", "灰階下只差 1.46；需要灰階時用單色版"],
    ["聯絡我按鈕", "黑", "paper 字、marker 圖示；hover：marker 底＋ink 字", "粉色上用黑"],
    ["信號按鈕、連擊數", "紙白", "ink 框、marker 陰影；連擊數 marker", ""],
    ["宇宙回話", "紙白", "marker 小字", "3.60，過 3.5"],
    ["宇宙回答後", "梅紫", "paper 字、mist 英文標籤、dim-signal 構成圓；歌曲連結 hover marker", ""],
    ["爆發動畫", "—", "marker／signal／ink；回答後 marker／paper／ink", "main.js 讀 CSS 色票"],
  ]],
  ["其他頁", "Other pages", [
    ["404 大字", "紙白", "signal", ""],
    ["跳轉索引", "紙白", "英文 marker（大字）；hover：ink 底、mist 說明", ""],
    ["程度量表", "紙白", "實心 ink；空格 steel 外框", "有意義的圖形，需要 3 以上"],
    ["鴿子彩蛋", "—", "身體 pigeon、頭 steel、翅膀 signal、胸口與腳 marker、嘴與尾 ink", "main.js 讀 CSS 色票"],
    ["白板", "紙白", "white 底，ink 2px 框；字照紙白的規則", "設計稿頁的卡片、表格都是白板"],
    ["code", "—", "code-bg 底", "只在設計稿頁"],
  ]],
];
document.getElementById("sections").innerHTML = SECTIONS.map(([zh, en, rows]) => `
  <div class="tables one"><table>
    <caption>${zh}<span lang="en">${en}</span></caption>
    <thead><tr><th>元素</th><th>底色</th><th>顏色</th><th>說明</th></tr></thead>
    <tbody>${rows.map(([el, bg, c, note]) => `<tr>
      <th>${el}</th><td>${bg}</td><td class="w1">${c}</td><td class="nt">${note}</td></tr>`).join("")}
    </tbody></table></div>`).join("");

// ---------- 排版 ----------
// 字級：[變數, 名稱, 行高, 用在哪]。大小由瀏覽器從 :root 讀出，不在這裡寫數字
const SCALE = [
  ["s-1", "標註", "--lh-20", ["表格欄名、規格表欄名、圖說、作品類型", "規格標籤（標題上方的英文）、18+ 標章、電波按鈕"]],
  ["s-h", "小字", "--lh-24", ["選單、按鈕、規格表與表格標題", "稱號說明、程度、頁尾、宇宙回話", "手機：首頁索引、作品類型與規格值"]],
  ["s0", "內文", "1.75（28px）", ["所有段落、技能名稱", "角色資料表內容", "手機：次頁導言、開發技能頁連結"]],
  ["s1", "強調", "--lh-28", ["經歷標題、email、帳號連結、計數器", "次頁導言、開發技能色帶說明、跳轉卡英文標籤", "手機：首頁職稱、作品名、GitHub／GitGud 按鈕"]],
  ["s2", "項目標題下限", "1.25", ["項目標題在窄螢幕的大小", "首頁職稱、開發技能色帶的英文標籤", "手機：首頁 eraTCL、跳轉卡標題、作品規格英文值"]],
  ["s3", "項目標題", "1.25", ["作品名、自我介紹標題、跳轉卡標題", "首頁按鈕的英文名（eraTCL、GitHub）", "作品規格與角色資料的英文與數字值（EMUERA、2026、+5）"]],
  ["s4", "數據字下限", "1", ["時間軸年份在窄螢幕的大小", "開發技能色帶標題的下限"]],
  ["s5", "區段標題下限", "1", ["區段標題的下限（手機固定用這級）、時間軸年份", "開發技能色帶標題"]],
  ["s6", "（級距）", "1", ["目前沒有元件直接使用；保留在階梯上，讓 64 到 128 不跳級"]],
  ["s7", "區段標題上限", "1", ["遊戲、小說、關於、聯絡", "開發技能頁的區段標題（寬螢幕兩字一行）"]],
];
// 行高：[變數, 搭配, 用在哪]
const LEADING = [
  ["lh-20", "標註、單行小字", "稱號標籤、作品類型、表格的分類英文"],
  ["lh-24", "多行小字、清單", "稱號說明、跳轉說明、技能名稱、作品目錄"],
  ["lh-28", "內文、強調", "段落、角色資料表、經歷標題、email、手機的小說節錄"],
  ["lh-32", "長文", "小說節錄（明體，寬螢幕）"],
];
// 標題角色：[名稱, 英文, 規則, 行高, 用在哪, 樣本, 樣本的 font-size]
const ROLES = [
  ["展示字", "Display", "撐滿版心：100cqw ÷（字數 × .96），字距 -.04em；首頁名字以 --ch（一個中文字高）為單位，柯青 1 倍、Climus 1.3 倍；404 數字依構圖用 vw", ".74～1", "次頁大標、首頁名字、404 數字", "開發技能", "clamp(var(--s5), 9vw, var(--s7))"],
  ["區段標題", "Section", "clamp(--s5, 9.6vw, --s7)，手機固定 --s5；字距 -.04em；寬螢幕一行最多兩字", "1", "左欄的區段標題", "小說", "clamp(var(--s5), 9.6vw, var(--s7))"],
  ["項目標題", "Item", "clamp(--s2, 3vw, --s3)", "1.25", "作品名、自我介紹標題、跳轉卡標題、404 標題", "群青封鎖", "clamp(var(--s2), 3vw, var(--s3))"],
  ["數據字", "Figure", "Archivo 800、wdth 62、等寬數字；年份 clamp(--s4, 5vw, --s5)，規格值 --s3", ".9～1", "時間軸年份、作品規格與角色資料的英文與數字值", "2026", "clamp(var(--s4), 5vw, var(--s5));font-family:var(--en);font-weight:800;font-variation-settings:'wdth' 62"],
];

// 從 :root 讀出變數的實際像素
const probe = document.createElement("span");
probe.style.cssText = "position:absolute;visibility:hidden;line-height:1";
document.body.append(probe);
const px = (prop, v) => { probe.style[prop] = `var(--${v})`; const n = parseFloat(getComputedStyle(probe)[prop === "lineHeight" ? "lineHeight" : "fontSize"]); return Math.round(n * 100) / 100; };
const raw = v => getComputedStyle(document.documentElement).getPropertyValue(`--${v}`).trim();

document.getElementById("scale").innerHTML =
  `<thead><tr><th>變數</th><th>大小</th><th>名稱</th><th>行高</th><th>用在哪</th><th>樣本</th></tr></thead><tbody>` +
  SCALE.map(([v, name, lh, uses]) => `<tr>
    <th><code>--${v}</code></th><td class="w1">${px("fontSize", v)}px<span class="rem">${raw(v)}</span></td>
    <td class="w1">${name}</td><td>${lh.startsWith("--") ? `<code>${lh}</code>` : lh}</td>
    <td class="nt">${uses.join("<br>")}</td>
    <td class="sample"><span style="font-size:var(--${v})">永 Aa</span></td></tr>`).join("") + "</tbody>";

document.getElementById("leading").innerHTML =
  `<thead><tr><th>變數</th><th>行高</th><th>搭配</th><th>用在哪</th></tr></thead><tbody>` +
  LEADING.map(([v, pair, uses]) => `<tr>
    <th><code>--${v}</code></th><td class="w1">${px("lineHeight", v)}px</td><td class="w1">${pair}</td><td class="nt">${uses}</td></tr>`).join("") + "</tbody>";
probe.remove();

document.getElementById("roles").innerHTML = ROLES.map(([name, en, rule, lh, uses, sample, fs]) => `
  <div class="role-row">
    <div class="role-meta"><strong>${name}<span lang="en">${en}</span></strong>
      <dl><dt>大小</dt><dd><code>${rule}</code></dd><dt>行高</dt><dd>${lh}</dd><dt>用在哪</dt><dd>${uses}</dd></dl></div>
    <p class="role-sample" style="font-size:${fs}">${sample}</p>
  </div>`).join("");

// 段落寬度的尺標：36 格，一格一個字
document.querySelector(".md-ruler").innerHTML = Array.from({ length: 36 }, (_, i) => `<i>${(i + 1) % 6 === 0 ? i + 1 : ""}</i>`).join("");
