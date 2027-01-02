// 彩蛋：鴿子
//
// 連點頭像 3 次，一隻幾何鴿子從畫面底部點著頭走過去，中途停下來啄兩下。
// 點牠會「咕咕！」一聲飛走。（自介：和小動物相處良好，尤其是鴿子）
import { EASING_ACCELERATE, reducedMotionQuery } from "../js/runtime.js";

export const initPigeon = () => {
  const aboutImage = document.querySelector(".about .about-image");

  const PIGEON_SVG = `
    <svg viewBox="0 0 120 96" aria-hidden="true">
      <polygon points="4,50 36,44 36,62" style="fill:var(--palette-graphite)"/>
      <g class="pigeon-leg"><rect x="55" y="72" width="3" height="16" style="fill:var(--palette-rose-50)"/><rect x="51" y="86" width="10" height="3" style="fill:var(--palette-rose-50)"/></g>
      <g class="pigeon-leg pigeon-leg-back"><rect x="66" y="72" width="3" height="16" style="fill:var(--palette-rose-50)"/><rect x="62" y="86" width="10" height="3" style="fill:var(--palette-rose-50)"/></g>
      <g class="pigeon-body">
        <ellipse cx="60" cy="58" rx="33" ry="19" style="fill:var(--palette-gray-50)"/>
        <g class="pigeon-wing">
          <polygon points="34,50 78,44 58,68" style="fill:var(--palette-indigo-80)"/>
          <rect x="44" y="51" width="22" height="4" style="fill:var(--palette-graphite)" transform="rotate(-8 55 53)"/>
          <rect x="46" y="58" width="16" height="4" style="fill:var(--palette-graphite)" transform="rotate(-8 54 60)"/>
        </g>
        <rect x="77" y="35" width="14" height="22" style="fill:var(--palette-rose-50)"/>
        <g class="pigeon-head">
          <circle cx="92" cy="30" r="11" style="fill:var(--palette-gray-60)"/>
          <circle cx="95" cy="27" r="3" style="fill:var(--palette-rose-50)"/><circle cx="95.5" cy="27" r="1.3" style="fill:var(--palette-graphite)"/>
          <polygon points="102,28 113,32 102,35" style="fill:var(--palette-graphite)"/>
        </g>
      </g>
    </svg>`;
  let tapCount = 0;
  let tapTimer = 0;
  let activePigeon = null;

  const showSpeech = (pigeon) => {
    const rect = pigeon.getBoundingClientRect();
    const speech = document.createElement("span");
    speech.className = "pigeon-speech";
    speech.textContent = "咕咕！";
    Object.assign(speech.style, {
      left: `${rect.left + rect.width * 0.6}px`,
      top: `${rect.top - 18}px`,
    });
    document.body.appendChild(speech);
    const keyframes = reducedMotionQuery.matches
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
      : [
          { transform: "translateY(6px) scale(.6)", opacity: 0 },
          { transform: "translateY(-4px) scale(1)", opacity: 1, offset: 0.3 },
          { transform: "translateY(-18px)", opacity: 0 },
        ];
    speech.animate(keyframes, { duration: 900, easing: "ease-out" }).onfinish = () =>
      speech.remove();
  };

  const releasePigeon = async () => {
    const pigeon = document.createElement("button");
    pigeon.type = "button";
    pigeon.className = "pigeon";
    pigeon.setAttribute("aria-label", "鴿子（點牠會飛走） Pigeon");
    pigeon.innerHTML = PIGEON_SVG;
    document.body.appendChild(pigeon);
    activePigeon = pigeon;

    const removePigeon = () => {
      pigeon.remove();
      activePigeon = null;
    };

    const viewportWidth = innerWidth;
    let isFlying = false;
    const animations = []; // 被點到時全部取消

    pigeon.addEventListener("click", () => {
      if (isFlying) {
        return;
      }
      isFlying = true;
      showSpeech(pigeon);
      const x = pigeon.getBoundingClientRect().left;
      animations.forEach((animation) => animation.cancel());
      // 減少動態：不拍翅膀，直接離開
      if (reducedMotionQuery.matches) {
        removePigeon();
        return;
      }

      pigeon
        .querySelector(".pigeon-wing")
        .animate(
          [{ transform: "scaleY(1)" }, { transform: "scaleY(-1.3)" }, { transform: "scaleY(1)" }],
          { duration: 160, iterations: Infinity },
        );

      pigeon.animate(
        [
          { transform: `translateX(${x}px)` },
          { transform: `translate(${x + 260}px, -${innerHeight}px) rotate(-12deg)` },
        ],
        { duration: 1100, easing: EASING_ACCELERATE, fill: "forwards" },
      ).onfinish = removePigeon;
    });

    if (reducedMotionQuery.matches) {
      // 減少動態：只是出現在角落，過一會兒離開
      pigeon.style.transform = "translateX(16px)";
      setTimeout(() => {
        if (!isFlying) {
          removePigeon();
        }
      }, 5000);

      return;
    }

    // 走路的動作：點頭、兩隻腳、身體起伏，一直重複
    const animateLoop = (selector, keyframes, duration) =>
      pigeon.querySelector(selector).animate(keyframes, { duration, iterations: Infinity });

    const walkCycle = [
      animateLoop(
        ".pigeon-head",
        [
          { transform: "translateX(-3px)" },
          { transform: "translateX(5px)", offset: 0.35 },
          { transform: "translateX(5px)", offset: 0.7 },
          { transform: "translateX(-3px)" },
        ],
        520,
      ),
      animateLoop(
        ".pigeon-leg",
        [
          { transform: "rotate(-14deg)" },
          { transform: "rotate(14deg)" },
          { transform: "rotate(-14deg)" },
        ],
        520,
      ),
      animateLoop(
        ".pigeon-leg-back",
        [
          { transform: "rotate(14deg)" },
          { transform: "rotate(-14deg)" },
          { transform: "rotate(14deg)" },
        ],
        520,
      ),
      animateLoop(
        ".pigeon-body",
        [
          { transform: "translateY(0)" },
          { transform: "translateY(-2px)" },
          { transform: "translateY(0)" },
        ],
        260,
      ),
    ];

    animations.push(...walkCycle);

    const walk = (from, to) => {
      const animation = pigeon.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: Math.abs(to - from) / 0.09, fill: "forwards" },
      ); // 約 90px/s

      animations.push(animation);
      return animation.finished;
    };

    const stopX = Math.round(viewportWidth * (0.35 + Math.random() * 0.3));
    try {
      await walk(-130, stopX);
      walkCycle.forEach((animation) => animation.pause()); // 停下來啄地

      const peckAnimation = pigeon
        .querySelector(".pigeon-head")
        .animate(
          [
            { transform: "translate(0,0) rotate(0)" },
            { transform: "translate(4px,16px) rotate(40deg)", offset: 0.4 },
            { transform: "translate(0,0) rotate(0)" },
          ],
          { duration: 450, iterations: 2, delay: 250 },
        );

      animations.push(peckAnimation);
      await peckAnimation.finished;
      walkCycle.forEach((animation) => animation.play());
      await walk(stopX, viewportWidth + 20);
      removePigeon();
    } catch {
      /* 被點了飛走：動畫取消 */
    }
  };

  aboutImage.addEventListener("click", () => {
    tapCount += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 900);

    if (tapCount >= 3 && !activePigeon) {
      tapCount = 0;
      releasePigeon();
    }
  });
};
