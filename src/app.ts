/** Configuration Constants **/
const GAME_CONFIG = {
  BALL_SPEED: 5,
  INITIAL_SPAWN_INTERVAL: 1500,
  MIN_SPAWN_INTERVAL: 600,
  DIFFICULTY_RAMP: 10,
  KEEPER_WIDTH: 50,
  BALL_WIDTH: 40,
  CATCH_ZONE_OFFSET: 90,
  STORAGE_KEY: "football_game_best_score",
  ASSETS: {
    KEEPER: "assets/images/goal-keeper.svg",
    BALL: "assets/images/ball.svg",
  },
};

interface GameObject {
  element: HTMLImageElement;
  lane: number;
  y: number;
}

class FootballGame {
  private score: number = 0;
  private bestScore: number = 0;
  private isRunning: boolean = false;
  private keeperLane: number = 1;
  private balls: GameObject[] = [];
  private gameLoopId: number | null = null;
  private lastSpawnTime: number = 0;
  private spawnInterval: number = GAME_CONFIG.INITIAL_SPAWN_INTERVAL;

  private btnToggle = document.getElementById("btn-toggle-play") as HTMLElement;
  private btnMore = document.getElementById("btn-more") as HTMLElement;
  private menuContainer = document.getElementById(
    "menu-container",
  ) as HTMLElement;

  // Cached DOM Elements
  private readonly scene = document.getElementById("scene") as HTMLElement;
  private readonly scoreLabel = document.getElementById(
    "score-display",
  ) as HTMLElement;
  private readonly bestScoreLabel = document.getElementById(
    "btn-best",
  ) as HTMLElement;
  private readonly gameOverModal = document.getElementById(
    "game-over",
  ) as HTMLElement;

  private keeperElement!: HTMLImageElement;

  private isMuted: boolean = false;
  private bgMusic!: HTMLAudioElement;
  private catchSound!: HTMLAudioElement;
  private gameOverSound!: HTMLAudioElement;

  private sceneHeight: number = 0;
  private sceneWidth: number = 0;

  constructor() {
    this.loadBestScore();
    this.cacheDimensions();
    this.initAudio();
    this.init();
  }

  private cacheDimensions() {
    this.sceneHeight = this.scene.clientHeight;
    this.sceneWidth = this.scene.clientWidth;
  }

  private init() {
    this.createKeeper();
    this.setupEventListeners();

    if (!this.isRunning) {
      this.btnToggle.classList.add("is-paused");
    }
  }

  private initAudio() {
    this.bgMusic = new Audio("assets/audio/bg-music.mp3");
    this.bgMusic.loop = true;
    this.bgMusic.volume = 0.4;

    this.catchSound = new Audio("assets/audio/catch.mp3");
    this.gameOverSound = new Audio("assets/audio/game-over.mp3");

    // Toggle Button Listener
    document
      .getElementById("btn-audio")
      ?.addEventListener("click", () => this.toggleMute());
  }

  private toggleMute() {
    this.isMuted = !this.isMuted;
    this.bgMusic.muted = this.isMuted;

    // Update UI
    const btn = document.getElementById("btn-audio");
    if (btn)
      btn.innerText = this.isMuted ? "Activer le son" : "Désactiver le son";
  }

  private playSound(sound: HTMLAudioElement) {
    if (this.isMuted) return;

    sound.currentTime = 0;
    sound.play().catch(() => {});
  }

  private createKeeper() {
    this.keeperElement = document.createElement("img") as HTMLImageElement;
    this.keeperElement.src = GAME_CONFIG.ASSETS.KEEPER;
    this.keeperElement.className = "keeper";
    this.scene.appendChild(this.keeperElement);
    this.updateKeeperPosition();
  }

  private setupEventListeners() {
    const actions: Record<string, () => void> = {
      "btn-jouer": () => this.start(),
      "btn-pause": () => this.pause(),
      "btn-play": () => this.start(),
    };

    Object.entries(actions).forEach(([id, fn]) => {
      document.getElementById(id)?.addEventListener("click", fn);
    });

    // Play/Pause Toggle
    this.btnToggle?.addEventListener("click", () => {
      if (this.isRunning) {
        this.pause();
      } else {
        this.start();
      }
    });

    // Mobile Menu Toggle
    this.btnMore?.addEventListener("click", () => {
      const isOpen = this.menuContainer.classList.toggle("is-open");
      this.btnMore.classList.toggle("is-open");

      // Auto-pause game if menu opens
      if (isOpen && this.isRunning) this.pause();
    });

    // Keyboard events
    window.addEventListener("keydown", (e: KeyboardEvent) =>
      this.handleNavigation(e),
    );

    this.scene.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();

        const target = e.target as HTMLElement;

        // Check if the tapped element is a lane
        if (target.classList.contains("lane")) {
          // Get the lane index from the data-lane attribute in your HTML
          const tappedLane = parseInt(target.getAttribute("data-lane") || "0");

          this.keeperLane = tappedLane;
          this.updateKeeperPosition();
        }
      },
      { passive: false },
    );

    window.addEventListener("resize", () => {
      this.cacheDimensions();
      this.updateKeeperPosition();
    });
  }

  private handleNavigation(e: KeyboardEvent) {
    if (!this.isRunning) return;

    if (e.key === "ArrowLeft" && this.keeperLane > 0) this.keeperLane--;
    if (e.key === "ArrowRight" && this.keeperLane < 2) this.keeperLane++;

    if (e.key === " ") {
      e.preventDefault();
      this.isRunning ? this.pause() : this.start();
    }
    this.updateKeeperPosition();
  }

  private updateKeeperPosition() {
    const laneWidth = this.sceneWidth / 3;
    const xPosition =
      this.keeperLane * laneWidth + (laneWidth - GAME_CONFIG.KEEPER_WIDTH) / 2;
    this.keeperElement.style.transform = `translate3d(${xPosition}px, 0, 0)`;
  }

  private spawnBall() {
    const lane = Math.floor(Math.random() * 3);
    const ballImg = document.createElement("img") as HTMLImageElement;

    ballImg.src = GAME_CONFIG.ASSETS.BALL;
    ballImg.className = "ball";

    const laneWidth = this.sceneWidth / 3;
    const offset = (laneWidth - GAME_CONFIG.BALL_WIDTH) / 2;

    Object.assign(ballImg.style, {
      position: "absolute",
      width: `${GAME_CONFIG.BALL_WIDTH}px`,
      top: "-50px",
      left: `${lane * laneWidth + offset}px`,
    });

    this.scene.appendChild(ballImg);
    this.balls.push({ element: ballImg, lane, y: -50 });
  }

  private start() {
    if (this.gameOverModal.classList.contains("active")) return;

    if (this.bgMusic) {
      this.bgMusic.play().catch(() => {
        console.log("Audio waiting for user interaction...");
      });
    }

    if (this.isRunning) return;
    this.isRunning = true;
    this.btnToggle.classList.remove("is-paused");

    this.lastSpawnTime = performance.now();
    this.spawnInterval = GAME_CONFIG.INITIAL_SPAWN_INTERVAL;

    if (this.gameLoopId) cancelAnimationFrame(this.gameLoopId);
    this.gameLoop(this.lastSpawnTime);
  }

  private pause() {
    this.isRunning = false;
    this.btnToggle.classList.add("is-paused");
    if (this.gameLoopId) cancelAnimationFrame(this.gameLoopId);
  }

  private loadBestScore() {
    const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEY);
    this.bestScore = saved ? parseInt(saved, 10) : 0;
    this.updateBestScoreUI();
  }

  private updateBestScoreUI() {
    if (this.bestScoreLabel) {
      this.bestScoreLabel.innerText = `Meilleur Score: ${this.bestScore}`;
    }
  }

  private saveBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(GAME_CONFIG.STORAGE_KEY, this.bestScore.toString());
      this.updateBestScoreUI();
    }
  }

  private gameLoop(timestamp: number) {
    if (!this.isRunning) return;

    // Spawning Logic
    if (timestamp - this.lastSpawnTime > this.spawnInterval) {
      this.spawnBall();
      this.lastSpawnTime = timestamp;
      if (this.spawnInterval > GAME_CONFIG.MIN_SPAWN_INTERVAL) {
        this.spawnInterval -= GAME_CONFIG.DIFFICULTY_RAMP;
      }
    }

    // Update & Collision
    const catchLimitTop = this.sceneHeight - GAME_CONFIG.CATCH_ZONE_OFFSET;
    const catchLimitBottom = catchLimitTop + 50;

    // Iterate backwards when removing items from array to avoid index skips
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const ball = this.balls[i]!;
      ball.y += GAME_CONFIG.BALL_SPEED;
      ball.element.style.top = `${ball.y}px`;

      // Check Catch
      if (
        ball.lane === this.keeperLane &&
        ball.y > catchLimitTop &&
        ball.y < catchLimitBottom
      ) {
        this.catchBall(i);
        continue;
      }
      // Check Game Over
      else if (ball.y > this.sceneHeight) {
        this.gameOver();
        return;
      }
    }

    this.gameLoopId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  private catchBall(index: number) {
    this.playSound(this.catchSound);
    const ball = this.balls[index]!;
    this.balls.splice(index, 1);

    this.score += 10;
    this.scoreLabel.innerText = `Score : ${this.score}`;

    ball.element.style.transition = "transform 0.4s ease-out, opacity 0.4s";
    ball.element.style.transform = `translate(${Math.random() > 0.5 ? 100 : -100}px, -100px) scale(0.5)`;
    ball.element.style.opacity = "0";
    setTimeout(() => ball.element.remove(), 400);
  }

  private gameOver() {
    this.isRunning = false;
    if (this.gameLoopId) cancelAnimationFrame(this.gameLoopId);

    this.bgMusic.pause();
    this.bgMusic.currentTime = 0;
    this.playSound(this.gameOverSound);

    this.saveBestScore();

    this.spawnInterval = GAME_CONFIG.INITIAL_SPAWN_INTERVAL;

    const finalScoreLabel = document.getElementById("final-score");
    if (finalScoreLabel) {
      const isNewRecord = this.score >= this.bestScore && this.score > 0;
      finalScoreLabel.innerHTML = `
            Score Final: ${this.score} <br>
            ${isNewRecord ? "<span style='color: #ae6c0aff'>NOUVEAU RECORD!</span>" : ""}
        `;
    }

    this.gameOverModal.classList.add("active");
  }
}

window.addEventListener("DOMContentLoaded", () => new FootballGame());
