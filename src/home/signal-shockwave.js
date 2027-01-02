// 衝擊波（每 100 次）：幾道粗圓環從 C 的外緣掃過整個畫面，不會蓋住標誌。
// 畫在一張和視窗一樣大的 canvas 上。圓環直徑是螢幕對角線的兩倍，若做成元素再縮放，
// 手機（3 倍螢幕）每道要配置約 100 MB 的貼圖，三道同時出現就會卡住
import { EASING_DECELERATE } from "../js/runtime.js";
import { getPixelRatio, releaseCanvas } from "./signal-canvas.js";
import { RING_CENTER } from "./signal-logo.js";

export const createShockwave = ({ colors, toViewport }) => {
  // 固定在視窗上，蓋過整個畫面
  const layer = document.createElement("div");
  layer.className = "signal-effects";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const ringColors = [colors.rose, colors.indigo, colors.graphite];

  const launchShockwave = (delay, ringCount = 3) => {
    if (document.hidden) {
      return;
    }
    const { x, y, pixelsPerUnit } = toViewport(RING_CENTER);
    const width = innerWidth;
    const height = innerHeight;

    const diameter = 2 * Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const startScale = Math.min(0.5, (2 * 156 * pixelsPerUnit) / diameter); // C 的外緣（半徑 148），加上圓環自己的粗細
    const pixelRatio = getPixelRatio();
    const canvas = document.createElement("canvas");
    canvas.className = "signal-effect";
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    Object.assign(canvas.style, { left: 0, top: 0, width: `${width}px`, height: `${height}px` });
    layer.appendChild(canvas);
    const context = canvas.getContext("2d");
    context.scale(pixelRatio, pixelRatio);

    // 沒有對象的動畫，只用來計時：delay 和 easing 交給瀏覽器算
    const rings = Array.from({ length: ringCount }, (_, i) => {
      const animation = new Animation(
        new KeyframeEffect(null, null, {
          duration: 1100,
          delay: delay + i * 140,
          easing: EASING_DECELERATE,
        }),
      );

      animation.play();
      return { animation, color: ringColors[i % ringColors.length] };
    });

    const drawRings = () => {
      if (!canvas.isConnected) {
        return; // 頁面隱藏時已經釋放
      }
      context.clearRect(0, 0, width, height);
      let isPlaying = false;
      rings.forEach(({ animation, color }) => {
        if (animation.playState !== "finished") {
          isPlaying = true;
        }
        const progress = animation.effect.getComputedTiming().progress; // 還沒開始和播完都是 null，不畫
        if (progress === null) {
          return;
        }
        // 大小：C 的外緣 → .55 → 1
        const scale =
          progress < 0.6
            ? startScale + ((0.55 - startScale) * progress) / 0.6
            : 0.55 + (0.45 * (progress - 0.6)) / 0.4;
        const lineWidth = diameter * 0.018 * scale;
        context.globalAlpha = progress < 0.6 ? 1 : (1 - progress) / 0.4; // 後段淡出
        context.strokeStyle = color;
        context.lineWidth = lineWidth;
        context.beginPath();
        context.arc(x, y, (diameter * scale - lineWidth) / 2, 0, 2 * Math.PI);
        context.stroke();
      });

      if (isPlaying) {
        requestAnimationFrame(drawRings);
      } else {
        releaseCanvas(canvas);
      }
    };

    drawRings();
  };

  const releaseShockwaves = () => layer.querySelectorAll("canvas").forEach(releaseCanvas);

  return { launchShockwave, releaseShockwaves };
};
