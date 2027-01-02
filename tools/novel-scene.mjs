// 小說場景的字行：算出每一行在空間裡的位置與文字，建置時寫進頁面。樣式在 src/home/works.css
//
// 距離的單位是封面高的 1/84，原點是封面的中心，x 往右、y 往下，z 往鏡頭。

// 鏡頭：--novel-camera-distance 與 --novel-camera-tilt（works.css）的數值相同，要一起改
const CAMERA_DISTANCE = 110;
const CAMERA_TILT = (16 * Math.PI) / 180;
const TILT_COS = Math.cos(CAMERA_TILT);
const TILT_SIN = Math.sin(CAMERA_TILT);

// 字級，和 works.css 的 --novel-line-size 相同
const LINE_SIZE = 5.6;

// 一行字寫成 { x, z, top, bottom }。x、top、bottom 是希望在畫面上看到的位置，z 是離鏡頭的距離。
// z 分成近（-15～-30）、中（-70～-85）、遠（-165～-240）三組，畫面上的大小才分得出層次。
// 間隔、起點與長度刻意不固定。有 excerpt 的放作品挑出的句子，長度由句子決定。
// 手機的封面小，整個場景跟著縮小，所以挑幾行拉近，在畫面上放大 phoneScale 倍
const LINES = [
  { x: -60, z: -200, top: -60, bottom: 60 },
  { x: -53, z: -235, top: -60, bottom: 60, phoneScale: 1.6 },
  { x: -46.5, z: -200, top: -60, bottom: 60 },
  { x: -41, z: -180, top: -26, bottom: 60, phoneScale: 1.6 },
  { x: -28.9, z: -235, top: -60, bottom: 60 },
  { x: -20, z: -190, top: -60, bottom: 60, phoneScale: 1.5 },
  { x: -13, z: -18, top: -60, bottom: 60 },
  { x: -6, z: -235, top: -60, bottom: 60 },
  { x: -0.5, z: -170, top: -60, bottom: 60 },
  { x: 5.5, z: -215, top: -60, bottom: 60, phoneScale: 1.7 },
  { x: 12, z: -75, top: -60, bottom: 60, phoneScale: 1.3 },
  { x: 18.5, z: -180, top: -60, bottom: 60 },
  { x: 23, z: -240, top: -60, bottom: 60, phoneScale: 1.6 },
  { x: 30, z: -185, top: -60, bottom: 60 },
  { x: 36.2, z: -25, top: -39, excerpt: 0, phoneScale: 1.15 },
  { x: 42, z: -235, top: -60, bottom: 24, phoneScale: 1.5 },
  { x: 46.6, z: -175, top: -14, bottom: 60 },
  { x: 52, z: -80, top: -18, excerpt: 1, phoneScale: 1.3 },
  { x: 63.5, z: -170, top: -30, bottom: 60 },
  { x: 69, z: -75, top: -44, excerpt: 2, phoneScale: 1.3 },
  { x: 77, z: -190, top: -60, bottom: 60, phoneScale: 1.5 },
  { x: 84, z: -25, top: -26, excerpt: 3 },
  { x: 91, z: -220, top: -20, bottom: 60 },
  { x: 98, z: -80, top: -60, bottom: 60 },
];
const QUOTE = { x: -34.3, z: 4, top: -40 };
const BLURRED = { x: 57, z: 46, top: -54 };

const round = (value) => Number(value.toFixed(3));

// 由畫面上的位置反推空間裡的位置。水平位置以畫面的中線為準
const toSpace = (x, y, z) => ({
  x: (x * (CAMERA_DISTANCE - z / TILT_COS)) / CAMERA_DISTANCE,
  y:
    (y * (CAMERA_DISTANCE - z * TILT_COS) + z * TILT_SIN * CAMERA_DISTANCE) /
    (CAMERA_DISTANCE * TILT_COS + y * TILT_SIN),
});

const toScreen = (x, y, z) => {
  const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE - y * TILT_SIN - z * TILT_COS);
  return { x: x * scale, y: (y * TILT_COS - z * TILT_SIN) * scale };
};

// 越遠越淡
const getOpacity = (z, scale = 1) =>
  0.62 * ((scale * CAMERA_DISTANCE) / (CAMERA_DISTANCE - z)) ** 0.8;

const place = ({ x, z, top }) => {
  const position = toSpace(x, top, z);
  return { x: round(position.x), y: round(position.y), z };
};

// ---------- 文字 ----------
// 簡介接成一串，每一行從不同的位置取，到底了就從頭接著取。
// 起點的間隔是全長的 0.618，不論簡介多長都散得開。開頭不用標點
const GOLDEN_RATIO = 0.618034;
const FIRST_START = 0.16;
const PUNCTUATION = "。，、？！』」─—…";

// 鄰近的兩行不寫同樣的句子：同樣的四個字在畫面上相距 14 單位內，算一次重複。
// 有色的一行會和左右的字行一起讀，所以不限上下
const PHRASE_LENGTH = 4;
const NEARBY_DISTANCE = 14;

// 封面後面與場景外的字看不到，不必比對
const isVisible = ({ x, y }) =>
  Math.abs(y) <= 50 && x >= -76 && x <= 104 && !(Math.abs(x) < 26 && Math.abs(y) < 42);

// 一行裡看得到的每一組四個字，與它在畫面上的位置。手機放大的字行位置不同，兩種畫面分開算
const getPhrases = ({ x, z, top, phoneScale = 1, isQuote = false }, text) => {
  const start = toSpace(x, top, z);
  const characters = [...text];
  return [1, phoneScale].flatMap((scale, view) =>
    characters.slice(0, 1 - PHRASE_LENGTH).flatMap((_, i) => {
      const center = start.y + (i + PHRASE_LENGTH / 2) * LINE_SIZE * scale;
      const position = toScreen(start.x, center, z);
      const phrase = characters.slice(i, i + PHRASE_LENGTH).join("");
      return isVisible(position) ? [{ phrase, ...position, view, isQuote }] : [];
    }),
  );
};

const isNearby = (a, b) => {
  if (a.view !== b.view) {
    return false;
  }
  const distanceX = Math.abs(a.x - b.x);
  return a.isQuote || b.isQuote
    ? distanceX < NEARBY_DISTANCE
    : Math.hypot(distanceX, a.y - b.y) < NEARBY_DISTANCE;
};

const getTexts = ({ synopsis, scene }) => {
  // 半形的點在直排時比一個字短，換成刪節號
  const characters = [...synopsis.join("").replaceAll("<br>", "").replaceAll("......", "……")];
  const count = characters.length;
  const placed = new Map();
  const keep = (phrases) =>
    phrases.forEach((item) => placed.set(item.phrase, [...(placed.get(item.phrase) ?? []), item]));
  const countRepeats = (phrases) =>
    phrases.reduce(
      (total, item) =>
        total + (placed.get(item.phrase) ?? []).filter((other) => isNearby(item, other)).length,
      0,
    );

  keep(getPhrases({ ...QUOTE, isQuote: true }, scene.quote));
  LINES.filter(({ excerpt }) => excerpt !== undefined).forEach((line) =>
    keep(getPhrases(line, scene.excerpts[line.excerpt])),
  );

  // 逐一試不同的起點，取重複最少的
  const pickText = (line, order) => {
    const length = Math.ceil(
      (toSpace(line.x, line.bottom, line.z).y - toSpace(line.x, line.top, line.z).y) / LINE_SIZE,
    );
    let start = Math.round(count * ((FIRST_START + order * GOLDEN_RATIO) % 1)) % count;
    while (PUNCTUATION.includes(characters[start])) {
      start = (start + 1) % count;
    }

    let best;
    for (let i = 0; i < count && best?.repeats !== 0; i++) {
      const from = (start + Math.round(i * GOLDEN_RATIO * count)) % count;
      if (PUNCTUATION.includes(characters[from])) {
        continue;
      }
      const text = Array.from({ length }, (_, j) => characters[(from + j) % count]).join("");
      const phrases = getPhrases(line, text);
      const repeats = countRepeats(phrases);
      if (!best || repeats < best.repeats) {
        best = { text, phrases, repeats };
      }
    }
    keep(best.phrases);
    return best.text;
  };

  let order = 0;
  return LINES.map((line) =>
    line.excerpt === undefined ? pickText(line, order++) : scene.excerpts[line.excerpt],
  );
};

// 一部小說的場景：字行、有色的一行、失焦的黑字
export const createNovelScene = (novel) => {
  const texts = getTexts(novel);
  return {
    lines: LINES.map((line, i) => ({
      ...place(line),
      opacity: round(getOpacity(line.z)),
      phone: line.phoneScale && {
        scale: line.phoneScale,
        opacity: round(getOpacity(line.z, line.phoneScale)),
      },
      text: texts[i],
      isExcerpt: line.excerpt !== undefined,
    })),
    quote: { ...place(QUOTE), text: novel.scene.quote },
    blurred: { ...place(BLURRED), text: novel.scene.blurred },
  };
};
