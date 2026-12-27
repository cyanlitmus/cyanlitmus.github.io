// 設計規範的自動檢查。先執行 npm run build，再執行 npm test
// 每一項對應 /design/ 的條文編號。視窗大小取自實際使用的手機、平板與筆電
import { createServer } from "node:http";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import puppeteer from "puppeteer-core";

const SITE = "_site";
const PAGES = ["/", "/developer/", "/404.html"];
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
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          window.layoutShift += entry.value;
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
    return found;
  });

  const shoot = () => page.screenshot({ fullPage: true, encoding: "base64" });
  const visible = await shoot();
  await page.addStyleTag({
    content: "*, ::before, ::after { -webkit-text-fill-color: transparent !important }",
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
      return list.map(({ box, color, size, weight, text }) => {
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
        return { text, size, ratio: ratios[0]?.[0] ?? 21, ground: ratios[0]?.[1], isLarge };
      });
    },
    [visible, hidden],
    texts,
  );
  return results.filter(({ ratio, isLarge }) => ratio < (isLarge ? 3 : 4.5));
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
    add("ENG-1", `版面位移 ${window.layoutShift.toFixed(2)}，超過 0.1`);
  }

  // 裝飾用的資訊塊等比縮放，不在字級的範圍內
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    if (!walker.currentNode.data.trim() || !isShown(element) || element.closest(".hero-card")) {
      continue;
    }
    if (parseFloat(getComputedStyle(element).fontSize) < 11.99) {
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
      element.inert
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
const checkFocus = async (page, where) => {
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
  await checkFocus(page, where);
  await page.evaluate(() => {
    document.activeElement.blur();
    scrollTo(0, 0);
  });
  (await checkContrast(page)).forEach(({ text, size, ratio, ground }) =>
    report(
      "COL-1",
      where,
      `「${text}」${size.toFixed(1)}px 對比 ${ratio.toFixed(2)}（底色 ${ground}）`,
    ),
  );
  await page.browserContext().close();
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

// ===== 圖片不含 EXIF =====
const checkExif = async () => {
  for (const name of await readdir(join(SITE, "assets"), { recursive: true })) {
    if (/\.(webp|jpe?g|png)$/.test(name)) {
      const body = await readFile(join(SITE, "assets", name));
      if (body.includes("EXIF") || body.includes("Exif\0") || body.includes("eXIf")) {
        report("CON-4", name, "含有 EXIF");
      }
    }
  }
};

// 一次開四頁：再多會互相拖慢，焦點與載入的量測就不準
const jobs = PAGES.flatMap((path) => VIEWPORTS.map((viewport) => () => run(path, viewport)));
jobs.push(checkWithoutScript, checkListSizes, checkExif);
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
