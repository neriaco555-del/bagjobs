let currentGoal = null;
let currentGoalName = '';

const expenses = {
    rent: 'rent',
    food: 'food',
    transport: 'transport',
    phone: 'phone',
    entertainment: 'entertainment',
    bills: 'bills',
    insurance: 'insurance',
    education: 'education',
    other: 'other'
};

const expenseColors = {
    rent: '#ff6b6b',
    food: '#4ecdc4',
    transport: '#45b7d1',
    phone: '#96ceb4',
    entertainment: '#ffeaa7',
    bills: '#fd79a8',
    insurance: '#6c5ce7',
    education: '#00cec9',
    other: '#e17055'
};

const expenseNames = {
    rent: 'שכירות',
    food: 'מזון',
    transport: 'תחבורה',
    phone: 'תקשורת',
    entertainment: 'בילויים',
    bills: 'חשבונות',
    insurance: 'ביטוחים',
    education: 'לימודים',
    other: 'נוספות'
};

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tabName + 'Tab').classList.add('active');
}

function calculate() {
    const income = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    
    let totalExpenses = 0;
    const expenseValues = {};
    
    Object.keys(expenses).forEach(key => {
        const value = parseFloat(document.getElementById(key).value) || 0;
        totalExpenses += value;
        expenseValues[key] = value;
    });
    
    const savingsRate = parseFloat(document.getElementById('savingsRate').value) || 0;
    document.getElementById('savingsRateValue').textContent = savingsRate + '%';
    
    const monthlySavingsFromRate = income * (savingsRate / 100);
    const balance = income - totalExpenses;
    const monthlySavings = Math.max(0, Math.min(monthlySavingsFromRate, balance));
    
    document.getElementById('monthlySavings').textContent = formatCurrency(monthlySavings);
    
    document.getElementById('resultIncome').textContent = formatCurrency(income);
    document.getElementById('resultExpenses').textContent = formatCurrency(totalExpenses);
    document.getElementById('resultSavings').textContent = formatCurrency(monthlySavings);
    document.getElementById('resultBalance').textContent = formatCurrency(balance);
    
    document.getElementById('resultBalance').style.color = balance >= 0 ? '#38ef7d' : '#ff6b6b';
    
    drawExpenseChart(expenseValues);
    
    const goal = parseFloat(document.getElementById('savingsGoal').value) || 0;
    calculateProjections(monthlySavings, goal);
}

function formatCurrency(amount) {
    return '₪' + Math.round(amount).toLocaleString('he-IL');
}

function drawExpenseChart(expenseValues) {
    const canvas = document.getElementById('expenseChart');
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const total = Object.values(expenseValues).reduce((a, b) => a + b, 0);
    
    if (total === 0) {
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.fillStyle = '#666';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('אין הוצאות', centerX, centerY);
        return;
    }
    
    let currentAngle = -Math.PI / 2;
    
    Object.entries(expenseValues).forEach(([key, value]) => {
        if (value === 0) return;
        
        const sliceAngle = (value / total) * 2 * Math.PI;
        
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = expenseColors[key];
        ctx.fill();
        
        ctx.strokeStyle = '#0a0a1a';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        currentAngle += sliceAngle;
    });
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#0a0a1a';
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatCurrency(total), centerX, centerY - 10);
    ctx.font = '12px Arial';
    ctx.fillStyle = '#aaa';
    ctx.fillText('סה"כ הוצאות', centerX, centerY + 15);
    
    const legend = document.getElementById('chartLegend');
    legend.innerHTML = Object.entries(expenseValues)
        .filter(([_, value]) => value > 0)
        .map(([key, value]) => `
            <div class="legend-item">
                <span class="legend-color" style="background: ${expenseColors[key]}"></span>
                <span>${expenseNames[key]}: ${Math.round(value / total * 100)}%</span>
            </div>
        `).join('');
}

function calculateProjections(monthlySavings, goal) {
    document.getElementById('proj1Month').textContent = formatCurrency(monthlySavings);
    document.getElementById('proj3Months').textContent = formatCurrency(monthlySavings * 3);
    document.getElementById('proj6Months').textContent = formatCurrency(monthlySavings * 6);
    document.getElementById('proj1Year').textContent = formatCurrency(monthlySavings * 12);
    
    if (goal > 0 && monthlySavings > 0) {
        const monthsNeeded = Math.ceil(goal / monthlySavings);
        document.getElementById('projGoalTime').textContent = formatTime(monthsNeeded);
    } else if (goal > 0) {
        document.getElementById('projGoalTime').textContent = 'לא ניתן לחשב';
    } else {
        document.getElementById('projGoalTime').textContent = '-';
    }
}

function formatTime(months) {
    if (months < 1) return 'פחות מחודש';
    if (months === 1) return 'חודש אחד';
    if (months < 12) return `${months} חודשים`;
    
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    
    if (remainingMonths === 0) {
        return years === 1 ? 'שנה אחת' : `${years} שנים`;
    }
    
    return `${years} שנים ו${remainingMonths} חודשים`;
}

function selectGoal(amount, name) {
    currentGoal = amount;
    currentGoalName = name;
    
    document.querySelectorAll('.goal-card').forEach(card => card.classList.remove('selected'));
    event.currentTarget.classList.add('selected');
    
    const customInput = document.getElementById('customGoalInput');
    const goalResult = document.getElementById('goalResult');
    
    if (amount === null) {
        customInput.classList.remove('hidden');
        goalResult.classList.add('hidden');
    } else {
        customInput.classList.add('hidden');
        goalResult.classList.remove('hidden');
        
        document.getElementById('goalName').textContent = name;
        document.getElementById('goalAmount').textContent = amount.toLocaleString('he-IL');
        
        updateGoalTime();
    }
}

function updateGoalTime() {
    const income = parseFloat(document.getElementById('monthlyIncome').value) || 0;
    let totalExpenses = 0;
    
    Object.keys(expenses).forEach(key => {
        totalExpenses += parseFloat(document.getElementById(key).value) || 0;
    });
    
    const balance = income - totalExpenses;
    const savingsRate = parseFloat(document.getElementById('savingsRate').value) || 0;
    const monthlySavings = Math.max(0, Math.min(income * (savingsRate / 100), balance));
    
    let goal = currentGoal;
    if (goal === null) {
        goal = parseFloat(document.getElementById('customGoalAmount').value) || 0;
        if (goal > 0) {
            document.getElementById('goalName').textContent = 'מותאם אישית';
            document.getElementById('goalAmount').textContent = goal.toLocaleString('he-IL');
            document.getElementById('goalResult').classList.remove('hidden');
        } else {
            document.getElementById('goalResult').classList.add('hidden');
            return;
        }
    }
    
    if (goal > 0 && monthlySavings > 0) {
        const monthsNeeded = Math.ceil(goal / monthlySavings);
        document.getElementById('goalTime').textContent = formatTime(monthsNeeded);
        
        const progress = Math.min(100, (monthlySavings / goal) * 100 * 12);
        document.getElementById('goalProgress').style.width = Math.min(progress, 100) + '%';
        document.getElementById('goalProgressText').textContent = 
            `אם תחסוך ${formatCurrency(monthlySavings)} לחודש, אחרי שנה תגיע ל-${Math.min(100, Math.round(progress))}% מהיעד`;
    } else if (goal > 0) {
        document.getElementById('goalTime').textContent = 'הגדר יעד חיסכון';
        document.getElementById('goalProgress').style.width = '0%';
        document.getElementById('goalProgressText').textContent = 'הגדר אחוז חיסכון כדי לחשב';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    calculate();
});