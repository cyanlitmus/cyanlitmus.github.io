// 首頁的封面：開場動畫的暫停與略過、手機選單的引導、隱藏開關。樣式和時間表在 hero.css
// phone、axisMenu 由 site.js 提供

// ===== 開場動畫 =====
// 捲動不會打斷。封面離開畫面（或一載入就在頁面下方）時先暫停，捲回來再接著播。
// 點按或按 Tab 代表訪客要開始操作，直接完成
{
  const root = document.documentElement;
  const VISIBLE = 0.25; // 露出不到這個比例，就算離開畫面

  const watcher = new IntersectionObserver(
    (entries) => {
      root.classList.toggle("is-held", entries.at(-1).intersectionRatio < VISIBLE);
    },
    { threshold: VISIBLE },
  );

  watcher.observe(document.querySelector(".hero"));

  const complete = (e) => {
    if (e.type === "keydown" && e.key !== "Tab") {
      return;
    }
    watcher.disconnect();
    root.classList.remove("is-held");
    root.classList.add("is-in");
    ["click", "keydown"].forEach((type) => removeEventListener(type, complete));
  };

  ["click", "keydown"].forEach((type) => addEventListener(type, complete));
}

// ===== 手機選單的引導 =====
// 只在手機的完整開場播一次，讓訪客注意到右上角的按鈕。選單本身不出現，只用頁首的黑線帶路：
//   畫線  和封面的地平線同時，從按鈕那一側由右往左畫出，成為頁首的黑線
//   等待  人物登場、「開發中」亮起時，標頭是靜止的
//   引導  線縮到按鈕底下，把視線帶過去；圖示亮起玫瑰粉回應，線再從按鈕往左展開
// 途中點按或按 Tab 就直接結束
if (axisMenu && document.documentElement.classList.contains("is-unlined")) {
  const { button, panel, EASE } = axisMenu;
  // 時間（ms）
  const SWEEP = 500; // 畫線。長度和曲線都和封面的地平線相同，只有方向相反
  const HOLD = 700; // 至少等待這麼久
  const GUIDE = 750; // 引導
  const ANSWER = 0.36; // 引導到這個比例，線縮到按鈕底下，圖示開始回應

  // 頁首的黑線從此都在
  const drawLine = () => document.documentElement.classList.remove("is-unlined");

  const playSweep = () =>
    panel.animate(
      { clipPath: ["inset(0 0 0 100%)", "inset(0)"] },
      { duration: SWEEP, easing: EASE, fill: "both" },
    );

  const playGuide = () => {
    const { lineFull, lineShort } = axisMenu.spots();

    const line = panel.animate(
      [
        { clipPath: lineFull, easing: EASE },
        { clipPath: lineShort, offset: ANSWER },
        { clipPath: lineShort, offset: 0.58, easing: EASE },
        { clipPath: lineFull },
      ],
      { duration: GUIDE, fill: "both" },
    );

    const glow = button.animate(
      [
        { color: "var(--color-text-accent)" },
        { color: "var(--color-text-accent)", offset: 0.75 },
        { color: "var(--color-text-primary)" },
      ],
      { duration: GUIDE * (1 - ANSWER), delay: GUIDE * ANSWER },
    );

    // 三條線由下往上，依次往右縮一下再伸回來
    const bars = [...button.querySelectorAll("path")].reverse().map((bar, i) =>
      bar.animate(
        [
          { scale: "1 1", transformOrigin: "right", easing: "ease-in" },
          { scale: ".3 1", transformOrigin: "right", offset: 0.4, easing: "ease-out" },
          { scale: "1 1", transformOrigin: "right" },
        ],
        { duration: 280, delay: GUIDE * ANSWER + i * 50 },
      ),
    );

    return [line, glow, ...bars];
  };

  // 封面的「開發中」還有多久亮完。它暗下的時候才開始引導，兩處玫瑰粉不會同時出現
  const untilStateOff = () => {
    const [motion] = document.querySelector(".hero-compact .hero-card-badge").getAnimations();
    return motion ? motion.effect.getComputedTiming().endTime - motion.currentTime : 0;
  };

  const lead = () => {
    axisMenu.show(); // 還沒展開的選單，看起來就是頁首的黑線，下面動的都是它
    const moves = [playSweep()];

    const timer = setTimeout(
      () => {
        moves.push(...playGuide());
        moves[1].onfinish = end;
      },
      Math.max(SWEEP + HOLD, untilStateOff()),
    );

    // 恢復成平常的頁首。點的是選單按鈕時，按鈕自己的處理會接著展開
    const end = () => {
      clearTimeout(timer);
      ["click", "keydown"].forEach((type) => removeEventListener(type, interrupt, true));
      phone.removeEventListener("change", end);
      moves.forEach((move) => move.cancel());
      drawLine();
      axisMenu.hide();
    };

    const interrupt = (e) => {
      if (e.type === "click" || e.key === "Tab") {
        end();
      }
    };

    ["click", "keydown"].forEach((type) => addEventListener(type, interrupt, true));
    phone.addEventListener("change", end);
  };

  // 和封面的地平線同時開始（手機的地平線是職稱的上框線）。封面捲走時它會暫停，這裡就跟著等。
  // 輪到時，訪客已經自己打開選單、正要去別的段落，或畫面已經不是手機，就不播了
  const cue = document.querySelector(".hero-compact-subtitle");
  let settled = false;
  const start = () => {
    if (settled) {
      return;
    }
    settled = true;
    const undisturbed = !axisMenu.isShown() && !location.hash && scrollY < innerHeight / 2;
    if (phone.matches && undisturbed) {
      lead();
    } else {
      drawLine();
    }
  };

  const [motion] = cue.getAnimations();
  const waiting = motion && motion.currentTime < motion.effect.getTiming().delay;
  // 這支程式載入得慢，地平線已經開始了
  if (waiting) {
    cue.addEventListener("animationstart", start, { once: true });
    phone.addEventListener("change", start, { once: true }); // 換成寬螢幕的封面後，它不會再開始
  } else {
    start();
  }
}

// ===== 隱藏開關 =====
// 人物連點五下，再連點「柯青」五下：打開（或收起）標誌和設計規範的入口。停三秒或點到別處就重來。
// 目標標了 data-click-target="image" 或 "title"。上面可能疊著其他圖層，所以用點擊的座標找
{
  const KNOCKS = 5;
  const PATIENCE = 3000;

  const keys = document.querySelector(".hero-hidden-links");
  let figure = 0;
  let name = 0;
  let last = 0; // 人物、名字各點了幾下，上一下的時間
  const restart = () => {
    figure = name = 0;
  };

  document.addEventListener("click", (e) => {
    if (e.timeStamp - last > PATIENCE) {
      restart();
    }
    last = e.timeStamp;

    const onControl = e.target.closest("a, button");

    const target =
      !onControl &&
      document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.dataset.clickTarget);

    if (!target) {
      restart();
      return;
    }

    if (target.dataset.clickTarget === "image") {
      figure += 1;
      name = 0;
      return;
    }

    // 順序不對
    if (figure < KNOCKS) {
      restart();
      return;
    }

    name += 1;
    if (name < KNOCKS) {
      return;
    }

    restart();
    keys.hidden = !keys.hidden;
    if (!keys.hidden) {
      keys.scrollIntoView({ block: "nearest" });
    }
  });
}
