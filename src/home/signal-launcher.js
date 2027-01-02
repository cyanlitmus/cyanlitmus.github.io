// 發射器：決定每一種電波的顏色、粗細、張角、速度與時機，交給電波層畫
import { ANTENNA_TIP, AXIS_VECTOR, toRadians } from "./signal-logo.js";
import { BEAM_WIDTH, drawBeam, drawInward, drawOutward } from "./signal-waves.js";

const UNITS_PER_MS = 0.32; // 電波的速度：每毫秒前進幾個單位
const RECEIVE_DURATION_MS = 800;
const RECEIVE_INTERVAL_MS = 120;
const MIN_LAUNCH_INTERVAL_MS = 85;
const MAX_EXTRA_DELAY_MS = 110;

// 扇面的走法：第 step 下（1～9）的半張角（度）。每一輪（十下）抽一次，不會連續兩輪相同
const FAN_PATHS = [
  (step) => 14 + step * 4.6, // 由窄到寬
  (step) => 60 - step * 4.6, // 由寬到窄，像把能量收攏
  (step) => 55 - Math.abs(5 - step) * 9, // 先開再收
];

const mix = (from, to, ratio) => from + (to - from) * ratio;
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

export const createLauncher = ({ contactSection, colors, toViewport, addWaves }) => {
  const isAnswered = () => contactSection.classList.contains("is-answered");

  // ===== 射程與速度 =====
  const getScreenDiagonal = () =>
    Math.hypot(innerWidth, innerHeight) / toViewport(ANTENNA_TIP).pixelsPerUnit;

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

  // 寬螢幕的標誌大、天線上方的空間小，放慢到和手機差不多的實際速度，才看得到
  const getSpeedRatio = () => Math.min(1, 0.85 / toViewport(ANTENNA_TIP).pixelsPerUnit);

  // power：傳多遠，1 是到畫面邊緣；speed：速度的倍率
  const launchArc = ({ power, speed, ...wave }) => {
    const to = getMaxRange() * power;
    addWaves({
      draw: drawOutward,
      from: 10,
      to,
      duration: to / (UNITS_PER_MS * speed * getSpeedRatio()),
      ...wave,
    });
  };

  // ===== 每一下的變化 =====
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
    return [
      { color: colors.rose, maxWeight: 1 },
      { color: isAnswered() ? colors.paper : colors.graphite, maxWeight: 0.3 },
      { color: isAnswered() ? colors.darkGray : colors.gray, maxWeight: 1 },
    ][colorIndex];
  };

  // ===== 時機 =====
  // 連點：間隔取最近幾下的平均，忽快忽慢會被抹平，才會等距送出。
  // 傳回要等多久才發射；按住 Enter 之類的機器速度會擠成一片，傳回 null：照樣計數，但不畫
  let lastLaunchTime = 0;
  let averageInterval = 0;
  const getLaunchDelay = (delay, isCombo) => {
    const now = performance.now();
    const interval = now + delay - lastLaunchTime;
    let launchTime = now + delay;

    if (isCombo) {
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

  // ===== 各種電波 =====
  // 一般的電波：細的快、粗的慢。step：這一輪的第幾下（1～9）；holdRatio：蓄力 0～1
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

  // 每 10 次的大招，會射出畫面：光束，後面跟著一道大圓弧
  const launchBurst = (delay) => {
    const power = Math.max(3, getScreenDiagonal() / 300);
    // 中心條和文字的顏色相反，字壓在上面才讀得到
    const coreColor = isAnswered() ? colors.graphite : colors.paper;
    const beam = { draw: drawBeam, to: power * 300 };
    addWaves(
      { ...beam, lineWidth: BEAM_WIDTH, color: colors.rose, delay, duration: 760, zIndex: 2 },
      { ...beam, lineWidth: 16, color: coreColor, delay: delay + 60, duration: 620, zIndex: 3 },
    );

    launchArc({
      color: colors.rose,
      lineWidth: 24,
      halfAngle: toRadians(56),
      power,
      speed: 1.4,
      delay,
    });
    lastLaunchTime = performance.now() + delay;
  };

  // 收攏：電波往天線頂端收。按住時一道一道重複，大招之前連續兩道
  const gather = ({ from, angle, duration, delay }) =>
    addWaves({
      draw: drawInward,
      from,
      to: 10,
      lineWidth: 8,
      halfAngle: toRadians(angle),
      color: colors.rose,
      delay,
      duration,
    });
  const gatherForHold = () => gather({ from: 150, angle: 50, duration: 320 });
  const gatherForBurst = () =>
    [0, 70].forEach((delay) => gather({ from: 170, angle: 60, duration: 200, delay }));

  // 接收：波前從遠處收回天線頂端，回傳最後一道到達的時間（ms）
  const receiveWaves = (waveCount) => {
    for (let i = 0; i < waveCount; i += 1) {
      addWaves({
        draw: drawInward,
        from: 620,
        to: 8,
        lineWidth: i % 2 ? 6 : 18,
        halfAngle: toRadians(46),
        color: i % 2 ? colors.indigo : colors.rose,
        delay: i * RECEIVE_INTERVAL_MS,
        duration: RECEIVE_DURATION_MS,
      });
    }

    return RECEIVE_DURATION_MS + (waveCount - 1) * RECEIVE_INTERVAL_MS;
  };

  return {
    changeFanPath,
    getLaunchDelay,
    launchWave,
    launchBurst,
    gatherForHold,
    gatherForBurst,
    receiveWaves,
  };
};
