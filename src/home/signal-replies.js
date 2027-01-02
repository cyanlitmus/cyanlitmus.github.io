// 宇宙回應連載：按到這些次數時，波前反方向收回來被 C 接住，標誌一震，台詞才出現。
// 整百次是充能，多一道衝擊波和一道訊號弧（4 道滿格）。第 500 次是回答：聯絡區整塊換成群青底，不會再變回去
import { EASING_DECELERATE, EASING_STANDARD, reducedMotionQuery } from "../js/runtime.js";
import { createChargeArcs, shakeLogo } from "./signal-logo.js";

const REPLY_DELAY_MS = 600; // 按下之後多久才開始回應
const MAX_CHARGE_LEVEL = 4;

// 放不下一行時只從標點和 <wbr> 斷
const REPLIES = {
  50: ["收到了。"],
  100: ["你還在？"],
  200: ["宇宙開始覺得<wbr>你有點可愛了。"],
  300: ["宇宙在想要怎麼<wbr>回應你的心意。"],
  400: ["宇宙似乎<wbr>準備好了。"],
  450: ["宇宙有點害羞，所以它決定<wbr>用唱的。"],
  500: ["這是<wbr>宇宙的回答。", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
};

// onAnswered：回答演完時呼叫。減少動態效果時不呼叫
export const createReplies = ({
  contactSection,
  signalLogo,
  colors,
  receiveWaves,
  launchShockwave,
  onAnswered,
}) => {
  const signalReply = contactSection.querySelector(".signal-reply");
  const chargeArcs = createChargeArcs(signalLogo, colors.rose);

  // 聯絡區由下往上換成群青底
  const playFinale = (delay) => {
    const overlay = document.createElement("div");
    overlay.className = "contact-overlay";
    overlay.setAttribute("aria-hidden", "true");
    contactSection.prepend(overlay);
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

    setTimeout(onAnswered, delay + 1600);
  };

  // 電波收回來之後的反應，回傳台詞出現的時間（ms）
  const playArrival = (chargeLevel, isAnswer) => {
    const arrivalDelay = receiveWaves(isAnswer ? 6 : 3);
    if (chargeLevel) {
      // 充能：接住的瞬間衝擊波＋新的一道訊號弧
      shakeLogo(signalLogo, arrivalDelay - 120, 2);
      launchShockwave(arrivalDelay - 60);
      chargeArcs.charge(chargeLevel, arrivalDelay);
      return arrivalDelay + 500;
    }
    if (isAnswer) {
      // 回答：4 道訊號弧依序閃，衝擊波，然後整塊換色
      shakeLogo(signalLogo, arrivalDelay - 120, 3);
      chargeArcs.flash(arrivalDelay);
      launchShockwave(arrivalDelay + 300, 4);
      playFinale(arrivalDelay + 700);
      return arrivalDelay + 1700;
    }
    shakeLogo(signalLogo, arrivalDelay - 120);
    return arrivalDelay;
  };

  const showReply = (pressCount) => {
    const [message, songUrl] = REPLIES[pressCount];
    const level = pressCount / 100;
    const chargeLevel = Number.isInteger(level) && level <= MAX_CHARGE_LEVEL ? level : 0;
    signalReply.innerHTML =
      `${message}<span>──宇宙</span>` +
      (songUrl
        ? ` <a class="signal-song" href="${songUrl}" target="_blank" rel="noopener">▶ 收聽</a>`
        : "");

    if (reducedMotionQuery.matches) {
      if (chargeLevel) {
        chargeArcs.charge(chargeLevel);
      }
      if (songUrl) {
        playFinale(0);
      }
      return;
    }

    signalReply.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
      duration: 500,
      delay: playArrival(chargeLevel, Boolean(songUrl)),
      easing: EASING_STANDARD,
      fill: "backwards",
    });
  };

  // 每按一次都呼叫，到了有台詞的次數才回應
  return (pressCount) => {
    if (REPLIES[pressCount]) {
      setTimeout(() => showReply(pressCount), REPLY_DELAY_MS);
    }
  };
};
