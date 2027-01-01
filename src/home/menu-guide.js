import { phoneQuery } from "../js/runtime.js";

// 手機選單的引導：讓訪客注意到右上角的按鈕。首屏自己有入口，離開之後才用得到選單，
// 所以等第一次跳轉（或自己捲）到段落、看得見的部分演完、畫面靜下來才播，只播一次。
// 訪客已經用過選單，或從別頁回來，就不播。傳回的函式在段落演完時呼叫
export const createMenuGuide = (isAnySectionPlaying) => {
  const REST_MS = 400; // 畫面靜止這麼久才播

  const nav = document.querySelector(".nav");
  const button = nav.querySelector(".nav-button");
  const hero = document.querySelector(".hero");
  let isDone = document.documentElement.classList.contains("is-back");
  let restTimer = 0;

  const stop = () => {
    isDone = true;
    clearTimeout(restTimer);
    removeEventListener("scroll", waitForRest);
    nav.classList.remove("is-guiding");
  };

  // 條件還沒到就不播，等下一次捲動停下，或下一個段落演完
  const play = () => {
    const isHeroGone = hero.getBoundingClientRect().bottom < innerHeight / 4;
    if (phoneQuery.matches && isHeroGone && !isAnySectionPlaying()) {
      removeEventListener("scroll", waitForRest);
      nav.classList.add("is-guiding");
    }
  };

  const waitForRest = () => {
    clearTimeout(restTimer);
    restTimer = setTimeout(play, REST_MS);
  };

  // 捕獲階段：要比選單自己的點擊（menu.js）先執行。點開時的跳動用同一組影格，要先讓瀏覽器清掉引導，才會從頭播
  button.addEventListener(
    "click",
    () => {
      stop();
      nav.getBoundingClientRect();
    },
    { once: true, capture: true },
  );
  // 黑線是最後結束的
  ["animationend", "animationcancel"].forEach((type) =>
    nav.addEventListener(type, (event) => {
      if (event.animationName === "menu-line") {
        stop();
      }
    }),
  );

  return () => {
    if (isDone) {
      return;
    }
    addEventListener("scroll", waitForRest, { passive: true });
    waitForRest();
  };
};
