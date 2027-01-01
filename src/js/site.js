// 每一頁的進入點
import { initBackToTop } from "./back-to-top.js";
import { initMenu } from "./menu.js";
import { initActiveLink, initAnchorLinks } from "./navigation.js";

initActiveLink();
initAnchorLinks();
initMenu();
initBackToTop();

document.getElementById("year").textContent = new Date().getFullYear();
