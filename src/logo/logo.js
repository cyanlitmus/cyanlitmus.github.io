// Logo 設計稿頁：尺寸測試、匯出 SVG／PNG

// 尺寸測試
document.querySelectorAll(".ladder").forEach((el) => {
  [16, 24, 32, 48, 64, 96, 128].forEach((s) => {
    el.insertAdjacentHTML(
      "beforeend",
      `<figure><svg width="${s}" height="${s}"><use href="#${el.dataset.sym}"/></svg>${s}px</figure>`,
    );
  });
});

// 匯出：組出獨立的 SVG（顏色寫死，不依賴本頁 CSS）
const COLORS = {
  // 彩色：粉色楔形固定
  primary: { bg: null, fg: "#66646f", wedge: "#d4517e" }, // 主案：鋼灰
  plum: { bg: "#3d3249", fg: "#f4f3f6", wedge: "#d4517e" }, // 深梅紫底
  // 單色：三個元素同色
  mono: { bg: null, fg: "#000000", wedge: "#000000" }, // 單色黑
  black: { bg: "#000000", fg: "#f4f3f6", wedge: "#f4f3f6" }, // 反白
  lowvis: { bg: "#f4f3f6", fg: "#d3d1da", wedge: "#d3d1da" }, // 低可視度
};

// 取出標誌的圖形，把 CSS 變數與 currentColor 換成指定的顏色
function symbolInner(id, { fg, wedge }) {
  const sym = document.getElementById("m-" + id);
  const clone = sym.cloneNode(true);
  // 用 style 掛 --logo-wedge-color 的元素：粉色楔形（填色；有描邊寬度的也一起描邊，圓角靠描邊做出來）
  clone.querySelectorAll("[style]").forEach((n) => {
    n.removeAttribute("style");
    n.setAttribute("fill", wedge);
    if (n.hasAttribute("stroke-width")) {
      n.setAttribute("stroke", wedge);
    }
  });

  return {
    body: clone.innerHTML.replaceAll("currentColor", fg),
    viewBox: sym.getAttribute("viewBox"),
  };
}

// v：標誌（cl、cl-bold）或成品（icon、avatar）。c：COLORS 的配色，成品的配色固定
function buildSVG(v, c) {
  if (v === "icon") {
    // 小尺寸版；位置對齊 16px 像素格（平台上緣第 10 像素、圓環左緣第 1 像素）
    const m = symbolInner("cl-bold", COLORS.mono); // 單色黑：網站 favicon 用的配色
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#f4f3f6"/><svg x="6.25" y="3.865" width="87.5" height="87.5" viewBox="${m.viewBox}">${m.body}</svg></svg>`;
  }

  if (v === "avatar") {
    const m = symbolInner("cl", COLORS.primary);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f4f3f6"/><circle cx="50" cy="50" r="48.5" fill="none" stroke="#000" stroke-width="3"/><svg x="21" y="21" width="58" height="58" viewBox="${m.viewBox}">${m.body}</svg></svg>`;
  }

  const col = COLORS[c];
  const m = symbolInner(v, col);
  if (!col.bg) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.viewBox}">${m.body}</svg>`;
  }

  // 有底色：外加 14% 留白
  const [x, y, w, h] = m.viewBox.split(" ").map(Number);
  const pad = w * 0.14;
  const [left, top, width, height] = [x - pad, y - pad, w + pad * 2, h + pad * 2];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${col.bg}"/>${m.body}</svg>`;
}

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.querySelectorAll(".dl button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const { v, c, png } = btn.dataset;
    const svg = buildSVG(v, c);
    const name = `climus-logo-${v}${c ? "-" + c : ""}`;
    if (!png) {
      download(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`);
      return;
    }

    const size = Number(png);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = size;
      cv.getContext("2d").drawImage(img, 0, 0, size, size);
      cv.toBlob((b) => download(b, `${name}-${size}.png`), "image/png");
    };

    // 有些瀏覽器不會把沒有寬高的 SVG 畫進 canvas，所以先補上
    const sized = svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sized);
  });
});
