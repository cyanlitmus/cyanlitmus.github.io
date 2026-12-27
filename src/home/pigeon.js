// 彩蛋：鴿子。calm 由 site.js 提供
//
// 連點頭像 3 次，一隻幾何鴿子從畫面底部點著頭走過去，中途停下來啄兩下。
// 點牠會「咕咕！」一聲飛走。（自介：和小動物相處良好，尤其是鴿子）
{
  const avatar = document.querySelector(".about .about-image");

  const PIGEON = `
    <svg viewBox="0 0 120 96" aria-hidden="true">
      <polygon points="4,50 36,44 36,62" style="fill:var(--palette-black)"/>
      <g class="pigeon-leg"><rect x="55" y="72" width="3" height="16" style="fill:var(--palette-rose-50)"/><rect x="51" y="86" width="10" height="3" style="fill:var(--palette-rose-50)"/></g>
      <g class="pigeon-leg pigeon-leg-back"><rect x="66" y="72" width="3" height="16" style="fill:var(--palette-rose-50)"/><rect x="62" y="86" width="10" height="3" style="fill:var(--palette-rose-50)"/></g>
      <g class="pigeon-body">
        <ellipse cx="60" cy="58" rx="33" ry="19" style="fill:var(--palette-gray-50)"/>
        <g class="pigeon-wing">
          <polygon points="34,50 78,44 58,68" style="fill:var(--palette-plum-80)"/>
          <rect x="44" y="51" width="22" height="4" style="fill:var(--palette-black)" transform="rotate(-8 55 53)"/>
          <rect x="46" y="58" width="16" height="4" style="fill:var(--palette-black)" transform="rotate(-8 54 60)"/>
        </g>
        <rect x="77" y="35" width="14" height="22" style="fill:var(--palette-rose-50)"/>
        <g class="pigeon-head">
          <circle cx="92" cy="30" r="11" style="fill:var(--palette-gray-60)"/>
          <circle cx="95" cy="27" r="3" style="fill:var(--palette-rose-50)"/><circle cx="95.5" cy="27" r="1.3" style="fill:var(--palette-black)"/>
          <polygon points="102,28 113,32 102,35" style="fill:var(--palette-black)"/>
        </g>
      </g>
    </svg>`;
  let taps = 0;
  let tapTimer = 0;
  let pigeon = null;

  const coo = (el) => {
    const r = el.getBoundingClientRect();
    const t = document.createElement("span");
    t.className = "pigeon-speech";
    t.textContent = "咕咕！";
    Object.assign(t.style, { left: `${r.left + r.width * 0.6}px`, top: `${r.top - 18}px` });
    document.body.appendChild(t);
    t.animate(
      [
        { transform: "translateY(6px) scale(.6)", opacity: 0 },
        { transform: "translateY(-4px) scale(1)", opacity: 1, offset: 0.3 },
        { transform: "translateY(-18px)", opacity: 0 },
      ],
      { duration: 900, easing: "ease-out" },
    ).onfinish = () => t.remove();
  };

  const release = async () => {
    const p = document.createElement("button");
    p.type = "button";
    p.className = "pigeon";
    p.setAttribute("aria-label", "鴿子（點牠會飛走） Pigeon");
    p.innerHTML = PIGEON;
    document.body.appendChild(p);
    pigeon = p;

    const leave = () => {
      p.remove();
      pigeon = null;
    };

    const W = innerWidth;
    let flying = false;
    const anims = []; // 被點到時全部取消

    p.addEventListener("click", () => {
      if (flying) {
        return;
      }
      flying = true;
      coo(p);
      const x = p.getBoundingClientRect().left;
      anims.forEach((a) => a.cancel());
      p.querySelector(".pigeon-wing").animate(
        [{ transform: "scaleY(1)" }, { transform: "scaleY(-1.3)" }, { transform: "scaleY(1)" }],
        { duration: 160, iterations: Infinity },
      );

      p.animate(
        [
          { transform: `translateX(${x}px)` },
          { transform: `translate(${x + 260}px, -${innerHeight}px) rotate(-12deg)` },
        ],
        { duration: 1100, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" },
      ).onfinish = leave;
    });

    if (calm.matches) {
      // 減少動態：只是出現在角落，過一會兒離開
      p.style.transform = "translateX(16px)";
      setTimeout(() => {
        if (!flying) {
          leave();
        }
      }, 5000);

      return;
    }

    // 走路的動作：點頭、兩隻腳、身體起伏，一直重複
    const loop = (sel, frames, duration) =>
      p.querySelector(sel).animate(frames, { duration, iterations: Infinity });

    const gait = [
      loop(
        ".pigeon-head",
        [
          { transform: "translateX(-3px)" },
          { transform: "translateX(5px)", offset: 0.35 },
          { transform: "translateX(5px)", offset: 0.7 },
          { transform: "translateX(-3px)" },
        ],
        520,
      ),
      loop(
        ".pigeon-leg",
        [
          { transform: "rotate(-14deg)" },
          { transform: "rotate(14deg)" },
          { transform: "rotate(-14deg)" },
        ],
        520,
      ),
      loop(
        ".pigeon-leg-back",
        [
          { transform: "rotate(14deg)" },
          { transform: "rotate(-14deg)" },
          { transform: "rotate(14deg)" },
        ],
        520,
      ),
      loop(
        ".pigeon-body",
        [
          { transform: "translateY(0)" },
          { transform: "translateY(-2px)" },
          { transform: "translateY(0)" },
        ],
        260,
      ),
    ];

    anims.push(...gait);

    const walk = (from, to) => {
      const a = p.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: Math.abs(to - from) / 0.09, fill: "forwards" },
      ); // 約 90px/s

      anims.push(a);
      return a.finished;
    };

    const mid = Math.round(W * (0.35 + Math.random() * 0.3));
    try {
      await walk(-130, mid);
      gait.forEach((a) => a.pause()); // 停下來啄地

      const peck = p
        .querySelector(".pigeon-head")
        .animate(
          [
            { transform: "translate(0,0) rotate(0)" },
            { transform: "translate(4px,16px) rotate(40deg)", offset: 0.4 },
            { transform: "translate(0,0) rotate(0)" },
          ],
          { duration: 450, iterations: 2, delay: 250 },
        );

      anims.push(peck);
      await peck.finished;
      gait.forEach((a) => a.play());
      await walk(mid, W + 20);
      leave();
    } catch {
      /* 被點了飛走：動畫取消 */
    }
  };

  avatar.addEventListener("click", () => {
    taps += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      taps = 0;
    }, 900);

    if (taps >= 3 && !pigeon) {
      taps = 0;
      release();
    }
  });
}
