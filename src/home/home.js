// 首頁：各段的進場動畫。作品切換在 works.js，稱號在 about.js，聯絡區在 contact.js
// 要在 works.js、about.js 之後載入：等第一部作品選好，才知道要播哪些動畫
// calm（訪客是否要求減少動態）由 site.js 提供

// ===== 遊戲、小說、關於、聯絡的進場 =====
// 第一次捲到畫面中間才播，離開就暫停，捲回來接著播。在這一段點按或把焦點移進來，立刻完成。
// 樣式（is-entering 進場中、is-waiting 暫停）由這裡加上，程式沒有執行時內容照常顯示
if (!calm.matches) {
  const sections = [...document.querySelectorAll(".game, .novel, .about, .contact")].map(
    enterOnScroll,
  );

  // 點頁內連結時，等捲到定位才開演：路過的段落不會先播掉，抵達的段落從頭播。
  // 位置連續兩次沒變就算到了（不是每個瀏覽器都有 scrollend）
  let timer = 0;
  const hold = (on) => sections.forEach((section) => section.hold(on));

  const land = () => {
    clearTimeout(timer);
    hold(false);
  };

  document.addEventListener("click", (e) => {
    if (!e.target.closest('a[href^="#"]:not([role="tab"])')) {
      return;
    }
    hold(true);
    let y = scrollY;
    const check = () => {
      if (scrollY === y) {
        land();
        return;
      }

      y = scrollY;
      timer = setTimeout(check, 120);
    };

    clearTimeout(timer);
    timer = setTimeout(check, 300);
  });

  addEventListener("scrollend", land);
}

function enterOnScroll(box) {
  const cover = box.querySelector(".is-active .work-image img");
  const level = box.querySelector(".about-title b"); // 只有「關於」有
  const levelText = level && level.textContent;
  let ready = false;
  let inView = false;
  let held = false; // 封面載好、在畫面中間、還在往頁內連結的目標捲動
  let playing = false;
  let started = false;
  let finished = false;
  // 這一段已經播了多久，跟著段落一起暫停
  const clock = new Animation(new KeyframeEffect(null, null, Infinity));

  // 段落裡位置較低的部分，等自己的中線進到畫面才播。手機的段落比畫面高，只看整段的話，這些會在畫面外就播完
  const parts = [
    ...box.querySelectorAll(
      ".about-description, .about-titles, .about-equipment, .about-skills, .about-drops, .contact-email, .contact-actions, .contact-description, .signal",
    ),
  ];

  const update = () => {
    if (finished) {
      return;
    }
    playing = ready && inView && !held;
    box.classList.toggle("is-waiting", !playing);
    if (!playing) {
      clock.pause();
      return;
    }

    clock.play();
    if (!started) {
      started = true;
      const motions = box.getAnimations({ subtree: true }).map((a) => a.finished);
      if (level) {
        motions.push(countUp(level, clock, () => finished));
      }
      // 手機中途轉向會取消一部分動畫，其餘播完後一樣要收尾
      Promise.allSettled(motions).then(finish);
    }

    startParts();
  };

  // 剛捲到的部分開播：還沒輪到它，就跟上整段的時間；已經過了，就從它的第一個動作播起。同時捲到的維持先後順序。
  // 位置自己量：IntersectionObserver 會扣掉裁切的範圍，進場前被遮罩藏住的部分對它來說永遠看不到
  const startParts = () => {
    if (!playing) {
      return;
    }

    const due = parts.filter((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      const center = (top + bottom) / 2;
      return part.classList.contains("is-waiting") && center > 0 && center < innerHeight;
    });

    const motions = due.flatMap((part) => part.getAnimations({ subtree: true }));
    const turn = Math.min(...motions.map((a) => a.effect.getTiming().delay));
    motions.forEach((a) => {
      a.currentTime = Math.min(clock.currentTime, turn);
    });

    due.forEach((part) => part.classList.remove("is-waiting"));
  };

  const finish = () => {
    finished = true;
    if (level) {
      level.textContent = levelText;
      level.style.minWidth = "";
    }

    box.classList.remove("is-entering", "is-waiting");
    parts.forEach((part) => part.classList.remove("is-waiting"));
    clock.cancel();
    middle.disconnect();
    near.disconnect();
    removeEventListener("scroll", startParts);
    removeEventListener("resize", startParts);
    box.removeEventListener("click", finish, true);
    box.removeEventListener("focusin", onFocus);
  };

  // 點頁內連結時，焦點會移到段落本身，不算訪客在操作
  const onFocus = (e) => {
    if (e.target !== box) {
      finish();
    }
  };

  const middle = new IntersectionObserver(
    (entries) => {
      inView = entries.at(-1).isIntersecting;
      update();
    },
    { rootMargin: "-25% 0px" },
  );

  // 封面是延遲載入，而且一開始被裁切藏住，瀏覽器可能不會去抓。快捲到時主動載入，載好（或等滿 0.8 秒）才開演
  const near = new IntersectionObserver(
    async (entries) => {
      if (!entries.at(-1).isIntersecting) {
        return;
      }
      near.disconnect();
      if (cover) {
        cover.loading = "eager";
        await Promise.race([
          cover.decode().catch(() => {}),
          new Promise((r) => setTimeout(r, 800)),
        ]);
      }

      ready = true;
      update();
    },
    { rootMargin: "100% 0px" },
  );

  box.classList.add("is-entering", "is-waiting");
  parts.forEach((part) => part.classList.add("is-waiting"));
  middle.observe(box);
  near.observe(box);
  addEventListener("scroll", startParts, { passive: true });
  addEventListener("resize", startParts);
  // 捕獲階段：要比名冊格子自己的點擊先執行，切換動畫才不會和進場疊在一起
  box.addEventListener("click", finish, true);
  box.addEventListener("focusin", onFocus);
  return {
    hold: (on) => {
      held = on;
      update();
    },
  };
}

// 關於的等級從 1 數到 Lv. 後面的數字。慢、快、慢：開頭和最後幾級看得清楚，中間連跳
function countUp(el, clock, isCancelled) {
  const DELAY = 200;
  const DURATION = 1100; // 字先長出來，再開始數

  const text = el.textContent;
  const max = parseInt(text.replace(/\D/g, ""), 10);
  el.style.minWidth = `${el.getBoundingClientRect().width}px`; // 寬度先固定，旁邊的字才不會跟著動
  return new Promise((resolve) => {
    const step = () => {
      if (isCancelled()) {
        return;
      }
      const p = Math.max(0, Math.min((clock.currentTime - DELAY) / DURATION, 1));
      const eased = p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3;
      // 捨去小數：p 到 1 才升到最後一級
      el.textContent = text.replace(/\d+/, Math.floor(1 + (max - 1) * eased));
      if (p < 1) {
        requestAnimationFrame(step);
        return;
      }

      el.style.minWidth = "";
      resolve();
    };

    requestAnimationFrame(step);
  });
}
