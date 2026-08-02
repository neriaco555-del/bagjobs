const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GRID = 25;
const COLS = 20;
const ROWS = 20;
canvas.width = GRID * COLS;
canvas.height = GRID * ROWS;

// Audio context for sounds
let audioCtx;
function initAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playSound(freq, duration, type = 'square') {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    osc.type = type;
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playEatSound() {
    playSound(600, 0.1);
    setTimeout(() => playSound(800, 0.1), 50);
}

function playPowerSound() {
    playSound(500, 0.1);
    setTimeout(() => playSound(700, 0.1), 80);
    setTimeout(() => playSound(900, 0.15), 160);
}

function playDieSound() {
    playSound(200, 0.3);
    setTimeout(() => playSound(150, 0.3), 100);
    setTimeout(() => playSound(100, 0.4), 200);
}

// Game state
let snake, direction, nextDirection, food, score, highScore, gameRunning, paused;
let gameLoop, speed, mode, startTime, particleTimeout;
let powerUp = null, powerUpTimer = null;
let combo = 0, lastEatTime = 0;

const modes = {
    easy: { speed: 130, growRate: 1 },
    medium: { speed: 90, growRate: 1 },
    hard: { speed: 60, growRate: 2 }
};

// DOM elements
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const finalScoreEl = document.getElementById('finalScore');
const finalLengthEl = document.getElementById('finalLength');
const finalTimeEl = document.getElementById('finalTime');
const newRecordEl = document.getElementById('newRecord');
const powerInfo = document.getElementById('power-info');
const powerIcon = document.getElementById('power-icon');
const powerTimer = document.getElementById('power-timer');

// Load high score
highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
highScoreEl.textContent = highScore;

// Mode selection
document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.mode;
    });
});
mode = 'easy';

// Controls
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (gameRunning) togglePause();
        return;
    }
    
    if (!gameRunning || paused) return;
    
    const keyMap = {
        'ArrowUp': { x: 0, y: -1 }, 'ArrowDown': { x: 0, y: 1 },
        'ArrowLeft': { x: -1, y: 0 }, 'ArrowRight': { x: 1, y: 0 }
    };
    
    const codeMap = {
        'KeyW': { x: 0, y: -1 }, 'KeyS': { x: 0, y: 1 },
        'KeyA': { x: -1, y: 0 }, 'KeyD': { x: 1, y: 0 }
    };
    
    const newDir = keyMap[e.key] || codeMap[e.code];
    if (newDir) {
        e.preventDefault();
        if (newDir.x !== -direction.x || newDir.y !== -direction.y) {
            nextDirection = newDir;
        }
    }
});

// Mobile controls
const mobileMap = {
    'btn-up': { x: 0, y: -1 },
    'btn-down': { x: 0, y: 1 },
    'btn-left': { x: -1, y: 0 },
    'btn-right': { x: 1, y: 0 }
};

Object.entries(mobileMap).forEach(([id, dir]) => {
    const btn = document.getElementById(id);
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (!gameRunning || paused) return;
        if (dir.x !== -direction.x || dir.y !== -direction.y) {
            nextDirection = dir;
        }
    });
    btn.addEventListener('click', () => {
        if (!gameRunning || paused) return;
        if (dir.x !== -direction.x || dir.y !== -direction.y) {
            nextDirection = dir;
        }
    });
});

// Swipe controls
let touchStartX, touchStartY;
canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});

canvas.addEventListener('touchend', (e) => {
    if (!touchStartX || !touchStartY) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
    
    let newDir;
    if (Math.abs(dx) > Math.abs(dy)) {
        newDir = dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 };
    } else {
        newDir = dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
    }
    
    if (newDir.x !== -direction.x || newDir.y !== -direction.y) {
        nextDirection = newDir;
    }
    
    touchStartX = null;
    touchStartY = null;
});

function togglePause() {
    if (!gameRunning) return;
    paused = !paused;
    pauseScreen.classList.toggle('hidden', !paused);
    if (!paused) {
        gameLoop = setInterval(update, speed);
    } else {
        clearInterval(gameLoop);
    }
}

function startGame() {
    initAudio();
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    speed = modes[mode].speed;
    combo = 0;
    powerUp = null;
    clearInterval(powerUpTimer);
    powerInfo.classList.add('hidden');
    scoreEl.textContent = '0';
    startTime = Date.now();
    gameRunning = true;
    paused = false;
    
    placeFood();
    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    
    clearInterval(gameLoop);
    gameLoop = setInterval(update, speed);
}

function placeFood() {
    let pos;
    do {
        pos = {
            x: Math.floor(Math.random() * COLS),
            y: Math.floor(Math.random() * ROWS)
        };
    } while (snake.some(s => s.x === pos.x && s.y === pos.y));
    
    const rand = Math.random();
    if (rand < 0.1 && score > 30) {
        food = { ...pos, type: 'speed', emoji: '⚡', points: 30, duration: 5000 };
    } else if (rand < 0.18 && score > 20) {
        food = { ...pos, type: 'double', emoji: '✨', points: 20, duration: 8000 };
    } else if (rand < 0.24 && score > 50) {
        food = { ...pos, type: 'shrink', emoji: '💎', points: 40, duration: 0 };
    } else {
        food = { ...pos, type: 'normal', emoji: '🍎', points: 10, duration: 0 };
    }
}

function spawnParticles(x, y, color, count = 8) {
    const container = document.getElementById('particles-container');
    const rect = canvas.getBoundingClientRect();
    const px = rect.left + x * GRID + GRID / 2;
    const py = rect.top + y * GRID + GRID / 2;
    
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = px + 'px';
        p.style.top = py + 'px';
        p.style.background = color;
        p.style.setProperty('--tx', (Math.random() - 0.5) * 80 + 'px');
        p.style.setProperty('--ty', (Math.random() - 0.5) * 80 + 'px');
        container.appendChild(p);
        setTimeout(() => p.remove(), 600);
    }
}

function activatePowerUp() {
    if (!food.type || food.type === 'normal') return;
    
    if (food.type === 'shrink') {
        const shrinkAmount = Math.min(5, Math.floor(snake.length / 3));
        snake.splice(-shrinkAmount);
        spawnParticles(food.x, food.y, '#a855f7', 12);
        playPowerSound();
        return;
    }
    
    powerUp = food.type;
    powerIcon.textContent = food.type === 'speed' ? '⚡' : '✨';
    powerInfo.classList.remove('hidden');
    
    let remaining = food.duration / 1000;
    powerTimer.textContent = remaining + 's';
    
    clearInterval(powerUpTimer);
    powerTimer.textContent = remaining + 's';
    
    if (food.type === 'speed') {
        clearInterval(gameLoop);
        speed = Math.max(40, modes[mode].speed - 40);
        gameLoop = setInterval(update, speed);
    }
    
    powerUpTimer = setInterval(() => {
        remaining--;
        powerTimer.textContent = remaining + 's';
        if (remaining <= 0) {
            clearInterval(powerUpTimer);
            powerUp = null;
            powerInfo.classList.add('hidden');
            if (food.type === 'speed' || powerUp === 'speed') {
                clearInterval(gameLoop);
                speed = modes[mode].speed;
                gameLoop = setInterval(update, speed);
            }
        }
    }, 1000);
    
    spawnParticles(food.x, food.y, '#ffd700', 15);
    playPowerSound();
}

function update() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    
    // Wall collision
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
        gameOver();
        return;
    }
    
    // Self collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
        gameOver();
        return;
    }
    
    snake.unshift(head);
    
    // Eat food
    if (head.x === food.x && head.y === food.y) {
        const now = Date.now();
        if (now - lastEatTime < 2000) {
            combo++;
        } else {
            combo = 0;
        }
        lastEatTime = now;
        
        let points = food.points;
        if (powerUp === 'double') points *= 2;
        if (combo > 1) points += combo * 5;
        
        score += points;
        scoreEl.textContent = score;
        
        const colors = {
            normal: '#ff6b6b',
            speed: '#ffd700',
            double: '#38ef7d',
            shrink: '#a855f7'
        };
        spawnParticles(food.x, food.y, colors[food.type] || '#ff6b6b', 10);
        playEatSound();
        
        activatePowerUp();
        
        // Increase speed
        const baseSpeed = modes[mode].speed;
        const newSpeed = Math.max(40, baseSpeed - Math.floor(score / 50) * 5);
        if (newSpeed !== speed) {
            speed = newSpeed;
            clearInterval(gameLoop);
            gameLoop = setInterval(update, speed);
        }
        
        placeFood();
    } else {
        snake.pop();
    }
    
    draw();
}

function draw() {
    // Background
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID, 0);
        ctx.lineTo(i * GRID, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * GRID);
        ctx.lineTo(canvas.width, i * GRID);
        ctx.stroke();
    }
    
    // Snake
    snake.forEach((seg, i) => {
        const isHead = i === 0;
        const progress = i / snake.length;
        
        const x = seg.x * GRID;
        const y = seg.y * GRID;
        const size = GRID - 2;
        const offset = 1;
        
        // Glow
        if (isHead) {
            ctx.shadowColor = '#00d2d3';
            ctx.shadowBlur = 15;
        }
        
        // Color gradient along body
        const r = Math.floor(0 + progress * 30);
        const g = Math.floor(210 - progress * 80);
        const b = Math.floor(211 - progress * 80);
        
        const grad = ctx.createLinearGradient(x, y, x + size, y + size);
        if (isHead) {
            grad.addColorStop(0, '#00ffcc');
            grad.addColorStop(1, '#00d2d3');
        } else {
            grad.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
            grad.addColorStop(1, `rgb(${r + 10}, ${g - 20}, ${b - 20})`);
        }
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x + offset, y + offset, size, size, isHead ? 6 : 4);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Head eyes
        if (isHead) {
            ctx.fillStyle = '#fff';
            const eyeSize = 3;
            const eyeOffset = 5;
            
            let eye1x, eye1y, eye2x, eye2y;
            if (direction.x === 1) {
                eye1x = x + 14; eye1y = y + 6;
                eye2x = x + 14; eye2y = y + 16;
            } else if (direction.x === -1) {
                eye1x = x + 8; eye1y = y + 6;
                eye2x = x + 8; eye2y = y + 16;
            } else if (direction.y === -1) {
                eye1x = x + 6; eye1y = y + 8;
                eye2x = x + 16; eye2y = y + 8;
            } else {
                eye1x = x + 6; eye1y = y + 16;
                eye2x = x + 16; eye2y = y + 16;
            }
            
            ctx.beginPath();
            ctx.arc(eye1x, eye1y, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(eye2x, eye2y, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(eye1x + direction.x, eye1y + direction.y, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(eye2x + direction.x, eye2y + direction.y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    
    // Food
    const foodX = food.x * GRID + GRID / 2;
    const foodY = food.y * GRID + GRID / 2;
    const pulse = Math.sin(Date.now() / 200) * 2;
    
    // Food glow
    const glowColors = {
        normal: 'rgba(255, 107, 107, 0.4)',
        speed: 'rgba(255, 215, 0, 0.5)',
        double: 'rgba(56, 239, 125, 0.5)',
        shrink: 'rgba(168, 85, 247, 0.5)'
    };
    
    ctx.shadowColor = glowColors[food.type] || glowColors.normal;
    ctx.shadowBlur = 20 + pulse;
    
    ctx.font = `${GRID - 4 + pulse}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(food.emoji, foodX, foodY);
    ctx.shadowBlur = 0;
    
    // Combo display
    if (combo > 1) {
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`x${combo} COMBO!`, canvas.width / 2, 25);
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(gameLoop);
    clearInterval(powerUpTimer);
    powerInfo.classList.add('hidden');
    
    playDieSound();
    
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    finalScoreEl.textContent = score;
    finalLengthEl.textContent = snake.length;
    finalTimeEl.textContent = elapsed + 's';
    
    const isNewRecord = score > highScore;
    if (isNewRecord) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreEl.textContent = highScore;
    }
    
    newRecordEl.classList.toggle('hidden', !isNewRecord);
    gameoverScreen.classList.remove('hidden');
    
    // Death particles
    snake.forEach((seg, i) => {
        setTimeout(() => {
            spawnParticles(seg.x, seg.y, '#ff6b6b', 3);
        }, i * 20);
    });
}

// Initial draw
draw();
ctx.fillStyle = '#00d2d3';
ctx.font = 'bold 18px Arial';
ctx.textAlign = 'center';
ctx.fillText('לחץ על "התחל משחק"!', canvas.width / 2, canvas.height / 2);