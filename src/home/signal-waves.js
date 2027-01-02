// 電波層：在聯絡區的底色之上、文字之下，電波掃過時字都看得見。
// 電波全部畫在一張和視窗一樣大的 canvas 上，播完、電波層離開畫面或頁面隱藏時釋放，下一道電波再建立。
// 座標原點是天線頂端，x 軸是軸線（往外為正），長度單位是 viewBox 座標
//   { draw 畫法, color, duration, delay, from 和 to 前進的起訖, lineWidth 粗細, halfAngle 半張角（弧度）, zIndex 前後順序 }
import { getPixelRatio, releaseCanvas } from "./signal-canvas.js";
import { ANTENNA_TIP, AXIS_ANGLE } from "./signal-logo.js";

export const BEAM_WIDTH = 70; // 主光束起點的寬，BEAM_FLARE_RATIO 以它為準
const BEAM_FLARE_RATIO = 0.12; // 光束每前進 1 單位，單邊變寬多少（天線兩條斜邊的張開程度）

const easeOut = (progress) => 1 - (1 - progress) ** 2.4;

// ===== 畫法：progress 是進度 0～1 =====
// 光束：先射到底，再往中線收細
export const drawBeam = (context, wave, progress) => {
  const distance = wave.to * easeOut(Math.min(progress / 0.4, 1));
  const thinRatio = progress < 0.4 ? 1 : (1 - (progress - 0.4) / 0.6) ** 2;
  const startX = -60; // 起點藏在天線後面，接縫才看不出來
  const flareRatio = (BEAM_FLARE_RATIO * thinRatio * wave.lineWidth) / BEAM_WIDTH;
  const nearHalfWidth = (wave.lineWidth / 2) * thinRatio + startX * flareRatio;
  const farHalfWidth = nearHalfWidth + (distance - startX) * flareRatio;
  context.beginPath();
  context.moveTo(startX, -nearHalfWidth);
  context.lineTo(distance, -farHalfWidth);
  context.lineTo(distance, farHalfWidth);
  context.lineTo(startX, nearHalfWidth);
  context.fill();
};

const strokeArc = (context, { from, to, halfAngle }, progress, lineWidth) => {
  context.lineWidth = lineWidth;
  context.beginPath();
  context.arc(0, 0, from + (to - from) * progress, -halfAngle, halfAngle);
  context.stroke();
};

// 往內收的圓弧：從細變粗
export const drawInward = (context, wave, progress) =>
  strokeArc(context, wave, progress ** 1.8, wave.lineWidth * Math.min(1, progress * 3));

// 往外的圓弧。不淡出，越遠越細直到消失
export const drawOutward = (context, wave, progress) =>
  strokeArc(context, wave, progress, Math.max(0.01, wave.lineWidth * (1 - progress ** 3)));

// ===== 電波層 =====
// onLeave：整層離開畫面時呼叫
export const createWaveLayer = ({ contactSection, toViewport, onLeave }) => {
  // 往上多延伸一個畫面，下緣貼齊聯絡區並裁切，所以不會撐大頁面
  const layer = document.createElement("div");
  layer.className = "signal-wave";
  layer.setAttribute("aria-hidden", "true");
  contactSection.prepend(layer);

  let waves = [];
  let canvas = null;
  let frameId = 0;
  let isVisible = false;

  const releaseWaves = () => {
    cancelAnimationFrame(frameId);
    waves = [];
    if (canvas) {
      releaseCanvas(canvas);
      canvas = null;
    }
  };

  // 剛建立，或視窗大小變了
  const fitCanvas = (pixelRatio) => {
    const width = Math.round(innerWidth * pixelRatio);
    const height = Math.round(innerHeight * pixelRatio);
    if (canvas.width === width && canvas.height === height) {
      return;
    }
    canvas.width = width;
    canvas.height = height;
    Object.assign(canvas.style, { width: `${innerWidth}px`, height: `${innerHeight}px` });
  };

  const drawFrame = () => {
    const now = performance.now();
    waves = waves.filter((wave) => now < wave.startTime + wave.duration);
    if (!waves.length) {
      releaseWaves();
      return;
    }

    frameId = requestAnimationFrame(drawFrame);
    const context = canvas.getContext("2d");
    const pixelRatio = getPixelRatio();
    fitCanvas(pixelRatio);

    const layerRect = layer.getBoundingClientRect();
    canvas.style.transform = `translate(${-layerRect.left}px, ${-layerRect.top}px)`;
    const { x, y, pixelsPerUnit } = toViewport(ANTENNA_TIP);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      pixelRatio * pixelsPerUnit,
      0,
      0,
      pixelRatio * pixelsPerUnit,
      x * pixelRatio,
      y * pixelRatio,
    );
    context.rotate(AXIS_ANGLE);
    waves
      .sort((a, b) => a.zIndex - b.zIndex)
      .forEach((wave) => {
        const progress = (now - wave.startTime) / wave.duration;
        if (progress < 0) {
          return;
        }
        context.strokeStyle = context.fillStyle = wave.color;
        wave.draw(context, wave, progress);
      });
  };

  const addWaves = (...newWaves) => {
    // 宇宙的回話會延遲，送到時訪客可能已經離開
    if (document.hidden || !isVisible) {
      return;
    }
    const now = performance.now();
    waves.push(
      ...newWaves.map(({ delay = 0, ...wave }) => ({ zIndex: 1, ...wave, startTime: now + delay })),
    );
    if (canvas) {
      return;
    }
    canvas = document.createElement("canvas");
    layer.appendChild(canvas);
    frameId = requestAnimationFrame(drawFrame);
  };

  // 電波飛出聯絡區的範圍也算在電波層裡，所以整層離開畫面時，已經看不到任何電波
  new IntersectionObserver((entries) => {
    isVisible = entries.at(-1).isIntersecting;
    if (!isVisible) {
      onLeave();
      releaseWaves();
    }
  }).observe(layer);

  return { addWaves, releaseWaves };
};
