// 首頁的遊戲與小說：作品名縮放、名冊切換。樣式在 works.css

// ===== 遊戲名稱：預設字級剛好讓 eraTCL 撐滿欄寬，其他名稱依實際長度縮放；中文太長時排成兩行 =====
const gameTitles = [...document.querySelectorAll(".game h3")];

const fitTitles = () =>
  gameTitles.forEach((h) => {
    // 沒顯示的作品量不到寬度，等切換到它時再量
    if (!h.offsetParent) {
      return;
    }
    h.style.removeProperty("--game-title-max-font-size");
    h.classList.remove("is-two-line");
    const range = document.createRange();
    range.selectNodeContents(h);
    const fit = h.clientWidth / range.getBoundingClientRect().width;
    if (fit > 0.995) {
      return;
    }
    const size = parseFloat(getComputedStyle(h).fontSize) * fit; // 一行剛好放得下的字級
    const two = h.lang !== "en" && fit < 0.5;
    h.classList.toggle("is-two-line", two);
    h.style.setProperty("--game-title-max-font-size", `${(two ? size * 1.8 : size).toFixed(1)}px`);
  });

document.fonts.ready.then(fitTitles);
addEventListener("resize", fitTitles);

// ===== 作品名冊（遊戲、小說共用；舞台一次放一部，預設第一部） =====
// 沒有 JS 時，名冊是跳到各作品的目錄，作品依序列出
document.querySelectorAll("[data-tabs]").forEach((box) => {
  box.classList.add("is-live");
  const list = box.querySelector(".tabs");
  // 只有一部
  if (!list) {
    box.querySelector(".work").classList.add("is-active");
    return;
  }

  // 目錄連結的 href 要對得上作品 id。對不上的那格略過（主控台提示），不讓單一錯字連帶讓整支程式停擺
  const workOf = (cell) => document.getElementById(cell.getAttribute("href").slice(1));

  const cells = [...list.querySelectorAll(".tabs-item")].filter((cell) => {
    if (workOf(cell)) {
      return true;
    }
    console.warn("作品名冊：找不到作品", cell.getAttribute("href"));
    return false;
  });

  const works = cells.map(workOf);
  list.setAttribute("role", "tablist");
  cells.forEach((c, i) => {
    c.setAttribute("role", "tab");
    c.setAttribute("aria-controls", works[i].id);
    works[i].setAttribute("role", "tabpanel");
    works[i].setAttribute("aria-label", c.getAttribute("aria-label"));
  });

  // 封面預載：沒顯示的作品原本不會載入，第一次切換時圖還沒到，動畫會播在空白上。
  // 在頁面載入完、瀏覽器閒下來時才抓並先解碼，避免和捲動搶資源。訪客開了「省數據」就不預載
  const covers = works.map((w) => w.querySelector(".work-image img"));

  const load = (img) => {
    img.loading = "eager";
    return img.decode().catch(() => {});
  };

  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
  if (!(navigator.connection && navigator.connection.saveData)) {
    addEventListener("load", () => idle(() => covers.forEach(load), { timeout: 4000 }));
  }

  let ticket = 0;
  const select = async (i, { focus, instant } = {}) => {
    cells.forEach((c, k) => {
      c.setAttribute("aria-selected", String(k === i));
      c.tabIndex = k === i ? 0 : -1;
    });

    if (focus) {
      cells[i].focus();
    }
    const mine = ++ticket;
    // 圖最多等 0.7 秒
    if (!instant) {
      await Promise.race([load(covers[i]), new Promise((r) => setTimeout(r, 700))]);
    }
    // 等待中又切到別部：以最後一次為準
    if (mine !== ticket) {
      return;
    }
    works.forEach((w, k) => {
      w.classList.toggle("is-active", k === i);
    });

    fitTitles();
    if (instant) {
      return;
    }
    box.classList.remove("is-swapping");
    void box.offsetWidth; // 先讓瀏覽器套用移除，同一個動畫才會從頭播
    box.classList.add("is-swapping");
  };

  cells.forEach((c, i) =>
    c.addEventListener("click", (e) => {
      e.preventDefault();
      select(i);
    }),
  );

  list.addEventListener("keydown", (e) => {
    // Alt＋← 是瀏覽器的上一頁，不要攔下來
    if (e.altKey || e.ctrlKey || e.metaKey) {
      return;
    }

    const i = cells.indexOf(document.activeElement);
    const n = cells.length;

    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || to === undefined) {
      return;
    }
    e.preventDefault();
    select(to, { focus: true });
  });

  select(0, { instant: true });
});
