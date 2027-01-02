// 聯絡區的電波玩具「平台上的天線」。這裡負責按壓、計數與自動發送，其餘在：
//   signal-logo.js 標誌的幾何與動作｜signal-launcher.js 各種電波的參數與時機｜signal-waves.js 電波層，負責畫
//   signal-shockwave.js 衝擊波｜signal-replies.js 宇宙的回話與回答｜signal-canvas.js canvas 工具
//
// 每按一次：粉色天線壓進平台再彈起，沿 5:2 軸線送出一道圓弧。一次只送一道。
//   十下是一輪，第十下是大招。每一輪抽一次扇面的走法，所以整串的輪廓是整齊的；每一下抽一次顏色和粗細。
//   連點時照手速等距送出。圓弧都同心，快的追過慢的也不會交叉。
//   按住不放可以蓄力：天線慢慢沉下去、電波往頂端收攏，放開時射得更遠。
// 每 10 次的大招：光束，後面跟著一道大圓弧；C 轉一整圈、計數器反白。
// 50～450 宇宙回話，每 100 次充能。第 500 次宇宙給出回答：一首歌（訪客自己點開，新分頁），
//   之後天線自己持續發送訊號，按鈕變成「停止發射」，按下就停。
import { EASING_DECELERATE, reducedMotionQuery } from "../js/runtime.js";
import { createLauncher } from "./signal-launcher.js";
import { createAntenna, createRingSpinner, createViewportConverter } from "./signal-logo.js";
import { createReplies } from "./signal-replies.js";
import { createShockwave } from "./signal-shockwave.js";
import { createWaveLayer } from "./signal-waves.js";

const COMBO_INTERVAL_MS = 450; // 兩次按壓短於這個時間算連點
const HOLD_MIN_MS = 250; // 按住超過才算蓄力
const HOLD_MAX_MS = 1100; // 蓄滿
const HOLD_GATHER_INTERVAL_MS = 240;
const AUTO_SEND_INTERVAL_MS = 2400;
const DUPLICATE_CLICK_MS = 100; // 放開時發射過，這段時間內的 click 是同一次按壓

// 顏色讀 CSS 色票，不寫死
const readColors = () => {
  const rootStyle = getComputedStyle(document.documentElement);
  const readColor = (name) => rootStyle.getPropertyValue(`--palette-${name}`).trim();
  return {
    rose: readColor("rose-50"),
    indigo: readColor("indigo-80"),
    graphite: readColor("graphite"),
    paper: readColor("gray-10"),
    gray: readColor("gray-40"),
    darkGray: readColor("gray-60"),
  };
};

// 計數器跳一下，大招時反白
const popCount = (signalCount, isBurst, colors) => {
  const { color, fontSize } = getComputedStyle(signalCount);
  // 計數器本身已經很大時（寬螢幕），放大的幅度收小
  const isLargeCount = parseFloat(fontSize) > 50;
  const [popScale, tapScale] = isLargeCount ? [1.35, 1.12] : [1.6, 1.25];
  const poppedKeyframe = {
    transform: `scale(${popScale})`,
    background: colors.rose,
    color: colors.paper,
  };
  signalCount.animate(
    isBurst
      ? [
          poppedKeyframe,
          { ...poppedKeyframe, offset: 0.3 },
          { transform: "scale(1)", background: "transparent", color },
        ]
      : [{ transform: `scale(${tapScale})` }, { transform: "scale(1)" }],
    { duration: isBurst ? 600 : 320, easing: EASING_DECELERATE },
  );
};

// 蓄力：按住時天線下沉、電波收攏。end 回傳蓄力的比例 0～1，沒有按住時是 0
const createHold = ({ antenna, gather }) => {
  let hold = null; // 按住時才有值

  const start = () => {
    if (hold || reducedMotionQuery.matches) {
      return;
    }
    antenna.sink(HOLD_MAX_MS);
    hold = {
      startTime: performance.now(),
      timer: setTimeout(() => {
        gather();
        hold.timer = setInterval(gather, HOLD_GATHER_INTERVAL_MS);
      }, HOLD_MIN_MS),
    };
  };

  const end = () => {
    if (!hold) {
      return 0;
    }
    const { startTime, timer } = hold;
    hold = null;
    antenna.release();
    clearTimeout(timer); // setTimeout 和 setInterval 共用編號，一次清掉
    return Math.max(
      0,
      Math.min((performance.now() - startTime - HOLD_MIN_MS) / (HOLD_MAX_MS - HOLD_MIN_MS), 1),
    );
  };

  return { start, end, isHolding: () => Boolean(hold) };
};

// 持續發送：畫面上看得到標誌時，定時自己送一道，九道是一輪。會一直動的東西要能停，所以按鈕暫時變成停止鈕
const createAutoSend = ({ signalButton, signalLogo, launcher }) => {
  const launchLabel = signalButton.textContent;
  let timer = 0; // 自動發送中才有值

  const start = () => {
    let step = 0;
    signalButton.textContent = "停止發射";
    timer = setInterval(() => {
      const rect = signalLogo.getBoundingClientRect();
      if (document.hidden || rect.bottom < 0 || rect.top > innerHeight) {
        return;
      }
      step = (step % 9) + 1;
      if (step === 1) {
        launcher.changeFanPath();
      }
      launcher.launchWave(step, 0);
    }, AUTO_SEND_INTERVAL_MS);
  };

  const stop = () => {
    clearInterval(timer);
    timer = 0;
    signalButton.textContent = launchLabel;
  };

  return { start, stop, isSending: () => Boolean(timer) };
};

export const initSignal = () => {
  const signalButton = document.querySelector(".signal-button");
  const contactSection = signalButton.closest(".contact");
  const signalLogo = contactSection.querySelector(".signal-logo");
  const signalCount = contactSection.querySelector(".signal-count");

  const colors = readColors();
  const toViewport = createViewportConverter(signalLogo);
  const { addWaves, releaseWaves } = createWaveLayer({
    contactSection,
    toViewport,
    onLeave: () => hold.end(),
  });
  const { launchShockwave, releaseShockwaves } = createShockwave({ colors, toViewport });
  const launcher = createLauncher({ contactSection, colors, toViewport, addWaves });
  const antenna = createAntenna(signalLogo);
  const spinRing = createRingSpinner(signalLogo, contactSection);
  const hold = createHold({ antenna, gather: launcher.gatherForHold });
  const autoSend = createAutoSend({ signalButton, signalLogo, launcher });
  const replyToPress = createReplies({
    contactSection,
    signalLogo,
    colors,
    receiveWaves: launcher.receiveWaves,
    launchShockwave,
    onAnswered: autoSend.start,
  });

  let pressCount = 0;
  let comboCount = 0;
  let lastPressTime = 0;
  let holdLaunchTime = -Infinity; // 上一次蓄力發射的時間

  // holdRatio：蓄力 0～1
  const handlePress = (holdRatio) => {
    const now = performance.now();
    // 連點中的不算，否則一路按到第 500 次的人會不小心關掉
    if (autoSend.isSending() && now - lastPressTime > COMBO_INTERVAL_MS) {
      autoSend.stop();
      return;
    }
    pressCount += 1;
    comboCount = !holdRatio && now - lastPressTime < COMBO_INTERVAL_MS ? comboCount + 1 : 0;
    lastPressTime = now;
    signalCount.textContent = `×${pressCount}`;
    replyToPress(pressCount);
    if (reducedMotionQuery.matches) {
      return;
    }

    const step = pressCount % 10; // 這一輪的第幾下，0 是大招
    const isBurst = step === 0;
    const isCombo = comboCount > 0;
    const hasWindUp = isBurst && !isCombo; // 大招的蓄力。連點時不停頓，節奏才接得上
    const launchDelay = hasWindUp ? 240 : 90;

    popCount(signalCount, isBurst, colors);
    antenna.recoil({ isBurst, hasWindUp, holdRatio });
    if (step === 1) {
      launcher.changeFanPath();
    }

    if (!isBurst) {
      const delay = launcher.getLaunchDelay(launchDelay, isCombo);
      if (delay !== null) {
        launcher.launchWave(step, delay, holdRatio);
      }
      return;
    }

    // 每 10 次：收攏 → 大招射出畫面，C 轉一整圈
    if (hasWindUp) {
      launcher.gatherForBurst();
    }
    launcher.launchBurst(launchDelay);
    spinRing(launchDelay);
  };

  // 切換分頁、前往別頁時全部釋放，上一頁回來的頁面不會留著畫到一半的 canvas。
  // 次數、訊號弧與底色都在 DOM 上，不受影響。兩個事件都聽：不是每個瀏覽器換頁時都會送出 visibilitychange
  const releaseEffects = () => {
    hold.end();
    releaseWaves();
    releaseShockwaves();
  };
  addEventListener("pagehide", releaseEffects);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      releaseEffects();
    }
  });

  // 滑鼠左鍵、觸控、空白鍵都能按住。有蓄力時在放開的當下就發射：觸控長按之後，有些瀏覽器不會再送出 click
  signalButton.addEventListener("pointerdown", (event) => {
    if (event.isPrimary && event.button === 0) {
      hold.start();
    }
  });

  signalButton.addEventListener("pointerup", () => {
    const holdRatio = hold.end();
    if (!holdRatio) {
      return;
    }
    holdLaunchTime = performance.now();
    handlePress(holdRatio);
  });

  ["pointerleave", "pointercancel", "blur"].forEach((type) =>
    signalButton.addEventListener(type, hold.end),
  );
  // 觸控長按不要跳出選單
  signalButton.addEventListener("contextmenu", (event) => {
    if (hold.isHolding()) {
      event.preventDefault();
    }
  });

  signalButton.addEventListener("keydown", (event) => {
    if (event.key === " " && !event.repeat) {
      hold.start();
    }
  });

  signalButton.addEventListener("click", () => {
    // 同一次按壓，pointerup 已經發射過
    if (performance.now() - holdLaunchTime < DUPLICATE_CLICK_MS) {
      return;
    }
    handlePress(hold.end()); // 空白鍵的 click 在放開時才來，蓄力在這裡結算
  });
};
