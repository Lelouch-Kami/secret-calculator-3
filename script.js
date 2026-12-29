const calcView = document.getElementById('calc-view');
const gameView = document.getElementById('game-view');
const display = document.getElementById('display');
const keypad = document.querySelector('.keypad');
const backToCalcBtn = document.getElementById('back-to-calc');

const SECRET_CODE = '1337'; // Can change the secret code to whatever I want

let currentInput = '0';
let previousInput = null;
let operator = null;
let shouldResetDisplay = false;
let codeHistory = '';

function updateDisplay() {
  display.textContent = currentInput;
}

function recordCodeInput(char) {
  codeHistory += char;
  if (codeHistory.length > 12) {
    codeHistory = codeHistory.slice(-12);
  }
}

function unlockGameMode() {
  codeHistory = '';
  calcView.hidden = true;
  gameView.hidden = false;
  launchSelectedGame();
}

function returnToCalculator() {
  try {
    if (typeof stopCurrentGame === 'function') {
      stopCurrentGame();
    }
  } catch (err) {
    console.error('stopCurrentGame error:', err);
  }
  if (document.fullscreenElement) {
  document.exitFullscreen().catch(() => {});
}
  gameView.hidden = true;
  calcView.hidden = false;
  if (typeof clearCalculator === 'function') {
    clearCalculator();
  }
}

function clearCalculator() {
  currentInput = '0';
  previousInput = null;
  operator = null;
  shouldResetDisplay = false;
  codeHistory = '';
  updateDisplay();
}

function backspace() {
  if (shouldResetDisplay) {
    currentInput = '0';
    shouldResetDisplay = false;
    updateDisplay();
    return;
  }

  if (currentInput.length <= 1 || currentInput === 'Error') {
    currentInput = '0';
  } else {
    currentInput = currentInput.slice(0, -1);
  }
  updateDisplay();
}

function inputDigit(digit) {
  recordCodeInput(digit);

  if (currentInput === 'Error' || shouldResetDisplay) {
    currentInput = digit === '.' ? '0.' : digit;
    shouldResetDisplay = false;
    updateDisplay();
    return;
  }

  if (digit === '.' && currentInput.includes('.')) {
    return;
  }

  if (currentInput === '0' && digit !== '.') {
    currentInput = digit;
  } else {
    currentInput += digit;
  }
  updateDisplay();
}

function calculate(a, op, b) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);

  if (Number.isNaN(numA) || Number.isNaN(numB)) return 'Error';

  switch (op) {
    case '+':
      return String(numA + numB);
    case '-':
      return String(numA - numB);
    case '*':
      return String(numA * numB);
    case '/':
      if (numB === 0) return 'Error';
      return String(numA / numB);
    default:
      return String(numB);
  }
}

function handleOperator(nextOperator) {
  if (currentInput === 'Error') return;

  if (operator !== null && !shouldResetDisplay && previousInput !== null) {
    const result = calculate(previousInput, operator, currentInput);
    currentInput = result;
    previousInput = result === 'Error' ? null : result;
    updateDisplay();
  } else {
    previousInput = currentInput;
  }

  operator = nextOperator;
  shouldResetDisplay = true;
}

function handleEquals() {
  if (codeHistory.endsWith(SECRET_CODE)) {
    unlockGameMode();
    return;
  }

  codeHistory = '';

  if (operator === null || previousInput === null || currentInput === 'Error') {
    return;
  }

  const result = calculate(previousInput, operator, currentInput);
  currentInput = result;
  previousInput = null;
  operator = null;
  shouldResetDisplay = true;
  updateDisplay();
}

keypad.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const { value, action } = button.dataset;

  if (value !== undefined) {
    if (['+', '-', '*', '/'].includes(value)) {
      handleOperator(value);
    } else {
      inputDigit(value);
    }
    return;
  }

  if (action === 'clear') {
    clearCalculator();
  } else if (action === 'backspace') {
    backspace();
  } else if (action === 'equals') {
    handleEquals();
  }
});

backToCalcBtn.addEventListener('click', returnToCalculator);

updateDisplay();

const canvas = document.getElementById("game-canvas");
const gameFrame = document.getElementById("game-frame");
let animationFrameId = null;
let activeGameCleanup = null;

function stopCurrentGame() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (typeof activeGameCleanup === "function") {
    activeGameCleanup();
    activeGameCleanup = null;
  }
  if (gameFrame) {
    gameFrame.src = "";
  }
} 

const gameCards = Array.from(document.querySelectorAll(".game-card"));
let selectedGame = gameCards[0]?.dataset.game || "dodge";

function setActiveGameCard(gameValue) {
  gameCards.forEach((card) => {
    card.classList.toggle("is-active", card.dataset.game === gameValue);
  });
}

function launchSelectedGame(gameValue = selectedGame) {
  selectedGame = gameValue || "dodge";
  setActiveGameCard(selectedGame);

  if (selectedGame.startsWith("http")) {
    stopCurrentGame();
    if (canvas) canvas.hidden = true;
    if (gameFrame) {
      gameFrame.hidden = false;
      gameFrame.src = selectedGame;
    }
  } else {
    if (gameFrame) {
      gameFrame.src = "";
      gameFrame.hidden = true;
    }
    if (canvas) canvas.hidden = false;
    if (selectedGame === "clicker") {
      startReflexTap();
    } else {
      startNeonDodge();
    }
  }
}

gameCards.forEach((card) => {
  card.addEventListener("click", () => {
    launchSelectedGame(card.dataset.game);
  });
});

const ctx = canvas ? canvas.getContext("2d") : null;

function startNeonDodge() {
  if (!canvas || !ctx) return;
  stopCurrentGame();

  let playerX = canvas.width / 2 - 18;
  const playerY = canvas.height - 34;
  const playerW = 36;
  const playerH = 14;
  let keys = { left: false, right: false };
  let obstacles = [];
  let score = 0;
  let spawnTimer = 0;
  let gameOver = false;

  function resetGame() {
    playerX = canvas.width / 2 - 18;
    obstacles = [];
    score = 0;
    spawnTimer = 0;
    gameOver = false;
  }

  function handleKeyDown(e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (gameOver && (e.key === " " || e.key === "Enter")) resetGame();
  }

  function handleKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  }

  function handleCanvasClick() {
    if (gameOver) resetGame();
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  canvas.addEventListener("click", handleCanvasClick);

  activeGameCleanup = () => {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    canvas.removeEventListener("click", handleCanvasClick);
  };

  function loop() {
    ctx.fillStyle = "#0d0f17";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!gameOver) {
      if (keys.left) playerX = Math.max(0, playerX - 5);
      if (keys.right) playerX = Math.min(canvas.width - playerW, playerX + 5);

      spawnTimer++;
      if (spawnTimer % 26 === 0) {
        obstacles.push({
          x: Math.random() * (canvas.width - 24),
          y: -20,
          size: 20,
          speed: 3 + Math.min(score * 0.08, 5),
        });
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.y += obs.speed;

        const hit =
          playerX < obs.x + obs.size &&
          playerX + playerW > obs.x &&
          playerY < obs.y + obs.size &&
          playerY + playerH > obs.y;

        if (hit) {
          gameOver = true;
        } else if (obs.y > canvas.height) {
          obstacles.splice(i, 1);
          score++;
        }
      }
    }

    // Draw player
    ctx.fillStyle = "#5b8cff";
    ctx.fillRect(playerX, playerY, playerW, playerH);

    // Draw falling blocks
    ctx.fillStyle = "#ff4d6d";
    obstacles.forEach((obs) => ctx.fillRect(obs.x, obs.y, obs.size, obs.size));

    // HUD
    ctx.fillStyle = "#f3f5fa";
    ctx.font = "16px sans-serif";
    ctx.fillText(`Score: ${score}`, 12, 24);

    if (gameOver) {
      ctx.fillStyle = "rgba(13, 15, 23, 0.78)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f3f5fa";
      ctx.textAlign = "center";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("Game Over!", canvas.width / 2, canvas.height / 2 - 12);
      ctx.font = "14px sans-serif";
      ctx.fillText(`Final Score: ${score} — Click or Space to Retry`, canvas.width / 2, canvas.height / 2 + 16);
      ctx.textAlign = "left";
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  loop();
}

const gameStage = document.getElementById("game-stage");
const fullscreenBtn = document.getElementById("fullscreen-btn");

if (fullscreenBtn && gameStage) {
  fullscreenBtn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await gameStage.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const isFullscreen = document.fullscreenElement === gameStage;
    fullscreenBtn.textContent = isFullscreen ? "Exit Fullscreen" : "Fullscreen";
    const stageExitBtn = document.getElementById("stage-exit-fullscreen");

if (stageExitBtn) {
  stageExitBtn.addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  });
}

document.addEventListener("fullscreenchange", () => {
  const isFullscreen = document.fullscreenElement === gameStage;
  fullscreenBtn.textContent = isFullscreen ? "Exit Fullscreen" : "Fullscreen";
  if (stageExitBtn) {
    stageExitBtn.hidden = !isFullscreen;
  }
});
  });
}

function startReflexTap() {
  if (!canvas || !ctx) return;
  stopCurrentGame();

  let score = 0;
  let timeLeft = 15;
  let gameOver = false;
  let target = { x: 180, y: 180, r: 24 };

  function moveTarget() {
    target.x = 36 + Math.random() * (canvas.width - 72);
    target.y = 56 + Math.random() * (canvas.height - 92);
  }

  function resetGame() {
    score = 0;
    timeLeft = 15;
    gameOver = false;
    moveTarget();
  }

  const timerId = setInterval(() => {
    if (!gameOver) {
      timeLeft--;
      if (timeLeft <= 0) {
        timeLeft = 0;
        gameOver = true;
      }
    }
  }, 1000);

  function handleCanvasClick(e) {
    if (gameOver) {
      resetGame();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const dist = Math.hypot(clickX - target.x, clickY - target.y);
    if (dist <= target.r) {
      score++;
      moveTarget();
    }
  }

  canvas.addEventListener("click", handleCanvasClick);

  activeGameCleanup = () => {
    clearInterval(timerId);
    canvas.removeEventListener("click", handleCanvasClick);
  };

  function loop() {
    ctx.fillStyle = "#0d0f17";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // HUD
    ctx.fillStyle = "#f3f5fa";
    ctx.font = "16px sans-serif";
    ctx.fillText(`Score: ${score}`, 12, 24);
    ctx.fillText(`Time: ${timeLeft}s`, canvas.width - 84, 24);

    if (!gameOver) {
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
      ctx.fillStyle = "#38d9a9";
      ctx.fill();
    } else {
      ctx.fillStyle = "#f3f5fa";
      ctx.textAlign = "center";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("Time's Up!", canvas.width / 2, canvas.height / 2 - 12);
      ctx.font = "14px sans-serif";
      ctx.fillText(`Hits: ${score} — Click to Play Again`, canvas.width / 2, canvas.height / 2 + 16);
      ctx.textAlign = "left";
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  loop();
}

