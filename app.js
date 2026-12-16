const $ = (id) => document.getElementById(id);

const palettes = [
  { name: "green", accent: "#9bcdb4", hover: "#7fb99d", soft: "#edf8f1", tint: "#dff1e6", deep: "#477f61", glow: "#e7f6ed" },
  { name: "blue", accent: "#a7c5e8", hover: "#88addb", soft: "#eef5fc", tint: "#e0ecf9", deep: "#527cae", glow: "#eaf3fc" },
  { name: "pink", accent: "#e8b4c5", hover: "#d895ad", soft: "#fff1f5", tint: "#f8e1e9", deep: "#a95e7a", glow: "#fff0f4" },
  { name: "purple", accent: "#b9a5df", hover: "#a38acb", soft: "#f4effb", tint: "#e9e0f6", deep: "#8068a9", glow: "#f1eafb" }
];
const palette = palettes[Math.floor(Math.random() * palettes.length)];
document.documentElement.style.setProperty("--accent", palette.accent);
document.documentElement.style.setProperty("--accent-hover", palette.hover);
document.documentElement.style.setProperty("--accent-soft", palette.soft);
document.documentElement.style.setProperty("--accent-tint", palette.tint);
document.documentElement.style.setProperty("--accent-deep", palette.deep);
document.documentElement.style.setProperty("--accent-glow", palette.glow);

let questions = [];
let current = null;
let selected = null;
let answered = false;
let points = Number(localStorage.getItem("morph-points") || 0);
let streak = Number(localStorage.getItem("morph-streak") || 0);
let questionNumber = 0;
let deck = [];
let sessionCorrect = 0;
let sessionAnswered = 0;
let sessionPoints = 0;
let sessionSaved = false;
const HISTORY_KEY = "morph-sessions";
let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");

$("points").textContent = points;
$("streak").textContent = streak + " correct in a row 🔥";
renderDashboard();

fetch("questions.json")
  .then((response) => {
    if (!response.ok) throw new Error("Could not load questions.json");
    return response.json();
  })
  .then((data) => {
    // Convert the easy-to-edit question names into the format used by the quiz.
    questions = (data["Questions"] || []).map((item, index) => ({
      id: "question-" + (index + 1),
      category: item["Question type"] || "PRACTICE",
      prompt: item["What should the student answer?"] || "",
      answer: item["Correct answer"] || "",
      explanation: item["Explanation shown after answering"] || ""
    }));
    $("total").textContent = questions.length + " questions in the deck";
    if (!questions.length) throw new Error("The question deck is empty.");
    $("start-practice").disabled = false;
    $("start-practice").innerHTML = "<span>Start practicing</span><span>→</span>";
    $("load-status").textContent = "Your question deck is ready.";
    renderDashboard();
  })
  .catch((error) => {
    $("total").textContent = "Question deck unavailable";
    $("start-practice").disabled = true;
    $("start-practice").innerHTML = "<span>Questions unavailable</span><span>!</span>";
    $("load-status").textContent = location.protocol === "file:"
      ? "Open this site through a web server (not by double-clicking index.html) so the questions can load."
      : "Could not load questions.json. Check that it is published in the same folder as index.html, then refresh.";
    console.error(error);
  });

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function startDeck() {
  if (!questions.length) {
    $("load-status").textContent = "The question deck has not loaded yet. Refresh the page and try again.";
    return;
  }
  deck = shuffle(questions);
  questionNumber = 0;
  sessionCorrect = 0;
  sessionAnswered = 0;
  sessionPoints = 0;
  sessionSaved = false;
  $("dashboard").hidden = true;
  $("practice").hidden = false;
  $("streak").textContent = streak + " correct in a row 🔥";
  showQuestion();
}

function showDashboard() {
  $("practice").hidden = true;
  $("dashboard").hidden = false;
  renderDashboard();
}

function renderDashboard() {
  $("points").textContent = points;
  $("dash-points").textContent = points;
  $("session-count").textContent = history.length;
  $("history-total").textContent = history.length + (history.length === 1 ? " session" : " sessions");
  $("best-score").textContent = history.length ? Math.max(...history.map((s) => s.score)) + " pts" : "—";

  const list = $("history-list");
  if (!history.length) {
    list.innerHTML = '<div class="empty-history"><span class="empty-icon">✧</span><strong>No sessions yet</strong><p>Your completed practice sessions will show up here.</p></div>';
    return;
  }
  list.innerHTML = "";
  history.slice(0, 8).forEach((session) => {
    const item = document.createElement("article");
    item.className = "history-item";
    const date = new Date(session.date);
    const dateText = date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const accuracy = session.answered ? Math.round(session.correct / session.answered * 100) : 0;
    item.innerHTML = `<div class="history-symbol">✓</div><div class="history-info"><strong>${dateText}</strong><small>${session.correct}/${session.answered} correct · ${accuracy}% accuracy</small></div><div class="history-score">+${session.score}<small>points</small></div>`;
    list.appendChild(item);
  });
}

function saveSession() {
  if (sessionSaved || sessionAnswered === 0) return;
  history.unshift({
    date: new Date().toISOString(),
    correct: sessionCorrect,
    answered: sessionAnswered,
    score: sessionPoints
  });
  history = history.slice(0, 30);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  sessionSaved = true;
}

function showQuestion() {
  if (questionNumber >= deck.length) {
    saveSession();
    $("category").textContent = "SESSION COMPLETE";
    $("prompt").textContent = "You finished the deck!";
    $("answers").innerHTML = '<div class="session-result"><strong>+' + sessionPoints + ' points</strong><span>' + sessionCorrect + ' out of ' + sessionAnswered + ' correct</span></div>';
    $("feedback").hidden = true;
    $("next").disabled = false;
    $("next").textContent = "Back to dashboard";
    $("next").onclick = showDashboard;
    $("progress").style.width = "100%";
    return;
  }
  current = deck[questionNumber];
  selected = null;
  answered = false;
  $("category").textContent = current.category;
  $("prompt").textContent = current.prompt;
  $("question-count").textContent = "QUESTION " + (questionNumber + 1) + " / " + deck.length;
  $("progress").style.width = (questionNumber / deck.length * 100) + "%";
  $("feedback").hidden = true;
  $("next").disabled = true;
  $("next").textContent = "Check answer";
  $("next").onclick = checkAnswer;

  const otherAnswers = [...new Set(questions
    .filter((q) => q.id !== current.id && q.answer.toLowerCase() !== current.answer.toLowerCase())
    .map((q) => q.answer))];
  const wrongAnswers = shuffle(otherAnswers).slice(0, 3);
  const options = shuffle([current.answer, ...wrongAnswers]);

  $("answers").innerHTML = "";
  options.forEach((option) => {
    const button = document.createElement("button");
    button.className = "answer";
    button.textContent = option;
    button.addEventListener("click", () => chooseAnswer(button, option));
    $("answers").appendChild(button);
  });
}

function chooseAnswer(button, option) {
  if (answered) return;
  selected = option;
  document.querySelectorAll(".answer").forEach((b) => b.classList.remove("selected"));
  button.classList.add("selected");
  $("next").disabled = false;
}

function checkAnswer() {
  if (answered || selected === null) return;
  answered = true;
  sessionAnswered++;
  const correct = selected.toLowerCase() === current.answer.toLowerCase();
  document.querySelectorAll(".answer").forEach((button) => {
    button.disabled = true;
    if (button.textContent.toLowerCase() === current.answer.toLowerCase()) button.classList.add("correct");
    else if (button.textContent === selected) button.classList.add("wrong");
  });
  if (correct) {
    points += 10;
    sessionPoints += 10;
    sessionCorrect++;
    streak += 1;
    $("feedback").innerHTML = "<strong>That's right! +10 points 🎉</strong>" + escapeHtml(current.explanation);
  } else {
    streak = 0;
    $("feedback").innerHTML = "<strong>Not quite — the answer is “" + escapeHtml(current.answer) + "”.</strong>" + escapeHtml(current.explanation);
  }
  localStorage.setItem("morph-points", points);
  localStorage.setItem("morph-streak", streak);
  $("points").textContent = points;
  $("streak").textContent = streak + " correct in a row 🔥";
  $("feedback").hidden = false;
  $("next").textContent = "Next question";
  $("next").disabled = false;
  $("next").onclick = () => { questionNumber++; showQuestion(); };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

$("start-practice").addEventListener("click", startDeck);
$("back-dashboard").addEventListener("click", showDashboard);
$("home-link").addEventListener("click", (event) => {
  event.preventDefault();
  showDashboard();
});