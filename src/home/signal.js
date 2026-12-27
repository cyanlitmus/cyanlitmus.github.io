// 聯絡區的電波玩具「平台上的天線」。calm 由 site.js 提供
//
// 圖形是 CL 標誌（座標規則見 /logo/），viewBox 3.3 -49.2 408.9 408.9。
// 每按一次：粉色天線壓進平台再彈起，沿 5:2 軸線送出一道電波。一次只送一道，變化放在波形上：
//   三種波形（SHAPES）：圓弧、電碼、煙圈。波形、大小、圓弧的顏色和粗細都是隨機的，圓弧最常見，電碼是少見的彩蛋。
//   連點時改成有秩序的一串：等速前進、張角一起起伏、粗細和顏色照節奏排，所以不會互相穿過（見 stream）。
//   按住不放可以蓄力：天線慢慢沉下去、電波往頂端收攏，放開時射得更遠。
// 每 10 次的大招（burst）：多半是光束，偶爾是巨大的 LOVE 電碼；C 轉一整圈、計數器反白。
// 50～450 宇宙回話：波前反方向收回來被 C 接住，標誌一震，台詞才出現。
// 每 100 次（充能）：接住訊號的瞬間，衝擊波從 C 掃過整個畫面，天線頂端多亮一道訊號弧（4 道滿格）。
// 第 500 次宇宙給出回答：一首歌（Never Gonna Give You Up，訪客自己點開，新分頁）；
//   同時聯絡區整塊由下往上換成深梅紫底、標誌反白，之後天線自己持續發送訊號——不會再變回去。
{
  const sigBtn = document.querySelector(".signal-button");
  const box = sigBtn.closest(".contact");
  const sig = box.querySelector(".signal-logo");
  const ring = sig.querySelector(".logo-ring");
  const wedge = sig.querySelector(".logo-wedge");
  const count = box.querySelector(".signal-count");
  const reply = box.querySelector(".signal-reply");
  // 顏色讀 CSS 色票，不寫死
  const css = getComputedStyle(document.documentElement);

  const [PINK, PLUM, INK, PAPER, MIST, STEEL] = [
    "--palette-rose-50",
    "--palette-plum-80",
    "--palette-black",
    "--palette-gray-10",
    "--palette-gray-40",
    "--palette-gray-60",
  ].map((name) => css.getPropertyValue(name).trim());
  let pal = [PINK, PLUM, INK]; // 回答之後換成 [PINK, PAPER, INK]（深梅紫底上看得見）
  let presses = 0;
  let combo = 0;
  let last = 0;
  let spin = null;

  // 標誌幾何（viewBox 座標）
  const VB = sig.viewBox.baseVal;
  const CENTER = [200, 190]; // C 的圓心
  const TIP = [297.9, -12.9]; // 楔形上端面的中點：電波從這裡出發
  const AXIS = [2 / Math.sqrt(29), -5 / Math.sqrt(29)]; // 軸線 5:2，往右上
  const HEAD = Math.atan2(AXIS[1], AXIS[0]); // 軸線的角度

  // 電波層：在聯絡區的底色之上、文字之下，電波掃過時字都看得見。
  // 往上多延伸一個畫面，下緣貼齊聯絡區並裁切，所以不會撐大頁面
  const back = document.createElement("div");
  back.className = "signal-wave";
  back.setAttribute("aria-hidden", "true");
  box.prepend(back);
  // 衝擊波層：固定在視窗上，蓋過整個畫面
  const layer = document.createElement("div");
  layer.className = "signal-effects";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  // viewBox 座標 → 視窗座標；k：1 個 viewBox 單位等於幾 px
  const toViewport = ([ux, uy]) => {
    const r = sig.getBoundingClientRect();
    const k = r.width / VB.width;
    return { x: r.left + (ux - VB.x) * k, y: r.top + (uy - VB.y) * k, k };
  };

  // 電波：全部畫在一張和視窗一樣大的 canvas 上，沒有電波時移除。
  // 座標原點是天線頂端，x 軸是軸線（往外為正），長度單位是 viewBox 座標
  //   { draw 畫法, color, t0 開始時間, dur, from 和 to 前進的起訖, w 粗細, half 半張角（弧度） }
  const BEAM = 70; // 主光束起點的寬，FLARE 以它為準
  const FLARE = 0.12; // 光束每前進 1 單位，單邊變寬多少（天線兩條斜邊的張開程度）
  const rad = (deg) => (deg * Math.PI) / 180;
  const out = (p) => 1 - (1 - p) ** 2.4;
  const diagonal = () => Math.hypot(innerWidth, innerHeight) / toViewport(TIP).k; // 畫面的對角線

  // 從天線頂端沿軸線到畫面邊緣有多遠。平常的電波以它為射程：小的留在畫面裡看得清楚，大的才衝出去
  const room = () => {
    const { x, y, k } = toViewport(TIP);
    return Math.max(150, Math.min(300, y / -AXIS[1] / k, (innerWidth - x) / AXIS[0] / k));
  };
  let waves = [];
  let pad = null;

  // 光束：先射到底，再往中線收細。p 是進度 0～1
  const drawBeam = (c, v, p) => {
    const far = v.to * out(Math.min(p / 0.4, 1));
    const thin = p < 0.4 ? 1 : (1 - (p - 0.4) / 0.6) ** 2;
    const start = -60; // 起點藏在天線後面，接縫才看不出來
    const flare = (FLARE * thin * v.w) / BEAM;
    const near = (v.w / 2) * thin + start * flare;
    const wide = near + (far - start) * flare;
    c.beginPath();
    c.moveTo(start, -near);
    c.lineTo(far, -wide);
    c.lineTo(far, wide);
    c.lineTo(start, near);
    c.fill();
  };

  // 往內收的圓弧：從細變粗
  const drawInward = (c, v, p) => {
    c.lineWidth = v.w * Math.min(1, p * 3);
    c.beginPath();
    c.arc(0, 0, v.from + (v.to - v.from) * p ** 1.8, -v.half, v.half);
    c.stroke();
  };

  // 往外的三種波形。r：前進到哪裡；線寬已設好，不淡出，越遠越細直到消失
  const LOVE = [".-..", "---", "...-", "."].map((letter) =>
    [...letter].map((m) => (m === "-" ? 3 : 1)),
  ); // 劃 3 格、點 1 格

  const ARC = 0;
  const CODE = 1;
  const RING = 2;

  const SHAPES = [
    // 圓弧
    (c, v, r) => {
      c.beginPath();
      c.arc(0, 0, r, -v.half, v.half);
      c.stroke();
    },
    // 電碼：四列圓弧切成點和劃，由外到內是 L、O、V、E，一道就是完整的 LOVE
    (c, v, r) => {
      const unit = (v.half * 2) / 11; // 最長的 O 是 11 格，點和劃之間隔 1 格
      const gap = 8 + r * 0.12; // 列距
      c.lineWidth *= gap / 40;
      LOVE.forEach((marks, row) => {
        // 連點時一次只送一個字母
        if (v.row !== undefined && v.row !== row) {
          return;
        }
        const radius = v.row === undefined ? r - gap * row : r;
        // 還沒從天線頂端出來
        if (radius < 10) {
          return;
        }
        let at = (-unit * (marks.reduce((a, b) => a + b) + marks.length - 1)) / 2;
        marks.forEach((m) => {
          c.beginPath();
          c.arc(0, 0, radius, at, at + unit * m);
          c.stroke();
          at += unit * (m + 1);
        });
      });
    },
    // 煙圈：側著看的圓環，越飛越大
    (c, v, r) => {
      const size = 14 + r * 0.32;
      c.lineWidth = Math.min(c.lineWidth * 0.75, size * 0.24); // 還小的時候線也細，中間才不會糊住
      c.beginPath();
      c.ellipse(r, 0, size * 0.36, size, 0, 0, 2 * Math.PI);
      c.stroke();
    },
  ];

  const drawOutward = (c, v, p) => {
    c.lineWidth = Math.max(0.01, v.w * (1 - p ** 3));
    SHAPES[v.shape](c, v, v.from + (v.to - v.from) * p);
  };

  const paint = () => {
    const now = performance.now();
    waves = waves.filter((v) => now < v.t0 + v.dur);
    if (!waves.length) {
      pad.remove();
      pad = null;
      return;
    }

    requestAnimationFrame(paint);
    const c = pad.getContext("2d");
    const ratio = Math.min(devicePixelRatio || 1, 2);

    const W = Math.round(innerWidth * ratio);
    const H = Math.round(innerHeight * ratio);

    if (pad.width !== W || pad.height !== H) {
      // 剛建立，或視窗大小變了
      pad.width = W;
      pad.height = H;
      Object.assign(pad.style, { width: `${innerWidth}px`, height: `${innerHeight}px` });
    }

    const b = back.getBoundingClientRect();
    pad.style.transform = `translate(${-b.left}px, ${-b.top}px)`;
    const { x, y, k } = toViewport(TIP);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pad.width, pad.height);
    c.setTransform(ratio * k, 0, 0, ratio * k, x * ratio, y * ratio);
    c.rotate(HEAD);
    waves
      .sort((a, b) => a.z - b.z)
      .forEach((v) => {
        // 煙圈在最底下，光束在最上面
        const p = (now - v.t0) / v.dur;
        if (p < 0) {
          return;
        }
        c.strokeStyle = c.fillStyle = v.color;
        v.draw(c, v, p);
      });
  };

  const wave = (...list) => {
    const now = performance.now();
    waves.push(...list.map(({ delay = 0, ...v }) => ({ z: 1, ...v, t0: now + delay })));
    if (pad) {
      return;
    }
    pad = document.createElement("canvas");
    back.appendChild(pad);
    requestAnimationFrame(paint);
  };

  const between = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // 圓弧的顏色和粗細。文字會壓在電波上面，所以只有玫瑰粉可以粗，和文字同明暗的顏色只用細線
  const arcStyle = () => {
    const color = pick(pal);
    return { color, w: color === PINK ? between(6, 30) : between(3, 8) };
  };

  // 發射一道電波。power 決定傳多遠、多粗，平常約 1；reach 是 power 為 1 時的射程；其餘欄位直接覆蓋。
  // 速度固定，和射程無關：先出發的永遠在前面，圓弧才不會互相穿過
  const SPEED = 0.32; // 每毫秒前進幾個單位

  const launch = (shape, { power = 1, reach = room(), speed = 1, ...rest } = {}) => {
    const to = reach * power;
    const answered = box.classList.contains("is-answered");

    wave({
      draw: drawOutward,
      shape,
      from: 14,
      to,
      dur: to / SPEED / speed,
      w: 12 + 6 * Math.min(power, 3.5),
      color: PINK,
      half: rad(Math.min(30 + 8 * power, 58)),
      ...(shape === ARC && { ...arcStyle(), half: rad(between(22, 58)) }),
      // 煙圈是灰色的，飄得慢
      ...(shape === RING && {
        color: answered ? STEEL : MIST,
        dur: (3 * to) / SPEED / speed,
        z: 0,
      }),
      ...rest,
    });
  };

  // 平常以圓弧為主，電碼很少出現，算是彩蛋
  const anyShape = () => {
    const r = Math.random();
    if (r < 0.08) {
      return CODE;
    }
    return r < 0.3 ? RING : ARC;
  };

  // 連點：一串同心的電波。張角跟著次數起伏，整串的輪廓像波浪；粗細和顏色照 RHYTHMS 的節奏重複，每次連點和每次大招後換一種
  // [顏色在 pal 的位置, 粗細]。前後兩道最快隔 70 ms（約 22 單位），所以粗細不超過 16
  const RHYTHMS = [
    [
      [0, 16],
      [1, 4],
    ],
    [
      [0, 16],
      [0, 5],
      [2, 4],
      [0, 5],
    ],
    [
      [0, 4],
      [0, 8],
      [0, 12],
      [0, 16],
      [0, 12],
      [0, 8],
    ],
    [
      [0, 14],
      [0, 14],
      [1, 5],
    ],
  ];
  let rhythm = RHYTHMS[0];
  let beat = 0;
  let letter = 4;
  let lastShot = 0; // letter：電碼送到第幾個字母，4 是沒有在送
  const swell = () => rad(40 + 13 * Math.sin(combo * 0.55));

  const stream = (delay) => {
    const now = performance.now();
    // 按住 Enter 之類的機器速度：照樣計數，但不畫，免得擠成一片
    if (now - lastShot < 70) {
      return;
    }
    lastShot = now;
    let shape = anyShape();
    if (shape === CODE && letter > 3) {
      letter = 0;
    }
    const look = { power: 1.5, delay, half: swell() };
    // 接下來四下依序是 L、O、V、E
    if (letter < 4) {
      launch(CODE, { ...look, w: 30, row: letter });
      letter += 1;
      return;
    }

    // 煙圈慢，同時只留一個當背景
    if (shape === RING && waves.some((v) => v.shape === RING)) {
      shape = ARC;
    }
    if (shape === RING) {
      launch(RING, { delay });
      return;
    }

    const [color, w] = rhythm[beat % rhythm.length];
    beat += 1;
    launch(ARC, { ...look, color: pal[color], w });
  };

  // 每 10 次的大招，都會射出畫面。以光束為主，偶爾是 LOVE；連點時一律是光束，後面的圓弧接著排
  const burst = (delay, far) => {
    const big = { power: far, reach: 300, speed: 2 };
    if (combo || Math.random() < 0.85) {
      // 光束，後面跟著大圓弧
      // 中心條和文字的顏色相反，字壓在上面才讀得到
      const core = box.classList.contains("is-answered") ? INK : PAPER;
      wave(
        { draw: drawBeam, to: far * 300, w: BEAM, color: PINK, delay, dur: 760, z: 2 },
        { draw: drawBeam, to: far * 300, w: 16, color: core, delay: delay + 60, dur: 620, z: 3 },
      );

      if (combo) {
        launch(ARC, { ...big, speed: 1, delay, color: PINK, w: 20, half: rad(56) });
      } else {
        [0, 150].forEach((t) => launch(ARC, { ...big, delay: delay + t }));
      }
    } else {
      // 巨大的 LOVE，後面飄著兩個煙圈
      launch(CODE, { ...big, delay });
      [80, 400].forEach((t) => launch(RING, { ...big, delay: delay + t }));
    }
  };

  // 接收：波前從遠處收回天線頂端，回傳最後一道到達的時間（ms）
  const receive = (amount) => {
    for (let i = 0; i < amount; i += 1) {
      wave({
        draw: drawInward,
        from: 620,
        to: 8,
        w: i % 2 ? 6 : 18,
        half: rad(46),
        color: pal[i % 2],
        delay: i * 120,
        dur: 800,
      });
    }

    return 800 + (amount - 1) * 120;
  };

  // 衝擊波（每 100 次）：三道粗圓環從 C 的外緣掃過整個畫面，不會蓋住標誌
  // 畫在一張和視窗一樣大的 canvas 上。圓環直徑是螢幕對角線的兩倍，若做成元素再縮放，
  // 手機（3 倍螢幕）每道要配置約 100 MB 的貼圖，三道同時出現就會卡住
  const shockwave = (delay, amount = 3) => {
    const { x, y, k } = toViewport(CENTER);

    const W = innerWidth;
    const H = innerHeight;

    const d = 2 * Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    const edge = Math.min(0.5, (2 * 156 * k) / d); // C 的外緣（半徑 148），加上圓環自己的粗細
    const ratio = Math.min(devicePixelRatio || 1, 2); // 粗圓環不需要 3 倍解析度
    const cv = document.createElement("canvas");
    cv.className = "signal-effect";
    cv.width = Math.round(W * ratio);
    cv.height = Math.round(H * ratio);
    Object.assign(cv.style, { left: 0, top: 0, width: `${W}px`, height: `${H}px` });
    layer.appendChild(cv);
    const c = cv.getContext("2d");
    c.scale(ratio, ratio);

    // 沒有對象的動畫，只用來計時：delay 和 easing 交給瀏覽器算
    const rings = Array.from({ length: amount }, (_, i) => {
      const a = new Animation(
        new KeyframeEffect(null, null, {
          duration: 1100,
          delay: delay + i * 140,
          easing: "cubic-bezier(.2,.6,.3,1)",
        }),
      );

      a.play();
      return { a, color: pal[i % 3] };
    });

    const draw = () => {
      c.clearRect(0, 0, W, H);
      let alive = false;
      rings.forEach(({ a, color }) => {
        if (a.playState !== "finished") {
          alive = true;
        }
        const p = a.effect.getComputedTiming().progress; // 還沒開始和播完都是 null，不畫
        if (p === null) {
          return;
        }
        // 大小：C 的外緣 → .55 → 1
        const s = p < 0.6 ? edge + ((0.55 - edge) * p) / 0.6 : 0.55 + (0.45 * (p - 0.6)) / 0.4;
        const line = d * 0.018 * s;
        c.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4; // 後段淡出
        c.strokeStyle = color;
        c.lineWidth = line;
        c.beginPath();
        c.arc(x, y, (d * s - line) / 2, 0, 2 * Math.PI);
        c.stroke();
      });

      if (alive) {
        requestAnimationFrame(draw);
      } else {
        cv.remove();
      }
    };

    draw();
  };

  // 標誌一震：接住訊號
  const jolt = (delay, f = 1) =>
    sig.animate(
      [
        { transform: "translate(0, 0) scale(1)" },
        { transform: `translate(${-4 * f}px, ${4 * f}px) scale(${1 + 0.04 * f})` },
        { transform: `translate(${3 * f}px, ${-3 * f}px)` },
        { transform: "translate(0, 0) scale(1)" },
      ],
      { duration: 320, delay, easing: "ease-out" },
    );

  // 充能：天線頂端外的 4 道同心訊號弧（像收訊格）。第一次充能時 4 道空槽一起出現
  const slots = [];

  const arcPath = (r) => {
    const span = (32 * Math.PI) / 180;
    const c = [TIP[0] + AXIS[0] * 6, TIP[1] + AXIS[1] * 6];

    const p = (a) =>
      `${(c[0] + r * Math.cos(a)).toFixed(1)} ${(c[1] + r * Math.sin(a)).toFixed(1)}`;

    return `M${p(HEAD - span)}A${r} ${r} 0 0 1 ${p(HEAD + span)}`;
  };

  const charge = (level, delay = 0) => {
    if (!slots.length) {
      // 最外圈比天線頂端高 29 個單位，contact.css 的 --signal-logo-scale 和說明文字的下緣都替它留了位置
      [20, 32, 44, 56].forEach((r, i) => {
        const s = document.createElementNS("http://www.w3.org/2000/svg", "path");
        Object.entries({
          d: arcPath(r),
          class: "signal-arc",
          fill: "none",
          "stroke-width": 7,
        }).forEach(([key, v]) => s.setAttribute(key, v));

        sig.appendChild(s);
        slots.push(s);
        if (!calm.matches) {
          s.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 300,
            delay: delay + i * 60,
            fill: "backwards",
          });
        }
      });
    }

    const s = slots[level - 1];
    s.classList.add("is-active");
    if (calm.matches) {
      return;
    }
    s.animate(
      [
        { transform: "scale(2.4)", opacity: 0, stroke: PINK },
        { transform: "scale(.9)", opacity: 1, stroke: PINK, offset: 0.45 },
        { transform: "scale(1)", opacity: 1, stroke: PINK, offset: 0.7 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 900, delay, easing: "cubic-bezier(.3,.6,.3,1)", fill: "backwards" },
    );
  };

  // 宇宙的回答（第 500 次）：聯絡區由下往上換成深梅紫底，之後天線自己持續發送
  const finale = (delay) => {
    const flood = document.createElement("div");
    flood.className = "contact-overlay";
    flood.setAttribute("aria-hidden", "true");
    box.prepend(flood);
    pal = [PINK, PAPER, INK];
    if (calm.matches) {
      box.classList.add("is-answered");
      return;
    }

    flood.animate([{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }], {
      duration: 900,
      delay,
      easing: "cubic-bezier(.7,0,.2,1)",
      fill: "backwards",
    });

    setTimeout(() => box.classList.add("is-answered"), delay + 700); // 底色快蓋到上緣時，文字再轉白
    sig.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.15)", offset: 0.4 },
        { transform: "scale(1)" },
      ],
      { duration: 700, delay: delay + 500, easing: "cubic-bezier(.3,.7,.3,1)" },
    );

    // 持續發送：畫面上看得到標誌時，每 2.4 秒自己送一道，波形隨機
    setTimeout(
      () =>
        setInterval(() => {
          const r = sig.getBoundingClientRect();
          if (document.hidden || r.bottom < 0 || r.top > innerHeight) {
            return;
          }
          launch(anyShape());
        }, 2400),
      delay + 1600,
    );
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

  const answer = (at100, [zh, song]) => {
    reply.innerHTML =
      `${zh}<span>──宇宙</span>` +
      (song
        ? ` <a class="signal-song" href="${song}" target="_blank" rel="noopener">▶ 收聽</a>`
        : "");

    if (calm.matches) {
      if (at100) {
        charge(at100);
      }
      if (song) {
        finale(0);
      }
      return;
    }

    const arrive = receive(song ? 6 : 3);
    let text = arrive;
    if (at100) {
      // 充能：接住的瞬間衝擊波＋新的一道訊號弧
      jolt(arrive - 120, 2);
      shockwave(arrive - 60);
      charge(at100, arrive);
      text = arrive + 500;
    } else if (song) {
      // 回答：4 道訊號弧依序閃，衝擊波，然後整塊換色
      jolt(arrive - 120, 3);
      slots.forEach((s, i) =>
        s.animate([{ stroke: PINK }, { stroke: PINK, offset: 0.6 }, { stroke: "currentColor" }], {
          duration: 500,
          delay: arrive + i * 90,
        }),
      );

      shockwave(arrive + 300, 4);
      finale(arrive + 700);
      text = arrive + 1700;
    } else {
      jolt(arrive - 120);
    }

    reply.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
      duration: 500,
      delay: text,
      easing: "cubic-bezier(.7,0,.2,1)",
      fill: "backwards",
    });
  };

  // 蓄力：按住超過 HOLD_MIN 才算，到 HOLD_MAX 蓄滿。放開時回傳 0～1
  const HOLD_MIN = 250;
  const HOLD_MAX = 1100;
  let hold = null;
  let firedAt = -Infinity;
  let pose = "none";
  let recoil = null; // 天線放開那一刻的姿勢：下一個動作從這裡接，連點時才不會一格一格跳
  const holdStart = () => {
    if (hold || calm.matches) {
      return;
    }
    const [ax, ay] = AXIS;

    const gather = () =>
      wave({ draw: drawInward, from: 150, to: 10, w: 8, half: rad(50), color: pal[0], dur: 320 });

    hold = {
      since: performance.now(),
      sink: wedge.animate(
        [
          { transform: getComputedStyle(wedge).transform },
          { transform: `translate(${-ax * 6}px, ${-ay * 6}px) scale(.84)`, offset: 0.1 },
          { transform: `translate(${-ax * 16}px, ${-ay * 16}px) scale(.62)` },
        ],
        { duration: HOLD_MAX, fill: "forwards" },
      ),
      timer: setTimeout(() => {
        gather();
        hold.timer = setInterval(gather, 240);
      }, HOLD_MIN),
    };
  };

  const holdEnd = () => {
    if (!hold) {
      return 0;
    }
    const { since, sink, timer } = hold;
    hold = null;
    pose = getComputedStyle(wedge).transform;
    clearTimeout(timer); // setTimeout 和 setInterval 共用編號，一次清掉
    sink.cancel();
    return Math.max(0, Math.min((performance.now() - since - HOLD_MIN) / (HOLD_MAX - HOLD_MIN), 1));
  };

  // held：蓄力 0～1
  const press = (held) => {
    presses += 1;
    const now = performance.now();
    combo = !held && now - last < 450 ? combo + 1 : 0;
    if (!combo) {
      letter = 4;
    }
    last = now;
    const big = presses % 10 === 0;
    count.textContent = `×${presses}`;
    const line = REPLIES[presses];
    const at100 = presses % 100 === 0 && presses <= 400 ? presses / 100 : 0;
    if (line) {
      setTimeout(() => answer(at100, line), 600);
    }
    if (calm.matches) {
      return;
    }

    const tone = getComputedStyle(count).color;
    // 計數器本身已經很大時（寬螢幕），放大的幅度收小
    const huge = parseFloat(getComputedStyle(count).fontSize) > 50;
    const [pop, tap] = huge ? [1.35, 1.12] : [1.6, 1.25];
    const popped = { transform: `scale(${pop})`, background: PINK, color: PAPER };
    count.animate(
      big
        ? [
            popped,
            { ...popped, offset: 0.3 },
            { transform: "scale(1)", background: "transparent", color: tone },
          ]
        : [{ transform: `scale(${tap})` }, { transform: "scale(1)" }],
      { duration: big ? 600 : 320, easing: "cubic-bezier(.2,.7,.2,1)" },
    );

    // 天線：壓進平台，再沿軸線彈出去（單位是 viewBox 座標）。每 10 次蓄得更深、更久；按住時已經沉到底，直接彈起
    const [ax, ay] = AXIS;
    const slow = big && !combo; // 大招的蓄力。連點時不停頓，節奏才接得上
    const FIRE = slow ? 240 : 90;

    const kick = 10 * (1 + held + (big ? 0.6 : 0));
    const sink = slow ? 14 : 6 + 10 * held;

    const low = {
      transform: `translate(${-ax * sink}px, ${-ay * sink}px) scale(${slow ? 0.7 : 0.84 - 0.22 * held})`,
    };

    if (recoil) {
      recoil.cancel();
    }
    recoil = wedge.animate(
      [
        { transform: pose },
        { ...low, offset: slow ? 0.4 : 0.2 },
        {
          transform: `translate(${ax * kick}px, ${ay * kick}px) scale(1.06)`,
          offset: slow ? 0.55 : 0.45,
        },
        { transform: "translate(0, 0) scale(1)" },
      ],
      { duration: slow ? 640 : 420, easing: "cubic-bezier(.3,.7,.3,1)" },
    );

    pose = "none";
    if (big || !combo) {
      rhythm = pick(RHYTHMS);
      beat = 0;
    }

    if (!big) {
      if (combo) {
        stream(FIRE);
      } else {
        lastShot = now;
        launch(anyShape(), {
          power: between(0.75, 1.4) + held * 1.8,
          speed: 1 + held,
          delay: FIRE,
        });
      }

      return;
    }

    lastShot = now;
    // 每 10 次：收攏 → 大招射出畫面，C 轉一整圈
    if (slow) {
      [0, 70].forEach((delay) =>
        wave({
          draw: drawInward,
          from: 170,
          to: 10,
          w: 8,
          half: rad(60),
          color: pal[0],
          delay,
          dur: 200,
        }),
      );
    }

    burst(FIRE, Math.max(3, diagonal() / 300));
    // 圓環轉過文字時，文字後面墊一塊底色，把圓環挖開（和標誌本身的留白同一個做法）
    box.classList.add("is-spinning");

    const turn = ring.animate([{ transform: "rotate(0)" }, { transform: "rotate(-360deg)" }], {
      duration: 900,
      delay: FIRE,
      easing: "cubic-bezier(.5,0,.2,1)",
    });

    // 還沒轉完又滿 10 次時，由後一圈收尾
    turn.onfinish = () => {
      if (turn === spin) {
        box.classList.remove("is-spinning");
      }
    };

    spin = turn;
  };

  // 滑鼠左鍵、觸控、空白鍵都能按住。有蓄力時在放開的當下就發射：觸控長按之後，有些瀏覽器不會再送出 click
  sigBtn.addEventListener("pointerdown", (e) => {
    if (e.isPrimary && e.button === 0) {
      holdStart();
    }
  });

  sigBtn.addEventListener("pointerup", () => {
    const held = holdEnd();
    if (!held) {
      return;
    }
    firedAt = performance.now();
    press(held);
  });

  ["pointerleave", "pointercancel", "blur"].forEach((t) => sigBtn.addEventListener(t, holdEnd));
  // 觸控長按不要跳出選單
  sigBtn.addEventListener("contextmenu", (e) => {
    if (hold) {
      e.preventDefault();
    }
  });

  sigBtn.addEventListener("keydown", (e) => {
    if (e.key === " " && !e.repeat) {
      holdStart();
    }
  });

  sigBtn.addEventListener("click", () => {
    // 同一次按壓，pointerup 已經發射過
    if (performance.now() - firedAt < 100) {
      return;
    }
    press(holdEnd()); // 空白鍵的 click 在放開時才來，蓄力在這裡結算
  });
}
