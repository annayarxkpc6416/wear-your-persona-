const pages = {
  home: document.querySelector("#home-page"),
  quiz: document.querySelector("#quiz-page"),
  loading: document.querySelector("#loading-page"),
  result: document.querySelector("#result-page")
};

const startBtn = document.querySelector("#start-btn");
const questionCount = document.querySelector("#question-count");
const questionTitle = document.querySelector("#question-title");
const optionsContainer = document.querySelector("#options");
const progressBar = document.querySelector("#progress-bar");
const homeIntro = document.querySelector("#home-page .intro");
const homeIntroText = homeIntro.textContent;

const typingTimeouts = new WeakMap();
const typingFullTexts = new WeakMap();

function finishTyping(element) {
  const animation = typingTimeouts.get(element);
  if (animation) {
    clearTimeout(animation.timeoutId);
    typingTimeouts.delete(element);
    animation.resolve();
  }
  if (typingFullTexts.has(element)) element.textContent = typingFullTexts.get(element);
  element.classList.remove('is-typing');
}

function typeText(element, text, speed = 30) {
  typingFullTexts.set(element, text);
  const previousAnimation = typingTimeouts.get(element);
  if (previousAnimation) {
    clearTimeout(previousAnimation.timeoutId);
    previousAnimation.resolve();
    typingTimeouts.delete(element);
  }

  element.classList.remove("is-typing");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = text;
    return Promise.resolve();
  }

  const characters = Array.from(text);
  element.textContent = "";
  element.classList.add("is-typing");

  return new Promise((resolve) => {
    let index = 0;
    const typeNextCharacter = () => {
      index += 1;
      element.textContent = characters.slice(0, index).join("");

      if (index >= characters.length) {
        element.classList.remove("is-typing");
        typingTimeouts.delete(element);
        resolve();
        return;
      }

      const timeoutId = setTimeout(typeNextCharacter, speed);
      typingTimeouts.set(element, { timeoutId, resolve });
    };

    typingTimeouts.set(element, { timeoutId: null, resolve });
    typeNextCharacter();
  });
}

const questions = [
  {
    question: "清晨，你醒來後推開一間只為你亮起的衣櫥。燈光慢慢落在衣架、鞋盒與飾品上，像今天的你還沒有被世界定義。第一眼吸引你的，是哪一組畫面？",
    text: "清晨，你醒來後推開一間只為你亮起的衣櫥。燈光慢慢落在衣架、鞋盒與飾品上，像今天的你還沒有被世界定義。第一眼吸引你的，是哪一組畫面？",
    options: [
      {
        text: "冷白襯衫、銀灰寬褲、霧藍長外套與一只俐落斜背包，畫面乾淨，線條安靜地對齊。",
        image: "images/webp/q01-a.webp",
        scores: { A: 2, E: 1 }
      },
      {
        text: "奶油色長裙、酒紅絲絨外套與珍珠耳飾，柔和又復古，像舊電影裡的一幕。",
        image: "images/webp/q01-b.webp",
        scores: { B: 2, C: 1 }
      },
      {
        text: "粉藍短版外套、白色短裙與黑色蝴蝶結，精緻甜美，但輪廓很清楚。",
        image: "images/webp/q01-c.webp",
        scores: { C: 2, B: 1 }
      },
      {
        text: "黑色長外套、深藍高領與暗紅皮靴，色彩沉穩，帶著安靜的距離感。",
        image: "images/webp/q01-d.webp",
        scores: { D: 2, A: 1 }
      }
    ]
  },
  {
    question: "你站在鏡前整理頭髮，今天沒有特別正式的行程，你打算去市中心的百貨逛街。你希望衣服先替你說出哪一種第一印象？",
    text: "你站在鏡前整理頭髮，今天沒有特別正式的行程，你打算去市中心的百貨逛街。你希望衣服先替你說出哪一種第一印象？",
    options: [
      {
        text: "一件剪裁服貼的白襯衫配灰色直筒長褲，乾淨、冷靜、有距離感，像每個細節都被精準安排過。",
        scores: { A: 2, C: 1 }
      },
      {
        text: "一身復古襯衫與長裙走進百貨，連耳飾和鞋子都帶著細緻的年代感，整個人優雅又柔和。",
        scores: { B: 2, F: 1 }
      },
      {
        text: "短版外套、珍珠釦肩背小包與裸色系妝感，讓你看起來自信又張揚，精緻、漂亮，還帶一點小傲氣。",
        scores: { C: 2, B: 1 }
      },
      {
        text: "一件寬鬆針織衫配舒適的牛仔褲，自在、舒服，像沒有刻意準備，卻不失氣質與風格。",
        scores: { F: 2, E: 1 }
      }
    ]
  },
  {
    question: "出門前，你只想選一件「今天的主角單品」。它不一定最華麗，但會決定你整天的氣質。你會伸手拿起哪一件？",
    text: "出門前，你只想選一件「今天的主角單品」。它不一定最華麗，但會決定你整天的氣質。你會伸手拿起哪一件？",
    options: [
      {
        text: "一件剪裁俐落的長版外套，搭上深色內搭後，整體立刻沉靜下來、有了重量，帶一點不容易讀懂的距離感。",
        image: "images/webp/q03-1.webp",
        scores: { D: 2, A: 1 }
      },
      {
        text: "一件帶蕾絲領口的復古襯衫，搭長裙或瑪莉珍鞋時，會讓整套穿搭變得柔和又有故事感。",
        image: "images/webp/q03-2.webp",
        scores: { B: 2, C: 1 }
      },
      {
        text: "一件短版毛呢外套，搭配小包與亮面皮鞋，會讓整個人看起來精緻、亮眼，像是出門前有認真打理過。",
        image: "images/webp/q03-3.webp",
        scores: { C: 2, A: 1 }
      },
      {
        text: "一件寬鬆外套，裡面搭舒適上衣，再配上好走的鞋子；既能自由行動，也不會顯得太用力。",
        image: "images/webp/q03-4.webp",
        scores: { E: 2, F: 1 }
      }
    ]
  },
  {
    question: "你走進城市裡一場小型展覽開幕，來的人穿得各有風格。這不是正式晚宴，也不是普通聚會；每個人都像把自己的審美帶進白牆與燈光裡。你最想讓自己停留在哪一種畫面中？",
    text: "你走進城市裡一場小型展覽開幕，來的人穿得各有風格。這不是正式晚宴，也不是普通聚會；每個人都像把自己的審美帶進白牆與燈光裡。你最想讓自己停留在哪一種畫面中？",
    options: [
      {
        text: "一件白色系大衣或俐落西裝外套，站在白牆旁，讓灰黑線條成為展場裡最安靜的存在。",
        image: "images/webp/q04-1.webp",
        scores: { A: 2, D: 1 }
      },
      {
        text: "復古襯衫、緞面長裙與珍珠耳飾在燈下帶著柔光，像從舊畫報走進現場。",
        image: "images/webp/q04-2.webp",
        scores: { B: 2, C: 1 }
      },
      {
        text: "一件柔軟針織衫配寬鬆長褲，自在，不特別講究造型，但站在人群裡很舒服。",
        image: "images/webp/q04-3.webp",
        scores: { F: 2, E: 1 }
      },
      {
        text: "寬版外套、斜背包與球鞋讓你能自由穿過人群，不被場地綁住。",
        image: "images/webp/q04-4.webp",
        scores: { E: 2, A: 1 }
      }
    ]
  },
  {
    question: "展覽中途，你發現自己最在意的不是別人的眼光，而是衣服貼近身體時的感覺。你最容易被哪一種材質吸引？",
    text: "展覽中途，你發現自己最在意的不是別人的眼光，而是衣服貼近身體時的感覺。你最容易被哪一種材質吸引？",
    options: [
      {
        text: "棉麻或法蘭絨（帶毛絨感、柔軟保暖的厚織布），舒服又實穿，讓身體可以自在活動、放鬆呼吸。",
        image: "images/webp/q05-1.webp",
        scores: { F: 2, E: 1 }
      },
      {
        text: "緞面（帶柔亮光澤的布料）、蕾絲與珍珠細節，觸感柔和，像把浪漫藏在細節裡。",
        image: "images/webp/q05-2.webp",
        scores: { B: 2, C: 1 }
      },
      {
        text: "粗花呢（帶顆粒感、略蓬鬆的厚織布）、金屬釦與亮面皮革，精緻但不柔弱，帶一點小脾氣。",
        image: "images/webp/q05-3.webp",
        scores: { C: 2, D: 1 }
      },
      {
        text: "尼龍（輕、防潑水感的機能布）、丹寧與厚磅棉料，耐穿、能動，像衣服本身就有行動力。",
        image: "images/webp/q05-4.webp",
        scores: { E: 2, F: 1 }
      }
    ]
  },
  {
    question: "離開展覽後，你走進一間安靜的咖啡館。窗外城市還在移動，但你暫時不想被打擾。這時候，你希望衣服替你完成什麼事？",
    text: "離開展覽後，你走進一間安靜的咖啡館。窗外城市還在移動，但你暫時不想被打擾。這時候，你希望衣服替你完成什麼事？",
    options: [
      {
        text: "一件剪裁俐落的西裝外套，替我整理好外在秩序，就算心裡混亂，看起來也不能失控。",
        scores: { A: 2, D: 1 }
      },
      {
        text: "一件帶蕾絲領口的柔軟針織衫，替我保留一點柔軟，不必把所有話都說得太滿。",
        scores: { B: 2, F: 1 }
      },
      {
        text: "深色高領搭一件長版外套，替我拉出一條邊界，讓別人知道我現在不想被靠近。",
        scores: { D: 2, A: 1 }
      },
      {
        text: "換上厚底球鞋和斜背包，替我準備好離開的力氣，能走很遠，不用在意姿態是否完美。",
        scores: { E: 2, F: 1 }
      }
    ]
  },
  {
    question: "朋友臨時替你拍了一張照片。你沒有刻意擺姿勢，只是站在街角、燈光和玻璃反射之間。你希望照片裡的自己最接近哪種狀態？",
    text: "朋友臨時替你拍了一張照片。你沒有刻意擺姿勢，只是站在街角、燈光和玻璃反射之間。你希望照片裡的自己最接近哪種狀態？",
    options: [
      {
        text: "一件黑色系的高領或長版外套，冷靜、有戒備感，像不需要靠表情也能成立的畫面，卻又精緻得讓人多看一眼。",
        image: "images/webp/q07-1.webp",
        scores: { D: 2, C: 1 }
      },
      {
        text: "穿著帶珍珠釦的復古襯衫，溫柔、復古，像一張被保存很久的舊照片。",
        image: "images/webp/q07-2.webp",
        scores: { B: 2, D: 1 }
      },
      {
        text: "一件剪裁精緻的短版外套配上珍珠胸針，精緻、明亮，像每個細節都剛好漂亮得有意圖。",
        image: "images/webp/q07-3.webp",
        scores: { C: 2, B: 1 }
      },
      {
        text: "寬版外套配上球鞋，率性、自由，像下一秒就會離開鏡頭繼續往前走。",
        image: "images/webp/q07-4.webp",
        scores: { E: 2, F: 1 }
      }
    ]
  },
  {
    question: "如果你的理想衣櫃不像收納櫃，而像一個小型展覽，你最不能接受它變成哪一種樣子？",
    text: "如果你的理想衣櫃不像收納櫃，而像一個小型展覽，你最不能接受它變成哪一種樣子？",
    options: [
      {
        text: "顏色太亂、裝飾太多，所有單品都在搶話。",
        scores: { A: 2, D: 1 }
      },
      {
        text: "太輕飄、太明亮，完全沒有重量或態度，連一件可以撐過壞天氣或壞心情的外套都沒有。",
        scores: { D: 2, E: 1 }
      },
      {
        text: "太普通、太隨便，看不出精緻度，也沒有被打理過的感覺。",
        scores: { C: 2, A: 1 }
      },
      {
        text: "太拘束、太嬌貴，衣服只能被小心展示，沒辦法真的陪你過日子，穿起來也不自在。",
        scores: { F: 2, E: 1 }
      }
    ]
  },
  {
    question: "夜晚回家的路上，心情忽然低下來。你不想解釋自己，也不想被安慰，只想讓衣服替你擋住一部分世界。你會選哪一種方式？",
    text: "夜晚回家的路上，心情忽然低下來。你不想解釋自己，也不想被安慰，只想讓衣服替你擋住一部分世界。你會選哪一種方式？",
    options: [
      {
        text: "一件版型極簡、沒有任何多餘細節的大衣，讓自己重新回到秩序裡，不需要解釋什麼。",
        scores: { A: 2, F: 1 }
      },
      {
        text: "一件深色長外套與耐走的厚底皮靴，像把情緒收進衣料深處，暫時不讓任何人碰到。",
        scores: { D: 2, E: 1 }
      },
      {
        text: "寬鬆外套、深色球鞋與斜背包，出門走一走，讓身體先離開壞情緒。",
        scores: { E: 2, D: 1 }
      },
      {
        text: "柔軟針織、寬鬆襯衫與低飽和色，先讓身體被好好安放。",
        scores: { F: 2, B: 1 }
      }
    ]
  },
  {
    question: "回到房間後，你再次站在鏡前。今天的衣服、城市、展覽、人群和情緒都慢慢安靜下來。你替自己的風格寫下一句宣言，會是哪一句？",
    text: "回到房間後，你再次站在鏡前。今天的衣服、城市、展覽、人群和情緒都慢慢安靜下來。你替自己的風格寫下一句宣言，會是哪一句？",
    options: [
      {
        text: "「越簡單，越能看出品味。」",
        scores: { A: 2, D: 1 }
      },
      {
        text: "「我想把浪漫穿得像日常，也把日常保存成記憶。」",
        scores: { B: 2, F: 1 }
      },
      {
        text: "「可愛不是幼稚，是被精心控制過的吸引力。」",
        scores: { C: 2, D: 1 }
      },
      {
        text: "「舒服不是隨便，是更接近自己。」",
        scores: { F: 2, E: 1 }
      }
    ]
  }
];

let currentQuestionIndex = 0;
let scores = createEmptyScores();
let primaryCounts = createEmptyScores();
let isAnswerLocked = false;
let answers = Array(questions.length).fill(null);
let optionOrders = [];

function createOptionOrders() {
  return questions.map(question => {
    const order = question.options.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  });
}
let quizRun = 0;
let preloadVersion = 0;
let answerTransition = null;
let questionGeneration = 0;
let questionReadyAt = 0;
const previousQuestionBtn = document.querySelector('#previous-question');
const questionAtmosphere = document.querySelector('#question-atmosphere');
const atmosphereSources = {
  5: 'images/atmosphere/q6-cafe-atmosphere.webp',
  8: 'images/atmosphere/q9-night-street-atmosphere.webp'
};
const questionScene = window.createAtmosphereScene?.(questionAtmosphere, atmosphereSources);
const atmospherePreloads = new Map();
let atmosphereVersion = 0;
function revealQuestionAtmosphere() {
  if (!questionScene && !questionAtmosphere.hidden && questionAtmosphere.complete && questionAtmosphere.naturalWidth) {
    questionAtmosphere.classList.add('is-image-entering');
  }
}
questionAtmosphere.addEventListener('load', revealQuestionAtmosphere);
questionAtmosphere.addEventListener('error', () => {
  questionAtmosphere.classList.remove('is-image-entering');
  questionAtmosphere.hidden = true;
  questionAtmosphere.removeAttribute('src');
});

function createEmptyScores() {
  return { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
}

function showPage(pageName) {
  Object.values(pages).forEach((page) => page.classList.remove("active"));
  pages[pageName].classList.add("active");
}

function startQuiz() {
  questionScene?.reset();
  clearTimeout(answerTransition); answerTransition = null;
  quizRun++;
  answers = Array(questions.length).fill(null);
  optionOrders = createOptionOrders();
  currentQuestionIndex = 0;
  scores = createEmptyScores();
  primaryCounts = createEmptyScores();
  isAnswerLocked = false;
  questionReadyAt = 0;
  document.querySelector('.app').classList.remove('showing-results');
  showPage("quiz");
  renderQuestion();
}

function renderQuestion() {
  const question = questions[currentQuestionIndex];
  const questionNumber = currentQuestionIndex + 1;

  isAnswerLocked = false;
  const generation = ++questionGeneration;
  previousQuestionBtn.disabled = currentQuestionIndex === 0;
  previousQuestionBtn.hidden = currentQuestionIndex === 0;
  const atmosphere = atmosphereSources[currentQuestionIndex];
  questionAtmosphere.classList.remove('is-image-entering');
  if (questionScene) {
    questionScene.show(currentQuestionIndex);
  } else if (atmosphere) {
    if (questionAtmosphere.getAttribute('src') !== atmosphere) questionAtmosphere.src = atmosphere;
    questionAtmosphere.hidden = false;
    revealQuestionAtmosphere();
  } else {
    questionAtmosphere.hidden = true;
    questionAtmosphere.removeAttribute('src');
  }
  questionCount.textContent = `Question ${questionNumber} / ${questions.length}`;
  typeText(questionTitle, question.text, 45);
  questionTitle.setAttribute('aria-label', question.text);
  progressBar.style.width = `${(currentQuestionIndex / questions.length) * 100}%`;
  optionsContainer.innerHTML = "";
  optionsContainer.classList.toggle("has-images", question.options.some((option) => option.image));

  (optionOrders[currentQuestionIndex] || question.options.map((_, index) => index)).forEach(optionIndex => {
    const option = question.options[optionIndex];
    const questionIndex = currentQuestionIndex;
    const button = document.createElement("button");
    button.className = "option-btn";
    button.type = "button";
    button.dataset.optionIndex = String(optionIndex);
    const selected = answers[questionIndex] === optionIndex;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));

    if (option.image) {
      const image = document.createElement("img");
      image.className = "option-image";
      image.src = option.image;
      image.alt = '';
      image.loading = "lazy";
      button.appendChild(image);
    }

    const text = document.createElement("span");
    text.className = "option-text";
    text.textContent = option.text;
    button.appendChild(text);

    button.addEventListener("click", () => chooseOption(option.scores, questionIndex, generation));
    optionsContainer.appendChild(button);
  });
  schedulePersonaPreload();
  scheduleAtmospherePreload();
}

async function scheduleAtmospherePreload() {
  const version = ++atmosphereVersion;
  const upcoming = atmosphereSources[currentQuestionIndex + 1];
  if (!upcoming || atmospherePreloads.has(upcoming) || navigator.connection?.saveData) return;
  // Give current question images priority before speculatively fetching the next banner.
  const images = [...optionsContainer.querySelectorAll('img')].slice(0, 2);
  await Promise.all(images.map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
  if (version !== atmosphereVersion) return;
  if (questionScene) {
    atmospherePreloads.set(upcoming, true);
    questionScene.preload(currentQuestionIndex + 1);
    return;
  }
  const image = new Image();
  image.fetchPriority = 'low'; image.decoding = 'async';
  atmospherePreloads.set(upcoming, image);
  image.src = upcoming;
}

function recalculateQuizScores() {
  scores = createEmptyScores(); primaryCounts = createEmptyScores();
  answers.forEach((answer, index) => {
    if (answer === null) return;
    Object.entries(questions[index].options[answer].scores).forEach(([key, value]) => {
      scores[key] += value;
      if (value === 2) primaryCounts[key]++;
    });
  });
}

function previousQuestion() {
  if (isAnswerLocked || Date.now() < questionReadyAt || currentQuestionIndex <= 0 || currentQuestionIndex >= questions.length) return;
  currentQuestionIndex--; preloadVersion++;
  questionReadyAt = Date.now() + 120;
  renderQuestion(); questionTitle.focus({ preventScroll: true }); window.scrollTo(0, 0);
}

async function schedulePersonaPreload() {
  const version = ++preloadVersion;
  if (currentQuestionIndex < 6 || navigator.connection?.saveData) return;
  // Current question images take priority. Do not compete with them.
  const images = [...optionsContainer.querySelectorAll('img')].slice(0, 2);
  await Promise.all(images.map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
  const preload = () => {
    if (version !== preloadVersion || !pages.quiz.classList.contains('active')) return;
    const rank = rankPersonaScores(scores, primaryCounts);
    // Speculate on at most two portraits; remaining items wait for the final answer.
    rank.ranked.slice(0, 2).forEach(key => loadPersonaAsset(window.WYP_RESULTS[key].character));
  };
  if (window.requestIdleCallback) window.requestIdleCallback(preload, { timeout: 1200 });
  else setTimeout(preload, 100);
}

function chooseOption(optionScores, questionIndex, generation = questionGeneration) {
  if (isAnswerLocked || questionIndex !== currentQuestionIndex || generation !== questionGeneration || Date.now() < questionReadyAt) {
    return;
  }

  const optionIndex = questions[questionIndex].options.findIndex(option => option.scores === optionScores);
  if (optionIndex < 0) return;
  isAnswerLocked = true;
  previousQuestionBtn.disabled = true;
  optionsContainer.querySelectorAll("button").forEach((button, index) => {
    button.disabled = true;
    const selected = Number(button.dataset.optionIndex) === optionIndex;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });

  answers[questionIndex] = optionIndex;
  recalculateQuizScores();

  const run = quizRun;
  const advance = () => {
    answerTransition = null;
    if (run !== quizRun || generation !== questionGeneration) return;
    currentQuestionIndex += 1;
    if (currentQuestionIndex >= questions.length) { showLoadingThenResult(); return; }
    questionReadyAt = Date.now() + 120;
    renderQuestion(); questionTitle.focus({ preventScroll: true }); window.scrollTo(0, 0);
  };
  answerTransition = setTimeout(advance, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170);
}

async function showLoadingThenResult() {
  const run = quizRun;
  preloadVersion++;
  progressBar.style.width = "100%";
  showPage("loading");

  // Scores are already final. Images load progressively in the result page;
  // an unavailable image must never hold the completed quiz behind a spinner.
  if (run !== quizRun) return;
  showResult();
}

function showResult() {
  if (currentQuestionIndex !== questions.length || answers.some(answer => answer === null)) return;
  renderPersonaResults(scores, primaryCounts);
  showPage("result");
  pages.result.querySelector('h2').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function restartQuiz() {
  questionScene?.reset();
  clearTimeout(answerTransition); answerTransition = null;
  questionGeneration++; questionReadyAt = 0;
  atmosphereVersion++;
  questionAtmosphere.hidden = true;
  questionAtmosphere.removeAttribute('src');
  quizRun++; preloadVersion++;
  answers = Array(questions.length).fill(null);
  if (window.personaMenuCleanup) window.personaMenuCleanup();
  currentQuestionIndex = 0;
  scores = createEmptyScores();
  primaryCounts = createEmptyScores();
  document.querySelector('.app').classList.remove('showing-results');
  document.querySelector('#result-page').replaceChildren();
  isAnswerLocked = false;
  progressBar.style.width = "0";
  showPage("home");
  window.scrollTo(0, 0);
  typeText(homeIntro, homeIntroText, 45);
}

startBtn.addEventListener("click", startQuiz);
previousQuestionBtn.addEventListener('click', previousQuestion);
function finishQuestionPresentation() {
  finishTyping(questionTitle);
  questionScene?.finish();
}
questionTitle.addEventListener('click', finishQuestionPresentation);
questionTitle.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); finishQuestionPresentation(); }
});
const atmosphereSceneElement = document.querySelector('#question-atmosphere-scene');
atmosphereSceneElement?.addEventListener('click', finishQuestionPresentation);
atmosphereSceneElement?.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); finishQuestionPresentation(); }
});
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
motionPreference.addEventListener?.('change', event => {
  if (event.matches) { finishTyping(questionTitle); finishTyping(homeIntro); }
});


typeText(homeIntro, homeIntroText, 45);
