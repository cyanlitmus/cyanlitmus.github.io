// 首頁的遊戲：時刻、兩個指令與作品名的字寬。畫面在 game.css，文字牆的內容在 works.njk，切換作品在 works.js
import { reducedMotionQuery } from "../js/runtime.js";
import { initWorkTitles } from "./work-titles.js";

const MINUTES_PER_DAY = 1440;
const REST_MINUTES = 30; // 遊戲裡「休息」經過的時間（eraTCL 的 COM_MINUTES700）

const initGameConsole = (work) => {
  const gameConsole = work.querySelector(".game-console");
  if (!gameConsole) {
    return;
  }
  const stage = work.querySelector(".game-stage");
  const clockTexts = work.querySelectorAll("[data-game-clock]");
  const minutesText = work.querySelector("[data-game-minutes]");
  const logTitle = work.querySelector("[data-game-log-title]");
  const logText = work.querySelector("[data-game-log]");
  const statusText = work.querySelector(".game-console-status");

  // 從訪客現在的時刻開始，以 5 分鐘為單位
  const now = new Date();
  let day = 1;
  let minutes = now.getHours() * 60 + Math.floor(now.getMinutes() / 5) * 5;

  const showTime = () => {
    const [hour, minute] = [Math.floor(minutes / 60), minutes % 60].map((value) =>
      String(value).padStart(2, "0"),
    );
    clockTexts.forEach((element) => {
      element.textContent = `【第${day}天 ${hour}:${minute}】`;
    });
    minutesText.textContent = minutes;
    stage.style.setProperty("--game-minutes", minutes);
    stage.style.setProperty("--game-hour", Math.round(minutes / 60));
  };

  const runCommand = {
    push: (button) => {
      const isOpen = stage.classList.toggle("is-open");
      button.querySelector("b").textContent = isOpen ? "關上" : "推開";
    },
    rest: () => {
      const nextMinutes = minutes + REST_MINUTES;
      day += Math.floor(nextMinutes / MINUTES_PER_DAY);
      minutes = nextMinutes % MINUTES_PER_DAY;
      showTime();

      const message = "你休息了一會兒。";
      logTitle.textContent = "休息";
      logText.textContent = message;
      work.querySelectorAll("[data-game-command]").forEach((command) => {
        command.classList.toggle("is-current", command.dataset.gameCommand === "休息");
      });
      // 文字牆不會被讀出來，時刻與結果另外告知
      statusText.textContent = `${message}${clockTexts[0].textContent}`;
    },
  };

  gameConsole
    .querySelectorAll(".game-command")
    .forEach((button) =>
      button.addEventListener("click", () => runCommand[button.dataset.command](button)),
    );
  showTime();
  gameConsole.hidden = false;
};

// 視差：門縫裡的翻印隨指標移動。每一幀最多更新一次
const initGameParallax = (section) => {
  if (!matchMedia("(pointer: fine)").matches || reducedMotionQuery.matches) {
    return;
  }
  let frameId = 0;
  section.addEventListener("pointermove", ({ clientX, clientY }) => {
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(() => {
      const { left, top, width, height } = section.getBoundingClientRect();
      section.style.setProperty("--game-look-x", (((clientX - left) / width) * 2 - 1).toFixed(3));
      section.style.setProperty("--game-look-y", (((clientY - top) / height) * 2 - 1).toFixed(3));
    });
  });
};

const setTitleWidth = (title, [width]) =>
  title.style.setProperty("--game-title-width", width.toFixed(3));

export const initGame = () => {
  const section = document.querySelector(".game");
  section.querySelectorAll(".work").forEach(initGameConsole);
  initGameParallax(section);
  initWorkTitles(section, setTitleWidth);
};
