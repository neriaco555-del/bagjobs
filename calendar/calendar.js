const monthNames = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

const GEO_MAP = {
    'tel aviv': 293397, 'תל אביב': 293397,
    'jerusalem': 281184, 'ירושלים': 281184,
    'haifa': 294801, 'חיפה': 294801,
    'beer sheva': 295277, 'באר שבע': 295277,
    'eilat': 294785, 'אילת': 294785,
    'netanya': 294072, 'נתניה': 294072,
    'petah tikva': 293958, 'פתח תקווה': 293958,
    'ashdod': 295530, 'אשדוד': 295530,
    'rishon lezion': 293704, 'ראשון לציון': 293704,
    'holon': 294798, 'חולון': 294798,
    'bat yam': 295541, 'בת ים': 295541,
    'herzliya': 294801, 'הרצליה': 294801,
    'kfar saba': 294591, 'כפר סבא': 294591,
    'raanana': 294068, 'רעננה': 294068,
    'rehovot': 293703, 'רחובות': 293703,
    'ashkelon': 295531, 'אשקלון': 295531,
    'nahariya': 294117, 'נהריה': 294117,
    'tiberias': 293321, 'טבריה': 293321,
    'dimona': 295334, 'דימונה': 295334,
    'new york': 5128581, 'ניו יורק': 5128581,
    'london': 2643743, 'לונדון': 2643743,
    'paris': 2988507, 'פריז': 2988507,
    'berlin': 2950159, 'ברלין': 2950159,
};

let currentYear, currentMonth;
let selectedDate = null;
let userLat = 32.0853, userLon = 34.7818, userCity = 'תל אביב';
let userGeoNameId = 293397;
let monthHebcalData = {};

const calendarDays = document.getElementById('calendarDays');
const hebrewMonthYear = document.getElementById('hebrewMonthYear');
const gregorianMonthYear = document.getElementById('gregorianMonthYear');
const zmanimGrid = document.getElementById('zmanimGrid');
const todayInfo = document.getElementById('todayInfo');
const locationName = document.getElementById('locationName');
const locationModal = document.getElementById('locationModal');
const citySearch = document.getElementById('citySearch');
const cityResults = document.getElementById('cityResults');

function findGeoNameId(cityName) {
    const lower = cityName.toLowerCase().trim();
    if (GEO_MAP[lower]) return GEO_MAP[lower];
    for (const [key, val] of Object.entries(GEO_MAP)) {
        if (lower.includes(key) || key.includes(lower)) return val;
    }
    return 293397;
}

function init() {
    const saved = localStorage.getItem('calendarLocation');
    if (saved) {
        const loc = JSON.parse(saved);
        userLat = loc.lat; userLon = loc.lon;
        userCity = loc.city;
        userGeoNameId = loc.geonameid || findGeoNameId(loc.city);
    }
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    selectedDate = now;
    updateLocationDisplay();
    setupEvents();
    loadShabbatBanner();
    loadParshiot();
    renderCalendar();
    detectLocation();
}

function detectLocation() {
    if (localStorage.getItem('calendarLocation')) return;
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            userLat = pos.coords.latitude;
            userLon = pos.coords.longitude;
            reverseGeocode(userLat, userLon);
        }, () => {}, { timeout: 5000 }
    );
}

function reverseGeocode(lat, lon) {
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=he`)
        .then(r => r.json())
        .then(data => {
            userCity = data.address.city || data.address.town || data.address.village || data.address.state || 'מיקומי';
            userGeoNameId = findGeoNameId(userCity);
            updateLocationDisplay(); saveLocation();
            loadShabbatBanner(); loadParshiot(); renderCalendar();
        }).catch(() => {});
}

function updateLocationDisplay() { locationName.textContent = `📍 ${userCity}`; }
function saveLocation() {
    localStorage.setItem('calendarLocation', JSON.stringify({ lat: userLat, lon: userLon, city: userCity, geonameid: userGeoNameId }));
}

function setupEvents() {
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar();
    });
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar();
    });
    document.getElementById('changeLocationBtn').addEventListener('click', () => locationModal.classList.remove('hidden'));
    document.getElementById('closeModal').addEventListener('click', () => locationModal.classList.add('hidden'));
    locationModal.addEventListener('click', (e) => { if (e.target === locationModal) locationModal.classList.add('hidden'); });

    document.querySelectorAll('.city-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            userLat = parseFloat(btn.dataset.lat); userLon = parseFloat(btn.dataset.lon);
            userCity = btn.dataset.name;
            userGeoNameId = parseInt(btn.dataset.geo) || findGeoNameId(btn.dataset.name);
            saveLocation(); updateLocationDisplay();
            locationModal.classList.add('hidden');
            loadShabbatBanner(); loadParshiot(); renderCalendar();
        });
    });

    let searchTimeout;
    citySearch.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        const q = citySearch.value.trim();
        if (q.length < 2) { cityResults.innerHTML = ''; return; }
        searchTimeout = setTimeout(() => searchCity(q), 300);
    });
}

function searchCity(q) {
    fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=8&accept-language=he`)
        .then(r => r.json())
        .then(results => {
            cityResults.innerHTML = results.map(r => {
                const name = r.display_name.split(',')[0];
                return `<div class="city-result-item" data-lat="${r.lat}" data-lon="${r.lon}" data-name="${name}">${name} - ${r.display_name.split(',').slice(1, 3).join(',')}</div>`;
            }).join('');
            cityResults.querySelectorAll('.city-result-item').forEach(item => {
                item.addEventListener('click', () => {
                    userLat = parseFloat(item.dataset.lat); userLon = parseFloat(item.dataset.lon);
                    userCity = item.dataset.name;
                    userGeoNameId = findGeoNameId(item.dataset.name);
                    saveLocation(); updateLocationDisplay();
                    locationModal.classList.add('hidden');
                    cityResults.innerHTML = ''; citySearch.value = '';
                    loadShabbatBanner(); loadParshiot(); renderCalendar();
                });
            });
        }).catch(() => {});
}

/* ===== SHABBAT BANNER ===== */
async function loadShabbatBanner() {
    try {
        const resp = await fetch(`https://www.hebcal.com/shabbat?cfg=json&geo=geoname&geonameid=${userGeoNameId}&m=50`);
        const data = await resp.json();
        if (!data.items) return;

        let candleTime = '', havdalahTime = '', parsha = '', shabbatDate = '';
        data.items.forEach(item => {
            if (item.category === 'candles') {
                candleTime = item.title.replace('Candle lighting: ', '');
                shabbatDate = item.date.substring(0, 10);
            } else if (item.category === 'havdalah') {
                havdalahTime = item.title.replace('Havdalah', '').replace(/\(\d+ min\)/, '').replace(':', '').trim();
            } else if (item.category === 'parashat' || item.category === 'parshat-hashavua') {
                parsha = item.hebrew || item.title;
            } else if (item.category === 'holiday' && item.subcat === 'shabbat') {
                if (!parsha) parsha = item.hebrew || item.title;
            }
        });

        document.getElementById('shabbatParsha').textContent = parsha || 'שבת';
        if (shabbatDate) {
            const d = new Date(shabbatDate);
            document.getElementById('shabbatDate').textContent = `שבת ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
        }
        document.getElementById('shabbatEntry').textContent = candleTime || '--:--';
        document.getElementById('shabbatExit').textContent = havdalahTime || '--:--';
    } catch (e) {}
}

/* ===== PARSHA LIST ===== */
async function loadParshiot() {
    const list = document.getElementById('parshaList');
    list.innerHTML = '<div class="loading">טוען פרשות...</div>';

    try {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const resp = await fetch(`https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&nx=on&year=${year}&month=${month}&ss=on&mf=on&c=on&geo=geoname&geonameid=${userGeoNameId}&M=on&s=on`);
        const data = await resp.json();

        const parshiot = [];
        let currentParsha = null;

        (data.items || []).forEach(item => {
            if (item.category === 'parashat' || item.category === 'parshat-hashavua') {
                const parshaName = item.hebrew || item.title;
                const dateStr = item.date ? item.date.substring(0, 10) : '';
                parshiot.push({ name: parshaName, date: dateStr, candle: null, havdalah: null });
            } else if (item.category === 'candles') {
                const time = item.title.replace('Candle lighting: ', '');
                const dateStr = item.date ? item.date.substring(0, 10) : '';
                const lastParsha = parshiot[parshiot.length - 1];
                if (lastParsha && !lastParsha.candle) lastParsha.candle = time;
            } else if (item.category === 'havdalah') {
                const time = item.title.replace('Havdalah', '').replace(/\(\d+ min\)/, '').replace(':', '').trim();
                const lastParsha = parshiot[parshiot.length - 1];
                if (lastParsha && !lastParsha.havdalah) lastParsha.havdalah = time;
            } else if (item.category === 'holiday' && item.subcat === 'shabbat') {
                const parshaName = item.hebrew || item.title;
                const dateStr = item.date ? item.date.substring(0, 10) : '';
                if (!parshiot.find(p => p.date === dateStr)) {
                    parshiot.push({ name: parshaName, date: dateStr, candle: null, havdalah: null });
                }
            }
        });

        if (parshiot.length === 0) {
            list.innerHTML = '<div class="loading">לא נמצאו פרשות לחודש זה</div>';
            return;
        }

        list.innerHTML = parshiot.map((p, i) => {
            const d = new Date(p.date);
            const dateDisplay = `${d.getDate()}/${d.getMonth() + 1}`;
            return `
                <div class="parsha-card" data-index="${i}">
                    <div class="parsha-name">${p.name}</div>
                    <div class="parsha-date">${dateDisplay}</div>
                    <div class="parsha-times">
                        <span class="parsha-candle">🕯️ ${p.candle || '--:--'}</span>
                        <span class="parsha-havdalah">✨ ${p.havdalah || '--:--'}</span>
                    </div>
                </div>
            `;
        }).join('');

        list.querySelectorAll('.parsha-card').forEach(card => {
            card.addEventListener('click', () => {
                list.querySelectorAll('.parsha-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                showParshaDetail(parshiot[parseInt(card.dataset.index)]);
            });
        });

    } catch (e) {
        list.innerHTML = '<div class="loading">שגיאה בטעינת פרשות</div>';
    }
}

async function showParshaDetail(parsha) {
    const detail = document.getElementById('parshaDetail');
    detail.classList.add('visible');
    document.getElementById('parshaDetailTitle').textContent = parsha.name;

    const d = new Date(parsha.date);
    document.getElementById('parshaDetailDate').textContent = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
    document.getElementById('parshaDetailCandle').textContent = parsha.candle || '--:--';
    document.getElementById('parshaDetailHavdalah').textContent = parsha.havdalah || '--:--';

    try {
        const sunData = await fetch(`https://api.sunrise-sunset.org/json?lat=${userLat}&lng=${userLon}&date=${parsha.date}&formatted=0`).then(r => r.json());
        if (sunData.results) {
            document.getElementById('parshaDetailSunrise').textContent = fmtTime(new Date(sunData.results.sunrise));
            document.getElementById('parshaDetailSunset').textContent = fmtTime(new Date(sunData.results.sunset));
        }
    } catch (e) {
        document.getElementById('parshaDetailSunrise').textContent = '--:--';
        document.getElementById('parshaDetailSunset').textContent = '--:--';
    }
}

/* ===== CALENDAR RENDER ===== */
async function renderCalendar() {
    gregorianMonthYear.textContent = `${monthNames[currentMonth]} ${currentYear}`;
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    const prevLastDay = new Date(currentYear, currentMonth, 0).getDate();

    calendarDays.innerHTML = '';

    const monthKey = `${currentYear}-${currentMonth + 1}`;
    let hebData = monthHebcalData[monthKey];
    if (!hebData) {
        try {
            const resp = await fetch(`https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&nx=on&year=${currentYear}&month=${currentMonth + 1}&ss=on&mf=on&c=on&geo=geoname&geonameid=${userGeoNameId}&M=on&s=on`);
            const data = await resp.json();
            hebData = { items: data.items || [], byDate: {} };
            (data.items || []).forEach(item => {
                const dateStr = item.date ? item.date.substring(0, 10) : '';
                if (dateStr) {
                    if (!hebData.byDate[dateStr]) hebData.byDate[dateStr] = [];
                    hebData.byDate[dateStr].push(item);
                }
            });
            monthHebcalData[monthKey] = hebData;
        } catch (e) { hebData = { items: [], byDate: {} }; }
    }

    hebrewMonthYear.textContent = '';

    // Sunday-based: start from 0 = Sunday
    for (let i = 0; i < startDayOfWeek; i++) {
        const day = prevLastDay - startDayOfWeek + i + 1;
        calendarDays.appendChild(createDayCell(day, true, null));
    }

    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = date.getDay();
        const items = hebData.byDate[dateStr] || [];

        const cell = createDayCell(day, false, date);

        if (day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear()) {
            cell.classList.add('today');
        }
        if (dayOfWeek === 6) cell.classList.add('shabbat-day');
        if (dayOfWeek === 5) cell.classList.add('friday-day');
        if (selectedDate && day === selectedDate.getDate() && currentMonth === selectedDate.getMonth() && currentYear === selectedDate.getFullYear()) {
            cell.classList.add('selected');
        }

        const badges = getBadgesForDate(items, dayOfWeek, dateStr);
        badges.forEach(b => {
            const badge = document.createElement('div');
            badge.className = `day-badge ${b.cls}`;
            badge.textContent = b.text;
            badge.title = b.title || '';
            cell.appendChild(badge);
        });

        cell.addEventListener('click', () => {
            document.querySelectorAll('.day-cell.selected').forEach(c => c.classList.remove('selected'));
            cell.classList.add('selected');
            selectedDate = new Date(currentYear, currentMonth, day);
            loadZmanimForDate(selectedDate, items);
        });

        calendarDays.appendChild(cell);
    }

    const totalCells = startDayOfWeek + daysInMonth;
    const remainingCells = totalCells <= 35 ? 35 - totalCells : 42 - totalCells;
    for (let i = 1; i <= remainingCells; i++) {
        calendarDays.appendChild(createDayCell(i, true, null));
    }

    updateTodayInfo(hebData);
    if (selectedDate && selectedDate.getMonth() === currentMonth && selectedDate.getFullYear() === currentYear) {
        const selDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
        loadZmanimForDate(selectedDate, hebData.byDate[selDateStr] || []);
    }
}

function createDayCell(day, isOtherMonth, date) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    if (isOtherMonth) cell.classList.add('other-month');

    const num = document.createElement('div');
    num.className = 'day-num';
    num.textContent = day;
    cell.appendChild(num);

    const heb = document.createElement('div');
    heb.className = 'day-heb';
    cell.appendChild(heb);

    if (date) loadHebrewDateForCell(heb, date);

    return cell;
}

async function loadHebrewDateForCell(hebEl, date) {
    try {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const resp = await fetch(`https://www.hebcal.com/converter?cfg=json&date=${dateStr}&gy=${date.getFullYear()}&gm=${date.getMonth() + 1}&gd=${date.getDate()}`);
        const data = await resp.json();
        if (data.hebrew) hebEl.textContent = data.hebrew;
    } catch (e) {}
}

function getBadgesForDate(items, dayOfWeek, dateStr) {
    const badges = [];

    items.forEach(item => {
        if (item.category === 'candles') {
            const time = item.title.replace('Candle lighting: ', '');
            badges.push({ text: `🕯️ ${time}`, cls: 'badge-candle', title: 'כניסת שבת' });
        } else if (item.category === 'havdalah') {
            const time = item.title.replace('Havdalah', '').replace(/\(\d+ min\)/, '').replace(':', '').trim();
            badges.push({ text: `✨ ${time}`, cls: 'badge-shabbat', title: 'יציאת שבת' });
        } else if (item.category === 'parashat' || item.category === 'parshat-hashavua') {
            const name = item.hebrew || item.title;
            badges.push({ text: name, cls: 'badge-shabbat', title: name });
        } else if (item.category === 'holiday') {
            if (item.subcat !== 'shabbat') {
                const name = item.hebrew || item.title;
                badges.push({ text: name, cls: 'badge-holiday', title: name });
            }
        } else if (item.category === 'zmanim' && item.subcat === 'fast') {
            const time = item.date ? item.date.substring(11, 16) : '';
            const name = item.hebrew || item.title;
            badges.push({ text: `${name} ${time}`, cls: 'badge-fast', title: `${name} - סיום: ${time}` });
        } else if (item.category === 'roshchodesh') {
            badges.push({ text: 'ראש חודש', cls: 'badge-rosh-chodesh', title: 'ראש חודש' });
        }
    });

    return badges;
}

function updateTodayInfo(hebData) {
    const today = new Date();
    if (currentMonth === today.getMonth() && currentYear === today.getFullYear()) {
        const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        todayInfo.classList.add('visible');
        const items = hebData.byDate[dateStr] || [];
        let text = `היום: ${today.getDate()} ${monthNames[today.getMonth()]} ${today.getFullYear()}`;
        const holidays = items.filter(i => i.category === 'holiday').map(i => i.hebrew || i.title);
        if (holidays.length > 0) text += ` | ${holidays.join(', ')}`;
        todayInfo.textContent = text;
    } else {
        todayInfo.classList.remove('visible');
    }
}

/* ===== ZMANIM ===== */
async function loadZmanimForDate(date, monthItems) {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    const dayName = dayNames[date.getDay()];
    document.getElementById('selectedDateTitle').textContent = `זמני היום - ${dayName} ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    zmanimGrid.innerHTML = '<div class="loading">טוען...</div>';

    try {
        const sunData = await fetch(`https://api.sunrise-sunset.org/json?lat=${userLat}&lng=${userLon}&date=${dateStr}&formatted=0`).then(r => r.json());

        const zmanim = [];

        if (sunData.results) {
            const sunrise = new Date(sunData.results.sunrise);
            const sunset = new Date(sunData.results.sunset);
            const dayLength = sunData.results.day_length;

            zmanim.push({ label: '🌅 זריחה', value: fmtTime(sunrise), type: 'sunrise' });
            zmanim.push({ label: '🌅 שקיעה', value: fmtTime(sunset), type: 'sunset' });

            const h = Math.floor(dayLength / 3600);
            const m = Math.floor((dayLength % 3600) / 60);
            zmanim.push({ label: '⏱️ אורך היום', value: `${h}ש ${m}דק` });

            zmanim.push({ label: '🔅 עלות השחר', value: fmtTime(new Date(sunrise.getTime() - 72 * 60000)) });
            zmanim.push({ label: '📖 סוף זמן ק״ש', value: fmtTime(new Date(sunrise.getTime() + 3.5 * 3600000)) });
            zmanim.push({ label: '🙏 סוף זמן תפילה', value: fmtTime(new Date(sunrise.getTime() + 4.25 * 3600000)) });
            zmanim.push({ label: '📉 פלג המנחה', value: fmtTime(new Date(sunset.getTime() - 72 * 60000)) });
        }

        if (monthItems && monthItems.length > 0) {
            monthItems.forEach(item => {
                const itemDate = item.date ? item.date.substring(0, 10) : '';
                if (itemDate !== dateStr) return;
                if (item.category === 'candles') {
                    zmanim.push({ label: '🕯️ הדלקת נרות', value: item.title.replace('Candle lighting: ', ''), highlight: true });
                } else if (item.category === 'havdalah') {
                    zmanim.push({ label: '✨ הבדלה', value: item.title.replace('Havdalah', '').replace(/\(\d+ min\)/, '').replace(':', '').trim(), highlight: true });
                } else if (item.category === 'zmanim' && item.subcat === 'fast') {
                    const time = item.date ? item.date.substring(11, 16) : '';
                    zmanim.push({ label: '🕐 ' + (item.hebrew || item.title), value: time, highlight: true, holiday: true });
                } else if (item.category === 'holiday') {
                    zmanim.push({ label: '✡️ ' + (item.hebrew || item.title), value: '', highlight: true, holiday: true });
                }
            });
        }

        zmanimGrid.innerHTML = zmanim.map(z => {
            let cls = 'zman-item';
            if (z.highlight) cls += ' highlight';
            if (z.holiday) cls += ' holiday-item';
            if (z.type === 'sunrise') cls += ' sunrise-item';
            if (z.type === 'sunset') cls += ' sunset-item';
            return `<div class="${cls}"><span class="zman-label">${z.label}</span><span class="zman-value">${z.value}</span></div>`;
        }).join('');
    } catch (e) {
        zmanimGrid.innerHTML = '<div class="loading">שגיאה בטעינת נתונים</div>';
    }
}

function fmtTime(date) {
    if (typeof date === 'string') return date;
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

init();
