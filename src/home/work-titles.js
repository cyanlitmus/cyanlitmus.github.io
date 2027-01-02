// 量作品名的字寬。遊戲與插件共用：這裡量出字寬是字級的幾倍（em），字級由各段的樣式以欄寬去除，視窗改變時不必重量

// 每一行的字寬，沒有分行的標題只有一個數值。沒顯示的作品量不到，所以放一份看不見的來量（home.css）
const measureLineWidths = (title) => {
  const ruler = title.cloneNode(true);
  ruler.className = "work-title-ruler";
  title.closest("[data-tabs]").append(ruler);
  const fontSize = parseFloat(getComputedStyle(ruler).fontSize);
  const lines = ruler.children.length ? [...ruler.children] : [ruler];
  const widths = lines.map((line) => line.getBoundingClientRect().width / fontSize);
  ruler.remove();
  return widths;
};

// 字型載好才量得準。setWidths 收到標題與每一行的字寬，寫進各段自己的變數。量好之前由樣式決定字級
export const initWorkTitles = async (section, setWidths) => {
  await document.fonts.ready;
  section.querySelectorAll("h3").forEach((title) => setWidths(title, measureLineWidths(title)));
};
