// 切換現行與舊版。沒有 JS 時全部顯示

export const initStatusFilter = () => {
  const buttons = [...document.querySelectorAll(".art-filter button")];
  const items = [...document.querySelectorAll("[data-status]")];
  const chapters = [...document.querySelectorAll("[data-chapter]")];

  const showStatus = (status) => {
    buttons.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.filter === status)),
    );
    items.forEach((item) => {
      item.hidden = item.dataset.status !== status;
    });
    // 沒有項目的章節整段收起
    chapters.forEach((chapter) => {
      chapter.hidden = !chapter.querySelector("[data-status]:not([hidden])");
    });
  };

  // 連結指向的項目可能在另一種狀態裡，先切換過去才捲得到
  const showTarget = () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target?.closest("main")) {
      return;
    }
    const status = target.dataset.status ?? "current";
    if (target.hidden) {
      showStatus(status);
      target.scrollIntoView();
    }
  };

  buttons.forEach((button) =>
    button.addEventListener("click", () => showStatus(button.dataset.filter)),
  );
  addEventListener("hashchange", showTarget);
  showStatus("current");
  showTarget();
};
