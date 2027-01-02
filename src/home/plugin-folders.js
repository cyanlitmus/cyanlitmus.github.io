// 檔案夾的先後：選中第幾份時，每一份站在哪裡。建置（config/eleventy.config.js）與瀏覽器（plugins.js）共用，
// 所以這裡不能用瀏覽器的功能

const BLANK_COUNT = 5; // 後方補幾份空檔案夾，項目少的時候場景才不會太空
const STANDING_COUNT = 6; // 立著的最多幾份，更後面的收起來
const TAB_OFFSETS = [3, 31, 56]; // 突片的位置，佔檔案夾寬的百分比。輪流使用，前後的名稱才不會互相擋住

// 倒下幾份。項目少時只倒一份，後方才有東西立著
const getFallenCount = (count) => {
  if (count < 2) {
    return 0;
  }
  return count < 4 ? 1 : 2;
};

// 負數是倒在前面的（-1 是前一份），0 是選中的，正數是立在後面的第幾份。
// 名冊頭尾相接，空檔案夾（index 從 count 開始）接在最後
export const getFolderOrder = (index, selectedIndex, count) => {
  const fallenCount = getFallenCount(count);
  if (index >= count) {
    return index - fallenCount;
  }
  const order = (index - selectedIndex + count) % count;
  return order >= count - fallenCount && order > 0 ? order - count : order;
};

const STATE_RULES = {
  "is-selected": (order) => order === 0,
  "is-fallen": (order) => order < 0,
  "is-previous": (order) => order === -1,
  "is-standing": (order) => order > 0,
  "is-next": (order) => order === 1,
  "is-even": (order) => order > 0 && order % 2 === 0,
  "is-stored": (order) => order > STANDING_COUNT,
};
export const FOLDER_STATES = Object.keys(STATE_RULES);
export const hasFolderState = (state, order) => STATE_RULES[state](order);

// 第一份選中時的樣子，沒有 JavaScript 時就停在這裡。檔號是虛構的
export const createPluginFolders = (plugins) =>
  [...plugins, ...Array(BLANK_COUNT).fill(null)].map((plugin, index) => {
    const order = getFolderOrder(index, 0, plugins.length);
    return {
      plugin,
      order,
      states: FOLDER_STATES.filter((state) => hasFolderState(state, order)).join(" "),
      name: plugin ? plugin.title : `CL-${String(417 + index * 7).padStart(4, "0")}`,
      tabOffset: TAB_OFFSETS[index % TAB_OFFSETS.length],
    };
  });
