// ?? UI References
const screens = {
  welcome: document.getElementById("welcomeScreen"),
  menu: document.getElementById("menuScreen"),
  settings: document.getElementById("settingsScreen"),
  game: document.getElementById("gameScreen")
};

const boardEl = document.getElementById("gameBoard");
const statusText = document.getElementById("statusText");
const scoreText = document.getElementById("scoreboardText");

const clickSound = document.getElementById("clickSound");
const winSound = document.getElementById("winSound");
const drawSound = document.getElementById("drawSound");

const player1SymbolInput = document.getElementById("player1Symbol");
const player2SymbolInput = document.getElementById("player2Symbol");
const player1AvatarInput = document.getElementById("player1Avatar");
const player2AvatarInput = document.getElementById("player2Avatar");

let bgMusic = new Audio("sounds/bg_music.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.3;

// ?? Game State
let board = Array(9).fill("");
let currentPlayer = "?";
let player1Symbol = "?";
let player2Symbol = "?";
let player1Avatar = null;
let player2Avatar = null;
let gameMode = "pvp";
let isGameActive = false;
let isSoundOn = true;
let isMusicOn = true;
let player1Score = 0;
let player2Score = 0;

// ?? Show Welcome then Menu
window.addEventListener("load", () => {
  showScreen("welcome");

  setTimeout(() => {
    showScreen("menu");

    // Enable music on first click (for autoplay restrictions)
    document.body.addEventListener(
      "click",
      () => {
        if (isMusicOn) bgMusic.play().catch(() => {});
      },
      { once: true }
    );
  }, 3000);
});

function showScreen(name) {
  for (let key in screens) {
    screens[key].classList.add("hidden");
  }
  screens[name].classList.remove("hidden");
}

function goToSettings() {
  showScreen("settings");
}

function goToGame() {
  showScreen("game");
  startGame();
}

function backToMenu() {
  showScreen("menu");
}

function toggleSound() {
  isSoundOn = !isSoundOn;
  alert("Sound " + (isSoundOn ? "On ??" : "Off ??"));
}

function toggleMusic() {
  isMusicOn = !isMusicOn;
  if (isMusicOn) bgMusic.play();
  else bgMusic.pause();
  alert("Music " + (isMusicOn ? "On ??" : "Off ??"));
}

function toggleTheme() {
  const body = document.body;
  body.classList.toggle("dark");
  body.classList.toggle("light");
}

// ?? Game Start
function startGame() {
  board = Array(9).fill("");
  boardEl.innerHTML = "";
  isGameActive = true;

  gameMode = document.getElementById("gameMode").value;
  player1Symbol = player1SymbolInput.value || "?";
  player2Symbol = player2SymbolInput.value || "?";

  if (player1AvatarInput.files[0]) {
    player1Avatar = URL.createObjectURL(player1AvatarInput.files[0]);
  }
  if (player2AvatarInput.files[0]) {
    player2Avatar = URL.createObjectURL(player2AvatarInput.files[0]);
  }

  currentPlayer = player1Symbol;

  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("div");
    cell.classList.add("cell");
    cell.dataset.index = i;
    cell.addEventListener("click", handleCellClick);
    boardEl.appendChild(cell);
  }

  updateStatus();

  if (gameMode.includes("cpu") && currentPlayer === player2Symbol) {
    setTimeout(() => robotMove(), 500);
  }
}

function updateStatus() {
  statusText.textContent = `${currentPlayer}'s Turn`;
  scoreText.textContent = `Score — Player 1: ${player1Score} | Player 2 / Robot: ${player2Score}`;
}

// ??? Handle Click
function handleCellClick(e) {
  const index = e.target.dataset.index;
  if (!isGameActive || board[index] !== "") return;

  makeMove(index, currentPlayer);
  if (checkWinner()) return;
  switchPlayer();

  if (gameMode.includes("cpu") && currentPlayer === player2Symbol) {
    setTimeout(() => robotMove(), 500);
  }
}

function makeMove(index, player) {
  board[index] = player;
  const cell = document.querySelector(`[data-index="${index}"]`);
  cell.innerHTML = getSymbolDisplay(player);
  if (isSoundOn) clickSound.play();
}

function getSymbolDisplay(symbol) {
  if (symbol === player1Symbol && player1Avatar)
    return `<img src="${player1Avatar}" class="avatar" />`;
  if (symbol === player2Symbol && player2Avatar)
    return `<img src="${player2Avatar}" class="avatar" />`;
  return symbol;
}

function switchPlayer() {
  currentPlayer =
    currentPlayer === player1Symbol ? player2Symbol : player1Symbol;
  updateStatus();
}

// ? Win & Draw Check
function checkWinner() {
  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  for (let pattern of wins) {
    const [a, b, c] = pattern;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      isGameActive = false;
      if (isSoundOn) winSound.play();
      highlightWin(pattern);
      statusText.textContent = `${board[a]} Wins!`;

      if (board[a] === player1Symbol) player1Score++;
      else player2Score++;

      updateStatus();
      return true;
    }
  }

  if (!board.includes("")) {
    isGameActive = false;
    if (isSoundOn) drawSound.play();
    statusText.textContent = "It's a Draw!";
    return true;
  }

  return false;
}

function highlightWin(pattern) {
  pattern.forEach((i) => {
    const cell = document.querySelector(`[data-index="${i}"]`);
    cell.style.color = "#39ff14";
    cell.style.textShadow = "0 0 20px #39ff14, 0 0 40px #39ff14";
  });
}

function resetGame() {
  startGame();
}

// ?? Smart Robot (Minimax AI)
function robotMove() {
  const level = gameMode.split("-")[1];
  let move;

  if (level === "easy") move = randomMove();
  else if (level === "medium") move = smartMove(1);
  else if (level === "hard") move = smartMove(2);
  else if (level === "expert") move = smartMove(4);
  else move = minimax(board, player2Symbol).index;

  if (move !== undefined) {
    makeMove(move, player2Symbol);
    if (!checkWinner()) switchPlayer();
  }
}

function randomMove() {
  const empty = board
    .map((v, i) => (v === "" ? i : null))
    .filter((v) => v !== null);
  return empty[Math.floor(Math.random() * empty.length)];
}

function smartMove(depthLimit) {
  const empties = board
    .map((v, i) => (v === "" ? i : null))
    .filter((v) => v !== null);
  const scores = empties.map((i) => {
    const newBoard = [...board];
    newBoard[i] = player2Symbol;
    const score = minimax(newBoard, player2Symbol, 0, depthLimit).score;
    return { index: i, score };
  });

  scores.sort((a, b) => b.score - a.score);
  return scores.length ? scores[0].index : randomMove();
}

function minimax(newBoard, player, depth = 0, limit = 10) {
  const avail = newBoard
    .map((v, i) => (v === "" ? i : null))
    .filter((v) => v !== null);
  const opp = player === player1Symbol ? player2Symbol : player1Symbol;

  if (checkWin(newBoard, player1Symbol)) return { score: -10 + depth };
  if (checkWin(newBoard, player2Symbol)) return { score: 10 - depth };
  if (avail.length === 0 || depth >= limit) return { score: 0 };

  const moves = [];
  for (let i of avail) {
    const move = { index: i };
    newBoard[i] = player;
    move.score = minimax(newBoard, opp, depth + 1, limit).score;
    newBoard[i] = "";
    moves.push(move);
  }

  return player === player2Symbol
    ? moves.reduce((a, b) => (b.score > a.score ? b : a), { score: -Infinity })
    : moves.reduce((a, b) => (b.score < a.score ? b : a), { score: Infinity });
}

function checkWin(state, symbol) {
  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];
  return wins.some((p) => p.every((i) => state[i] === symbol));
}
