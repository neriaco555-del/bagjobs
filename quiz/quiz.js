/* ===== STATE ===== */
let quiz = {
    title: 'החידון שלי',
    description: '',
    pointsPerQuestion: 10,
    timePerQuestion: 0,
    shuffleAnswers: true,
    questions: [],
    design: {
        bgType: 'gradient',
        bgValue: 'linear-gradient(135deg, #1a1a2e, #16213e)',
        effect: 'none',
        transition: 'fade',
        answerStyle: 'glass',
        fontFamily: 'sans-serif'
    }
};

let editingQuestionIndex = -1;
let currentQuestionIndex = 0;
let quizState = { score: 0, answers: [], timer: null, timeLeft: 0 };

/* ===== DATA ===== */
const SOLID_COLORS = [
    '#1a1a2e', '#16213e', '#0f3460', '#1b1b2f', '#162447',
    '#1f1f38', '#2b2d42', '#1a1a1a', '#2d2d2d', '#0d1117',
    '#1e3a5f', '#2d1b69', '#1a3b4e', '#0d3b2e', '#3b1a4e',
    '#4a1942', '#2c003e', '#1a0033', '#0a1628', '#0b0e17'
];

const GRADIENTS = [
    'linear-gradient(135deg, #1a1a2e, #16213e)',
    'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
    'linear-gradient(135deg, #1a1a2e, #2d1b69)',
    'linear-gradient(135deg, #0d3b2e, #1a5c47)',
    'linear-gradient(135deg, #3b1a4e, #5c2d69)',
    'linear-gradient(135deg, #1a3b4e, #2d5c69)',
    'linear-gradient(135deg, #2c003e, #3d0066)',
    'linear-gradient(135deg, #0a1628, #1a3b4e)',
    'linear-gradient(135deg, #1e3a5f, #2d1b69)',
    'linear-gradient(135deg, #4a1942, #2c003e)',
    'linear-gradient(135deg, #0b0e17, #1a1a2e)',
    'linear-gradient(135deg, #1f1f38, #2b2d42)',
    'linear-gradient(135deg, #667eea, #764ba2)',
    'linear-gradient(135deg, #f093fb, #f5576c)',
    'linear-gradient(135deg, #4facfe, #00f2fe)',
    'linear-gradient(135deg, #43e97b, #38f9d7)',
    'linear-gradient(135deg, #fa709a, #fee140)',
    'linear-gradient(135deg, #a18cd1, #fbc2eb)',
    'linear-gradient(135deg, #fccb90, #d57eeb)',
    'linear-gradient(135deg, #e0c3fc, #8ec5fc)'
];

const BG_IMAGES = [
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800',
    'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800',
    'https://images.unsplash.com/photo-1507400492013-162706c8c05e?w=800',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
    'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=800',
    'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=800'
];

const EFFECTS = [
    { id: 'none', name: 'ללא אפקט', icon: '❌' },
    { id: 'particles', name: 'חלקיקים', icon: '✨' },
    { id: 'stars', name: 'כוכבים', icon: '⭐' },
    { id: 'snow', name: 'שלג', icon: '❄️' },
    { id: 'confetti', name: 'קונפטי', icon: '🎉' },
    { id: 'fireflies', name: '	fireflies', icon: '🪲' },
    { id: 'matrix', name: 'מטריקס', icon: '🟢' },
    { id: 'bubbles', name: 'בועות', icon: '🫧' }
];

const TRANSITIONS = [
    { id: 'fade', name: 'דעיכה', icon: '🌅' },
    { id: 'slide', name: 'החלקה', icon: '➡️' },
    { id: 'zoom', name: 'הגדלה', icon: '🔍' },
    { id: 'flip', name: 'הפיכה', icon: '🔄' },
    { id: 'bounce', name: 'קפיצה', icon: '🏀' }
];

const ANSWER_STYLES = [
    { id: 'glass', name: 'זכוכית', preview: 'rgba(255,255,255,0.08)' },
    { id: 'solid', name: 'מוצק', preview: 'rgba(129,140,248,0.3)' },
    { id: 'outline', name: 'מתאר', preview: 'transparent' },
    { id: 'gradient', name: 'גרדיאנט', preview: 'linear-gradient(135deg, rgba(129,140,248,0.3), rgba(99,102,241,0.3))' }
];

const FONTS = [
    { id: 'sans-serif', name: 'רגיל', style: 'sans-serif' },
    { id: 'serif', name: 'serif', style: 'serif' },
    { id: 'mono', name: 'מקצועי', style: 'monospace' },
    { id: 'cursive', name: '手写', style: 'cursive' }
];

/* ===== INIT ===== */
function init() {
    renderColorGrid();
    renderGradientGrid();
    renderImageGrid();
    renderEffects();
    renderTransitions();
    renderAnswerStyles();
    renderFonts();
    loadFromStorage();
    renderQuestions();
    updateQuestionCount();
}

/* ===== TABS ===== */
function showTab(tab) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('tab' + tab.charAt(0).toUpperCase() + tab.slice(1)).classList.add('active');
    document.getElementById('btn' + tab.charAt(0).toUpperCase() + tab.slice(1)).classList.add('active');
    if (tab === 'preview') startPreview();
}

/* ===== DESIGN RENDERERS ===== */
function renderColorGrid() {
    const grid = document.getElementById('solidColors');
    grid.innerHTML = SOLID_COLORS.map(c =>
        `<div class="color-swatch${quiz.design.bgValue === c ? ' active' : ''}" style="background:${c}" onclick="selectBg('solid','${c}')"></div>`
    ).join('');
}

function renderGradientGrid() {
    const grid = document.getElementById('gradients');
    grid.innerHTML = GRADIENTS.map(g =>
        `<div class="color-swatch${quiz.design.bgValue === g ? ' active' : ''}" style="background:${g}" onclick="selectBg('gradient','${g.replace(/'/g, "\\'")}')"></div>`
    ).join('');
}

function renderImageGrid() {
    const grid = document.getElementById('bgImages');
    grid.innerHTML = BG_IMAGES.map((img, i) =>
        `<div class="image-option${quiz.design.bgValue === `url(${img})` ? ' active' : ''}" style="background-image:url(${img})" onclick="selectBg('image','${img}')"></div>`
    ).join('');
}

function renderEffects() {
    const grid = document.getElementById('effectsGrid');
    grid.innerHTML = EFFECTS.map(e =>
        `<div class="effect-option${quiz.design.effect === e.id ? ' active' : ''}" onclick="selectEffect('${e.id}')">
            <div class="effect-icon">${e.icon}</div>
            <div class="effect-name">${e.name}</div>
        </div>`
    ).join('');
}

function renderTransitions() {
    const grid = document.getElementById('transitionsGrid');
    grid.innerHTML = TRANSITIONS.map(t =>
        `<div class="transition-option${quiz.design.transition === t.id ? ' active' : ''}" onclick="selectTransition('${t.id}')">
            <div class="transition-icon">${t.icon}</div>
            <div class="transition-name">${t.name}</div>
        </div>`
    ).join('');
}

function renderAnswerStyles() {
    const grid = document.getElementById('answerStyles');
    grid.innerHTML = ANSWER_STYLES.map(s => {
        const bg = s.id === 'gradient' ? s.preview : s.id === 'outline' ? 'transparent' : s.preview;
        const border = s.id === 'outline' ? '2px solid rgba(255,255,255,0.3)' : 'none';
        return `<div class="answer-style${quiz.design.answerStyle === s.id ? ' active' : ''}" onclick="selectAnswerStyle('${s.id}')">
            <div class="effect-name">${s.name}</div>
            <div class="answer-preview" style="background:${bg};border:${border}">דוגמה לתשובה</div>
        </div>`;
    }).join('');
}

function renderFonts() {
    const grid = document.getElementById('fontOptions');
    grid.innerHTML = FONTS.map(f =>
        `<div class="font-option${quiz.design.fontFamily === f.id ? ' active' : ''}" onclick="selectFont('${f.id}')" style="font-family:${f.style}">
            <div style="font-size:1.2rem;margin-bottom:4px">אבדג</div>
            <div class="effect-name">${f.name}</div>
        </div>`
    ).join('');
}

/* ===== DESIGN SELECTIONS ===== */
function selectBg(type, value) {
    if (type === 'image') quiz.design.bgValue = `url(${value})`;
    else quiz.design.bgValue = value;
    quiz.design.bgType = type;
    renderColorGrid(); renderGradientGrid(); renderImageGrid();
    saveToStorage();
}

function selectEffect(id) { quiz.design.effect = id; renderEffects(); saveToStorage(); }
function selectTransition(id) { quiz.design.transition = id; renderTransitions(); saveToStorage(); }
function selectAnswerStyle(id) { quiz.design.answerStyle = id; renderAnswerStyles(); saveToStorage(); }
function selectFont(id) { quiz.design.fontFamily = id; renderFonts(); saveToStorage(); }

function applyCustomColor() {
    const color = document.getElementById('customBgColor').value;
    quiz.design.bgValue = color;
    quiz.design.bgType = 'solid';
    renderColorGrid(); renderGradientGrid(); renderImageGrid();
    saveToStorage();
}

/* ===== FILE UPLOAD ===== */
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('הקובץ גדול מדי - עד 5MB'); return; }
    if (!file.type.startsWith('image/')) { alert('רק קבצי תמונה מותרים'); return; }

    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        quiz.design.bgValue = `url(${dataUrl})`;
        quiz.design.bgType = 'image';
        quiz.design.uploadedImage = dataUrl;

        document.getElementById('uploadPreviewImg').src = dataUrl;
        document.getElementById('uploadPreview').classList.add('visible');
        document.getElementById('uploadArea').style.display = 'none';

        renderColorGrid(); renderGradientGrid(); renderImageGrid();
        saveToStorage();
    };
    reader.readAsDataURL(file);
}

function removeUploadedImage() {
    quiz.design.uploadedImage = null;
    quiz.design.bgValue = 'linear-gradient(135deg, #1a1a2e, #16213e)';
    quiz.design.bgType = 'gradient';

    document.getElementById('uploadPreview').classList.remove('visible');
    document.getElementById('uploadArea').style.display = '';
    document.getElementById('fileInput').value = '';

    renderColorGrid(); renderGradientGrid(); renderImageGrid();
    saveToStorage();
}

// Drag & Drop
const uploadArea = document.getElementById('uploadArea');
if (uploadArea) {
    uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('dragging'); });
    uploadArea.addEventListener('dragleave', () => { uploadArea.classList.remove('dragging'); });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragging');
        const file = e.dataTransfer.files[0];
        if (file) {
            const input = document.getElementById('fileInput');
            const dt = new DataTransfer();
            dt.items.add(file);
            input.files = dt.files;
            handleFileUpload({ target: input });
        }
    });
}

/* ===== QUESTIONS ===== */
function addQuestion() {
    editingQuestionIndex = -1;
    document.getElementById('modalTitle').textContent = 'הוסף שאלה';
    document.getElementById('questionText').value = '';
    document.getElementById('questionExplanation').value = '';
    document.getElementById('questionPoints').value = quiz.pointsPerQuestion;
    setQuestionType('multiple');
    editingQuestionIndex = -1;
    initAnswersEditor([]);
    document.getElementById('questionModal').classList.remove('hidden');
}

function editQuestion(index) {
    const q = quiz.questions[index];
    editingQuestionIndex = index;
    document.getElementById('modalTitle').textContent = 'ערוך שאלה';
    document.getElementById('questionText').value = q.text;
    document.getElementById('questionExplanation').value = q.explanation || '';
    document.getElementById('questionPoints').value = q.points || quiz.pointsPerQuestion;
    setQuestionType(q.type || 'multiple');
    initAnswersEditor(q.answers || []);
    document.getElementById('questionModal').classList.remove('hidden');
}

function closeQuestionModal() {
    document.getElementById('questionModal').classList.add('hidden');
}

function setQuestionType(type) {
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.type-btn[data-type="${type}"]`).classList.add('active');
    const section = document.getElementById('answersSection');
    if (type === 'truefalse') {
        section.style.display = 'none';
    } else {
        section.style.display = 'block';
    }
}

function initAnswersEditor(answers) {
    const list = document.getElementById('answersList');
    if (answers.length === 0) answers = [{ text: '', correct: true }, { text: '', correct: false }];
    list.innerHTML = answers.map((a, i) => createAnswerRow(a, i)).join('');
}

function createAnswerRow(answer, index) {
    return `<div class="answer-row">
        <input type="text" value="${escapeHtml(answer.text)}" placeholder="תשובה ${index + 1}" data-index="${index}">
        <label class="correct-check">
            <input type="radio" name="correctAnswer" ${answer.correct ? 'checked' : ''} onchange="setCorrectAnswer(${index})">
            ✅ נכונה
        </label>
        <button class="remove-answer" onclick="removeAnswer(${index})">✕</button>
    </div>`;
}

function addAnswer() {
    const list = document.getElementById('answersList');
    const index = list.children.length;
    list.insertAdjacentHTML('beforeend', createAnswerRow({ text: '', correct: false }, index));
}

function removeAnswer(index) {
    const list = document.getElementById('answersList');
    if (list.children.length <= 2) return;
    list.children[index].remove();
    reindexAnswers();
}

function setCorrectAnswer(index) {
    const rows = document.querySelectorAll('#answersList .answer-row');
    rows.forEach((r, i) => {
        r.querySelector('input[type="radio"]').checked = (i === index);
    });
}

function reindexAnswers() {
    const rows = document.querySelectorAll('#answersList .answer-row');
    rows.forEach((r, i) => {
        r.querySelector('input[type="text"]').dataset.index = i;
        r.querySelector('.remove-answer').setAttribute('onclick', `removeAnswer(${i})`);
        r.querySelector('input[type="radio"]').setAttribute('onchange', `setCorrectAnswer(${i})`);
    });
}

function saveQuestion() {
    const text = document.getElementById('questionText').value.trim();
    if (!text) { alert('הכנס את טקסט השאלה'); return; }

    const type = document.querySelector('.type-btn.active').dataset.type;
    let answers = [];

    if (type === 'truefalse') {
        answers = [
            { text: 'נכון', correct: true },
            { text: 'לא נכון', correct: false }
        ];
    } else {
        const rows = document.querySelectorAll('#answersList .answer-row');
        rows.forEach((row, i) => {
            const aText = row.querySelector('input[type="text"]').value.trim();
            const correct = row.querySelector('input[type="radio"]').checked;
            if (aText) answers.push({ text: aText, correct });
        });
        if (answers.length < 2) { alert('הוסף לפחות 2 תשובות'); return; }
        if (!answers.some(a => a.correct)) { alert('סמן תשובה נכונה'); return; }
    }

    const question = {
        text,
        type,
        answers,
        explanation: document.getElementById('questionExplanation').value.trim(),
        points: parseInt(document.getElementById('questionPoints').value) || quiz.pointsPerQuestion
    };

    if (editingQuestionIndex >= 0) {
        quiz.questions[editingQuestionIndex] = question;
    } else {
        quiz.questions.push(question);
    }

    closeQuestionModal();
    renderQuestions();
    updateQuestionCount();
    saveToStorage();
}

function deleteQuestion(index) {
    if (!confirm('למחוק את השאלה?')) return;
    quiz.questions.splice(index, 1);
    renderQuestions();
    updateQuestionCount();
    saveToStorage();
}

function moveQuestion(index, dir) {
    const newIndex = index + dir;
    if (newIndex < 0 || newIndex >= quiz.questions.length) return;
    [quiz.questions[index], quiz.questions[newIndex]] = [quiz.questions[newIndex], quiz.questions[index]];
    renderQuestions();
    saveToStorage();
}

function renderQuestions() {
    const list = document.getElementById('questionsList');
    if (quiz.questions.length === 0) {
        list.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>עדיין אין שאלות</p><p class="empty-sub">לחץ על "הוסף שאלה" כדי לה开始</p></div>`;
        return;
    }
    list.innerHTML = quiz.questions.map((q, i) => `
        <div class="question-card" onclick="editQuestion(${i})">
            <div class="question-card-header">
                <span class="question-number">שאלה ${i + 1}</span>
                <div class="question-card-actions">
                    <button onclick="event.stopPropagation();moveQuestion(${i},-1)" title="העלה">↑</button>
                    <button onclick="event.stopPropagation();moveQuestion(${i},1)" title="הורד">↓</button>
                    <button class="delete" onclick="event.stopPropagation();deleteQuestion(${i})" title="מחק">🗑️</button>
                </div>
            </div>
            <div class="question-card-text">${escapeHtml(q.text)}</div>
            <div class="question-card-answers">
                ${q.answers.map(a => `<span class="answer-chip${a.correct ? ' correct' : ''}">${escapeHtml(a.text)}</span>`).join('')}
            </div>
        </div>
    `).join('');
}

function updateQuestionCount() {
    document.getElementById('questionCount').textContent = quiz.questions.length;
}

/* ===== SETTINGS ===== */
document.getElementById('quizTitle').addEventListener('input', (e) => { quiz.title = e.target.value; saveToStorage(); });
document.getElementById('quizDesc').addEventListener('input', (e) => { quiz.description = e.target.value; saveToStorage(); });
document.getElementById('pointsPerQuestion').addEventListener('change', (e) => { quiz.pointsPerQuestion = parseInt(e.target.value); saveToStorage(); });
document.getElementById('timePerQuestion').addEventListener('change', (e) => { quiz.timePerQuestion = parseInt(e.target.value); saveToStorage(); });
document.getElementById('shuffleAnswers').addEventListener('change', (e) => { quiz.shuffleAnswers = e.target.checked; saveToStorage(); });

/* ===== PREVIEW / PLAY ===== */
function startPreview() {
    if (quiz.questions.length === 0) {
        document.getElementById('quizPreview').innerHTML = `<div class="preview-placeholder"><div class="empty-icon">📝</div><p>הוסף שאלות כדי לראות תצוגה מקדימה</p></div>`;
        return;
    }
    currentQuestionIndex = 0;
    quizState = { score: 0, answers: [], timer: null, timeLeft: 0 };
    showStartScreen();
}

function getBgStyle() {
    const d = quiz.design;
    if (d.bgType === 'image') return `background-image:${d.bgValue};background-size:cover;background-position:center`;
    return `background:${d.bgValue}`;
}

function getEffectHTML() {
    const effect = quiz.design.effect;
    if (effect === 'none') return '';
    let html = '<div class="effect-layer">';

    if (effect === 'particles') {
        for (let i = 0; i < 25; i++) {
            const size = Math.random() * 5 + 3;
            const left = Math.random() * 100;
            const delay = Math.random() * 8;
            const dur = Math.random() * 6 + 6;
            const opacity = Math.random() * 0.5 + 0.3;
            html += `<div class="fx-particle" style="width:${size}px;height:${size}px;left:${left}%;bottom:-10px;background:rgba(167,139,250,${opacity});animation-delay:${delay}s;animation-duration:${dur}s"></div>`;
        }
    } else if (effect === 'stars') {
        const starChars = ['★', '✦', '✧', '·'];
        for (let i = 0; i < 30; i++) {
            const left = Math.random() * 100;
            const top = Math.random() * 100;
            const delay = Math.random() * 4;
            const dur = Math.random() * 2 + 1.5;
            const size = Math.random() * 10 + 8;
            const ch = starChars[Math.floor(Math.random() * starChars.length)];
            html += `<div class="fx-star" style="left:${left}%;top:${top}%;font-size:${size}px;animation-delay:${delay}s;animation-duration:${dur}s">${ch}</div>`;
        }
    } else if (effect === 'snow') {
        for (let i = 0; i < 35; i++) {
            const size = Math.random() * 5 + 3;
            const left = Math.random() * 100;
            const delay = Math.random() * 10;
            const dur = Math.random() * 5 + 5;
            html += `<div class="fx-snow" style="width:${size}px;height:${size}px;left:${left}%;top:-10px;animation-delay:${delay}s;animation-duration:${dur}s"></div>`;
        }
    } else if (effect === 'confetti') {
        for (let i = 0; i < 30; i++) {
            const left = Math.random() * 100;
            const delay = Math.random() * 6;
            const dur = Math.random() * 4 + 4;
            const color = `hsl(${Math.random()*360},80%,60%)`;
            const w = Math.random() * 8 + 4;
            const h = Math.random() * 6 + 4;
            html += `<div class="fx-confetti" style="width:${w}px;height:${h}px;left:${left}%;top:-10px;background:${color};animation-delay:${delay}s;animation-duration:${dur}s;border-radius:1px"></div>`;
        }
    } else if (effect === 'fireflies') {
        for (let i = 0; i < 20; i++) {
            const left = Math.random() * 90 + 5;
            const top = Math.random() * 80 + 10;
            const delay = Math.random() * 5;
            const dur = Math.random() * 4 + 3;
            html += `<div class="fx-firefly" style="left:${left}%;top:${top}%;animation-delay:${delay}s;animation-duration:${dur}s"></div>`;
        }
    } else if (effect === 'matrix') {
        const chars = '01アイウエオカキクケコサシスセソ';
        for (let i = 0; i < 20; i++) {
            const left = Math.random() * 100;
            const delay = Math.random() * 5;
            const dur = Math.random() * 3 + 2;
            const ch = chars[Math.floor(Math.random() * chars.length)];
            html += `<div class="fx-matrix" style="left:${left}%;top:-20px;animation-delay:${delay}s;animation-duration:${dur}s;height:20px;display:flex;align-items:center;justify-content:center">${ch}</div>`;
        }
    } else if (effect === 'bubbles') {
        for (let i = 0; i < 20; i++) {
            const size = Math.random() * 20 + 8;
            const left = Math.random() * 100;
            const delay = Math.random() * 8;
            const dur = Math.random() * 6 + 6;
            html += `<div class="fx-bubble" style="width:${size}px;height:${size}px;left:${left}%;bottom:-20px;animation-delay:${delay}s;animation-duration:${dur}s"></div>`;
        }
    }

    html += '</div>';
    return html;
}

function getAnswerBtnStyle() {
    const style = quiz.design.answerStyle;
    switch(style) {
        case 'solid': return 'background:rgba(129,140,248,0.3);border-color:rgba(129,140,248,0.5)';
        case 'outline': return 'background:transparent;border-color:rgba(255,255,255,0.4)';
        case 'gradient': return 'background:linear-gradient(135deg,rgba(129,140,248,0.3),rgba(99,102,241,0.3));border-color:rgba(129,140,248,0.4)';
        default: return 'background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.15)';
    }
}

function showStartScreen() {
    const preview = document.getElementById('quizPreview');
    const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || quiz.pointsPerQuestion), 0);
    preview.innerHTML = `
        <div class="quiz-screen" style="${getBgStyle()};font-family:${quiz.design.fontFamily}">
            ${getEffectHTML()}
            <div class="quiz-start">
                <h2>${escapeHtml(quiz.title || 'החידון')}</h2>
                ${quiz.description ? `<p>${escapeHtml(quiz.description)}</p>` : ''}
                <div class="quiz-stats">
                    <div class="quiz-stat"><div class="quiz-stat-value">${quiz.questions.length}</div><div class="quiz-stat-label">שאלות</div></div>
                    <div class="quiz-stat"><div class="quiz-stat-value">${totalPoints}</div><div class="quiz-stat-label">נקודות</div></div>
                    ${quiz.timePerQuestion > 0 ? `<div class="quiz-stat"><div class="quiz-stat-value">${quiz.timePerQuestion}s</div><div class="quiz-stat-label">לכל שאלה</div></div>` : ''}
                </div>
                <br>
                <button class="start-btn" onclick="startQuiz()">🎯 התחל חידון</button>
            </div>
        </div>
    `;
}

function startQuiz() {
    currentQuestionIndex = 0;
    quizState = { score: 0, answers: [], timer: null, timeLeft: 0 };
    if (quiz.shuffleAnswers) {
        quiz.questions.forEach(q => { q._shuffled = shuffleArray([...q.answers]); });
    } else {
        quiz.questions.forEach(q => { q._shuffled = [...q.answers]; });
    }
    showQuestion();
}

function showQuestion() {
    const q = quiz.questions[currentQuestionIndex];
    const answers = q._shuffled || q.answers;
    const preview = document.getElementById('quizPreview');
    const transClass = `transition-${quiz.design.transition}`;

    let timerHTML = '';
    if (quiz.timePerQuestion > 0) {
        quizState.timeLeft = quiz.timePerQuestion;
        timerHTML = `<div class="question-timer" id="timerDisplay">${quizState.timeLeft}</div>`;
    }

    preview.innerHTML = `
        <div class="quiz-screen ${transClass}" style="${getBgStyle()};font-family:${quiz.design.fontFamily}">
            ${getEffectHTML()}
            <div class="quiz-question">
                <div class="question-progress">
                    ${quiz.questions.map((_, i) => `<div class="progress-dot${i === currentQuestionIndex ? ' current' : ''}${quizState.answers[i] !== undefined ? (quizState.answers[i] ? ' correct' : ' wrong') : ''}"></div>`).join('')}
                </div>
                ${timerHTML}
                <div class="question-text">${escapeHtml(q.text)}</div>
                <div class="answers-grid">
                    ${answers.map((a, i) => `
                        <button class="answer-btn" style="${getAnswerBtnStyle()}" onclick="selectAnswer(${i})" data-index="${i}">
                            ${escapeHtml(a.text)}
                        </button>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    if (quiz.timePerQuestion > 0) {
        clearInterval(quizState.timer);
        quizState.timer = setInterval(() => {
            quizState.timeLeft--;
            const display = document.getElementById('timerDisplay');
            if (display) {
                display.textContent = quizState.timeLeft;
                if (quizState.timeLeft <= 5) display.classList.add('urgent');
            }
            if (quizState.timeLeft <= 0) {
                clearInterval(quizState.timer);
                selectAnswer(-1);
            }
        }, 1000);
    }
}

function selectAnswer(answerIndex) {
    clearInterval(quizState.timer);
    const q = quiz.questions[currentQuestionIndex];
    const answers = q._shuffled || q.answers;
    const isCorrect = answerIndex >= 0 && answers[answerIndex].correct;

    if (isCorrect) quizState.score += (q.points || quiz.pointsPerQuestion);
    quizState.answers.push(isCorrect);

    // Highlight
    const btns = document.querySelectorAll('.answer-btn');
    btns.forEach((btn, i) => {
        btn.classList.add('disabled');
        if (answers[i].correct) btn.classList.add('correct');
        if (i === answerIndex && !isCorrect) btn.classList.add('wrong');
    });

    // Show explanation
    if (q.explanation) {
        const grid = document.querySelector('.answers-grid');
        grid.insertAdjacentHTML('afterend', `<div style="margin-top:20px;padding:14px;background:rgba(255,255,255,0.08);border-radius:10px;color:rgba(255,255,255,0.9);font-size:0.95rem">💡 ${escapeHtml(q.explanation)}</div>`);
    }

    // Update progress
    const dots = document.querySelectorAll('.progress-dot');
    dots[currentQuestionIndex].classList.remove('current');
    dots[currentQuestionIndex].classList.add(isCorrect ? 'correct' : 'wrong');

    setTimeout(() => {
        currentQuestionIndex++;
        if (currentQuestionIndex < quiz.questions.length) {
            showQuestion();
        } else {
            showResult();
        }
    }, 1500);
}

function showResult() {
    const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || quiz.pointsPerQuestion), 0);
    const correctCount = quizState.answers.filter(a => a).length;
    const wrongCount = quiz.questions.length - correctCount;
    const percentage = Math.round((quizState.score / totalPoints) * 100);
    const preview = document.getElementById('quizPreview');

    let scoreClass = 'poor', resultText = 'משתפר! 💪';
    if (percentage >= 80) { scoreClass = 'great'; resultText = 'נהדר! אתה אלוף! 🏆'; }
    else if (percentage >= 50) { scoreClass = 'good'; resultText = 'לא רע! יש מקום לשיפור 👍'; }

    preview.innerHTML = `
        <div class="quiz-screen" style="${getBgStyle()};font-family:${quiz.design.fontFamily}">
            ${getEffectHTML()}
            <div class="quiz-result">
                <div class="result-score ${scoreClass}">${percentage}%</div>
                <div class="result-text">${resultText}</div>
                <div class="result-breakdown">
                    <div class="result-item">
                        <div class="result-item-value" style="color:#06d6a0">${correctCount}</div>
                        <div class="result-item-label">נכונות</div>
                    </div>
                    <div class="result-item">
                        <div class="result-item-value" style="color:#ef476f">${wrongCount}</div>
                        <div class="result-item-label">שגויות</div>
                    </div>
                    <div class="result-item">
                        <div class="result-item-value" style="color:#ffd166">${quizState.score} / ${totalPoints}</div>
                        <div class="result-item-label">ניקוד</div>
                    </div>
                </div>
                <div class="result-actions">
                    <button class="start-btn" onclick="startQuiz()">🔄 שחק שוב</button>
                    <button class="start-btn" onclick="showStartScreen()">🏠 חזרה</button>
                </div>
            </div>
        </div>
    `;
}

/* ===== UTILS ===== */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function saveToStorage() {
    localStorage.setItem('quizBuilder', JSON.stringify(quiz));
}

function loadFromStorage() {
    const saved = localStorage.getItem('quizBuilder');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            quiz = { ...quiz, ...data, design: { ...quiz.design, ...data.design } };
            document.getElementById('quizTitle').value = quiz.title || '';
            document.getElementById('quizDesc').value = quiz.description || '';
            document.getElementById('pointsPerQuestion').value = quiz.pointsPerQuestion;
            document.getElementById('timePerQuestion').value = quiz.timePerQuestion;
            document.getElementById('shuffleAnswers').checked = quiz.shuffleAnswers;
            renderColorGrid(); renderGradientGrid(); renderImageGrid();
            renderEffects(); renderTransitions(); renderAnswerStyles(); renderFonts();

            // Restore uploaded image
            if (quiz.design.uploadedImage) {
                document.getElementById('uploadPreviewImg').src = quiz.design.uploadedImage;
                document.getElementById('uploadPreview').classList.add('visible');
                document.getElementById('uploadArea').style.display = 'none';
            }
        } catch (e) {}
    }
}

init();
