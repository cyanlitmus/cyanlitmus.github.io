// 電波玩具的標誌：幾何、座標換算，以及標誌自己的動作（天線、C、震動、訊號弧）。
// 圖形是 partials/signal-logo.njk，viewBox 3.3 -49.2 408.9 408.9，這裡的座標與長度都以它為單位
import { EASING_DECELERATE, EASING_GRADUAL, reducedMotionQuery } from "../js/runtime.js";

export const RING_CENTER = [200, 190]; // C 的圓心
export const ANTENNA_TIP = [297.9, -12.9]; // 楔形上端面的中點：電波從這裡出發
export const AXIS_VECTOR = [2 / Math.sqrt(29), -5 / Math.sqrt(29)]; // 軸線 5:2，往右上
export const AXIS_ANGLE = Math.atan2(AXIS_VECTOR[1], AXIS_VECTOR[0]); // 軸線的角度

const CHARGE_ARC_RADII = [20, 32, 44, 56];

export const toRadians = (degrees) => (degrees * Math.PI) / 180;

// 沿軸線移動：正數往外彈出，負數沉進平台
const moveAlongAxis = (distance, scale) =>
  `translate(${AXIS_VECTOR[0] * distance}px, ${AXIS_VECTOR[1] * distance}px) scale(${scale})`;

const getChargeArcPath = (radius) => {
  const halfAngle = toRadians(32);
  const center = [ANTENNA_TIP[0] + AXIS_VECTOR[0] * 6, ANTENNA_TIP[1] + AXIS_VECTOR[1] * 6];

  const getPoint = (angle) =>
    `${(center[0] + radius * Math.cos(angle)).toFixed(1)} ${(center[1] + radius * Math.sin(angle)).toFixed(1)}`;

  return `M${getPoint(AXIS_ANGLE - halfAngle)}A${radius} ${radius} 0 0 1 ${getPoint(AXIS_ANGLE + halfAngle)}`;
};

// viewBox 座標 → 視窗座標；pixelsPerUnit：1 個 viewBox 單位等於幾 px
export const createViewportConverter = (signalLogo) => {
  const viewBox = signalLogo.viewBox.baseVal;
  return ([unitX, unitY]) => {
    const rect = signalLogo.getBoundingClientRect();
    const pixelsPerUnit = rect.width / viewBox.width;
    return {
      x: rect.left + (unitX - viewBox.x) * pixelsPerUnit,
      y: rect.top + (unitY - viewBox.y) * pixelsPerUnit,
      pixelsPerUnit,
    };
  };
};

// 天線：按下時沉進平台，放開時沿軸線彈出去
export const createAntenna = (signalLogo) => {
  const logoWedge = signalLogo.querySelector(".logo-wedge");
  let releasedTransform = "none"; // 放開那一刻的姿勢：下一個動作從這裡接，連點時才不會一格一格跳
  let sinkAnimation = null;
  let recoilAnimation = null;

  // 按住：慢慢沉到底
  const sink = (durationMs) => {
    sinkAnimation = logoWedge.animate(
      [
        { transform: getComputedStyle(logoWedge).transform },
        { transform: moveAlongAxis(-6, 0.84), offset: 0.1 },
        { transform: moveAlongAxis(-16, 0.62) },
      ],
      { duration: durationMs, fill: "forwards" },
    );
  };

  const release = () => {
    releasedTransform = getComputedStyle(logoWedge).transform;
    sinkAnimation.cancel();
  };

  // 大招（isBurst）彈得更遠。hasWindUp：先蓄力，沉得更深、更久。holdRatio：蓄力 0～1，按住時已經沉到底，直接彈起
  const recoil = ({ isBurst, hasWindUp, holdRatio }) => {
    const kickDistance = 10 * (1 + holdRatio + (isBurst ? 0.6 : 0));
    const sinkDistance = hasWindUp ? 14 : 6 + 10 * holdRatio;
    const sinkScale = hasWindUp ? 0.7 : 0.84 - 0.22 * holdRatio;

    recoilAnimation?.cancel();
    recoilAnimation = logoWedge.animate(
      [
        { transform: releasedTransform },
        { transform: moveAlongAxis(-sinkDistance, sinkScale), offset: hasWindUp ? 0.4 : 0.2 },
        { transform: moveAlongAxis(kickDistance, 1.06), offset: hasWindUp ? 0.55 : 0.45 },
        { transform: "translate(0, 0) scale(1)" },
      ],
      { duration: hasWindUp ? 640 : 420, easing: EASING_DECELERATE },
    );
    releasedTransform = "none";
  };

  return { sink, release, recoil };
};

// C 轉一整圈。圓環轉過文字時，文字後面墊一塊底色，把圓環挖開（和標誌本身的留白同一個做法）
export const createRingSpinner = (signalLogo, contactSection) => {
  const logoRing = signalLogo.querySelector(".logo-ring");
  let latestSpin = null;

  return (delay) => {
    contactSection.classList.add("is-spinning");
    const spinAnimation = logoRing.animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(-360deg)" }],
      { duration: 900, delay, easing: EASING_GRADUAL },
    );

    // 還沒轉完又滿 10 次時，由後一圈收尾
    spinAnimation.onfinish = () => {
      if (spinAnimation === latestSpin) {
        contactSection.classList.remove("is-spinning");
      }
    };
    latestSpin = spinAnimation;
  };
};

// 標誌一震：接住訊號
export const shakeLogo = (signalLogo, delay, strength = 1) =>
  signalLogo.animate(
    [
      { transform: "translate(0, 0) scale(1)" },
      {
        transform: `translate(${-4 * strength}px, ${4 * strength}px) scale(${1 + 0.04 * strength})`,
      },
      { transform: `translate(${3 * strength}px, ${-3 * strength}px)` },
      { transform: "translate(0, 0) scale(1)" },
    ],
    { duration: 320, delay, easing: "ease-out" },
  );

// 充能：天線頂端外的 4 道同心訊號弧（像收訊格）。第一次充能時 4 道空槽一起出現
export const createChargeArcs = (signalLogo, highlightColor) => {
  const arcs = [];

  // 最外圈比天線頂端高 29 個單位，contact.css 的 --signal-logo-scale 和說明文字的下緣都替它留了位置
  const addEmptyArcs = (delay) =>
    CHARGE_ARC_RADII.forEach((radius, i) => {
      const arc = document.createElementNS("http://www.w3.org/2000/svg", "path");
      Object.entries({
        d: getChargeArcPath(radius),
        class: "signal-arc",
        fill: "none",
        "stroke-width": 7,
      }).forEach(([key, value]) => arc.setAttribute(key, value));

      signalLogo.appendChild(arc);
      arcs.push(arc);
      if (!reducedMotionQuery.matches) {
        arc.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 300,
          delay: delay + i * 60,
          fill: "backwards",
        });
      }
    });

  // level：亮起第幾道（1～4）
  const charge = (level, delay = 0) => {
    if (!arcs.length) {
      addEmptyArcs(delay);
    }

    const arc = arcs[level - 1];
    arc.classList.add("is-active");
    if (reducedMotionQuery.matches) {
      return;
    }
    arc.animate(
      [
        { transform: "scale(2.4)", opacity: 0, stroke: highlightColor },
        { transform: "scale(.9)", opacity: 1, stroke: highlightColor, offset: 0.45 },
        { transform: "scale(1)", opacity: 1, stroke: highlightColor, offset: 0.7 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 900, delay, easing: EASING_DECELERATE, fill: "backwards" },
    );
  };

  // 依序閃一下
  const flash = (delay) =>
    arcs.forEach((arc, i) =>
      arc.animate(
        [
          { stroke: highlightColor },
          { stroke: highlightColor, offset: 0.6 },
          { stroke: "currentColor" },
        ],
        { duration: 500, delay: delay + i * 90 },
      ),
    );

  return { charge, flash };
};
