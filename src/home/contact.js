// 首頁的聯絡：區段高度、複製信箱。樣式在 contact.css，電波在 signal.js

// ===== 聯絡區的高度：和開發技能色帶、頁尾合起來是一屏 =====
// 字型載入、視窗縮放都會改變色帶和頁尾的高度，所以直接盯著它們。矮視窗只縮色帶的內距，要看 border-box 才會發現
const initSectionHeight = () => {
  const contactSection = document.querySelector(".contact");
  const elementsBelow = [
    document.querySelector(".developer-link"),
    document.querySelector(".footer"),
  ];

  const updateBottomOffset = () => {
    const bottomOffset = elementsBelow.reduce((total, element) => total + element.offsetHeight, 0);
    contactSection.style.setProperty("--contact-bottom-offset", `${bottomOffset}px`);
  };

  updateBottomOffset();
  const resizeObserver = new ResizeObserver(updateBottomOffset);
  elementsBelow.forEach((element) => resizeObserver.observe(element, { box: "border-box" }));
};

// ===== 複製信箱：瀏覽器不允許寫入剪貼簿時，改成選取信箱讓訪客自己複製 =====
const initCopyButton = () => {
  const copyButton = document.querySelector(".contact-copy-button");
  const email = document.querySelector(".contact-email");
  const defaultLabel = copyButton.textContent;
  let resetTimer = 0;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email.textContent);
      copyButton.textContent = "已複製";
    } catch {
      getSelection().selectAllChildren(email);
      copyButton.textContent = "已選取信箱";
    }

    copyButton.classList.add("is-done");
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      copyButton.textContent = defaultLabel;
      copyButton.classList.remove("is-done");
    }, 2000);
  });
};

export const initContact = () => {
  initSectionHeight();
  initCopyButton();
};
