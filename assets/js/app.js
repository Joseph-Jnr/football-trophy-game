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
class FootballGame {
    constructor() {
        this.score = 0;
        this.bestScore = 0;
        this.isRunning = false;
        this.keeperLane = 1;
        this.balls = [];
        this.gameLoopId = null;
        this.lastSpawnTime = 0;
        this.spawnInterval = GAME_CONFIG.INITIAL_SPAWN_INTERVAL;
        this.btnToggle = document.getElementById("btn-toggle-play");
        this.btnMore = document.getElementById("btn-more");
        this.menuContainer = document.getElementById("menu-container");
        // Cached DOM Elements
        this.scene = document.getElementById("scene");
        this.scoreLabel = document.getElementById("score-display");
        this.bestScoreLabel = document.getElementById("btn-best");
        this.gameOverModal = document.getElementById("game-over");
        this.isMuted = false;
        this.sceneHeight = 0;
        this.sceneWidth = 0;
        this.loadBestScore();
        this.cacheDimensions();
        this.initAudio();
        this.init();
    }
    cacheDimensions() {
        this.sceneHeight = this.scene.clientHeight;
        this.sceneWidth = this.scene.clientWidth;
    }
    init() {
        this.createKeeper();
        this.setupEventListeners();
        if (!this.isRunning) {
            this.btnToggle.classList.add("is-paused");
        }
    }
    initAudio() {
        var _a;
        this.bgMusic = new Audio("assets/audio/bg-music.mp3");
        this.bgMusic.loop = true;
        this.bgMusic.volume = 0.4;
        this.catchSound = new Audio("assets/audio/catch.mp3");
        this.gameOverSound = new Audio("assets/audio/game-over.mp3");
        // Toggle Button Listener
        (_a = document
            .getElementById("btn-audio")) === null || _a === void 0 ? void 0 : _a.addEventListener("click", () => this.toggleMute());
    }
    toggleMute() {
        this.isMuted = !this.isMuted;
        this.bgMusic.muted = this.isMuted;
        // Update UI
        const btn = document.getElementById("btn-audio");
        if (btn)
            btn.innerText = this.isMuted ? "Activer le son" : "Désactiver le son";
    }
    playSound(sound) {
        if (this.isMuted)
            return;
        sound.currentTime = 0;
        sound.play().catch(() => { });
    }
    createKeeper() {
        this.keeperElement = document.createElement("img");
        this.keeperElement.src = GAME_CONFIG.ASSETS.KEEPER;
        this.keeperElement.className = "keeper";
        this.scene.appendChild(this.keeperElement);
        this.updateKeeperPosition();
    }
    setupEventListeners() {
        var _a, _b;
        const actions = {
            "btn-jouer": () => this.start(),
            "btn-pause": () => this.pause(),
            "btn-play": () => this.start(),
        };
        Object.entries(actions).forEach(([id, fn]) => {
            var _a;
            (_a = document.getElementById(id)) === null || _a === void 0 ? void 0 : _a.addEventListener("click", fn);
        });
        // Play/Pause Toggle
        (_a = this.btnToggle) === null || _a === void 0 ? void 0 : _a.addEventListener("click", () => {
            if (this.isRunning) {
                this.pause();
            }
            else {
                this.start();
            }
        });
        // Mobile Menu Toggle
        (_b = this.btnMore) === null || _b === void 0 ? void 0 : _b.addEventListener("click", () => {
            const isOpen = this.menuContainer.classList.toggle("is-open");
            this.btnMore.classList.toggle("is-open");
            // Auto-pause game if menu opens
            if (isOpen && this.isRunning)
                this.pause();
        });
        // Keyboard events
        window.addEventListener("keydown", (e) => this.handleNavigation(e));
        this.scene.addEventListener("touchstart", (e) => {
            e.preventDefault();
            const target = e.target;
            // Check if the tapped element is a lane
            if (target.classList.contains("lane")) {
                // Get the lane index from the data-lane attribute in your HTML
                const tappedLane = parseInt(target.getAttribute("data-lane") || "0");
                this.keeperLane = tappedLane;
                this.updateKeeperPosition();
            }
        }, { passive: false });
        window.addEventListener("resize", () => {
            this.cacheDimensions();
            this.updateKeeperPosition();
        });
    }
    handleNavigation(e) {
        if (!this.isRunning)
            return;
        if (e.key === "ArrowLeft" && this.keeperLane > 0)
            this.keeperLane--;
        if (e.key === "ArrowRight" && this.keeperLane < 2)
            this.keeperLane++;
        if (e.key === " ") {
            e.preventDefault();
            this.isRunning ? this.pause() : this.start();
        }
        this.updateKeeperPosition();
    }
    updateKeeperPosition() {
        const laneWidth = this.sceneWidth / 3;
        const xPosition = this.keeperLane * laneWidth + (laneWidth - GAME_CONFIG.KEEPER_WIDTH) / 2;
        this.keeperElement.style.transform = `translate3d(${xPosition}px, 0, 0)`;
    }
    spawnBall() {
        const lane = Math.floor(Math.random() * 3);
        const ballImg = document.createElement("img");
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
    start() {
        if (this.gameOverModal.classList.contains("active"))
            return;
        if (this.bgMusic) {
            this.bgMusic.play().catch(() => {
                console.log("Audio waiting for user interaction...");
            });
        }
        if (this.isRunning)
            return;
        this.isRunning = true;
        this.btnToggle.classList.remove("is-paused");
        this.lastSpawnTime = performance.now();
        this.spawnInterval = GAME_CONFIG.INITIAL_SPAWN_INTERVAL;
        if (this.gameLoopId)
            cancelAnimationFrame(this.gameLoopId);
        this.gameLoop(this.lastSpawnTime);
    }
    pause() {
        this.isRunning = false;
        this.btnToggle.classList.add("is-paused");
        if (this.gameLoopId)
            cancelAnimationFrame(this.gameLoopId);
    }
    loadBestScore() {
        const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEY);
        this.bestScore = saved ? parseInt(saved, 10) : 0;
        this.updateBestScoreUI();
    }
    updateBestScoreUI() {
        if (this.bestScoreLabel) {
            this.bestScoreLabel.innerText = `Meilleur Score: ${this.bestScore}`;
        }
    }
    saveBestScore() {
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem(GAME_CONFIG.STORAGE_KEY, this.bestScore.toString());
            this.updateBestScoreUI();
        }
    }
    gameLoop(timestamp) {
        if (!this.isRunning)
            return;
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
            const ball = this.balls[i];
            ball.y += GAME_CONFIG.BALL_SPEED;
            ball.element.style.top = `${ball.y}px`;
            // Check Catch
            if (ball.lane === this.keeperLane &&
                ball.y > catchLimitTop &&
                ball.y < catchLimitBottom) {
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
    catchBall(index) {
        this.playSound(this.catchSound);
        const ball = this.balls[index];
        this.balls.splice(index, 1);
        this.score += 10;
        this.scoreLabel.innerText = `Score : ${this.score}`;
        ball.element.style.transition = "transform 0.4s ease-out, opacity 0.4s";
        ball.element.style.transform = `translate(${Math.random() > 0.5 ? 100 : -100}px, -100px) scale(0.5)`;
        ball.element.style.opacity = "0";
        setTimeout(() => ball.element.remove(), 400);
    }
    gameOver() {
        this.isRunning = false;
        if (this.gameLoopId)
            cancelAnimationFrame(this.gameLoopId);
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
export {};
//# sourceMappingURL=app.js.map