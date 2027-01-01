// Logo 設計稿頁：尺寸測試、匯出 SVG／PNG

// 尺寸測試
document.querySelectorAll(".ladder").forEach((element) => {
  [16, 24, 32, 48, 64, 96, 128].forEach((size) => {
    element.insertAdjacentHTML(
      "beforeend",
      `<figure><svg width="${size}" height="${size}"><use href="#${element.dataset.symbol}"/></svg>${size}px</figure>`,
    );
  });
});

// 匯出：組出獨立的 SVG（顏色寫死，不依賴本頁 CSS）
const COLORS = {
  // 彩色：紅色楔形固定
  primary: { background: null, foreground: "#66646f", wedge: "#f0416f" }, // 主案：鋼灰
  indigo: { background: "#18325f", foreground: "#f3f5f6", wedge: "#f0416f" }, // 群青底
  // 單色：三個元素同色
  mono: { background: null, foreground: "#14171a", wedge: "#14171a" }, // 單色黑
  black: { background: "#14171a", foreground: "#f3f5f6", wedge: "#f3f5f6" }, // 反白
  lowvis: { background: "#f3f5f6", foreground: "#d3d1da", wedge: "#d3d1da" }, // 低可視度
};

// 取出標誌的圖形，把 CSS 變數與 currentColor 換成指定的顏色
const getSymbolMarkup = (id, { foreground, wedge }) => {
  const symbolElement = document.getElementById("m-" + id);
  const clone = symbolElement.cloneNode(true);
  // 用 style 掛 --logo-wedge-color 的元素：紅色楔形（填色；有描邊寬度的也一起描邊，圓角靠描邊做出來）
  clone.querySelectorAll("[style]").forEach((node) => {
    node.removeAttribute("style");
    node.setAttribute("fill", wedge);
    if (node.hasAttribute("stroke-width")) {
      node.setAttribute("stroke", wedge);
    }
  });

  return {
    body: clone.innerHTML.replaceAll("currentColor", foreground),
    viewBox: symbolElement.getAttribute("viewBox"),
  };
};

// variant：標誌（cl、cl-bold）或成品（icon、avatar）。colorway：COLORS 的配色，成品的配色固定
const buildSVG = (variant, colorway) => {
  if (variant === "icon") {
    // 小尺寸版；位置對齊 16px 像素格（平台上緣第 10 像素、圓環左緣第 1 像素）
    const symbol = getSymbolMarkup("cl-bold", COLORS.mono); // 單色黑：網站 favicon 用的配色
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#f3f5f6"/><svg x="6.25" y="3.865" width="87.5" height="87.5" viewBox="${symbol.viewBox}">${symbol.body}</svg></svg>`;
  }

  if (variant === "avatar") {
    const symbol = getSymbolMarkup("cl", COLORS.primary);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#f3f5f6"/><circle cx="50" cy="50" r="48.5" fill="none" stroke="#14171a" stroke-width="3"/><svg x="21" y="21" width="58" height="58" viewBox="${symbol.viewBox}">${symbol.body}</svg></svg>`;
  }

  const colors = COLORS[colorway];
  const symbol = getSymbolMarkup(variant, colors);
  if (!colors.background) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${symbol.viewBox}">${symbol.body}</svg>`;
  }

  // 有底色：外加 14% 留白
  const [x, y, viewBoxWidth, viewBoxHeight] = symbol.viewBox.split(" ").map(Number);
  const padding = viewBoxWidth * 0.14;
  const [left, top, width, height] = [
    x - padding,
    y - padding,
    viewBoxWidth + padding * 2,
    viewBoxHeight + padding * 2,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${colors.background}"/>${symbol.body}</svg>`;
};

const download = (blob, name) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

document.querySelectorAll(".dl button").forEach((button) => {
  button.addEventListener("click", () => {
    const { variant, colorway, pngSize } = button.dataset;
    const svg = buildSVG(variant, colorway);
    const name = `climus-logo-${variant}${colorway ? "-" + colorway : ""}`;
    if (!pngSize) {
      download(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`);
      return;
    }

    const size = Number(pngSize);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.getContext("2d").drawImage(image, 0, 0, size, size);
      canvas.toBlob((pngBlob) => download(pngBlob, `${name}-${size}.png`), "image/png");
    };

    // 有些瀏覽器不會把沒有寬高的 SVG 畫進 canvas，所以先補上
    const sizedSvg = svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sizedSvg);
  });
});
