// Legacy：測試將全部重寫，不再新增或維護。
// 資料檢查的測試：現有資料要通過，寫錯的要擋下。不開瀏覽器
import assert from "node:assert/strict";
import { test } from "node:test";
import profile from "../../src/_data/profile.js";
import skills from "../../src/_data/skills.js";
import works from "../../src/_data/works.js";
import { checkCovers, checkData } from "../../tools/check-data.mjs";

const data = { works, profile, skills };

// 複製一份現有資料，改壞之後回傳找到的問題
const breakData = (change) => {
  const copy = structuredClone(data);
  change(copy);
  return checkData(copy).join("\n");
};
const addNovel = (list, change) => {
  const novel = structuredClone(list.find(({ adult }) => !adult));
  change(novel);
  list.push(novel);
};

test("現有資料與封面沒有問題", async () => {
  assert.deepEqual(checkData(data), []);
  assert.deepEqual(await checkCovers(works), []);
});

test("adult 拼錯", () => {
  const problems = breakData(({ works: { novels } }) => {
    const novel = novels.find(({ adult }) => adult);
    delete novel.adult;
    novel.aduIt = true;
  });
  assert.match(problems, /aduIt 不是已知的欄位/);
});

test("成人作品沒有排在最後", () => {
  const problems = breakData(({ works: { novels } }) =>
    addNovel(novels, (novel) => {
      novel.id = "new";
    }),
  );
  assert.match(problems, /要排在最後/);
});

test("成人作品寫了 face", () => {
  const problems = breakData(({ works: { novels } }) => {
    novels.at(-1).cover.face = { zoom: "100%", x: "50%", y: "50%" };
  });
  assert.match(problems, /不要寫 face/);
});

test("缺少替代文字", () => {
  const problems = breakData(({ works: { novels } }) => {
    delete novels[0].cover.alt;
  });
  assert.match(problems, /cover 缺少 alt/);
});

test("兩部作品同一個 id", () => {
  const problems = breakData(({ works: { novels } }) => {
    novels[1].id = novels[0].id;
  });
  assert.match(problems, /id 都是/);
});

test("連結不是 https", () => {
  const problems = breakData(({ works: { games } }) => {
    games[0].links = [{ label: "GitGud", url: "http://example.com" }];
  });
  assert.match(problems, /links\[0\]\.url/);
});

test("技能的程度超出範圍", () => {
  const problems = breakData(({ skills: { gamedev } }) => {
    gamedev[0].skills[0].rating = 4;
  });
  assert.match(problems, /rating 應該是0～3/);
});

test("封面檔名對不上", async () => {
  const copy = structuredClone(works);
  copy.novels[0].id = "missing";
  const problems = (await checkCovers(copy)).join("\n");
  assert.match(problems, /missing-340\.webp 不存在/);
  assert.match(problems, new RegExp(`${works.novels[0].id}-340\\.webp 沒有作品使用`));
});
