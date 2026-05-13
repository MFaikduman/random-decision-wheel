/**
 * Karar Çarkı Uygulaması - Lüks Beyaz Tema
 * Statik HTML, CSS ve Vanilla JS
 */

// Lüks Premium Renk Paleti (Koyu ve Zengin Tonlar - Beyaz yazı okunabilmesi için)
const DEFAULT_OPTIONS = ["Pizza", "Burger", "Pasta", "Chicken", "Salad", "Sushi"];
const COLORS = [
    "#0f172a", // Koyu Slate / Siyah
    "#1e3a8a", // Derin Mavi
    "#b45309", // Zengin Kehribar (Altın tonu)
    "#064e3b", // Zümrüt Yeşili
    "#831843", // Gül Kurusu / Şarap Rengi
    "#312e81", // Derin İndigo
    "#701a75", // Koyu Mor
    "#0f766e"  // Derin Camgöbeği
];

// State (Durum)
let options = [];
let history = [];
let currentRotation = 0; 
let isSpinning = false;  

// Sürükleme (Drag) State
let isDragging = false;
let lastMoveTime = 0;
let lastMoveAngle = 0;
let angularVelocity = 0;

// DOM Elementleri
const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const optionInput = document.getElementById('option-input');
const addBtn = document.getElementById('add-btn');
const optionsList = document.getElementById('options-list');
const optionsCount = document.getElementById('options-count');
const spinBtn = document.getElementById('spin-btn');
const spinAgainBtn = document.getElementById('spin-again-btn');
const clearOptionsBtn = document.getElementById('clear-options-btn');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const resultModal = document.getElementById('result-modal');
const resultText = document.getElementById('result-text');
const closeModalBtn = document.getElementById('close-modal-btn');

function init() {
    loadOptions();
    loadHistory();
    renderOptions();
    renderHistory();
    
    // Canvas boyutlarını CSS'e uygun ayarla
    resizeCanvas();
    window.addEventListener('resize', () => {
        if(!isSpinning) resizeCanvas();
    });

    drawWheel();
    initDrag();
    
    // Event Listeners
    addBtn.addEventListener('click', handleAddOption);
    optionInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAddOption();
    });
    
    spinBtn.addEventListener('click', spinWheel);
    spinAgainBtn.addEventListener('click', () => {
        closeModal();
        // Küçük bir gecikme ile tekrar çevir
        setTimeout(spinWheel, 300); 
    });
    
    clearOptionsBtn.addEventListener('click', clearOptions);
    clearHistoryBtn.addEventListener('click', clearHistory);
    closeModalBtn.addEventListener('click', closeModal);
}

// Canvas piksel yoğunluğunu düzeltmek için (daha net çizim)
function resizeCanvas() {
    const parent = canvas.parentElement;
    const size = Math.min(parent.clientWidth, 500); 
    canvas.width = size * 2; // Retina ekranlar için 2x
    canvas.height = size * 2;
    drawWheel();
}

function getAngle(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(clientY - centerY, clientX - centerX) * 180 / Math.PI;
}

function initDrag() {
    const wrapper = document.querySelector('.wheel-wrapper');
    wrapper.style.cursor = 'grab';

    wrapper.addEventListener('mousedown', dragStart);
    wrapper.addEventListener('touchstart', dragStart, {passive: false});

    window.addEventListener('mousemove', dragMove);
    window.addEventListener('touchmove', dragMove, {passive: false});

    window.addEventListener('mouseup', dragEnd);
    window.addEventListener('touchend', dragEnd);
}

function dragStart(e) {
    if (isSpinning || options.length < 2) return;
    
    isDragging = true;
    document.querySelector('.wheel-wrapper').style.cursor = 'grabbing';
    canvas.style.transition = 'none';
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    lastMoveAngle = getAngle(clientX, clientY);
    lastMoveTime = Date.now();
    angularVelocity = 0;
}

function dragMove(e) {
    if (!isDragging) return;
    e.preventDefault(); 
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    const currentDragAngle = getAngle(clientX, clientY);
    
    let frameDelta = currentDragAngle - lastMoveAngle;
    if (frameDelta > 180) frameDelta -= 360;
    if (frameDelta < -180) frameDelta += 360;
    
    currentRotation += frameDelta;
    canvas.style.transform = `rotate(${currentRotation}deg)`;
    
    const now = Date.now();
    const dt = now - lastMoveTime;
    if (dt > 0) {
        angularVelocity = frameDelta / dt; 
    }
    
    lastMoveTime = now;
    lastMoveAngle = currentDragAngle;
}

function dragEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    document.querySelector('.wheel-wrapper').style.cursor = 'grab';
    
    // Yeterince hızlı kaydırıldıysa (flick) çarkı çevir
    if (Math.abs(angularVelocity) > 0.15) {
        let v = angularVelocity; 
        if (v > 3) v = 3;
        if (v < -3) v = -3;
        
        spinWheel(v);
    }
}

function loadOptions() {
    const saved = localStorage.getItem('kararCarki_options_v2');
    if (saved) {
        options = JSON.parse(saved);
    } else {
        const oldSaved = localStorage.getItem('kararCarki_options');
        if (oldSaved) {
            options = JSON.parse(oldSaved);
            localStorage.removeItem('kararCarki_options');
            saveOptions();
        } else {
            options = [...DEFAULT_OPTIONS];
        }
    }
}

function saveOptions() {
    localStorage.setItem('kararCarki_options_v2', JSON.stringify(options));
}

function loadHistory() {
    const saved = localStorage.getItem('kararCarki_history_v2');
    if (saved) {
        history = JSON.parse(saved);
    } else {
        const oldSaved = localStorage.getItem('kararCarki_history');
        if (oldSaved) {
            history = JSON.parse(oldSaved);
            localStorage.removeItem('kararCarki_history');
            saveHistory();
        }
    }
}

function saveHistory() {
    localStorage.setItem('kararCarki_history_v2', JSON.stringify(history));
}

function renderOptions() {
    optionsList.innerHTML = '';
    
    const percentage = options.length > 0 ? (100 / options.length) : 0;
    const percentText = Number.isInteger(percentage) ? percentage + "%" : percentage.toFixed(1) + "%";

    options.forEach((opt, index) => {
        const li = document.createElement('li');
        
        const span = document.createElement('span');
        span.textContent = opt;
        span.style.overflow = "hidden";
        span.style.textOverflow = "ellipsis";
        span.style.whiteSpace = "nowrap";
        
        const badge = document.createElement('span');
        badge.className = 'chance-badge';
        badge.textContent = percentText;
        
        const deleteBtn = document.createElement('button');
        // İkon yerine temiz bir çarpı işareti
        deleteBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        `;
        deleteBtn.className = 'delete-btn';
        deleteBtn.title = "Delete";
        deleteBtn.onclick = () => removeOption(index);
        
        li.appendChild(span);
        li.appendChild(badge);
        li.appendChild(deleteBtn);
        optionsList.appendChild(li);
    });
    
    optionsCount.textContent = `${options.length} options`;
    updateSpinButtonState();
}

function renderHistory() {
    historyList.innerHTML = '';
    const reversedHistory = [...history].reverse();
    
    if (reversedHistory.length === 0) {
        historyList.innerHTML = '<li style="justify-content:center; color:var(--text-secondary); background:transparent; border:none; box-shadow:none;">History is empty</li>';
        return;
    }

    reversedHistory.forEach(item => {
        const li = document.createElement('li');
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = item.name;
        
        const timeSpan = document.createElement('span');
        timeSpan.className = 'history-time';
        timeSpan.textContent = item.time;
        
        li.appendChild(nameSpan);
        li.appendChild(timeSpan);
        historyList.appendChild(li);
    });
}

function handleAddOption() {
    if (isSpinning) return;
    
    const text = optionInput.value.trim();
    if (!text) return;
    
    if (options.includes(text)) {
        alert("This option is already added.");
        return;
    }
    
    options.push(text);
    optionInput.value = '';
    saveOptions();
    renderOptions();
    drawWheel();
    
    // Listeyi en alta kaydır
    optionsList.scrollTop = optionsList.scrollHeight;
}

function removeOption(index) {
    if (isSpinning) return;
    options.splice(index, 1);
    saveOptions();
    renderOptions();
    drawWheel();
}

function clearOptions() {
    if (isSpinning || options.length === 0) return;
    if (confirm("Are you sure you want to clear all options?")) {
        options = [];
        saveOptions();
        renderOptions();
        drawWheel();
    }
}

function clearHistory() {
    if (history.length === 0) return;
    if (confirm("Are you sure you want to clear the history?")) {
        history = [];
        saveHistory();
        renderHistory();
    }
}

function updateSpinButtonState() {
    if (options.length < 2) {
        spinBtn.disabled = true;
        spinBtn.textContent = "Add at least 2 options";
    } else {
        if (!isSpinning) {
            spinBtn.disabled = false;
            spinBtn.textContent = "Spin the Wheel";
        }
    }
}

function drawWheel() {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 4; // Kenar boşluğu
    
    if (options.length === 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = "#f8fafc"; // Beyaz temada boşluk rengi
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#e2e8f0";
        ctx.stroke();
        
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "500 32px Inter, sans-serif";
        ctx.fillText("Add Options", centerX, centerY);
        return;
    }
    
    const sliceAngle = (2 * Math.PI) / options.length;
    
    options.forEach((opt, index) => {
        const startAngle = index * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        
        // Dilim
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        
        ctx.fillStyle = COLORS[index % COLORS.length];
        ctx.fill();
        
        // Temiz beyaz ayırıcı çizgiler
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        
        // Metin Çizimi
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 34px Inter, sans-serif";
        // Metnin daha okunaklı olması için hafif gölge
        ctx.shadowColor = "rgba(0,0,0,0.3)";
        ctx.shadowBlur = 4;
        
        let text = opt;
        if (text.length > 14) {
            text = text.substring(0, 14) + '...';
        }
        
        // Kenara doğru boşluk
        ctx.fillText(text, radius - 40, 0);
        ctx.restore();
    });
}

function spinWheel(velocity = 0) {
    if (typeof velocity !== 'number') {
        velocity = 0;
    }

    if (options.length < 2 || isSpinning) return;
    
    isSpinning = true;
    spinBtn.disabled = true;
    spinBtn.textContent = "Spinning...";
    
    const isClockwise = velocity >= 0;
    const winnerIndex = Math.floor(Math.random() * options.length);
    const sliceAngleDeg = 360 / options.length;
    const winnerMidpoint = (winnerIndex * sliceAngleDeg) + (sliceAngleDeg / 2);
    
    let targetRotation = 270 - winnerMidpoint;
    
    // Dilim içinde rastgele konum
    const offset = (Math.random() - 0.5) * (sliceAngleDeg * 0.7);
    targetRotation += offset;
    
    let remainder = targetRotation % 360;
    if (remainder < 0) remainder += 360;
    
    let diff = remainder - (currentRotation % 360);
    if (isClockwise && diff <= 0) diff += 360;
    if (!isClockwise && diff >= 0) diff -= 360;
    
    let baseSpins = 8 * 360;
    if (Math.abs(velocity) > 0) {
        baseSpins = Math.max(3, Math.min(12, Math.abs(velocity) * 4)) * 360;
    }
    
    if (!isClockwise) baseSpins = -baseSpins;
    
    const finalRotation = currentRotation + baseSpins + diff;
    
    let duration = 6;
    if (Math.abs(velocity) > 0) {
        duration = Math.max(3, Math.min(8, Math.abs(velocity) * 2));
    }
    
    // Doğal bir sürtünme hissi veren easing
    canvas.style.transition = `transform ${duration}s cubic-bezier(0.1, 0.9, 0.2, 1)`;
    canvas.style.transform = `rotate(${finalRotation}deg)`;
    currentRotation = finalRotation;
    
    setTimeout(() => {
        showResult(options[winnerIndex]);
        isSpinning = false;
        updateSpinButtonState();
    }, duration * 1000);
}

function fireConfetti() {
    const count = 200;
    const defaults = {
        origin: { y: 0.6 },
        zIndex: 1500, // Modalın üzerinde patlasın
        colors: ['#d4af37', '#0f172a', '#1e3a8a', '#ffffff', '#b45309'] // Beyaz temaya uygun renkler
    };

    function fire(particleRatio, opts) {
        confetti(Object.assign({}, defaults, opts, {
            particleCount: Math.floor(count * particleRatio)
        }));
    }

    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
    fire(0.1, { spread: 120, startVelocity: 45 });
}

function showResult(winner) {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    history.push({ name: winner, time: timeString });
    saveHistory();
    renderHistory();
    
    resultText.textContent = winner;
    resultModal.classList.add('show');
    
    fireConfetti();
}

function closeModal() {
    resultModal.classList.remove('show');
}

init();
