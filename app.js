const $ = (id) => document.getElementById(id);
let questions = [];
let current = null;
let selected = null;
let answered = false;
let points = Number(localStorage.getItem("morph-points") || 0);
let streak = Number(localStorage.getItem("morph-streak") || 0);
let questionNumber = 0;
let deck = [];

$("points").textContent = points;
$("streak").textContent = streak + " correct in a row 🔥";

fetch("questions.json")
  .then((response) => {
    if (!response.ok) throw new Error("Could not load questions.json");
    return response.json();
  })
  .then((data) => {
    questions = data.questions || [];
    $("total").textContent = questions.length + " questions in the deck";
    if (!questions.length) throw new Error("Add some questions to questions.json first.");
    startDeck();
  })
  .catch((error) => {
    $("prompt").textContent = "Couldn't load the question deck.";
    $("answers").innerHTML = '<p class="empty">Check that questions.json is in the same folder as index.html.</p>';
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
  deck = shuffle(questions);
  questionNumber = 0;
  showQuestion();
}

function showQuestion() {
  if (questionNumber >= deck.length) {
    $("category").textContent = "NICE WORK";
    $("prompt").textContent = "You finished the deck!";
    $("answers").innerHTML = '<p class="empty">You practiced every question. Shuffle up and go again?</p>';
    $("feedback").hidden = true;
    $("next").disabled = false;
    $("next").textContent = "Play again";
    $("next").onclick = startDeck;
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

  // Every distractor comes from another question's correct answer in questions.json.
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
  const correct = selected.toLowerCase() === current.answer.toLowerCase();
  document.querySelectorAll(".answer").forEach((button) => {
    button.disabled = true;
    if (button.textContent.toLowerCase() === current.answer.toLowerCase()) button.classList.add("correct");
    else if (button.textContent === selected) button.classList.add("wrong");
  });
  if (correct) {
    points += 10;
    streak += 1;
    $("feedback").innerHTML = "<strong>That's right! +10 points 🎉</strong>" + current.explanation;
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