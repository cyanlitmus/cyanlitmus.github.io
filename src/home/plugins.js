// 首頁的插件：檔案夾跟著名冊翻頁，也可以點檔案夾或在場景上左右滑動；按鈕在原地展開詳細資訊。
// 選取、鍵盤與文字的切換在 works.js，檔案夾的先後在 plugin-folders.js，樣式在 plugins.css
import { FOLDER_STATES, getFolderOrder, hasFolderState } from "./plugin-folders.js";

const SWIPE_THRESHOLD = 40; // px，左右移動超過才算翻頁

const setFolderOrder = (element, order) => {
  FOLDER_STATES.forEach((state) => element.classList.toggle(state, hasFolderState(state, order)));
  element.style.setProperty("--plugin-folder-order", order);
};

const initFolders = (section, tabItems) => {
  const folders = [...section.querySelectorAll(".plugin-folder")];
  const shadows = [...section.querySelectorAll(".plugin-shadow")];
  const count = tabItems.length;
  let currentIndex = 0;

  section.addEventListener("tabchange", ({ detail }) => {
    const step = (detail.index - currentIndex + count) % count;
    const isForward = step > 0 && step <= count / 2;
    folders.forEach((folder, index) => {
      const previousOrder = getFolderOrder(index, currentIndex, count);
      const order = getFolderOrder(index, detail.index, count);
      // 名冊頭尾相接，有一份要從最前面換到最後面，或反過來。往後翻時等剛倒下的蓋住它再換，往回翻時先換好
      const isHiddenLast = isForward && previousOrder < 0 && order > 0;
      const isHiddenFirst = !isForward && previousOrder > 0 && order < 0;
      [folder, shadows[index]].forEach((element) => {
        element.classList.toggle("is-moving-last", isHiddenLast);
        element.classList.toggle("is-moving-first", isHiddenFirst);
        setFolderOrder(element, order);
      });
      folder.setAttribute("aria-hidden", String(order !== 0));
    });
    currentIndex = detail.index;
  });

  return {
    selectFolder: (folder) => tabItems[folders.indexOf(folder)]?.click(),
    selectNext: (step) => tabItems[(currentIndex + step + count) % count].click(),
  };
};

// 點按也在放開時判斷，不用 click：剛滑動完的點按，手機的瀏覽器可能不會送出 click
const initPointer = (scene, { selectFolder, selectNext }) => {
  let start = null; // 按下的位置與檔案夾

  scene.addEventListener("dragstart", (event) => event.preventDefault());
  scene.addEventListener("pointerdown", (event) => {
    start =
      event.isPrimary && event.button === 0
        ? { x: event.clientX, folder: event.target.closest(".plugin-folder:not(.is-selected)") }
        : null;
  });

  // 可能在場景外放開，所以聽整個視窗
  addEventListener("pointerup", (event) => {
    if (!start) {
      return;
    }
    const { x, folder } = start;
    start = null;
    const distance = event.clientX - x;
    if (Math.abs(distance) >= SWIPE_THRESHOLD) {
      selectNext(distance < 0 ? 1 : -1);
    } else if (folder) {
      selectFolder(folder);
    }
  });
  // 觸控變成上下捲動時，瀏覽器會取消
  addEventListener("pointercancel", () => {
    start = null;
  });
};

// 名稱放不下時縮小：量出字寬是字級的幾倍，實際的字級由樣式以欄寬去除，視窗改變時不必重算。
// 沒顯示的作品量不到，所以放一份看不見的來量。量好之前，樣式以字數估算
const initTitles = async (section) => {
  await document.fonts.ready;
  section.querySelectorAll("h3").forEach((title) => {
    const ruler = title.cloneNode(true);
    ruler.className = "plugin-title-ruler";
    section.append(ruler);
    const fontSize = parseFloat(getComputedStyle(ruler).fontSize);
    const widths = [...ruler.children].map((line) => line.getBoundingClientRect().width / fontSize);
    ruler.remove();
    title.style.setProperty("--plugin-title-line-width", Math.max(...widths).toFixed(3));
    title.style.setProperty(
      "--plugin-title-width",
      widths.reduce((sum, width) => sum + width, 0).toFixed(3),
    );
  });
};

// 詳細資訊：展開的是整段（紙往右推），所以換到另一份時維持展開
const initDetails = (section) => {
  const scene = section.querySelector(".plugin-scene");
  const toggles = [...section.querySelectorAll(".plugin-actions button")];
  const getDetails = () => section.querySelector(".is-active .plugin-details");
  const isExpanded = () => section.classList.contains("is-expanded");
  let viewportWidth = innerWidth;

  // 直式的場景填滿剩下的高度。先量出收起時的高度並固定，展開時才不會縮放。
  // 每一份疊在同一格，收起時的高度都相同，所以換到另一份時不必重量
  const fixSceneHeight = () => {
    section.classList.remove("is-expanded");
    scene.style.removeProperty("--plugin-scene-height");
    const { height } = scene.getBoundingClientRect();
    scene.style.setProperty("--plugin-scene-height", `${height}px`);
  };

  // 放不下、需要捲動時，鍵盤才要能停在內文上
  const updateScrollFocus = () => {
    const details = getDetails();
    if (details.scrollHeight > details.clientHeight + 1) {
      details.tabIndex = 0;
    } else {
      details.removeAttribute("tabindex");
    }
  };

  const setExpanded = (shouldExpand) => {
    if (shouldExpand && !isExpanded()) {
      fixSceneHeight();
    } else if (!shouldExpand) {
      scene.style.removeProperty("--plugin-scene-height");
    }
    section.classList.toggle("is-expanded", shouldExpand);
    toggles.forEach((toggle) => toggle.setAttribute("aria-expanded", String(shouldExpand)));
    if (shouldExpand) {
      updateScrollFocus();
    }
  };

  section.classList.add("is-collapsible");
  toggles.forEach((toggle) => toggle.addEventListener("click", () => setExpanded(!isExpanded())));

  section.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isExpanded()) {
      return;
    }
    // 焦點在內文裡時，內文收起後焦點會消失，所以還給按鈕
    if (getDetails().contains(document.activeElement)) {
      section.querySelector(".is-active .plugin-actions button").focus();
    }
    setExpanded(false);
  });

  section.addEventListener("tabchange", () => {
    if (isExpanded()) {
      setExpanded(Boolean(getDetails()));
    }
  });

  // 只看寬度：手機的網址列收放也會觸發，那時不必重量
  addEventListener("resize", () => {
    if (isExpanded() && innerWidth !== viewportWidth) {
      fixSceneHeight();
      section.classList.add("is-expanded"); // 量高度時暫時收起，其餘的狀態沒有變
      updateScrollFocus();
    }
    viewportWidth = innerWidth;
  });
};

export const initPlugins = () => {
  const section = document.querySelector(".plugins");
  initTitles(section);
  initDetails(section);
  const tabItems = [...section.querySelectorAll(".tabs-item")];
  // 只有一份時沒有名冊，也不必翻
  if (tabItems.length) {
    initPointer(section.querySelector(".plugin-scene"), initFolders(section, tabItems));
  }
};
