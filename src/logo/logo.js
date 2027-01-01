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
  primary: { background: null, foreground: "#14171a", wave: "#1cc4dc" },
  graphite: { background: "#14171a", foreground: "#ffffff", wave: "#1cc4dc" },
  indigo: { background: "#18325f", foreground: "#ffffff", wave: "#1cc4dc" },
  reaction: { background: null, foreground: "#14171a", wave: "#f0416f" },
  mono: { background: null, foreground: "#14171a", wave: "#14171a" },
  reversed: { background: "#14171a", foreground: "#ffffff", wave: "#ffffff" },
};

// 取出標誌的圖形，把 class 與 currentColor 換成指定的顏色
const getSymbolMarkup = ({ foreground, wave }) => {
  const symbolElement = document.getElementById("m-logo");
  const clone = symbolElement.cloneNode(true);
  clone.querySelectorAll(".logo-wave").forEach((node) => node.setAttribute("fill", wave));
  clone.querySelectorAll("[class]").forEach((node) => node.removeAttribute("class"));

  return {
    body: clone.innerHTML.replaceAll("currentColor", foreground),
    viewBox: symbolElement.getAttribute("viewBox"),
  };
};

// variant：標誌（logo）或網站圖示（icon）。colorway：COLORS 的配色，網站圖示的配色固定
const buildSVG = (variant, colorway) => {
  if (variant === "icon") {
    const symbol = getSymbolMarkup(COLORS.graphite);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#14171a"/><svg x="6.25" y="6.25" width="87.5" height="87.5" viewBox="${symbol.viewBox}">${symbol.body}</svg></svg>`;
  }

  const colors = COLORS[colorway];
  const symbol = getSymbolMarkup(colors);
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
    const name = `climus-${variant}${colorway ? "-" + colorway : ""}`;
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
