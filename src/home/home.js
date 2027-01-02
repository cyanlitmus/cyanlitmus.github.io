// 首頁的進入點
import { startFeatures } from "../js/runtime.js";
import { initBadges } from "./about.js";
import { initContact } from "./contact.js";
import { initEntrance } from "./entrance.js";
import { initGame } from "./game.js";
import { initHero } from "./hero.js";
import { initNovel } from "./novel.js";
import { initPigeon } from "./pigeon.js";
import { initPlugins } from "./plugins.js";
import { initSectionScroll } from "./section-scroll.js";
import { initSignal } from "./signal.js";
import { initTabs } from "./tabs.js";
import { initWorks } from "./works.js";

startFeatures([
  initHero,
  initWorks,
  initTabs,
  initGame,
  initNovel,
  initPlugins,
  initBadges,
  // 進場要等第一部作品選好、小說的順序排好，才知道要播哪些動畫
  initEntrance,
  initContact,
  initSectionScroll,
  initSignal,
  initPigeon,
]);
