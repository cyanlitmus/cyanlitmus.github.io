// 配色規範頁：色卡、分工、對比表、各段配色
// 色碼的正本在 src/css/style.css 的 :root；這裡要同步

// ---------- 色卡 ----------
// 對比門檻：3.5 以上文字可用（本站標準），3 以上大字與圖形
// 核心＋輔助：[token, 色碼, 名稱, 層級, 工作, 用在哪]
const NEED = [
  ["paper", "#f4f3f6", "紙白", "核心", "底色", ["全站底色", "深底上的主要文字"]],
  ["ink", "#000000", "黑", "核心", "文字與粗線", ["所有文字", "Swiss 粗線、黑按鈕、開發技能色帶、頁尾", "粉色上的字"]],
  ["signal", "#3d3249", "梅紫", "核心", "唯一的深色塊", ["Hero 色塊、封面底、頭像", "宇宙的回答、404 大字", "開發技能色帶 hover"]],
  ["marker", "#d4517e", "玫瑰粉", "核心", "記號與互動", ["區塊粗條、分頁籤、選中小方塊", "按鈕箭頭、hover、焦點框", "標誌楔形、信號玩具、年份大字"]],
  ["steel", "#66646f", "鋼灰", "核心", "淺底上的次要文字", ["英文副標、說明文字", "標誌圓環與平台", "程度量表的空格外框"]],
  ["rule", "#d3d1da", "細線灰", "核心", "裝飾線", ["細分隔線、構成圓", "低可視度標誌"]],
  ["mist", "#b8b6c4", "霧灰", "輔助", "深底上的次要文字", ["聯絡我、回首頁的英文", "開發技能色帶的英文說明", "宇宙回答後的英文"]],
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
    ["中文名揭幕色塊", "—", "signal", ""],
    ["英文名揭幕色塊", "—", "marker", ""],
    ["主視覺色塊、右上小方塊", "—", "signal／marker", ""],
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
    ["英文說明", "黑", "mist", ""],
    ["構成圓", "黑", "dim；hover：dim-signal", "底色換梅紫時跟著換"],
  ]],
  ["聯絡", "Contact", [
    ["標誌", "紙白", "steel 圓環與平台＋marker 楔形", "灰階下只差 1.46；需要灰階時用單色版"],
    ["聯絡我按鈕", "黑", "paper 字、mist 英文；hover：marker 底＋ink 字", ""],
    ["信號按鈕、連擊數", "紙白", "ink 框、marker 陰影；連擊數 marker", ""],
    ["宇宙回話", "紙白", "marker 小字", "3.60，過 3.5"],
    ["宇宙回答後", "梅紫", "paper 字、mist 英文、dim-signal 構成圓；歌曲連結 hover marker", ""],
    ["爆發動畫", "—", "marker／signal／ink；回答後 marker／paper／ink", "main.js 讀 CSS 色票"],
  ]],
  ["其他頁", "Other pages", [
    ["開發技能頁標題英文、404 大字", "紙白", "signal", ""],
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
