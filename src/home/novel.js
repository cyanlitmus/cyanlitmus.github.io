// 首頁的小說：字行與簡介各自開始，進場與切換作品時順序都重新隨機。切換在 works.js，樣式與時間表在 novel.css

// 時間切成等分再打散，順序隨機、節奏仍然平均。數值是 --animation-delay-ratio（home.css），範圍配合 novel.css 的時間表
const shuffleDelays = (elements, start, end) => {
  const shuffled = [...elements];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  shuffled.forEach((element, i) => {
    const delayRatio = start + ((end - start) * (i + Math.random())) / shuffled.length;
    element.style.setProperty("--animation-delay-ratio", delayRatio.toFixed(3));
  });
};

export const initNovel = () => {
  const section = document.querySelector(".novel");
  const shuffleEntrance = () => {
    const work = section.querySelector(".work.is-active");
    shuffleDelays(
      work.querySelectorAll(".novel-line:not(.novel-line-quote, .novel-line-blurred)"),
      0.15,
      0.8,
    );
    shuffleDelays(work.querySelectorAll(".novel-description span"), 0.4, 0.65);
  };

  shuffleEntrance();
  section.addEventListener("tabchange", shuffleEntrance);
};
