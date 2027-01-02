// 首頁的遊戲、小說與插件：作品名縮放、從名冊切換作品、小說進場的先後。樣式在 game.css、novel.css、plugins.css，名冊的滑動在 tabs.js
import { revealTab } from "./tabs.js";

// ===== 遊戲名稱：預設字級剛好讓 eraTCL 撐滿欄寬，其他名稱依實際長度縮放；中文太長時排成兩行 =====
const initGameTitles = () => {
  const gameTitles = [...document.querySelectorAll(".game h3")];

  const fitTitleFontSizes = () =>
    gameTitles.forEach((title) => {
      // 沒顯示的作品量不到寬度，等切換到它時再量
      if (!title.offsetParent) {
        return;
      }
      title.style.removeProperty("--game-title-max-font-size");
      title.classList.remove("is-two-line");
      const range = document.createRange();
      range.selectNodeContents(title);
      const fitRatio = title.clientWidth / range.getBoundingClientRect().width;
      if (fitRatio > 0.995) {
        return;
      }
      const fontSize = parseFloat(getComputedStyle(title).fontSize) * fitRatio; // 一行剛好放得下的字級
      const isTwoLine = title.lang !== "en" && fitRatio < 0.5;
      title.classList.toggle("is-two-line", isTwoLine);
      title.style.setProperty(
        "--game-title-max-font-size",
        `${(isTwoLine ? fontSize * 1.8 : fontSize).toFixed(1)}px`,
      );
    });

  document.fonts.ready.then(fitTitleFontSizes);
  addEventListener("resize", fitTitleFontSizes);
  return fitTitleFontSizes;
};

// ===== 小說的進場：字行與簡介各自開始，順序每次隨機 =====
// 時間切成等分再打散，順序隨機、節奏仍然平均。數值是 --animation-delay-ratio（home.css），範圍配合 novel.css 的時間表
const shuffleDelays = (elements, start, end) => {
  const shuffled = [...elements];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  shuffled.forEach((element, i) => {
    const delayRatio = start + ((end - start) * (i + Math.random())) / shuffled.length;
    element.style.setProperty("--animation-delay-ratio", delayRatio.toFixed(3));
  });
};

const shuffleNovelEntrance = (work) => {
  shuffleDelays(work.querySelectorAll(".novel-line:not(.is-quote, .is-blurred)"), 0.15, 0.8);
  shuffleDelays(work.querySelectorAll(".novel-description span"), 0.4, 0.65);
};

// ===== 作品名冊（遊戲、小說、插件共用；舞台一次放一部，預設第一部） =====
// 沒有 JS 時，名冊是跳到各作品的目錄，作品依序列出
export const initWorks = () => {
  const fitTitleFontSizes = initGameTitles();

  document.querySelectorAll("[data-tabs]").forEach((section) => {
    section.classList.add("is-live");
    const tabList = section.querySelector(".tabs");
    // 只有一部
    if (!tabList) {
      const work = section.querySelector(".work");
      shuffleNovelEntrance(work);
      work.classList.add("is-active");
      return;
    }

    // 目錄連結的 href 要對得上作品 id。對不上的那格略過（主控台提示），不讓單一錯字連帶讓整支程式停擺
    const getTabPanel = (tabItem) => document.getElementById(tabItem.getAttribute("href").slice(1));

    const tabItems = [...tabList.querySelectorAll(".tabs-item")].filter((tabItem) => {
      if (getTabPanel(tabItem)) {
        return true;
      }
      console.warn("作品名冊：找不到作品", tabItem.getAttribute("href"));
      return false;
    });

    const tabPanels = tabItems.map(getTabPanel);
    tabList.setAttribute("role", "tablist");
    tabItems.forEach((tabItem, i) => {
      tabItem.setAttribute("role", "tab");
      tabItem.setAttribute("aria-controls", tabPanels[i].id);
      tabPanels[i].setAttribute("role", "tabpanel");
      tabPanels[i].setAttribute("aria-label", tabItem.getAttribute("aria-label"));
    });

    // 封面預載：沒顯示的作品原本不會載入，第一次切換時圖還沒到，動畫會播在空白上。
    // 在頁面載入完、瀏覽器閒下來時才抓並先解碼，避免和捲動搶資源。訪客開了「省數據」就不預載
    const coverImages = tabPanels.map((tabPanel) => [
      ...tabPanel.querySelectorAll(".work-image img, .game-scene img"),
    ]);

    const loadImages = (images) =>
      Promise.all(
        images.map((image) => {
          image.loading = "eager";
          return image.decode().catch(() => {});
        }),
      );

    const requestIdle = window.requestIdleCallback || ((callback) => setTimeout(callback, 1500));
    if (!(navigator.connection && navigator.connection.saveData)) {
      addEventListener("load", () =>
        requestIdle(() => coverImages.forEach(loadImages), { timeout: 4000 }),
      );
    }

    let latestRequestId = 0;
    const selectTab = async (i, { shouldFocus, isInstant } = {}) => {
      tabItems.forEach((tabItem, itemIndex) => {
        tabItem.setAttribute("aria-selected", String(itemIndex === i));
        tabItem.tabIndex = itemIndex === i ? 0 : -1;
      });

      if (shouldFocus) {
        tabItems[i].focus({ preventScroll: true });
      }
      revealTab(tabItems[i], { isInstant });
      const requestId = ++latestRequestId;
      // 圖最多等 0.7 秒
      if (!isInstant) {
        await Promise.race([
          loadImages(coverImages[i]),
          new Promise((resolve) => setTimeout(resolve, 700)),
        ]);
      }
      // 等待中又切到別部：以最後一次為準
      if (requestId !== latestRequestId) {
        return;
      }
      shuffleNovelEntrance(tabPanels[i]);
      tabPanels.forEach((tabPanel, itemIndex) => {
        tabPanel.classList.toggle("is-active", itemIndex === i);
      });

      // 插件的檔案夾跟著翻頁（plugins.js）
      section.dispatchEvent(new CustomEvent("tabchange", { detail: { index: i } }));

      // 量寬度會讓瀏覽器立刻重新排版，所以只有切換遊戲時才量
      if (section.classList.contains("game")) {
        fitTitleFontSizes();
      }
      if (isInstant) {
        return;
      }
      const work = tabPanels[i];
      const isReplaying = work.classList.contains("is-swapping"); // 還沒播完，又選了同一部
      tabPanels.forEach((tabPanel) => tabPanel.classList.remove("is-swapping"));
      if (isReplaying) {
        void work.offsetWidth; // 先讓瀏覽器套用移除，同一個動畫才會從頭播
      }
      work.classList.add("is-swapping");
      // 播完就移除，瀏覽器才會釋放這些動畫，之後元素重新顯示或失去焦點時也不會重播。
      // 播到一半又切換：這一組動畫會取消，由後一次收尾。
      // 等下一格才收集：現在就讀的話，瀏覽器要在點按當下多算一次樣式，手機會停頓
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const animations = work.getAnimations({ subtree: true });
      await Promise.allSettled(animations.map((animation) => animation.finished));
      if (requestId === latestRequestId) {
        work.classList.remove("is-swapping");
      }
    };

    tabItems.forEach((tabItem, i) =>
      tabItem.addEventListener("click", (event) => {
        event.preventDefault();
        selectTab(i);
      }),
    );

    tabList.addEventListener("keydown", (event) => {
      // Alt＋← 是瀏覽器的上一頁，不要攔下來
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      const i = tabItems.indexOf(document.activeElement);
      const itemCount = tabItems.length;

      const targetIndex = {
        ArrowRight: (i + 1) % itemCount,
        ArrowLeft: (i - 1 + itemCount) % itemCount,
        Home: 0,
        End: itemCount - 1,
      }[event.key];
      if (i < 0 || targetIndex === undefined) {
        return;
      }
      event.preventDefault();
      selectTab(targetIndex, { shouldFocus: true });
    });

    selectTab(0, { isInstant: true });
  });
};
