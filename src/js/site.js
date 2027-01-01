// 每一頁的進入點
import { initBackToTop } from "./back-to-top.js";
import { initMenu } from "./menu.js";
import { initActiveLink, initAnchorLinks } from "./navigation.js";
import { startFeatures } from "./runtime.js";

const initFooterYear = () => {
  document.getElementById("year").textContent = new Date().getFullYear();
};

startFeatures([initActiveLink, initAnchorLinks, initMenu, initBackToTop, initFooterYear]);
