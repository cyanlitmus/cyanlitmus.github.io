// 聯絡區的電波玩具「平台上的天線」
//
// 圖形是 partials/signal-logo.njk，viewBox 3.3 -49.2 408.9 408.9。
// 每按一次：粉色天線壓進平台再彈起，沿 5:2 軸線送出一道圓弧。一次只送一道。
//   十下是一輪，第十下是大招。每一輪抽一次扇面的走法（FAN_PATHS），所以整串的輪廓是整齊的；
//   每一下抽一次顏色（pickWaveColor）和粗細，細的快、粗的慢（launchWave）。
//   連點時照手速等距送出。圓弧都同心，快的追過慢的也不會交叉。
//   按住不放可以蓄力：天線慢慢沉下去、電波往頂端收攏，放開時射得更遠。
// 每 10 次的大招（launchBurst）：光束，後面跟著一道大圓弧；C 轉一整圈、計數器反白。
// 50～450 宇宙回話：波前反方向收回來被 C 接住，標誌一震，台詞才出現。
// 每 100 次（充能）：接住訊號的瞬間，衝擊波從 C 掃過整個畫面，天線頂端多亮一道訊號弧（4 道滿格）。
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）；
//   同時聯絡區整塊由下往上換成群青底、標誌反白，底色不會再變回去。之後天線自己持續發送訊號，按鈕變成「停止發射」，按下就停。
import {
  EASING_DECELERATE,
  EASING_GRADUAL,
  EASING_STANDARD,
  reducedMotionQuery,
} from "../js/runtime.js";

export const initSignal = () => {
  const signalButton = document.querySelector(".signal-button");
  const contactSection = signalButton.closest(".contact");
  const signalLogo = contactSection.querySelector(".signal-logo");
  const logoRing = signalLogo.querySelector(".logo-ring");
  const logoWedge = signalLogo.querySelector(".logo-wedge");
  const signalCount = contactSection.querySelector(".signal-count");
  const signalReply = contactSection.querySelector(".signal-reply");
  // 顏色讀 CSS 色票，不寫死
  const rootStyle = getComputedStyle(document.documentElement);

  const [ROSE_50, INDIGO_80, GRAPHITE, GRAY_10, GRAY_40, GRAY_60] = [
    "--palette-rose-50",
    "--palette-indigo-80",
    "--palette-graphite",
    "--palette-gray-10",
    "--palette-gray-40",
    "--palette-gray-60",
  ].map((name) => rootStyle.getPropertyValue(name).trim());
  const COMBO_INTERVAL_MS = 450; // 兩次按壓短於這個時間算連點
  let palette = [ROSE_50, INDIGO_80, GRAPHITE]; // 回答之後換成 [PINK, PAPER, INK]（群青底上看得見）
  let pressCount = 0;
  let comboCount = 0;
  let lastPressTime = 0;
  let latestSpin = null;
  let autoSendTimer = 0; // 自動發送中才有值

  // 標誌幾何（viewBox 座標）
  const VIEW_BOX = signalLogo.viewBox.baseVal;
  const RING_CENTER = [200, 190]; // C 的圓心
  const ANTENNA_TIP = [297.9, -12.9]; // 楔形上端面的中點：電波從這裡出發
  const AXIS_VECTOR = [2 / Math.sqrt(29), -5 / Math.sqrt(29)]; // 軸線 5:2，往右上
  const AXIS_ANGLE = Math.atan2(AXIS_VECTOR[1], AXIS_VECTOR[0]); // 軸線的角度

  // 電波層：在聯絡區的底色之上、文字之下，電波掃過時字都看得見。
  // 往上多延伸一個畫面，下緣貼齊聯絡區並裁切，所以不會撐大頁面
  const waveLayer = document.createElement("div");
  waveLayer.className = "signal-wave";
  waveLayer.setAttribute("aria-hidden", "true");
  contactSection.prepend(waveLayer);
  // 衝擊波層：固定在視窗上，蓋過整個畫面
  const effectLayer = document.createElement("div");
  effectLayer.className = "signal-effects";
  effectLayer.setAttribute("aria-hidden", "true");
  document.body.appendChild(effectLayer);

  // viewBox 座標 → 視窗座標；pixelsPerUnit：1 個 viewBox 單位等於幾 px
  const toViewport = ([unitX, unitY]) => {
    const rect = signalLogo.getBoundingClientRect();
    const pixelsPerUnit = rect.width / VIEW_BOX.width;
    return {
      x: rect.left + (unitX - VIEW_BOX.x) * pixelsPerUnit,
      y: rect.top + (unitY - VIEW_BOX.y) * pixelsPerUnit,
      pixelsPerUnit,
    };
  };

  // 立刻釋放 canvas 的點陣圖。只移除元素的話，要等瀏覽器回收，連點時手機會同時留著好幾張
  const releaseCanvas = (canvas) => {
    canvas.width = canvas.height = 0;
    canvas.remove();
  };

  // 電波：全部畫在一張和視窗一樣大的 canvas 上，電波播完、電波層離開畫面或頁面隱藏時釋放，下一道電波再建立。
  // 座標原點是天線頂端，x 軸是軸線（往外為正），長度單位是 viewBox 座標
  //   { draw 畫法, color, startTime, duration, from 和 to 前進的起訖, lineWidth 粗細, halfAngle 半張角（弧度）, zIndex 前後順序 }
  const BEAM_WIDTH = 70; // 主光束起點的寬，BEAM_FLARE_RATIO 以它為準
  const BEAM_FLARE_RATIO = 0.12; // 光束每前進 1 單位，單邊變寬多少（天線兩條斜邊的張開程度）
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const easeOut = (progress) => 1 - (1 - progress) ** 2.4;
  const getScreenDiagonal = () =>
    Math.hypot(innerWidth, innerHeight) / toViewport(ANTENNA_TIP).pixelsPerUnit; // 畫面的對角線

  // 從天線頂端沿軸線到畫面邊緣有多遠。平常的電波以它為射程：小的留在畫面裡看得清楚，大的才衝出去
  const getMaxRange = () => {
    const { x, y, pixelsPerUnit } = toViewport(ANTENNA_TIP);
    return Math.max(
      150,
      Math.min(
        300,
        y / -AXIS_VECTOR[1] / pixelsPerUnit,
        (innerWidth - x) / AXIS_VECTOR[0] / pixelsPerUnit,
      ),
    );
  };
  let waves = [];
  let waveCanvas = null;
  let waveFrameId = 0;
  let isWaveLayerVisible = false;

  const releaseWaves = () => {
    cancelAnimationFrame(waveFrameId);
    waves = [];
    if (waveCanvas) {
      releaseCanvas(waveCanvas);
      waveCanvas = null;
    }
  };

  // 光束：先射到底，再往中線收細。progress 是進度 0～1
  const drawBeam = (context, wave, progress) => {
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

  // 往內收的圓弧：從細變粗
  const drawInward = (context, wave, progress) => {
    context.lineWidth = wave.lineWidth * Math.min(1, progress * 3);
    context.beginPath();
    context.arc(
      0,
      0,
      wave.from + (wave.to - wave.from) * progress ** 1.8,
      -wave.halfAngle,
      wave.halfAngle,
    );
    context.stroke();
  };

  // 往外的圓弧。不淡出，越遠越細直到消失
  const drawArc = (context, wave, progress) => {
    context.lineWidth = Math.max(0.01, wave.lineWidth * (1 - progress ** 3));
    context.beginPath();
    context.arc(
      0,
      0,
      wave.from + (wave.to - wave.from) * progress,
      -wave.halfAngle,
      wave.halfAngle,
    );
    context.stroke();
  };

  const drawFrame = () => {
    const now = performance.now();
    waves = waves.filter((wave) => now < wave.startTime + wave.duration);
    if (!waves.length) {
      releaseWaves();
      return;
    }

    waveFrameId = requestAnimationFrame(drawFrame);
    const context = waveCanvas.getContext("2d");
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);

    const canvasWidth = Math.round(innerWidth * pixelRatio);
    const canvasHeight = Math.round(innerHeight * pixelRatio);

    if (waveCanvas.width !== canvasWidth || waveCanvas.height !== canvasHeight) {
      // 剛建立，或視窗大小變了
      waveCanvas.width = canvasWidth;
      waveCanvas.height = canvasHeight;
      Object.assign(waveCanvas.style, { width: `${innerWidth}px`, height: `${innerHeight}px` });
    }

    const layerRect = waveLayer.getBoundingClientRect();
    waveCanvas.style.transform = `translate(${-layerRect.left}px, ${-layerRect.top}px)`;
    const { x, y, pixelsPerUnit } = toViewport(ANTENNA_TIP);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, waveCanvas.width, waveCanvas.height);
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
        // 光束在最上面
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
    if (document.hidden || !isWaveLayerVisible) {
      return;
    }
    const now = performance.now();
    waves.push(
      ...newWaves.map(({ delay = 0, ...wave }) => ({ zIndex: 1, ...wave, startTime: now + delay })),
    );
    if (waveCanvas) {
      return;
    }
    waveCanvas = document.createElement("canvas");
    waveLayer.appendChild(waveCanvas);
    waveFrameId = requestAnimationFrame(drawFrame);
  };

  const mix = (from, to, ratio) => from + (to - from) * ratio;
  const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

  // 扇面的走法：第 step 下（1～9）的半張角（度）。每一輪（十下）抽一次，不會連續兩輪相同
  const FAN_PATHS = [
    (step) => 14 + step * 4.6, // 由窄到寬
    (step) => 60 - step * 4.6, // 由寬到窄，像把能量收攏
    (step) => 55 - Math.abs(5 - step) * 9, // 先開再收
  ];
  let fanPath = pickRandom(FAN_PATHS);

  const changeFanPath = () => {
    fanPath = pickRandom(FAN_PATHS.filter((path) => path !== fanPath));
  };

  // 每一下抽一次顏色：粉、黑、灰，最多連續兩下同色。
  // 文字會壓在電波上面，和文字同明暗的顏色只抽細線（maxWeight）。回答之後底色是群青，黑換成紙白、灰換成深一點的
  let recentColorIndexes = []; // 最近兩下

  const pickWaveColor = () => {
    const [previous, last] = recentColorIndexes;
    const colorIndex = pickRandom(
      [0, 1, 2].filter((index) => index !== previous || index !== last),
    );
    recentColorIndexes = [last, colorIndex];
    const isAnswered = contactSection.classList.contains("is-answered");
    return [
      { color: ROSE_50, maxWeight: 1 },
      { color: isAnswered ? GRAY_10 : GRAPHITE, maxWeight: 0.3 },
      { color: isAnswered ? GRAY_60 : GRAY_40, maxWeight: 1 },
    ][colorIndex];
  };

  // 電波的速度：每毫秒前進幾個單位。寬螢幕的標誌大、天線上方的空間小，放慢到和手機差不多的實際速度，才看得到
  const UNITS_PER_MS = 0.32;
  const getSpeedRatio = () => Math.min(1, 0.85 / toViewport(ANTENNA_TIP).pixelsPerUnit);

  // power：傳多遠，1 是到畫面邊緣；speed：速度的倍率
  const launchArc = ({ power, speed, ...wave }) => {
    const to = getMaxRange() * power;
    addWaves({
      draw: drawArc,
      from: 10,
      to,
      duration: to / (UNITS_PER_MS * speed * getSpeedRatio()),
      ...wave,
    });
  };

  // 一般的電波。step：這一輪的第幾下（1～9）；holdRatio：蓄力 0～1
  const launchWave = (step, delay, holdRatio = 0) => {
    const { color, maxWeight } = pickWaveColor();
    const weight = Math.random() * maxWeight; // 0 是最細最快，1 是最粗最慢
    launchArc({
      color,
      lineWidth: mix(5, 26, weight) + holdRatio * 8 * maxWeight,
      halfAngle: toRadians(fanPath(step) + holdRatio * 9),
      power: 1.3 + holdRatio * 1.8,
      speed: mix(1.35, 0.7, weight) + holdRatio * 0.5,
      delay,
    });
  };

  // 連點：間隔取最近幾下的平均，忽快忽慢會被抹平，才會等距送出。
  // 傳回要等多久才發射；按住 Enter 之類的機器速度會擠成一片，傳回 null：照樣計數，但不畫
  const MIN_LAUNCH_INTERVAL_MS = 85;
  const MAX_EXTRA_DELAY_MS = 110;
  let lastLaunchTime = 0;
  let averageInterval = 0;

  const getLaunchDelay = (delay) => {
    const now = performance.now();
    const interval = now + delay - lastLaunchTime;
    let launchTime = now + delay;

    if (comboCount) {
      averageInterval = averageInterval ? mix(averageInterval, interval, 0.25) : interval;
      launchTime = Math.min(
        Math.max(lastLaunchTime + averageInterval, now + 40),
        now + delay + MAX_EXTRA_DELAY_MS,
      );
      if (launchTime - lastLaunchTime < MIN_LAUNCH_INTERVAL_MS) {
        return null;
      }
    } else {
      averageInterval = 0;
    }
    lastLaunchTime = launchTime;
    return launchTime - now;
  };

  // 每 10 次的大招，會射出畫面：光束，後面跟著一道大圓弧
  const launchBurst = (delay, power) => {
    // 中心條和文字的顏色相反，字壓在上面才讀得到
    const coreColor = contactSection.classList.contains("is-answered") ? GRAPHITE : GRAY_10;
    const beam = { draw: drawBeam, to: power * 300 };
    addWaves(
      { ...beam, lineWidth: BEAM_WIDTH, color: ROSE_50, delay, duration: 760, zIndex: 2 },
      { ...beam, lineWidth: 16, color: coreColor, delay: delay + 60, duration: 620, zIndex: 3 },
    );

    launchArc({
      color: ROSE_50,
      lineWidth: 24,
      halfAngle: toRadians(56),
      power,
      speed: 1.4,
      delay,
    });
    lastLaunchTime = performance.now() + delay;
  };

  // 接收：波前從遠處收回天線頂端，回傳最後一道到達的時間（ms）
  const receiveWaves = (waveCount) => {
    for (let i = 0; i < waveCount; i += 1) {
      addWaves({
        draw: drawInward,
        from: 620,
        to: 8,
        lineWidth: i % 2 ? 6 : 18,
        halfAngle: toRadians(46),
        color: palette[i % 2],
        delay: i * 120,
        duration: 800,
      });
    }

    return 800 + (waveCount - 1) * 120;
  };

  // 衝擊波（每 100 次）：三道粗圓環從 C 的外緣掃過整個畫面，不會蓋住標誌
  // 畫在一張和視窗一樣大的 canvas 上。圓環直徑是螢幕對角線的兩倍，若做成元素再縮放，
  // 手機（3 倍螢幕）每道要配置約 100 MB 的貼圖，三道同時出現就會卡住
  const launchShockwave = (delay, ringCount = 3) => {
    if (document.hidden) {
      return;
    }
    const { x, y, pixelsPerUnit } = toViewport(RING_CENTER);

    const width = innerWidth;
    const height = innerHeight;

    const diameter = 2 * Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const startScale = Math.min(0.5, (2 * 156 * pixelsPerUnit) / diameter); // C 的外緣（半徑 148），加上圓環自己的粗細
    const pixelRatio = Math.min(devicePixelRatio || 1, 2); // 粗圓環不需要 3 倍解析度
    const canvas = document.createElement("canvas");
    canvas.className = "signal-effect";
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    Object.assign(canvas.style, { left: 0, top: 0, width: `${width}px`, height: `${height}px` });
    effectLayer.appendChild(canvas);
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
      return { animation, color: palette[i % 3] };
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

  // 標誌一震：接住訊號
  const shakeLogo = (delay, strength = 1) =>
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
  const chargeArcs = [];

  const getArcPath = (radius) => {
    const halfAngle = (32 * Math.PI) / 180;
    const center = [ANTENNA_TIP[0] + AXIS_VECTOR[0] * 6, ANTENNA_TIP[1] + AXIS_VECTOR[1] * 6];

    const getPoint = (angle) =>
      `${(center[0] + radius * Math.cos(angle)).toFixed(1)} ${(center[1] + radius * Math.sin(angle)).toFixed(1)}`;

    return `M${getPoint(AXIS_ANGLE - halfAngle)}A${radius} ${radius} 0 0 1 ${getPoint(AXIS_ANGLE + halfAngle)}`;
  };

  const addChargeArc = (level, delay = 0) => {
    if (!chargeArcs.length) {
      // 最外圈比天線頂端高 29 個單位，contact.css 的 --signal-logo-scale 和說明文字的下緣都替它留了位置
      [20, 32, 44, 56].forEach((radius, i) => {
        const arc = document.createElementNS("http://www.w3.org/2000/svg", "path");
        Object.entries({
          d: getArcPath(radius),
          class: "signal-arc",
          fill: "none",
          "stroke-width": 7,
        }).forEach(([key, value]) => arc.setAttribute(key, value));

        signalLogo.appendChild(arc);
        chargeArcs.push(arc);
        if (!reducedMotionQuery.matches) {
          arc.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 300,
            delay: delay + i * 60,
            fill: "backwards",
          });
        }
      });
    }

    const arc = chargeArcs[level - 1];
    arc.classList.add("is-active");
    if (reducedMotionQuery.matches) {
      return;
    }
    arc.animate(
      [
        { transform: "scale(2.4)", opacity: 0, stroke: ROSE_50 },
        { transform: "scale(.9)", opacity: 1, stroke: ROSE_50, offset: 0.45 },
        { transform: "scale(1)", opacity: 1, stroke: ROSE_50, offset: 0.7 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 900, delay, easing: EASING_DECELERATE, fill: "backwards" },
    );
  };

  // 宇宙的回答（第 500 次）：聯絡區由下往上換成群青底，之後天線自己持續發送
  const playFinale = (delay) => {
    const overlay = document.createElement("div");
    overlay.className = "contact-overlay";
    overlay.setAttribute("aria-hidden", "true");
    contactSection.prepend(overlay);
    palette = [ROSE_50, GRAY_10, GRAPHITE];
    if (reducedMotionQuery.matches) {
      contactSection.classList.add("is-answered");
      return;
    }

    overlay.animate([{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }], {
      duration: 900,
      delay,
      easing: EASING_STANDARD,
      fill: "backwards",
    });

    setTimeout(() => contactSection.classList.add("is-answered"), delay + 700); // 底色快蓋到上緣時，文字再轉白
    signalLogo.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.15)", offset: 0.4 },
        { transform: "scale(1)" },
      ],
      { duration: 700, delay: delay + 500, easing: EASING_DECELERATE },
    );

    setTimeout(startAutoSend, delay + 1600);
  };

  // 持續發送：畫面上看得到標誌時，每 2.4 秒自己送一道，九道是一輪。會一直動的東西要能停（MOT-2），所以按鈕暫時變成停止鈕
  const launchLabel = signalButton.textContent;
  const startAutoSend = () => {
    let step = 0;
    signalButton.textContent = "停止發射";
    autoSendTimer = setInterval(() => {
      const rect = signalLogo.getBoundingClientRect();
      if (document.hidden || rect.bottom < 0 || rect.top > innerHeight) {
        return;
      }
      step = (step % 9) + 1;
      if (step === 1) {
        changeFanPath();
      }
      launchWave(step, 0);
    }, 2400);
  };

  const stopAutoSend = () => {
    clearInterval(autoSendTimer);
    autoSendTimer = 0;
    signalButton.textContent = launchLabel;
  };

  // 宇宙回應連載：到這些次數時，宇宙會回一句話。放不下一行時只從標點和 <wbr> 斷
  const REPLIES = {
    50: ["收到了。"],
    100: ["你還在？"],
    200: ["宇宙開始覺得<wbr>你有點可愛了。"],
    300: ["宇宙在想要怎麼<wbr>回應你的心意。"],
    400: ["宇宙似乎<wbr>準備好了。"],
    450: ["宇宙有點害羞，所以它決定<wbr>用唱的。"],
    500: ["這是<wbr>宇宙的回答。", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
  };

  const showReply = (chargeLevel, [message, songUrl]) => {
    signalReply.innerHTML =
      `${message}<span>──宇宙</span>` +
      (songUrl
        ? ` <a class="signal-song" href="${songUrl}" target="_blank" rel="noopener">▶ 收聽</a>`
        : "");

    if (reducedMotionQuery.matches) {
      if (chargeLevel) {
        addChargeArc(chargeLevel);
      }
      if (songUrl) {
        playFinale(0);
      }
      return;
    }

    const arrivalDelay = receiveWaves(songUrl ? 6 : 3);
    let textDelay = arrivalDelay;
    if (chargeLevel) {
      // 充能：接住的瞬間衝擊波＋新的一道訊號弧
      shakeLogo(arrivalDelay - 120, 2);
      launchShockwave(arrivalDelay - 60);
      addChargeArc(chargeLevel, arrivalDelay);
      textDelay = arrivalDelay + 500;
    } else if (songUrl) {
      // 回答：4 道訊號弧依序閃，衝擊波，然後整塊換色
      shakeLogo(arrivalDelay - 120, 3);
      chargeArcs.forEach((arc, i) =>
        arc.animate(
          [{ stroke: ROSE_50 }, { stroke: ROSE_50, offset: 0.6 }, { stroke: "currentColor" }],
          {
            duration: 500,
            delay: arrivalDelay + i * 90,
          },
        ),
      );

      launchShockwave(arrivalDelay + 300, 4);
      playFinale(arrivalDelay + 700);
      textDelay = arrivalDelay + 1700;
    } else {
      shakeLogo(arrivalDelay - 120);
    }

    signalReply.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
      duration: 500,
      delay: textDelay,
      easing: EASING_STANDARD,
      fill: "backwards",
    });
  };

  // 蓄力：按住超過 HOLD_MIN_MS 才算，到 HOLD_MAX_MS 蓄滿。放開時回傳 0～1
  const HOLD_MIN_MS = 250;
  const HOLD_MAX_MS = 1100;
  let holdState = null;
  let holdLaunchTime = -Infinity;
  let wedgeTransform = "none";
  let recoilAnimation = null; // 天線放開那一刻的姿勢：下一個動作從這裡接，連點時才不會一格一格跳
  const startHold = () => {
    if (holdState || reducedMotionQuery.matches) {
      return;
    }
    const [axisX, axisY] = AXIS_VECTOR;

    const addGatherWave = () =>
      addWaves({
        draw: drawInward,
        from: 150,
        to: 10,
        lineWidth: 8,
        halfAngle: toRadians(50),
        color: palette[0],
        duration: 320,
      });

    holdState = {
      startTime: performance.now(),
      sinkAnimation: logoWedge.animate(
        [
          { transform: getComputedStyle(logoWedge).transform },
          { transform: `translate(${-axisX * 6}px, ${-axisY * 6}px) scale(.84)`, offset: 0.1 },
          { transform: `translate(${-axisX * 16}px, ${-axisY * 16}px) scale(.62)` },
        ],
        { duration: HOLD_MAX_MS, fill: "forwards" },
      ),
      timer: setTimeout(() => {
        addGatherWave();
        holdState.timer = setInterval(addGatherWave, 240);
      }, HOLD_MIN_MS),
    };
  };

  const endHold = () => {
    if (!holdState) {
      return 0;
    }
    const { startTime, sinkAnimation, timer } = holdState;
    holdState = null;
    wedgeTransform = getComputedStyle(logoWedge).transform;
    clearTimeout(timer); // setTimeout 和 setInterval 共用編號，一次清掉
    sinkAnimation.cancel();
    return Math.max(
      0,
      Math.min((performance.now() - startTime - HOLD_MIN_MS) / (HOLD_MAX_MS - HOLD_MIN_MS), 1),
    );
  };

  // holdRatio：蓄力 0～1
  const handlePress = (holdRatio) => {
    // 連點中的不算，否則一路按到第 500 次的人會不小心關掉
    if (autoSendTimer && performance.now() - lastPressTime > COMBO_INTERVAL_MS) {
      stopAutoSend();
      return;
    }
    pressCount += 1;
    const now = performance.now();
    comboCount = !holdRatio && now - lastPressTime < COMBO_INTERVAL_MS ? comboCount + 1 : 0;
    lastPressTime = now;
    const step = pressCount % 10; // 這一輪的第幾下，0 是大招
    const isBurst = step === 0;
    signalCount.textContent = `×${pressCount}`;
    const replyContent = REPLIES[pressCount];
    const chargeLevel = pressCount % 100 === 0 && pressCount <= 400 ? pressCount / 100 : 0;
    if (replyContent) {
      setTimeout(() => showReply(chargeLevel, replyContent), 600);
    }
    if (reducedMotionQuery.matches) {
      return;
    }

    const textColor = getComputedStyle(signalCount).color;
    // 計數器本身已經很大時（寬螢幕），放大的幅度收小
    const isLargeCount = parseFloat(getComputedStyle(signalCount).fontSize) > 50;
    const [popScale, tapScale] = isLargeCount ? [1.35, 1.12] : [1.6, 1.25];
    const poppedKeyframe = { transform: `scale(${popScale})`, background: ROSE_50, color: GRAY_10 };
    signalCount.animate(
      isBurst
        ? [
            poppedKeyframe,
            { ...poppedKeyframe, offset: 0.3 },
            { transform: "scale(1)", background: "transparent", color: textColor },
          ]
        : [{ transform: `scale(${tapScale})` }, { transform: "scale(1)" }],
      { duration: isBurst ? 600 : 320, easing: EASING_DECELERATE },
    );

    // 天線：壓進平台，再沿軸線彈出去（單位是 viewBox 座標）。每 10 次蓄得更深、更久；按住時已經沉到底，直接彈起
    const [axisX, axisY] = AXIS_VECTOR;
    const hasWindUp = isBurst && !comboCount; // 大招的蓄力。連點時不停頓，節奏才接得上
    const launchDelay = hasWindUp ? 240 : 90;

    const kickDistance = 10 * (1 + holdRatio + (isBurst ? 0.6 : 0));
    const sinkDistance = hasWindUp ? 14 : 6 + 10 * holdRatio;

    const sunkKeyframe = {
      transform: `translate(${-axisX * sinkDistance}px, ${-axisY * sinkDistance}px) scale(${hasWindUp ? 0.7 : 0.84 - 0.22 * holdRatio})`,
    };

    if (recoilAnimation) {
      recoilAnimation.cancel();
    }
    recoilAnimation = logoWedge.animate(
      [
        { transform: wedgeTransform },
        { ...sunkKeyframe, offset: hasWindUp ? 0.4 : 0.2 },
        {
          transform: `translate(${axisX * kickDistance}px, ${axisY * kickDistance}px) scale(1.06)`,
          offset: hasWindUp ? 0.55 : 0.45,
        },
        { transform: "translate(0, 0) scale(1)" },
      ],
      { duration: hasWindUp ? 640 : 420, easing: EASING_DECELERATE },
    );

    wedgeTransform = "none";
    if (step === 1) {
      changeFanPath();
    }

    if (!isBurst) {
      const delay = getLaunchDelay(launchDelay);
      if (delay !== null) {
        launchWave(step, delay, holdRatio);
      }
      return;
    }

    // 每 10 次：收攏 → 大招射出畫面，C 轉一整圈
    if (hasWindUp) {
      [0, 70].forEach((delay) =>
        addWaves({
          draw: drawInward,
          from: 170,
          to: 10,
          lineWidth: 8,
          halfAngle: toRadians(60),
          color: palette[0],
          delay,
          duration: 200,
        }),
      );
    }

    launchBurst(launchDelay, Math.max(3, getScreenDiagonal() / 300));
    // 圓環轉過文字時，文字後面墊一塊底色，把圓環挖開（和標誌本身的留白同一個做法）
    contactSection.classList.add("is-spinning");

    const spinAnimation = logoRing.animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(-360deg)" }],
      {
        duration: 900,
        delay: launchDelay,
        easing: EASING_GRADUAL,
      },
    );

    // 還沒轉完又滿 10 次時，由後一圈收尾
    spinAnimation.onfinish = () => {
      if (spinAnimation === latestSpin) {
        contactSection.classList.remove("is-spinning");
      }
    };

    latestSpin = spinAnimation;
  };

  // 電波飛出聯絡區的範圍也算在電波層裡，所以整層離開畫面時，已經看不到任何電波
  new IntersectionObserver((entries) => {
    isWaveLayerVisible = entries.at(-1).isIntersecting;
    if (!isWaveLayerVisible) {
      endHold();
      releaseWaves();
    }
  }).observe(waveLayer);

  // 切換分頁、前往別頁時全部釋放，上一頁回來的頁面不會留著畫到一半的 canvas。
  // 次數、訊號弧與底色都在 DOM 上，不受影響。兩個事件都聽：不是每個瀏覽器換頁時都會送出 visibilitychange
  const releaseEffects = () => {
    endHold();
    releaseWaves();
    effectLayer.querySelectorAll("canvas").forEach(releaseCanvas);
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
      startHold();
    }
  });

  signalButton.addEventListener("pointerup", () => {
    const holdRatio = endHold();
    if (!holdRatio) {
      return;
    }
    holdLaunchTime = performance.now();
    handlePress(holdRatio);
  });

  ["pointerleave", "pointercancel", "blur"].forEach((type) =>
    signalButton.addEventListener(type, endHold),
  );
  // 觸控長按不要跳出選單
  signalButton.addEventListener("contextmenu", (event) => {
    if (holdState) {
      event.preventDefault();
    }
  });

  signalButton.addEventListener("keydown", (event) => {
    if (event.key === " " && !event.repeat) {
      startHold();
    }
  });

  signalButton.addEventListener("click", () => {
    // 同一次按壓，pointerup 已經發射過
    if (performance.now() - holdLaunchTime < 100) {
      return;
    }
    handlePress(endHold()); // 空白鍵的 click 在放開時才來，蓄力在這裡結算
  });
};
