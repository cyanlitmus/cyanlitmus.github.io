// 首頁的關於：稱號。樣式在 about.css，鴿子在 pigeon.js

// ===== 關於：稱號，選一個看說明 =====
export const initBadges = () => {
  const badges = [...document.querySelectorAll(".badge")];

  const selectBadge = (selectedBadge) =>
    badges.forEach((badge) => {
      const isSelected = badge === selectedBadge;
      badge.setAttribute("aria-pressed", String(isSelected));
      document
        .getElementById(badge.getAttribute("aria-controls"))
        .classList.toggle("is-active", isSelected);
    });

  badges.forEach((badge) => badge.addEventListener("click", () => selectBadge(badge)));
};
