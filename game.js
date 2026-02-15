(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const statusEl = document.getElementById("status");
  const actionButton = document.getElementById("action-button");
  const pauseButton = document.getElementById("pause-button");
  const soundToggleButton = document.getElementById("sound-toggle");
  const screenEl = document.getElementById("screen");
  const eatFlashEl = document.getElementById("eat-flash");
  const dpadButtons = Array.from(document.querySelectorAll(".dpad-btn"));

  const GRID_SIZE = 20;
  const CELL_SIZE = canvas.width / GRID_SIZE;
  const BASE_TICK_MS = 135;
  const MIN_TICK_MS = 85;

  const DIRECTIONS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
  };

  const DIRECTION_BY_NAME = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const STATE = {
    READY: "Ready",
    RUNNING: "Running",
    PAUSED: "Paused",
    GAME_OVER: "Game Over",
  };

  let snake = [];
  let direction = { x: 1, y: 0 };
  let queuedDirections = [];
  let food = { x: 0, y: 0 };
  let score = 0;
  let state = STATE.READY;
  let tickTimer = null;

  let soundEnabled = true;
  let audioCtx = null;

  let swipeStartX = null;
  let swipeStartY = null;
  let swipeHandled = false;
  const SWIPE_THRESHOLD = 20;

  function safeReadSoundSetting() {
    try {
      const stored = window.localStorage.getItem("pixel-snake-sound");
      if (stored === null) return true;
      return stored === "on";
    } catch {
      return true;
    }
  }

  function safeWriteSoundSetting() {
    try {
      window.localStorage.setItem("pixel-snake-sound", soundEnabled ? "on" : "off");
    } catch {
      // Ignore storage errors.
    }
  }

  function updateSoundToggleUi() {
    soundToggleButton.textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
    soundToggleButton.setAttribute("aria-pressed", String(soundEnabled));
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    updateSoundToggleUi();
    safeWriteSoundSetting();
  }

  function ensureAudioContext() {
    if (!soundEnabled) return null;

    if (!audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return null;
      audioCtx = new AudioContextCtor();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    return audioCtx;
  }

  function playTone({
    frequency,
    endFrequency = null,
    type = "square",
    duration = 0.08,
    volume = 0.04,
  }) {
    if (!soundEnabled) return;

    const context = ensureAudioContext();
    if (!context) return;

    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    if (endFrequency) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(context.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playTurnSound() {
    playTone({ frequency: 380, endFrequency: 320, type: "square", duration: 0.03, volume: 0.016 });
  }

  function playEatSound() {
    playTone({ frequency: 660, endFrequency: 940, type: "triangle", duration: 0.09, volume: 0.045 });
  }

  function playGameOverSound() {
    playTone({ frequency: 180, endFrequency: 70, type: "sawtooth", duration: 0.25, volume: 0.06 });
  }

  function triggerEatFx() {
    screenEl.classList.remove("shake");
    eatFlashEl.classList.remove("active");

    // Force reflow so rapid consecutive eats can replay the effect.
    void screenEl.offsetWidth;

    screenEl.classList.add("shake");
    eatFlashEl.classList.add("active");
  }

  function isOpposite(a, b) {
    return a.x === -b.x && a.y === -b.y;
  }

  function randomCell() {
    return {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  }

  function spawnFood() {
    const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
    let cell = randomCell();

    while (occupied.has(`${cell.x},${cell.y}`)) {
      cell = randomCell();
    }

    food = cell;
  }

  function currentTickMs() {
    return Math.max(MIN_TICK_MS, BASE_TICK_MS - score * 2);
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    statusEl.textContent = state;
  }

  function setState(nextState) {
    state = nextState;
    updateHud();

    if (state === STATE.READY) {
      actionButton.textContent = "Start Game";
      pauseButton.textContent = "Pause";
    } else if (state === STATE.RUNNING) {
      actionButton.textContent = "Restart";
      pauseButton.textContent = "Pause";
    } else if (state === STATE.PAUSED) {
      actionButton.textContent = "Resume";
      pauseButton.textContent = "Resume";
    } else if (state === STATE.GAME_OVER) {
      actionButton.textContent = "Restart";
      pauseButton.textContent = "Pause";
    }
  }

  function resetGame() {
    const mid = Math.floor(GRID_SIZE / 2);

    snake = [
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
      { x: mid - 3, y: mid },
    ];

    direction = { x: 1, y: 0 };
    queuedDirections = [];
    score = 0;
    spawnFood();
    updateHud();
    draw();
  }

  function stopLoop() {
    if (tickTimer !== null) {
      clearTimeout(tickTimer);
      tickTimer = null;
    }
  }

  function scheduleNextTick() {
    stopLoop();
    if (state !== STATE.RUNNING) return;

    tickTimer = setTimeout(() => {
      tick();
      scheduleNextTick();
    }, currentTickMs());
  }

  function gameOver() {
    stopLoop();
    playGameOverSound();
    setState(STATE.GAME_OVER);
    draw();
  }

  function tick() {
    if (state !== STATE.RUNNING) return;

    if (queuedDirections.length > 0) {
      direction = queuedDirections.shift();
    }

    const head = snake[0];
    const next = {
      x: head.x + direction.x,
      y: head.y + direction.y,
    };

    const hitsWall =
      next.x < 0 ||
      next.x >= GRID_SIZE ||
      next.y < 0 ||
      next.y >= GRID_SIZE;

    if (hitsWall) {
      gameOver();
      return;
    }

    const hitsSelf = snake.some((segment) => segment.x === next.x && segment.y === next.y);

    if (hitsSelf) {
      gameOver();
      return;
    }

    snake.unshift(next);

    if (next.x === food.x && next.y === food.y) {
      score += 1;
      spawnFood();
      playEatSound();
      triggerEatFx();
      updateHud();
    } else {
      snake.pop();
    }

    draw();
  }

  function drawCell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
  }

  function drawGrid() {
    ctx.fillStyle = "#0b1022";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= GRID_SIZE; i += 1) {
      const pos = i * CELL_SIZE + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(canvas.width, pos);
      ctx.stroke();
    }
  }

  function drawOverlayText(lines, color) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(0, canvas.height / 2 - 44, canvas.width, 88);

    ctx.fillStyle = color;
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";

    lines.forEach((line, index) => {
      ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 8 + index * 24);
    });
  }

  function draw() {
    ctx.imageSmoothingEnabled = false;
    drawGrid();

    snake.forEach((segment, index) => {
      drawCell(segment.x, segment.y, index === 0 ? "#4ade80" : "#22c55e");
    });

    drawCell(food.x, food.y, "#f43f5e");

    if (state === STATE.READY) {
      drawOverlayText(["READY", "Press Start"], "#e5e7eb");
    } else if (state === STATE.PAUSED) {
      drawOverlayText(["PAUSED", "Press Resume"], "#facc15");
    } else if (state === STATE.GAME_OVER) {
      drawOverlayText(["GAME OVER", "Press Restart"], "#f87171");
    }
  }

  function startGame() {
    resetGame();
    setState(STATE.RUNNING);
    scheduleNextTick();
  }

  function togglePause() {
    if (state === STATE.RUNNING) {
      stopLoop();
      setState(STATE.PAUSED);
      draw();
      return;
    }

    if (state === STATE.PAUSED) {
      setState(STATE.RUNNING);
      scheduleNextTick();
      draw();
    }
  }

  function queueDirectionInput(nextDirection) {
    ensureAudioContext();

    if (state === STATE.READY || state === STATE.GAME_OVER) {
      startGame();
    } else if (state === STATE.PAUSED) {
      return;
    }

    if (state !== STATE.RUNNING) return;

    const lastDirection =
      queuedDirections.length > 0 ? queuedDirections[queuedDirections.length - 1] : direction;

    if (isOpposite(nextDirection, lastDirection)) return;
    if (nextDirection.x === lastDirection.x && nextDirection.y === lastDirection.y) return;

    queuedDirections.push(nextDirection);
    playTurnSound();

    if (queuedDirections.length > 2) {
      queuedDirections.shift();
    }
  }

  function handleSwipeMove(clientX, clientY) {
    if (swipeHandled || swipeStartX === null || swipeStartY === null) return;

    const dx = clientX - swipeStartX;
    const dy = clientY - swipeStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;

    swipeHandled = true;

    if (absX > absY) {
      queueDirectionInput(dx > 0 ? DIRECTION_BY_NAME.right : DIRECTION_BY_NAME.left);
      return;
    }

    queueDirectionInput(dy > 0 ? DIRECTION_BY_NAME.down : DIRECTION_BY_NAME.up);
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (key === " " || key === "p") {
      event.preventDefault();
      togglePause();
      return;
    }

    if (key === "m") {
      event.preventDefault();
      toggleSound();
      return;
    }

    const nextDirection = DIRECTIONS[key];
    if (!nextDirection) return;

    event.preventDefault();
    queueDirectionInput(nextDirection);
  });

  actionButton.addEventListener("click", () => {
    ensureAudioContext();

    if (state === STATE.PAUSED) {
      togglePause();
      return;
    }

    startGame();
  });

  pauseButton.addEventListener("click", () => {
    ensureAudioContext();

    if (state === STATE.RUNNING || state === STATE.PAUSED) {
      togglePause();
      return;
    }

    startGame();
  });

  dpadButtons.forEach((button) => {
    const directionName = button.dataset.direction;
    const nextDirection = DIRECTION_BY_NAME[directionName];
    if (!nextDirection) return;

    const handlePress = (event) => {
      event.preventDefault();
      queueDirectionInput(nextDirection);
    };

    button.addEventListener("mousedown", handlePress);
    button.addEventListener("touchstart", handlePress, { passive: false });
  });

  screenEl.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length === 0) return;
      const touch = event.touches[0];
      swipeStartX = touch.clientX;
      swipeStartY = touch.clientY;
      swipeHandled = false;
      event.preventDefault();
    },
    { passive: false }
  );

  screenEl.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length === 0) return;
      const touch = event.touches[0];
      handleSwipeMove(touch.clientX, touch.clientY);
      event.preventDefault();
    },
    { passive: false }
  );

  screenEl.addEventListener(
    "touchend",
    (event) => {
      if (!swipeHandled && event.changedTouches.length > 0) {
        const touch = event.changedTouches[0];
        handleSwipeMove(touch.clientX, touch.clientY);
      }
      swipeStartX = null;
      swipeStartY = null;
      swipeHandled = false;
      event.preventDefault();
    },
    { passive: false }
  );


  window.addEventListener(
    "touchmove",
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest("#screen") || target.closest(".dpad")) {
        event.preventDefault();
      }
    },
    { passive: false }
  );

  soundToggleButton.addEventListener("click", () => {
    toggleSound();
    ensureAudioContext();
  });

  soundEnabled = safeReadSoundSetting();
  updateSoundToggleUi();

  resetGame();
  setState(STATE.READY);
})();
