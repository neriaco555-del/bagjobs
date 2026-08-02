const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 480;
canvas.height = 640;

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const scoreValue = document.getElementById('scoreValue');
const livesValue = document.getElementById('livesValue');
const finalScore = document.getElementById('finalScore');

let gameRunning = false;
let score = 0;
let lives = 3;
let stars = [];
let player = {};
let bullets = [];
let enemies = [];
let explosions = [];
let enemySpawnTimer = 0;
let difficultyTimer = 0;
let enemySpawnRate = 90;

const keys = {};

document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ') e.preventDefault();
});
document.addEventListener('keyup', (e) => { keys[e.key] = false; });

function initStars() {
    stars = [];
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speed: Math.random() * 2 + 0.5
        });
    }
}

function initPlayer() {
    player = {
        x: canvas.width / 2,
        y: canvas.height - 80,
        width: 40,
        height: 40,
        speed: 5,
        shootTimer: 0,
        shootCooldown: 12
    };
}

function drawStars() {
    ctx.fillStyle = '#fff';
    stars.forEach(star => {
        ctx.globalAlpha = 0.5 + Math.random() * 0.5;
        ctx.fillRect(star.x, star.y, star.size, star.size);
        ctx.globalAlpha = 1;
    });
}

function updateStars() {
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    });
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Body
    ctx.fillStyle = '#4a90d9';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(-12, 15);
    ctx.lineTo(-5, 20);
    ctx.lineTo(5, 20);
    ctx.lineTo(12, 15);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = '#357abd';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-25, 12);
    ctx.lineTo(-22, 16);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(25, 12);
    ctx.lineTo(22, 16);
    ctx.lineTo(5, 8);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.ellipse(0, -8, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Engine glow
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(-4, 20);
    ctx.lineTo(0, 28 + Math.random() * 5);
    ctx.lineTo(4, 20);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function updatePlayer() {
    if (keys['ArrowLeft'] || keys['a']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['d']) player.x += player.speed;
    if (keys['ArrowUp'] || keys['w']) player.y -= player.speed;
    if (keys['ArrowDown'] || keys['s']) player.y += player.speed;

    player.x = Math.max(20, Math.min(canvas.width - 20, player.x));
    player.y = Math.max(20, Math.min(canvas.height - 20, player.y));

    player.shootTimer++;
    if (keys[' '] && player.shootTimer >= player.shootCooldown) {
        bullets.push({ x: player.x, y: player.y - 20, width: 4, height: 12, speed: 8 });
        player.shootTimer = 0;
    }
}

function drawBullets() {
    ctx.fillStyle = '#ffdd57';
    ctx.shadowColor = '#ffdd57';
    ctx.shadowBlur = 10;
    bullets.forEach(b => {
        ctx.fillRect(b.x - b.width / 2, b.y, b.width, b.height);
    });
    ctx.shadowBlur = 0;
}

function updateBullets() {
    bullets = bullets.filter(b => {
        b.y -= b.speed;
        return b.y > -b.height;
    });
}

function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const colors = ['#e74c3c', '#e67e22', '#9b59b6', '#1abc9c'];
    ctx.fillStyle = colors[e.type % colors.length];

    // Body
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-4, -18);
    ctx.lineTo(4, -18);
    ctx.lineTo(10, -10);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-20, -8);
    ctx.lineTo(-18, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(20, -8);
    ctx.lineTo(18, -4);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(0, 1, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function spawnEnemy() {
    const types = [
        { speed: 2, hp: 1, score: 10, size: 18 },
        { speed: 1.5, hp: 2, score: 25, size: 22 },
        { speed: 3, hp: 1, score: 15, size: 16 },
        { speed: 1, hp: 3, score: 40, size: 26 }
    ];
    const type = Math.floor(Math.random() * types.length);
    const t = types[type];
    enemies.push({
        x: Math.random() * (canvas.width - 60) + 30,
        y: -30,
        width: t.size * 2,
        height: t.size * 2,
        speed: t.speed + Math.random() * 0.5,
        hp: t.hp,
        maxHp: t.hp,
        score: t.score,
        type: type,
        wobble: Math.random() * Math.PI * 2
    });
}

function updateEnemies() {
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnRate) {
        spawnEnemy();
        enemySpawnTimer = 0;
    }

    difficultyTimer++;
    if (difficultyTimer > 600 && enemySpawnRate > 30) {
        enemySpawnRate -= 5;
        difficultyTimer = 0;
    }

    enemies.forEach(e => {
        e.y += e.speed;
        e.wobble += 0.05;
        e.x += Math.sin(e.wobble) * 1;
    });

    enemies = enemies.filter(e => e.y < canvas.height + 30);
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        explosions.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 30 + Math.random() * 20,
            maxLife: 50,
            size: Math.random() * 4 + 2,
            color: color
        });
    }
}

function updateExplosions() {
    explosions = explosions.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        p.vx *= 0.95;
        p.vy *= 0.95;
        return p.life > 0;
    });
}

function drawExplosions() {
    explosions.forEach(p => {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function checkCollisions() {
    bullets.forEach((b, bi) => {
        enemies.forEach((e, ei) => {
            if (Math.abs(b.x - e.x) < e.width / 2 + b.width / 2 &&
                Math.abs(b.y - e.y) < e.height / 2 + b.height / 2) {
                e.hp--;
                bullets.splice(bi, 1);
                if (e.hp <= 0) {
                    score += e.score;
                    scoreValue.textContent = score;
                    createExplosion(e.x, e.y, '#ff6b35');
                    createExplosion(e.x, e.y, '#ffdd57');
                    enemies.splice(ei, 1);
                } else {
                    createExplosion(b.x, b.y, '#fff');
                }
            }
        });
    });

    enemies.forEach((e, ei) => {
        if (Math.abs(player.x - e.x) < (e.width / 2 + player.width / 2) * 0.7 &&
            Math.abs(player.y - e.y) < (e.height / 2 + player.height / 2) * 0.7) {
            createExplosion(e.x, e.y, '#e74c3c');
            enemies.splice(ei, 1);
            lives--;
            updateLivesDisplay();
            if (lives <= 0) {
                gameOver();
            }
        }
    });
}

function updateLivesDisplay() {
    livesValue.textContent = '❤'.repeat(Math.max(0, lives));
}

function gameOver() {
    gameRunning = false;
    finalScore.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

function startGame() {
    score = 0;
    lives = 3;
    bullets = [];
    enemies = [];
    explosions = [];
    enemySpawnTimer = 0;
    difficultyTimer = 0;
    enemySpawnRate = 90;
    scoreValue.textContent = '0';
    updateLivesDisplay();
    initStars();
    initPlayer();
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gameRunning = true;
    gameLoop();
}

function gameLoop() {
    if (!gameRunning) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    updateStars();
    drawStars();

    updatePlayer();
    drawPlayer();

    updateBullets();
    drawBullets();

    updateEnemies();
    enemies.forEach(e => drawEnemy(e));

    checkCollisions();

    updateExplosions();
    drawExplosions();

    requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

initStars();
drawStars();
drawPlayer();
