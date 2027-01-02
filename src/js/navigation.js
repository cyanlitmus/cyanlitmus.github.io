// 導覽：標出目前段落、頁內連結的捲動與網址
import { hasModifierKey, reducedMotionQuery } from "./runtime.js";

// ===== 目前段落（首頁、設計規範）：導覽列標出正在讀的那一段 =====
// 點選單時以點的那項為準，直到訪客自己捲動：頁尾附近同時看得到好幾段，單看位置會標錯
export const initActiveLink = () => {
  const navLinks = [...document.querySelectorAll('.nav-menu a[href^="#"]')];
  const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute("href")));
  if (!navLinks.length) {
    return;
  }
  let selectedIndex = -1; // 點選的是第幾項。-1：沒有
  let activeIndex = -1; // 目前標出的是第幾項。-1：沒有
  const updateActiveLink = () => {
    const readingLine = innerHeight * 0.4; // 段落的上緣高過這條線，就算正在讀
    let currentIndex = selectedIndex;
    if (currentIndex < 0) {
      navTargets.forEach((target, i) => {
        if (target && target.getBoundingClientRect().top < readingLine) {
          currentIndex = i;
        }
      });
    }

    if (currentIndex === activeIndex) {
      return;
    }
    navLinks[activeIndex]?.removeAttribute("aria-current");
    navLinks[currentIndex]?.setAttribute("aria-current", "true");
    activeIndex = currentIndex;
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || hasModifierKey(event)) {
      return;
    }
    selectedIndex = navLinks.findIndex(
      (navLink) => navLink.getAttribute("href") === link.getAttribute("href"),
    );
    updateActiveLink();
  });

  // pointerdown：拖捲軸時只有這個事件。Enter 是在點連結，不算捲動
  const clearSelection = (event) => {
    if (event.key !== "Enter") {
      selectedIndex = -1;
    }
  };

  ["wheel", "touchmove", "pointerdown", "keydown"].forEach((type) =>
    addEventListener(type, clearSelection, { passive: true }),
  );

  ["scroll", "resize"].forEach((type) =>
    addEventListener(type, updateActiveLink, { passive: true }),
  );
  updateActiveLink();
};

// ===== 乾淨網址 =====
// 頁內 # 連結：攔下點擊，平滑捲動到目標，網址不加 #xxx。
// 從別頁帶 # 進來（例如開發技能頁的「小說」），或網址是 /index.html 時，載入後把網址整理成乾淨的樣子。
// 直接貼上 …/#novels 依然有效：瀏覽器會先跳到該段，之後才清掉網址。
export const initAnchorLinks = () => {
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || hasModifierKey(event)) {
      return;
    }
    const id = link.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target) {
      return;
    }
    event.preventDefault();
    const behavior = reducedMotionQuery.matches ? "instant" : "smooth";
    if (id === "top") {
      scrollTo({ top: 0, behavior });
    } else {
      target.scrollIntoView({ behavior, block: "start" });
    }

    // 焦點跟著移過去，鍵盤與螢幕閱讀器使用者才不會留在原地
    if (!target.matches("a, button, input, textarea, select, [tabindex]")) {
      target.setAttribute("tabindex", "-1");
    }

    target.focus({ preventScroll: true });
  });

  addEventListener("load", () => {
    const path = location.pathname.replace(/index\.html$/, "");
    if (path !== location.pathname || location.hash) {
      setTimeout(() => history.replaceState(null, "", path + location.search), 0);
    }
  });
};
