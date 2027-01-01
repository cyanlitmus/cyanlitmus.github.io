// Legacy：測試將全部重寫，不再新增或維護。
// 設計規範的自動檢查。先執行 npm run build，再執行 npm run test:legacy
// 每一項對應 docs/DESIGN.md「基本要求」的編號。視窗大小取自實際使用的手機、平板與筆電
import { createServer } from "node:http";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import puppeteer from "puppeteer-core";
import sharp from "sharp";

const SITE = "_site";
const PAGES = ["/", "/developer/", "/design/", "/logo/", "/404.html"];
const VIEWPORTS = [
  [320, 568],
  [390, 664],
  [820, 1180],
  [1024, 690],
  [1536, 730],
  [1920, 1080],
];
const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  try {
    const body = await readFile(join(SITE, path.endsWith("/") ? `${path}index.html` : path));
    const type = TYPES[extname(path)] ?? (path.endsWith("/") ? "text/html" : "image/png");
    response.writeHead(200, { "content-type": type }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const problems = new Map();
const report = (rule, where, message) => {
  const key = `${rule}  ${message}`;
  problems.set(key, [...(problems.get(key) ?? []), where]);
};

const browser = await puppeteer.launch({ channel: "chrome", headless: true });

const openPage = async (path, [width, height], { script = true } = {}) => {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setJavaScriptEnabled(script);
  await page.setViewport({ width, height });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.evaluateOnNewDocument(() => {
    window.layoutShift = 0;
    window.shiftedElements = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          window.layoutShift += entry.value;
          entry.sources.forEach(({ node, previousRect, currentRect }) => {
            const element = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
            window.shiftedElements.push(
              `${entry.value.toFixed(3)} ${element?.getAttribute("class") || element?.tagName}` +
                ` ${[previousRect, currentRect].map(({ x, y, width, height }) => [x, y, width, height].map(Math.round)).join("→")}`,
            );
          });
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(origin + path, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page;
};

// ===== 對比：文字顯示、隱形各截圖一次，兩張不同的地方就是筆畫，取筆畫背後的底色 =====
const checkContrast = async (page) => {
  // 延遲載入的圖片先載入，底色才正確
  await page.evaluate(async () => {
    const images = [...document.images].filter((image) => image.getClientRects().length);
    images.forEach((image) => {
      image.loading = "eager";
    });
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
  });

  // 整頁截圖會拍到停在畫面外的「回到頁首」，蓋住同一位置的文字。先移到頁尾下方的空白處。
  // 截圖會觸發 resize，頁面會重設位置，所以用 !important 固定
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.addStyleTag({
    content: `body { padding-bottom: 80px !important }
      .back-to-top[inert] { transform: translateY(${pageHeight + 8}px) !important; transition: none !important }`,
  });

  const texts = await page.evaluate(() => {
    const found = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const element = walker.currentNode.parentElement;
      const style = getComputedStyle(element);
      if (!walker.currentNode.data.trim() || style.visibility === "hidden") {
        continue;
      }
      // 只給讀屏器的文字，以及停在畫面外的連結
      if (
        element.closest(".visually-hidden, .skip-link, .nav .repository-links, script, noscript")
      ) {
        continue;
      }
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) {
        if (rect.width > 2 && rect.height > 2) {
          found.push({
            text: walker.currentNode.data.trim().slice(0, 12),
            box: [rect.x + scrollX, rect.y + scrollY, rect.width, rect.height],
            color: style.color.match(/[\d.]+/g).map(Number),
            size: parseFloat(style.fontSize),
            weight: Number(style.fontWeight),
          });
        }
      }
    }
    // 連結和按鈕裡的圖示（COL-2）：一起量，標準是 3
    document.querySelectorAll(":is(a, button) svg").forEach((icon) => {
      const rect = icon.getBoundingClientRect();
      const { visibility } = getComputedStyle(icon);
      const { stroke, fill } = getComputedStyle(icon.querySelector("path") ?? icon);
      if (rect.width && visibility !== "hidden" && !icon.closest(".hero-card, .logo")) {
        found.push({
          text: icon.closest("a, button").textContent.trim().slice(0, 12),
          box: [rect.x + scrollX, rect.y + scrollY, rect.width, rect.height],
          color: (stroke === "none" ? fill : stroke).match(/[\d.]+/g).map(Number),
          isIcon: true,
        });
      }
    });
    return found;
  });

  const shoot = () => page.screenshot({ fullPage: true, encoding: "base64" });
  const visible = await shoot();
  await page.addStyleTag({
    content: `*, ::before, ::after { -webkit-text-fill-color: transparent !important }
      :is(a, button) svg { opacity: 0 !important }`,
  });
  const hidden = await shoot();
  const results = await page.evaluate(
    async (sources, list) => {
      const [withText, withoutText] = await Promise.all(
        sources.map(async (source) => {
          const picture = new Image();
          picture.src = `data:image/png;base64,${source}`;
          await picture.decode();
          const canvas = document.createElement("canvas");
          canvas.width = picture.width;
          canvas.height = picture.height;
          const context = canvas.getContext("2d", { willReadFrequently: true });
          context.drawImage(picture, 0, 0);
          return context;
        }),
      );
      const luminance = (color) =>
        color
          .slice(0, 3)
          .map((value) => value / 255)
          .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
          .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
      return list.map(({ box, color, size, weight, text, isIcon }) => {
        const [x, y, width, height] = box.map(Math.round);
        const area = [x, y, Math.max(1, width), Math.max(1, height)];
        const front = withText.getImageData(...area).data;
        const { data } = withoutText.getImageData(...area);
        const counts = new Map();
        let total = 0;
        for (let i = 0; i < data.length; i += 4) {
          const change = [0, 1, 2].reduce(
            (sum, k) => sum + Math.abs(front[i + k] - data[i + k]),
            0,
          );
          if (change > 60) {
            const key = `${data[i]},${data[i + 1]},${data[i + 2]}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
            total += 1;
          }
        }
        // 佔筆畫 5% 以上的底色才算，邊緣的反鋸齒不算
        const ratios = [...counts]
          .filter(([, count]) => count / total >= 0.05)
          .map(([key]) => {
            const [a, b] = [luminance(color), luminance(key.split(",").map(Number))];
            return [(Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), key];
          })
          .sort((a, b) => a[0] - b[0]);
        const isLarge = size >= 24 || (size >= 18.66 && weight >= 700);
        return { text, size, ratio: ratios[0]?.[0] ?? 21, ground: ratios[0]?.[1], isLarge, isIcon };
      });
    },
    [visible, hidden],
    texts,
  );
  return results.filter(({ ratio, isLarge, isIcon }) => ratio < (isLarge || isIcon ? 3 : 4.5));
};

// ===== 其他在頁面裡量測的項目 =====
const measure = () => {
  const found = [];
  const add = (rule, message) => found.push([rule, message]);
  const isShown = (element) =>
    element.getClientRects().length && getComputedStyle(element).visibility !== "hidden";
  const nameOf = (element) =>
    `${element.className || element.parentElement.className || element.tagName}「${(element.getAttribute("aria-label") ?? element.textContent).trim().slice(0, 12)}」`;

  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) {
    add("LAY-1", "需要橫向捲動");
  }
  if (window.layoutShift > 0.1) {
    add(
      "ENG-1",
      `版面位移 ${window.layoutShift.toFixed(2)}，超過 0.1：${window.shiftedElements.sort().reverse().slice(0, 6).join("、")}`,
    );
  }

  // 裝飾用的資訊塊和設計規範的圖例都等比縮放，視同圖片，不在字級的範圍內
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    if (
      !walker.currentNode.data.trim() ||
      !isShown(element) ||
      element.closest(".hero-card, .diagram")
    ) {
      continue;
    }
    // SVG 裡的字會跟著圖縮放
    const scale = element.ownerSVGElement ? element.getScreenCTM().a : 1;
    if (parseFloat(getComputedStyle(element).fontSize) * scale < 11.9) {
      add("TYP-2", `${nameOf(element)} 小於 12px`);
    }
  }

  document.querySelectorAll("main p").forEach((element) => {
    if (!isShown(element)) {
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(element);
    const widest = Math.max(...[...range.getClientRects()].map((rect) => rect.width));
    const perLine = widest / parseFloat(getComputedStyle(element).fontSize);
    if (perLine > 36.5) {
      add("TYP-3", `${nameOf(element)} 每行 ${perLine.toFixed(1)} 字`);
    }
  });

  let level = 0;
  document.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
    const next = Number(heading.tagName[1]);
    if (next > level + 1) {
      add("TYP-6", `${nameOf(heading)} 由 h${level} 跳到 h${next}`);
    }
    level = next;
  });

  document.querySelectorAll("img").forEach((image) => {
    if (!image.hasAttribute("alt")) {
      add("CON-2", `${image.src} 沒有 alt`);
    }
    if (!image.hasAttribute("width") || !image.hasAttribute("height")) {
      add("ENG-3", `${image.src} 沒有寬高`);
    }
  });

  const running = document
    .getAnimations()
    .filter((animation) => animation.playState === "running" && animation.animationName);
  if (running.length) {
    add("MOT-1", `減少動態時仍在播放 ${running[0].animationName}`);
  }

  // 點按範圍：由中心往四個方向找，看點下去命中的是不是它
  document.querySelectorAll("a, button").forEach((element) => {
    if (
      !isShown(element) ||
      element.closest("p") ||
      element.matches(".skip-link") ||
      element.closest("[inert]")
    ) {
      return;
    }
    element.scrollIntoView({ block: "center", behavior: "instant" });
    const rect = element.getBoundingClientRect();
    const [x, y] = [rect.x + rect.width / 2, rect.y + rect.height / 2];
    const reach = (dx, dy) => {
      let distance = 0;
      while (
        distance < 22 &&
        element.contains(
          document.elementFromPoint(x + dx * (distance + 1), y + dy * (distance + 1)),
        )
      ) {
        distance += 1;
      }
      return distance;
    };
    const [width, height] = [reach(-1, 0) + reach(1, 0), reach(0, -1) + reach(0, 1)];
    if (width < 23 || height < 23) {
      add("INT-1", `${nameOf(element)} 點按範圍 ${width}×${height}，小於 24`);
    }
  });
  scrollTo(0, 0);
  return found;
};

// ===== 鍵盤：每個停留點都看得見焦點，而且沒有被蓋住 =====
// 焦點標準（WCAG 2.4.13）：對比 3 以上的變化，面積至少等於元件外圍 2px 的框。回傳倍數
const measureFocusChange = async (page) => {
  const box = await page.evaluate(() => {
    const element = document.activeElement;
    const rect = element.getBoundingClientRect();
    window.focusedElement = element;
    const [x, y] = [Math.max(0, rect.x - 8), Math.max(0, rect.y - 8)];
    const [width, height] = [
      Math.min(innerWidth, rect.right + 8) - x,
      Math.min(innerHeight, rect.bottom + 8) - y,
    ];
    // 比畫面大的元件，只算看得到的邊
    const sides = [rect.y >= 0, rect.bottom <= innerHeight].filter(Boolean).length;
    return {
      clip: { x: x + scrollX, y: y + scrollY, width, height },
      perimeter: sides * Math.min(rect.width, width) + 2 * Math.min(rect.height, height),
    };
  });
  // 不在畫面裡：由 INT-3 回報
  if (box.clip.width < 1 || box.clip.height < 1) {
    return 1;
  }
  const shoot = () =>
    page.screenshot({ clip: box.clip, encoding: "base64", captureBeyondViewport: false });
  const focused = await shoot();
  await page.evaluate(() => window.focusedElement.blur());
  const plain = await shoot();
  await page.evaluate(() => window.focusedElement.focus({ preventScroll: true }));
  const changed = await page.evaluate(
    async (sources) => {
      const [a, b] = await Promise.all(
        sources.map(async (source) => {
          const picture = new Image();
          picture.src = `data:image/png;base64,${source}`;
          await picture.decode();
          const canvas = new OffscreenCanvas(picture.width, picture.height);
          const context = canvas.getContext("2d");
          context.drawImage(picture, 0, 0);
          return context.getImageData(0, 0, picture.width, picture.height).data;
        }),
      );
      const luminance = (data, i) =>
        [0.2126, 0.7152, 0.0722].reduce((sum, weight, k) => {
          const value = data[i + k] / 255;
          return (
            sum + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
          );
        }, 0);
      let count = 0;
      for (let i = 0; i < a.length; i += 4) {
        const [x, y] = [luminance(a, i), luminance(b, i)];
        if ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= 3) {
          count += 1;
        }
      }
      return count;
    },
    [focused, plain],
  );
  return changed / (box.perimeter * 2);
};

const checkFocus = async (page, where, checkRing) => {
  await page.evaluate(() => scrollTo(0, 0));
  let first = null;
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const element = document.activeElement;
      if (element === document.body) {
        return null;
      }
      const read = () => {
        const style = getComputedStyle(element);
        return [style.outlineStyle, style.outlineWidth, style.backgroundColor].join();
      };
      const focused = read();
      const rect = element.getBoundingClientRect();
      const hit = [0.1, 0.5, 0.9].some((fx) =>
        [0.2, 0.5, 0.8].some((fy) =>
          element.contains(
            document.elementFromPoint(rect.x + rect.width * fx, rect.y + rect.height * fy),
          ),
        ),
      );
      element.blur();
      const plain = read();
      element.focus({ preventScroll: true });
      const index = [...document.querySelectorAll("*")].indexOf(element);
      return {
        index,
        name: `${element.className}「${element.textContent.trim().slice(0, 12)}」`,
        isVisible: focused !== plain,
        hit,
      };
    });
    if (!state || state.index === first) {
      break;
    }
    first ??= state.index;
    if (checkRing) {
      const size = await measureFocusChange(page);
      if (size < 1) {
        report("INT-4", where, `${state.name} 焦點變化的面積只有標準的 ${Math.round(size * 100)}%`);
      }
    }
    if (!state.isVisible) {
      report("INT-3", where, `${state.name} 取得焦點時外觀沒有變化`);
    }
    if (!state.hit) {
      report("INT-3", where, `${state.name} 取得焦點時被蓋住`);
    }
  }
};

const run = async (path, viewport) => {
  const where = `${path} ${viewport[0]}px`;
  const page = await openPage(path, viewport);
  (await page.evaluate(measure)).forEach(([rule, message]) => report(rule, where, message));
  await checkFocus(page, where, viewport[0] === 390 || viewport[0] === 1536);
  await page.evaluate(() => {
    document.activeElement.blur();
    scrollTo(0, 0);
  });
  (await checkContrast(page)).forEach(({ text, size, ratio, ground, isIcon }) =>
    report(
      isIcon ? "COL-2" : "COL-1",
      where,
      `「${text}」${isIcon ? "的圖示" : `${size.toFixed(1)}px`} 對比 ${ratio.toFixed(2)}（底色 ${ground}）`,
    ),
  );
  await page.browserContext().close();
};

// ===== 滑鼠移上時的對比：所有連結和按鈕一起進入 hover 再量。文字的標準是 3，可以使用玫瑰粉 =====
const checkHover = async (path, viewport) => {
  const page = await openPage(path, viewport);
  const session = await page.createCDPSession();
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  const { root } = await session.send("DOM.getDocument");
  const { nodeIds } = await session.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: "a, button",
  });
  for (const nodeId of nodeIds) {
    await session.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["hover"] });
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
  (await checkContrast(page))
    .filter(({ ratio }) => ratio < 3)
    .forEach(({ text, ratio, ground, isIcon }) =>
      report(
        isIcon ? "COL-2" : "COL-1",
        `${path} ${viewport[0]}px`,
        `滑鼠移上時，「${text}」${isIcon ? "的圖示" : ""}對比 ${ratio.toFixed(2)}（底色 ${ground}）`,
      ),
    );
  await page.browserContext().close();
};

// ===== 加大行高與字距（WCAG 1.4.12 的數值）後，文字沒有被裁掉，也沒有互相重疊 =====
const checkTextSpacing = async (path, viewport) => {
  const page = await openPage(path, viewport);
  const findBroken = () =>
    page.evaluate(() => {
      const lines = [];
      const broken = [];
      const walker = document.createTreeWalker(
        document.querySelector("main"),
        NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const element = walker.currentNode.parentElement;
        const text = walker.currentNode.data.trim();
        if (
          !text ||
          getComputedStyle(element).visibility === "hidden" ||
          // 首屏的名字視同標誌；inert 是設計規範的展示品，在首頁已經檢查過
          element.closest(
            ".visually-hidden, .hero-card, .hero-title, .hero-compact-title, svg, [aria-hidden], [inert]",
          )
        ) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const rect of range.getClientRects()) {
          // 字框比筆畫高，上下各去掉四分之一
          const box = {
            left: rect.left + 1,
            right: rect.right - 1,
            top: rect.top + rect.height / 4,
            bottom: rect.bottom - rect.height / 4,
          };
          if (box.right <= box.left || box.bottom <= box.top) {
            continue;
          }
          const name = `「${text.slice(0, 12)}」`;
          // 捲得到就不算遮住
          if (box.right > Math.max(innerWidth, document.documentElement.scrollWidth) + 1) {
            const scroller = element.closest(".tables, .stage");
            if (!scroller) {
              broken.push(`${name}超出畫面`);
            }
          }
          for (let parent = element; parent !== document.body; parent = parent.parentElement) {
            const style = getComputedStyle(parent);
            const outer = parent.getBoundingClientRect();
            const isScrollable = style.overflowX === "auto" || style.overflowX === "scroll";
            if (style.overflowX !== "visible" && !isScrollable) {
              const isCut = box.right > outer.right + 2 || box.left < outer.left - 2;
              if (isCut || box.bottom > outer.bottom + 2 || box.top < outer.top - 2) {
                broken.push(`${name}被 ${parent.className} 裁掉`);
              }
            }
            if (isScrollable) {
              break;
            }
          }
          lines
            .filter((line) => line.element !== element)
            .forEach((line) => {
              const width = Math.min(line.box.right, box.right) - Math.max(line.box.left, box.left);
              const height =
                Math.min(line.box.bottom, box.bottom) - Math.max(line.box.top, box.top);
              if (width > 2 && height > 2) {
                broken.push(`${name}和${line.name}重疊`);
              }
            });
          lines.push({ element, box, name });
        }
      }
      return [...new Set(broken)];
    });
  const before = new Set(await findBroken());
  await page.addStyleTag({
    content: `main * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }
      main p { margin-bottom: 2em !important }`,
  });
  // 作品名的字級由程式依寬度計算，重算一次
  await page.evaluate(async () => {
    dispatchEvent(new Event("resize"));
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  (await findBroken())
    .filter((message) => !before.has(message))
    .forEach((message) =>
      report("TYP-4", `${path} ${viewport[0]}px`, `加大行距字距後，${message}`),
    );
  await page.browserContext().close();
};

// ===== 分頁籤與手機選單照 WAI-ARIA APG 的角色與按鍵 =====
const checkPatterns = async () => {
  const page = await openPage("/", [390, 664]);
  const lists = await page.$$("[role=tablist]");
  for (const list of lists) {
    const read = () =>
      list.evaluate((element) => {
        const tabs = [...element.querySelectorAll("[role=tab]")];
        const selected = tabs.filter((tab) => tab.getAttribute("aria-selected") === "true");
        const panels = tabs.map((tab) =>
          document.getElementById(tab.getAttribute("aria-controls")),
        );
        const index = tabs.indexOf(selected[0]);
        return {
          index,
          count: tabs.length,
          isValid:
            selected.length === 1 &&
            tabs.every((tab, i) => tab.tabIndex === (i === index ? 0 : -1)) &&
            panels.every((panel) => panel?.getAttribute("role") === "tabpanel") &&
            panels.every(
              (panel, i) => panel.checkVisibility({ visibilityProperty: true }) === (i === index),
            ),
          isFocused: document.activeElement === selected[0],
          hasName: Boolean(element.getAttribute("aria-label") ?? element.ariaLabelledByElements),
        };
      });
    const start = await read();
    if (!start.hasName) {
      report("INT-5", "/", "分頁籤沒有名稱");
    }
    await list.evaluate((element) => element.querySelector("[aria-selected=true]").focus());
    const last = start.count - 1;
    for (const [key, target] of [
      ["End", last],
      ["ArrowRight", 0],
      ["ArrowLeft", last],
      ["Home", 0],
    ]) {
      await page.keyboard.press(key);
      let state = await read();
      // 切換要等封面載入，最多 0.7 秒
      for (let i = 0; i < 20 && !state.isValid; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        state = await read();
      }
      if (state.index !== target || !state.isFocused || !state.isValid) {
        report("INT-5", "/", `分頁籤按 ${key} 的結果不對 ${JSON.stringify(state)}`);
      }
    }
  }

  const readMenu = () =>
    page.evaluate(() => {
      const button = document.querySelector(".nav-button");
      const menu = document.getElementById(button.getAttribute("aria-controls"));
      return {
        isExpanded: button.getAttribute("aria-expanded") === "true",
        isMenuShown: Boolean(menu) && getComputedStyle(menu).visibility === "visible",
        isFocused: document.activeElement === button,
      };
    });
  await page.focus(".nav-button");
  for (const [key, isOpen] of [
    ["Enter", true],
    ["Escape", false],
    ["Space", true],
    ["Escape", false],
  ]) {
    await page.keyboard.press(key);
    await new Promise((resolve) => setTimeout(resolve, 100));
    const state = await readMenu();
    if (state.isExpanded !== isOpen || state.isMenuShown !== isOpen || !state.isFocused) {
      report("INT-5", "/", `手機選單按 ${key} 的結果不對 ${JSON.stringify(state)}`);
    }
  }
  await page.browserContext().close();
};

// ===== 原始碼：腳本不寫死動畫曲線，全站變數都有人用 =====
const checkSource = async () => {
  const names = (await readdir("src", { recursive: true })).filter((name) =>
    /\.(css|js|njk|html)$/.test(name),
  );
  const files = await Promise.all(
    names.map(async (name) => [name, await readFile(join("src", name), "utf8")]),
  );
  files.forEach(([name, text]) => {
    if (name.endsWith(".js") && text.includes("cubic-bezier(")) {
      report("MOT-4", name, "腳本寫死動畫曲線，改用 runtime.js 的 EASING_*");
    }
  });
  // Stylelint 查不到 @container 的條件，在這裡檢查
  files.forEach(([name, text]) => {
    for (const [, condition] of text.matchAll(/@container main ([^{]+)\{/g)) {
      const isAllowed =
        /^\((?:min-width: (?:600|840|1200|1600)|max-width: (?:599|839|1199|1599))px\)\s*$/;
      if (!isAllowed.test(condition)) {
        report("LAY-6", name, `容器的切換值只用 600、840、1200、1600：${condition.trim()}`);
      }
    }
  });
  const all = files.map(([, text]) => text).join("\n");
  const tokens = await readFile("src/css/tokens.css", "utf8");
  new Set(tokens.match(/--[a-z0-9-]+(?=:)/g)).forEach((name) => {
    if (!new RegExp(`${name}(?![a-z0-9:-])`).test(all)) {
      report("TOK-5", "tokens.css", `${name} 沒有人使用`);
    }
  });
};

// ===== 沒有 JavaScript 時，每部作品都看得到 =====
const checkWithoutScript = async () => {
  const page = await openPage("/", [390, 664], { script: false });
  const works = await page.$$(".work");
  for (const work of works) {
    if (!(await work.boundingBox())) {
      report("INT-6", "/", "沒有 JavaScript 時有作品看不到");
    }
  }
  await page.browserContext().close();
};

// ===== 作品名冊放 1～12 部時都不撐破版面 =====
const checkListSizes = async () => {
  for (const viewport of [VIEWPORTS[0], VIEWPORTS[2], VIEWPORTS[4]]) {
    const page = await openPage("/", viewport);
    const broken = await page.evaluate(() => {
      const section = document.querySelector(".novel");
      const list = section.querySelector(".tabs");
      const item = list.querySelector(".tabs-item");
      return [2, 4, 5, 10, 12].filter((count) => {
        list.replaceChildren(...Array.from({ length: count }, () => item.cloneNode(true)));
        list.classList.remove("is-few", "is-mid", "is-many");
        list.classList.add(count <= 4 ? "is-few" : count <= 10 ? "is-mid" : "is-many");
        section.style.setProperty("--tabs-item-count", count);
        [2, 3, 4, 6].forEach((columns) =>
          section.style.setProperty(
            `--tabs-columns-${columns}-row-count`,
            Math.ceil(count / columns),
          ),
        );
        const outer = list.getBoundingClientRect();
        return [...list.children].some((child) => {
          const rect = child.getBoundingClientRect();
          return rect.right > outer.right + 40 || rect.left < outer.left - 40 || rect.width < 24;
        });
      });
    });
    broken.forEach((count) => report("LAY-7", `/ ${viewport[0]}px`, `名冊 ${count} 部時版面錯誤`));
    await page.browserContext().close();
  }
};

// ===== 圖片不含作者資訊：EXIF、XMP、IPTC =====
const checkMetadata = async () => {
  for (const name of await readdir(join(SITE, "assets"), { recursive: true })) {
    if (/\.(webp|jpe?g|png)$/.test(name)) {
      const metadata = await sharp(join(SITE, "assets", name)).metadata();
      const found = ["exif", "xmp", "iptc"].filter((type) => metadata[type]);
      if (found.length) {
        report("CON-4", name, `含有 ${found.join("、").toUpperCase()}`);
      }
    }
  }
};

// 一次開四頁：再多會互相拖慢，焦點與載入的量測就不準
const jobs = PAGES.flatMap((path) => VIEWPORTS.map((viewport) => () => run(path, viewport)));
for (const path of PAGES) {
  for (const viewport of [VIEWPORTS[1], VIEWPORTS[2], VIEWPORTS[4]]) {
    jobs.push(() => checkTextSpacing(path, viewport));
  }
}
for (const path of PAGES) {
  jobs.push(
    () => checkHover(path, VIEWPORTS[2]),
    () => checkHover(path, VIEWPORTS[4]),
  );
}
jobs.push(checkWithoutScript, checkListSizes, checkPatterns, checkSource, checkMetadata);
const count = jobs.length;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (jobs.length) {
      await jobs.shift()();
    }
  }),
);

await browser.close();
server.close();
[...problems].sort().forEach(([message, places]) => {
  console.log(`✗ ${message}\n    ${[...new Set(places)].join("、")}`);
});
console.log(problems.size ? `\n${problems.size} 項不符合規範` : `全部符合（${count} 組檢查）`);
process.exitCode = problems.size ? 1 : 0;
