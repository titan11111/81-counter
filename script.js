// ===========================
// 音声システム(Web Audio API)
// ===========================
const AudioSystem = {
    context: null,
    enabled: false,
    
    init() {
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
            this.enabled = true;
        }
    },
    
    playBeep(frequency, duration, type = 'sine') {
        if (!this.enabled || !this.context) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);
        
        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + duration);
    },
    
    playSuccess() {
        this.playBeep(800, 0.1);
        setTimeout(() => this.playBeep(1000, 0.2), 100);
    },
    
    playFail() {
        this.playBeep(200, 0.3, 'sawtooth');
    },
    
    playCrash() {
        this.playBeep(150, 0.1, 'sawtooth');
        setTimeout(() => this.playBeep(100, 0.2, 'sawtooth'), 50);
    },
    
    playSlide() {
        this.playBeep(300, 0.3, 'sine');
    },
    
    playClick() {
        this.playBeep(600, 0.05);
    },
    
    playClose() {
        this.playBeep(700, 0.15);
    },
    
    playJump() {
        this.playBeep(500, 0.15);
        setTimeout(() => this.playBeep(700, 0.15), 100);
    }
};

// ===========================
// ゲーム全体の設定
// ===========================
const game = {
    score: 0,
    stage: 1,
    isSliding: false,
    powerCharging: false,
    power: 0,
    pointsEarned: 0,
    hasObstacle: false,
    obstacleHit: false,
    isJumping: false,
    hasJumped: false  // 1回しかジャンプできない
};

// ===========================
// 画面要素の取得
// ===========================
const titleScreen = document.getElementById('title-screen');
const orderScreen = document.getElementById('order-screen');
const prepareScreen = document.getElementById('prepare-screen');
const gameScreen = document.getElementById('game-screen');
const resultScreen = document.getElementById('result-screen');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const startBtn = document.getElementById('start-btn');
const acceptOrderBtn = document.getElementById('accept-order-btn');
const readyBtn = document.getElementById('ready-btn');
const slideBtn = document.getElementById('slide-btn');
const jumpBtn = document.getElementById('jump-btn');
const nextBtn = document.getElementById('next-btn');

const orderText = document.getElementById('order-text');
const obstacleWarning = document.getElementById('obstacle-warning');
const stageNum = document.getElementById('stage-num');
const scoreDisplay = document.getElementById('score');
const powerValue = document.getElementById('power-value');

const powerGaugeFill = document.getElementById('power-gauge-fill');

const resultTitle = document.getElementById('result-title');
const resultMessage = document.getElementById('result-message');
const resultEmoji = document.getElementById('result-emoji');
const pointsEarned = document.getElementById('points-earned');
const totalScore = document.getElementById('total-score');

// ===========================
// 注文メッセージリスト
// ===========================
const orderMessages = [
    '「マスター、あの女性にドリンクを!」',
    '「あの素敵な女性にカクテルを届けて!」',
    '「彼女にスペシャルドリンクをお願い!」',
    '「あそこのお嬢さんに一杯どうぞ!」',
    '「マスター、彼女を笑顔にしてくれ!」'
];

// ===========================
// キャンバスのサイズ設定
// ===========================
function resizeCanvas() {
    const container = document.getElementById('game-screen');
    const width = Math.min(900, container.clientWidth - 40);
    canvas.width = width;
    canvas.height = 350;
}

// ===========================
// ゲームオブジェクト
// ===========================
const glassObj = {
    x: 80,
    y: 240,
    baseY: 240,
    width: 35,
    height: 55,
    speed: 0,
    friction: 0.97,
    jumpHeight: 0,
    jumpProgress: 0
};

const target = {
    x: 0,
    y: 240,
    width: 45,
    height: 65
};

const obstacle = {
    x: 0,
    y: 240,
    width: 50,
    height: 40,
    exists: false
};

function setTargetPosition() {
    const minX = canvas.width * 0.5;
    const maxX = canvas.width - 180;
    target.x = minX + Math.random() * (maxX - minX);
}

function setObstaclePosition() {
    if (game.stage >= 3) {
        game.hasObstacle = true;
        obstacle.exists = true;
        
        const minX = 150;
        const maxX = target.x - 100;
        obstacle.x = minX + Math.random() * (maxX - minX);
    } else {
        game.hasObstacle = false;
        obstacle.exists = false;
    }
}

// ===========================
// 描画関数
// ===========================
function drawTable() {
    const gradient = ctx.createLinearGradient(0, 280, 0, 350);
    gradient.addColorStop(0, '#8B4513');
    gradient.addColorStop(1, '#654321');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 280, canvas.width, 70);
    
    ctx.fillStyle = 'rgba(139, 69, 19, 0.5)';
    ctx.fillRect(0, 280, canvas.width, 10);
    
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 280, canvas.width, 70);
}

function drawGlass() {
    const shadowAlpha = game.isJumping ? 0.1 : 0.2;
    const shadowY = glassObj.baseY + glassObj.height + 5;
    
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(glassObj.x + glassObj.width / 2, shadowY, 
                glassObj.width / 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    const glassGradient = ctx.createLinearGradient(glassObj.x, glassObj.y, 
                                                   glassObj.x + glassObj.width, glassObj.y);
    glassGradient.addColorStop(0, '#87CEEB');
    glassGradient.addColorStop(0.5, '#B0E0E6');
    glassGradient.addColorStop(1, '#87CEEB');
    ctx.fillStyle = glassGradient;
    ctx.fillRect(glassObj.x, glassObj.y, glassObj.width, glassObj.height);
    
    ctx.strokeStyle = '#4682B4';
    ctx.lineWidth = 3;
    ctx.strokeRect(glassObj.x, glassObj.y, glassObj.width, glassObj.height);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(glassObj.x + 5, glassObj.y + 5, 10, 20);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillRect(glassObj.x + glassObj.width - 8, glassObj.y + 10, 5, 15);
    
    if (game.isJumping) {
        ctx.strokeStyle = 'rgba(135, 206, 235, 0.5)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(glassObj.x - 10 - i * 5, glassObj.y + 15 + i * 10);
            ctx.lineTo(glassObj.x - 20 - i * 5, glassObj.y + 15 + i * 10);
            ctx.stroke();
        }
    }
}

function drawTarget() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(target.x + target.width / 2, target.y + target.height + 5, 
                target.width / 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.arc(target.x + target.width / 2, target.y - 25, 25, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#FFE4C4';
    ctx.beginPath();
    ctx.arc(target.x + target.width / 2, target.y - 20, 20, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(target.x + target.width / 2 - 8, target.y - 22, 2, 0, Math.PI * 2);
    ctx.arc(target.x + target.width / 2 + 8, target.y - 22, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(target.x + target.width / 2, target.y - 18, 8, 0, Math.PI, false);
    ctx.stroke();
    
    const dressGradient = ctx.createLinearGradient(target.x, target.y, 
                                                   target.x, target.y + target.height);
    dressGradient.addColorStop(0, '#FF69B4');
    dressGradient.addColorStop(1, '#FF1493');
    ctx.fillStyle = dressGradient;
    ctx.fillRect(target.x, target.y, target.width, target.height);
    
    const time = Date.now() / 200;
    const alpha = 0.5 + Math.sin(time) * 0.3;
    ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(target.x - 10, target.y - 10, target.width + 20, target.height + 20);
    ctx.setLineDash([]);
    
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ここ!', target.x + target.width / 2, target.y - 50);
    ctx.textAlign = 'left';
}

function drawObstacle() {
    if (!obstacle.exists) return;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height + 5, 
                obstacle.width / 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#FFF8DC';
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 
                obstacle.width / 2, obstacle.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#DAA520';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 
                obstacle.width / 2, obstacle.height / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.fillStyle = '#DAA520';
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 
                obstacle.width / 4, obstacle.height / 4, 0, 0, Math.PI * 2);
    ctx.fill();
    
    for (let i = 0; i < 3; i++) {
        const offsetX = (i - 1) * 12;
        ctx.fillStyle = '#D2691E';
        ctx.beginPath();
        ctx.arc(obstacle.x + obstacle.width / 2 + offsetX, obstacle.y + obstacle.height / 2 - 5, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    const warningTime = Date.now() / 300;
    const warningAlpha = 0.5 + Math.sin(warningTime) * 0.5;
    ctx.fillStyle = `rgba(255, 0, 0, ${warningAlpha})`;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⚠️', obstacle.x + obstacle.width / 2, obstacle.y - 10);
    ctx.textAlign = 'left';
}

function drawMaster() {
    const masterX = 10;
    const masterY = 200;
    
    ctx.fillStyle = '#000';
    ctx.fillRect(masterX, masterY, 40, 60);
    
    ctx.fillStyle = '#FFE4C4';
    ctx.beginPath();
    ctx.arc(masterX + 20, masterY - 15, 18, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#333';
    ctx.fillRect(masterX + 5, masterY - 30, 30, 10);
    ctx.fillRect(masterX + 10, masterY - 35, 20, 5);
}

function drawMan() {
    const manX = 10;
    const manY = 230;
    
    ctx.fillStyle = '#2C3E50';
    ctx.fillRect(manX, manY, 35, 55);
    
    ctx.fillStyle = '#FFE4C4';
    ctx.beginPath();
    ctx.arc(manX + 17, manY - 15, 15, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(manX + 17, manY - 18, 16, Math.PI, 0, true);
    ctx.fill();
}

function drawBackground() {
    const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGradient.addColorStop(0, '#2C3E50');
    bgGradient.addColorStop(1, '#34495E');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let i = 0; i < 5; i++) {
        ctx.fillRect(i * 200, 0, 80, canvas.height);
    }
}

function drawScene() {
    drawBackground();
    drawTable();
    drawMan();
    drawMaster();
    drawObstacle();
    drawTarget();
    drawGlass();
}

// ===========================
// 衝突判定
// ===========================
function checkCollision() {
    if (!obstacle.exists) return false;
    
    // ジャンプ中(高さ40px以上)なら当たらない
    if (game.isJumping && glassObj.jumpHeight > 40) {
        return false;
    }
    
    const glassRight = glassObj.x + glassObj.width;
    const glassBottom = glassObj.y + glassObj.height;
    const obstacleRight = obstacle.x + obstacle.width;
    const obstacleBottom = obstacle.y + obstacle.height;
    
    if (glassObj.x < obstacleRight &&
        glassRight > obstacle.x &&
        glassObj.y < obstacleBottom &&
        glassBottom > obstacle.y) {
        return true;
    }
    return false;
}

// ===========================
// ジャンプ計算
// ===========================
function updateJump() {
    if (!game.isJumping) return;
    
    glassObj.jumpProgress += 0.04;
    
    // 放物線: y = -4 * (x - 0.5)^2 + 1
    const t = glassObj.jumpProgress;
    const jumpCurve = -4 * Math.pow(t - 0.5, 2) + 1;
    
    glassObj.jumpHeight = Math.max(0, jumpCurve * 80);
    glassObj.y = glassObj.baseY - glassObj.jumpHeight;
    
    if (glassObj.jumpProgress >= 1) {
        game.isJumping = false;
        glassObj.jumpHeight = 0;
        glassObj.jumpProgress = 0;
        glassObj.y = glassObj.baseY;
    }
}

// ===========================
// パワーゲージ
// ===========================
let powerInterval;

function startPowerCharge() {
    if (game.isSliding) return;
    
    game.powerCharging = true;
    game.power = 0;
    
    powerInterval = setInterval(() => {
        game.power += 1.5;
        if (game.power > 100) {
            game.power = 0;
        }
        powerGaugeFill.style.width = game.power + '%';
        powerValue.textContent = Math.floor(game.power) + '%';
    }, 50);
}

function stopPowerCharge() {
    if (!game.powerCharging) return;
    
    game.powerCharging = false;
    clearInterval(powerInterval);
    
    AudioSystem.playSlide();
    
    startSlide();
}

// ===========================
// ジャンプボタン処理
// ===========================
function performJump() {
    // すでにジャンプ済みなら無視
    if (game.hasJumped || game.isJumping) return;
    
    // スライド中でなければ無視
    if (!game.isSliding) return;
    
    // ジャンプ開始!
    game.isJumping = true;
    game.hasJumped = true;
    AudioSystem.playJump();
    
    // ボタンを無効化
    jumpBtn.disabled = true;
    jumpBtn.textContent = 'ジャンプ済み ✓';
}

// ===========================
// スライド処理
// ===========================
function startSlide() {
    game.isSliding = true;
    game.obstacleHit = false;
    game.hasJumped = false;
    slideBtn.disabled = true;
    slideBtn.textContent = 'スライド中...';
    
    // ジャンプボタンを表示
    jumpBtn.style.display = 'inline-block';
    jumpBtn.disabled = false;
    jumpBtn.textContent = 'ジャンプ! 🦘';
    
    glassObj.speed = game.power / 3.5;
    
    slideAnimation();
}

function slideAnimation() {
    updateJump();
    
    if (checkCollision() && !game.obstacleHit) {
        game.obstacleHit = true;
        glassObj.speed = 0;
        
        AudioSystem.playCrash();
        
        drawCollisionEffect();
        
        setTimeout(() => {
            checkResult();
        }, 500);
        return;
    }
    
    if (glassObj.speed > 0.05 && glassObj.x < canvas.width) {
        glassObj.x += glassObj.speed;
        glassObj.speed *= glassObj.friction;
        
        drawScene();
        
        requestAnimationFrame(slideAnimation);
    } else {
        glassObj.speed = 0;
        
        // ジャンプボタンを非表示
        jumpBtn.style.display = 'none';
        
        checkResult();
    }
}

function drawCollisionEffect() {
    ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#FFF';
    for (let i = 0; i < 10; i++) {
        const x = obstacle.x + Math.random() * obstacle.width;
        const y = obstacle.y + Math.random() * obstacle.height;
        ctx.fillRect(x, y, 3, 3);
    }
}

// ===========================
// 結果判定
// ===========================
function checkResult() {
    if (game.obstacleHit) {
        showResult('crash', 'ガシャーン!', '「きゃあ!お皿が割れちゃった!」', '💥😱', -50);
        return;
    }
    
    const glassCenter = glassObj.x + glassObj.width / 2;
    const targetCenter = target.x + target.width / 2;
    const distance = Math.abs(glassCenter - targetCenter);
    
    if (distance < 30) {
        AudioSystem.playSuccess();
        
        // ジャンプして成功したらボーナス!
        if (game.hasJumped) {
            showResult('success', 'ジャンプ成功! 🦘', '「すごい!かっこいい!!」', '😍✨', 150);
        } else {
            showResult('success', 'ピタリ成功!', '「ありがとう!素敵なマスターね♡」', '😊✨', 100);
        }
    } else if (distance < 60) {
        AudioSystem.playClose();
        showResult('close', 'おしい!', '「まあまあかな...もう少し頑張って!」', '😃👍', 50);
    } else if (glassObj.x > target.x + target.width + 50) {
        AudioSystem.playFail();
        showResult('fail', '通り過ぎた!', '「きゃあ!こぼれちゃう!」', '😱💦', 0);
    } else if (glassObj.x + glassObj.width < target.x - 30) {
        AudioSystem.playFail();
        showResult('fail', '届かない!', '「え...届いてないわよ?」', '😔', 0);
    } else {
        AudioSystem.playClose();
        showResult('close', 'もう少し!', '「うーん、微妙ね...」', '😅', 30);
    }
}

// ===========================
// 結果表示
// ===========================
function showResult(type, title, message, emoji, points) {
    game.pointsEarned = points;
    game.score += points;
    
    if (game.score < 0) game.score = 0;
    
    resultTitle.textContent = title;
    resultMessage.textContent = message;
    resultEmoji.textContent = emoji;
    pointsEarned.textContent = points;
    totalScore.textContent = game.score;
    scoreDisplay.textContent = game.score;
    
    setTimeout(() => {
        gameScreen.style.display = 'none';
        resultScreen.style.display = 'block';
    }, 1500);
}

// ===========================
// ゲームリセット
// ===========================
function resetGame() {
    glassObj.x = 80;
    glassObj.y = glassObj.baseY;
    glassObj.speed = 0;
    glassObj.jumpHeight = 0;
    glassObj.jumpProgress = 0;
    game.isSliding = false;
    game.isJumping = false;
    game.hasJumped = false;
    game.power = 0;
    game.obstacleHit = false;
    powerGaugeFill.style.width = '0%';
    powerValue.textContent = '0%';
    slideBtn.disabled = false;
    slideBtn.textContent = '長押ししてスライド!';
    jumpBtn.style.display = 'none';
    setTargetPosition();
    setObstaclePosition();
    drawScene();
}

// ===========================
// 画面遷移関数
// ===========================
function showOrderScreen() {
    const randomMessage = orderMessages[Math.floor(Math.random() * orderMessages.length)];
    orderText.textContent = randomMessage;
    
    titleScreen.style.display = 'none';
    orderScreen.style.display = 'block';
}

function showPrepareScreen() {
    orderScreen.style.display = 'none';
    prepareScreen.style.display = 'block';
    
    if (game.stage >= 3) {
        obstacleWarning.textContent = '⚠️ 注意: テーブルにお皿があります! スライド中にジャンプボタンを押そう!';
    } else {
        obstacleWarning.textContent = '';
    }
}

function showGameScreen() {
    prepareScreen.style.display = 'none';
    gameScreen.style.display = 'block';
    resizeCanvas();
    setTargetPosition();
    setObstaclePosition();
    drawScene();
}

function showNextOrder() {
    game.stage++;
    stageNum.textContent = game.stage;
    resultScreen.style.display = 'none';
    orderScreen.style.display = 'block';
    
    const randomMessage = orderMessages[Math.floor(Math.random() * orderMessages.length)];
    orderText.textContent = randomMessage;
    
    resetGame();
}

// ===========================
// イベントリスナー
// ===========================

startBtn.addEventListener('click', () => {
    AudioSystem.init();
    AudioSystem.playClick();
    showOrderScreen();
});

acceptOrderBtn.addEventListener('click', () => {
    AudioSystem.playClick();
    showPrepareScreen();
});

readyBtn.addEventListener('click', () => {
    AudioSystem.playClick();
    showGameScreen();
});

// スライドボタン(PC用)
slideBtn.addEventListener('mousedown', startPowerCharge);
slideBtn.addEventListener('mouseup', stopPowerCharge);
slideBtn.addEventListener('mouseleave', () => {
    if (game.powerCharging) {
        stopPowerCharge();
    }
});

// スライドボタン(スマホ用)
slideBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startPowerCharge();
});

slideBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    stopPowerCharge();
});

// ジャンプボタン(PC & スマホ両対応)
jumpBtn.addEventListener('click', performJump);
jumpBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    performJump();
});

nextBtn.addEventListener('click', () => {
    AudioSystem.playClick();
    showNextOrder();
});

window.addEventListener('resize', () => {
    if (gameScreen.style.display !== 'none') {
        resizeCanvas();
        setTargetPosition();
        setObstaclePosition();
        drawScene();
    }
});

// 初期化
resizeCanvas();