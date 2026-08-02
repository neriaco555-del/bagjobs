let selectedMethod = 'wheel';
let isDrawing = false;
let participantNumbers = {};

const namesInput = document.getElementById('namesInput');
const countEl = document.getElementById('count');
const drawBtn = document.getElementById('drawBtn');
const resultSection = document.getElementById('resultSection');
const wheelContainer = document.getElementById('wheelContainer');
const diceContainer = document.getElementById('diceContainer');
const numberContainer = document.getElementById('numberContainer');
const winnerSection = document.getElementById('winnerSection');
const winnerName = document.getElementById('winnerName');
const winnerDetails = document.getElementById('winnerDetails');
const wheelCanvas = document.getElementById('wheelCanvas');
const ctx = wheelCanvas.getContext('2d');
const diceBtn = document.querySelector('[data-method="dice"]');
const participantsList = document.getElementById('participantsList');
const numberSetup = document.getElementById('numberSetup');
const numberInputs = document.getElementById('numberInputs');
const numberError = document.getElementById('numberError');
const distancesContainer = document.getElementById('distancesContainer');
const distancesList = document.getElementById('distancesList');
const rangeFrom = document.getElementById('rangeFrom');
const rangeTo = document.getElementById('rangeTo');

namesInput.addEventListener('input', updateCount);
rangeFrom.addEventListener('input', updateNumberInputs);
rangeTo.addEventListener('input', updateNumberInputs);

function updateCount() {
    const names = getNames();
    countEl.textContent = names.length;
    
    updateParticipantsList(names);
    updateNumberInputs();
    
    if (names.length > 6) {
        diceBtn.classList.add('disabled');
        diceBtn.title = 'לא זמין עבור יותר מ-6 משתתפים';
        if (selectedMethod === 'dice') {
            selectMethod('wheel');
        }
    } else {
        diceBtn.classList.remove('disabled');
        diceBtn.title = '';
    }
}

function getNames() {
    return namesInput.value
        .split('\n')
        .map(n => n.trim())
        .filter(n => n.length > 0);
}

function updateParticipantsList(names) {
    if (names.length === 0) {
        participantsList.classList.add('hidden');
        return;
    }
    
    participantsList.classList.remove('hidden');
    participantsList.innerHTML = names.map((name, i) => `
        <div class="participant-item">
            <span class="participant-number">${i + 1}</span>
            <span class="participant-name">${name}</span>
        </div>
    `).join('');
}

function updateNumberInputs() {
    const names = getNames();
    
    if (selectedMethod !== 'number' || names.length === 0) {
        numberSetup.classList.add('hidden');
        return;
    }
    
    numberSetup.classList.remove('hidden');
    numberError.classList.add('hidden');
    
    const from = parseInt(rangeFrom.value) || 1;
    const to = parseInt(rangeTo.value) || 100;
    
    const oldNumbers = { ...participantNumbers };
    participantNumbers = {};
    
    numberInputs.innerHTML = names.map((name, i) => {
        const savedNumber = oldNumbers[name] || '';
        participantNumbers[name] = savedNumber;
        return `
            <div class="number-input-item">
                <span class="participant-number">${i + 1}</span>
                <span class="input-name">${name}</span>
                <input type="number" min="${from}" max="${to}" value="${savedNumber}" 
                    placeholder="?" 
                    onchange="handleNumberChange('${name}', this.value)"
                    oninput="handleNumberChange('${name}', this.value)">
            </div>
        `;
    }).join('');
}

function handleNumberChange(name, value) {
    participantNumbers[name] = value;
    validateNumbers();
}

function validateNumbers() {
    const names = getNames();
    const numbers = Object.entries(participantNumbers)
        .filter(([_, n]) => n !== '')
        .map(([name, n]) => ({ name, num: parseInt(n) }));
    
    if (numbers.length < names.length) {
        numberError.classList.add('hidden');
        return false;
    }
    
    const numValues = numbers.map(n => n.num);
    const uniqueNumbers = new Set(numValues);
    
    if (uniqueNumbers.size !== numValues.length) {
        numberError.classList.remove('hidden');
        document.querySelectorAll('.number-input-item input').forEach(input => {
            input.classList.remove('duplicate');
        });
        const counts = {};
        numValues.forEach(n => counts[n] = (counts[n] || 0) + 1);
        Object.entries(counts).forEach(([num, count]) => {
            if (count > 1) {
                document.querySelectorAll('.number-input-item input').forEach(input => {
                    if (input.value === num) input.classList.add('duplicate');
                });
            }
        });
        return false;
    }
    
    numberError.classList.add('hidden');
    return true;
}

function selectMethod(method) {
    if (method === 'dice' && getNames().length > 6) {
        alert('קוביה זמינה רק עבור עד 6 משתתפים!');
        return;
    }
    
    selectedMethod = method;
    document.querySelectorAll('.method-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === method);
    });
    
    updateNumberInputs();
}

function startDraw() {
    if (isDrawing) return;

    const names = getNames();
    
    if (names.length < 2) {
        alert('אנא הכנס לפחות 2 שמות!');
        return;
    }

    if (selectedMethod === 'dice' && names.length > 6) {
        alert('קוביה זמינה רק עבור עד 6 משתתפים!');
        return;
    }

    if (selectedMethod === 'number') {
        if (!validateNumbers()) {
            alert('אנא ודא שלכל משתתף יש מספר ייחודי!');
            return;
        }
        drawNumber(names);
        return;
    }

    isDrawing = true;
    drawBtn.disabled = true;
    resultSection.classList.remove('hidden');

    switch (selectedMethod) {
        case 'wheel':
            drawWheel(names);
            break;
        case 'dice':
            drawDice(names);
            break;
    }
}

function drawWheel(names) {
    wheelContainer.classList.remove('hidden');
    diceContainer.classList.add('hidden');
    numberContainer.classList.add('hidden');
    winnerSection.classList.add('hidden');
    distancesContainer.classList.add('hidden');

    const colors = [
        '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4',
        '#ffeaa7', '#dfe6e9', '#fd79a8', '#6c5ce7',
        '#00cec9', '#e17055', '#0984e3', '#fdcb6e'
    ];

    let currentAngle = 0;
    const sliceAngle = (2 * Math.PI) / names.length;

    function drawWheelFrame(rotation) {
        ctx.clearRect(0, 0, wheelCanvas.width, wheelCanvas.height);
        
        const centerX = wheelCanvas.width / 2;
        const centerY = wheelCanvas.height / 2;
        const radius = Math.min(centerX, centerY) - 10;

        names.forEach((name, i) => {
            const startAngle = rotation + i * sliceAngle;
            const endAngle = startAngle + sliceAngle;

            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = colors[i % colors.length];
            ctx.fill();
            ctx.strokeStyle = '#0a0a1a';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(startAngle + sliceAngle / 2);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px Arial';
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 4;
            
            const textRadius = radius * 0.65;
            ctx.fillText(name, textRadius, 5);
            ctx.restore();
        });

        ctx.beginPath();
        ctx.arc(centerX, centerY, 25, 0, 2 * Math.PI);
        ctx.fillStyle = '#0a0a1a';
        ctx.fill();
        ctx.strokeStyle = '#00d2d3';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(centerX + radius + 5, centerY);
        ctx.lineTo(centerX + radius - 15, centerY - 10);
        ctx.lineTo(centerX + radius - 15, centerY + 10);
        ctx.closePath();
        ctx.fillStyle = '#ff6b6b';
        ctx.fill();
    }

    const totalRotations = 5 + Math.random() * 3;
    const targetAngle = currentAngle + totalRotations * 2 * Math.PI;
    const duration = 4000;
    const startTime = Date.now();

    function animate() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        const rotation = currentAngle + (targetAngle - currentAngle) * eased;

        drawWheelFrame(rotation);

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            currentAngle = targetAngle % (2 * Math.PI);
            
            const normalizedAngle = (2 * Math.PI - (currentAngle % (2 * Math.PI))) % (2 * Math.PI);
            const winnerIndex = Math.floor(normalizedAngle / sliceAngle) % names.length;
            
            showWinner(names[winnerIndex]);
        }
    }

    animate();
}

function drawDice(names) {
    wheelContainer.classList.add('hidden');
    diceContainer.classList.remove('hidden');
    numberContainer.classList.add('hidden');
    winnerSection.classList.add('hidden');
    distancesContainer.classList.add('hidden');

    const dice = document.getElementById('dice');
    dice.classList.add('rolling');

    const diceEmojis = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    let count = 0;
    const maxCount = 30;

    const interval = setInterval(() => {
        dice.textContent = diceEmojis[Math.floor(Math.random() * 6)];
        count++;

        if (count >= maxCount) {
            clearInterval(interval);
            dice.classList.remove('rolling');
            
            const winnerIndex = Math.floor(Math.random() * names.length);
            showWinner(names[winnerIndex]);
        }
    }, 80);
}

function drawNumber(names) {
    isDrawing = true;
    drawBtn.disabled = true;
    resultSection.classList.remove('hidden');
    
    wheelContainer.classList.add('hidden');
    diceContainer.classList.add('hidden');
    numberContainer.classList.remove('hidden');
    winnerSection.classList.add('hidden');
    distancesContainer.classList.add('hidden');

    const display = document.getElementById('numberDisplay');
    display.classList.add('counting');

    const from = parseInt(rangeFrom.value) || 1;
    const to = parseInt(rangeTo.value) || 100;
    
    if (from >= to) {
        alert('הטווח חייב להיות תקין!');
        isDrawing = false;
        drawBtn.disabled = false;
        return;
    }

    const numbers = names.map(name => ({
        name,
        num: parseInt(participantNumbers[name])
    }));

    let count = 0;
    const maxCount = 40;

    const interval = setInterval(() => {
        display.textContent = Math.floor(Math.random() * (to - from + 1)) + from;
        count++;

        if (count >= maxCount) {
            clearInterval(interval);
            display.classList.remove('counting');
            
            const drawnNumber = Math.floor(Math.random() * (to - from + 1)) + from;
            display.textContent = drawnNumber;
            
            setTimeout(() => {
                showNumberResult(names, numbers, drawnNumber);
            }, 500);
        }
    }, 80);
}

function showNumberResult(names, numbers, drawnNumber) {
    const withDistances = numbers.map(n => ({
        ...n,
        distance: Math.abs(n.num - drawnNumber)
    }));
    
    withDistances.sort((a, b) => a.distance - b.distance);
    
    distancesContainer.classList.remove('hidden');
    distancesList.innerHTML = withDistances.map((n, i) => `
        <div class="distance-item ${i === 0 ? 'winner' : ''}">
            <span class="distance-name">${n.name}</span>
            <div class="distance-numbers">
                <span>בחר: ${n.num}</span>
                <span>↔</span>
                <span>יצא: ${drawnNumber}</span>
                <span class="distance-value">${n.distance === 0 ? 'מושלם!' : `距离 ${n.distance}`}</span>
            </div>
        </div>
    `).join('');
    
    const winner = withDistances[0];
    
    setTimeout(() => {
        winnerSection.classList.remove('hidden');
        winnerName.textContent = winner.name;
        winnerDetails.textContent = `בחר ${winner.num} | המספר: ${drawnNumber} | מרחק: ${winner.distance}`;
        document.querySelector('.winner-title').textContent = 'ההזוכה הוא:';
        document.querySelector('.winner-crown').textContent = '👑';
        isDrawing = false;
        drawBtn.disabled = false;
    }, 800);
}

function showWinner(name) {
    setTimeout(() => {
        winnerSection.classList.remove('hidden');
        winnerName.textContent = name;
        winnerDetails.textContent = '';
        document.querySelector('.winner-title').textContent = 'ההזוכה הוא:';
        document.querySelector('.winner-crown').textContent = '👑';
        isDrawing = false;
        drawBtn.disabled = false;
    }, 500);
}

function resetDraw() {
    resultSection.classList.add('hidden');
    winnerSection.classList.add('hidden');
    wheelContainer.classList.add('hidden');
    diceContainer.classList.add('hidden');
    numberContainer.classList.add('hidden');
    distancesContainer.classList.add('hidden');
    isDrawing = false;
    drawBtn.disabled = false;
}