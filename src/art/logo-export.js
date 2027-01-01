// 標誌的下載：組出獨立的 SVG 或 PNG，顏色寫死在檔案裡，不依賴網站的 CSS

const readColor = (name) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--palette-${name}`).trim();

// 每種配色使用的色票。background 為 null 時背景透明
const COLORWAYS = {
  primary: { background: null, foreground: "graphite", wave: "cyan-40" },
  graphite: { background: "graphite", foreground: "white", wave: "cyan-40" },
  indigo: { background: "indigo-80", foreground: "white", wave: "cyan-40" },
  reaction: { background: null, foreground: "graphite", wave: "rose-50" },
  mono: { background: null, foreground: "graphite", wave: "graphite" },
  reversed: { background: "graphite", foreground: "white", wave: "white" },
};
const PADDING_RATIO = 0.14; // 有底色時，四周的留白占標誌畫布的比例
const ICON_RATIO = 0.875; // 網站圖示裡標誌畫布的比例，和 favicon.svg 相同
const ICON_SIZE = 100;

// 取出標誌的圖形，把 class 與 currentColor 換成指定的顏色
const getLogoMarkup = ({ foreground, wave }) => {
  const logo = document.querySelector("#logo-mark .logo");
  const clone = logo.cloneNode(true);
  clone
    .querySelectorAll(".logo-wave")
    .forEach((node) => node.setAttribute("fill", readColor(wave)));
  clone.querySelectorAll("[class]").forEach((node) => node.removeAttribute("class"));
  return {
    body: clone.innerHTML.replaceAll("currentColor", readColor(foreground)),
    viewBox: logo.getAttribute("viewBox"),
  };
};

// variant：標誌（logo）或網站圖示（icon）
const buildSvg = (variant, colorway) => {
  const colors = COLORWAYS[colorway];
  const { body, viewBox } = getLogoMarkup(colors);
  const open = '<svg xmlns="http://www.w3.org/2000/svg"';
  if (!colors.background) {
    return `${open} viewBox="${viewBox}">${body}</svg>`;
  }

  const background = readColor(colors.background);
  if (variant === "icon") {
    const size = ICON_SIZE * ICON_RATIO;
    const offset = (ICON_SIZE - size) / 2;
    return `${open} viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}"><rect width="${ICON_SIZE}" height="${ICON_SIZE}" fill="${background}"/><svg x="${offset}" y="${offset}" width="${size}" height="${size}" viewBox="${viewBox}">${body}</svg></svg>`;
  }

  const [x, y, width, height] = viewBox.split(" ").map(Number);
  const padding = width * PADDING_RATIO;
  const box = [x - padding, y - padding, width + padding * 2, height + padding * 2];
  return `${open} viewBox="${box.join(" ")}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${background}"/>${body}</svg>`;
};

const download = (blob, name) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

const downloadLogo = async ({ variant, colorway, pngSize }) => {
  const svg = buildSvg(variant, colorway);
  const name = `climus-${variant}-${colorway}`;
  if (!pngSize) {
    download(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`);
    return;
  }

  const size = Number(pngSize);
  const image = new Image();
  // 有些瀏覽器不會把沒有寬高的 SVG 畫進 canvas，所以先補上
  const sizedSvg = svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sizedSvg);
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d").drawImage(image, 0, 0, size, size);
  canvas.toBlob((blob) => download(blob, `${name}-${size}.png`), "image/png");
};

export const initLogoDownloads = () => {
  document.querySelectorAll(".art-downloads button").forEach((button) => {
    button.addEventListener("click", () => downloadLogo(button.dataset));
  });
};
