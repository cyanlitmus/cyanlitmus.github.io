// 首頁的聯絡：區段高度、複製信箱。樣式在 contact.css，電波在 signal.js

// ===== 聯絡區的高度：和開發技能色帶、頁尾合起來是一屏 =====
// 字型載入、視窗縮放都會改變色帶和頁尾的高度，所以直接盯著它們。矮視窗只縮色帶的內距，要看 border-box 才會發現
{
  const contact = document.querySelector(".contact");
  const below = [document.querySelector(".developer-link"), document.querySelector(".footer")];

  const measure = () => {
    const tail = below.reduce((sum, el) => sum + el.offsetHeight, 0);
    contact.style.setProperty("--contact-bottom-offset", `${tail}px`);
  };

  measure();
  const watch = new ResizeObserver(measure);
  below.forEach((el) => watch.observe(el, { box: "border-box" }));
}

// ===== 複製信箱：瀏覽器不允許寫入剪貼簿時，改成選取信箱讓訪客自己複製 =====
{
  const copy = document.querySelector(".contact-copy-button");
  const mail = document.querySelector(".contact-email");
  const label = copy.textContent;
  let timer = 0;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(mail.textContent);
      copy.textContent = "已複製";
    } catch {
      getSelection().selectAllChildren(mail);
      copy.textContent = "已選取信箱";
    }

    copy.classList.add("is-done");
    clearTimeout(timer);
    timer = setTimeout(() => {
      copy.textContent = label;
      copy.classList.remove("is-done");
    }, 2000);
  });
}
