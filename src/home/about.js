// 首頁的關於：稱號。樣式在 about.css，鴿子在 pigeon.js

// ===== 關於：稱號，選一個看說明 =====
{
  const chips = [...document.querySelectorAll(".badge")];

  const choose = (picked) =>
    chips.forEach((chip) => {
      const on = chip === picked;
      chip.setAttribute("aria-pressed", String(on));
      document.getElementById(chip.getAttribute("aria-controls")).classList.toggle("is-active", on);
    });

  chips.forEach((chip) => chip.addEventListener("click", () => choose(chip)));
}
