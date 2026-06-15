// script.js
let currentScore = 0, qIndex = 0, currentQuestions = [], isExamMode = false;
let timerInterval, startTime, panicTimer, panicTimeLeft, combo = 0;
let duelChallengerInfo = null; 
let roundPool = []; 
let nextQuestionTimeout = null; 
let isQcmMode = false;

let isMuted = localStorage.getItem('had_muted') === 'true'; 
let sessionXpEarned = 0; 

const initialGameZoneHtml = document.getElementById('game-zone').innerHTML;

function getSafeLocalStorage(key, defaultVal) {
    try {
        const item = localStorage.getItem(key);
        if (!item) return defaultVal;
        const parsed = JSON.parse(item);
        if (Array.isArray(defaultVal) && !Array.isArray(parsed)) return defaultVal;
        if (typeof defaultVal === 'object' && defaultVal !== null && !Array.isArray(defaultVal) && (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))) return defaultVal;
        return parsed;
    } catch (e) {
        return defaultVal;
    }
}

let totalXp = parseInt(localStorage.getItem('had_xp')) || 0;
let errorBook = getSafeLocalStorage('had_errors', []);
let gamesPlayed = parseInt(localStorage.getItem('had_games')) || 0;
let perfectStreaks = parseInt(localStorage.getItem('had_perfect')) || 0;
let mistakesByCat = getSafeLocalStorage('had_mistakes_cat', { affirmative: 0, negative: 0, interrogative: 0, short: 0, v3_spelling_errors: 0 });

const themes = {
    "chronosecho": { primary: "#BF00FF", secondary: "#FFEA00", accent: "#00E5FF" }, // Lvl 1 (Violet/Ambre)
    "timefracture": { primary: "#FF1744", secondary: "#00FF66", accent: "#00E5FF" }, // Lvl 5
    "deepmemory": { primary: "#00E5FF", secondary: "#FF007F", accent: "#FFFF00" },   // Lvl 10
    "quantumvoid": { primary: "#E91E63", secondary: "#1A1A24", accent: "#00FFCC" },  // Lvl 15
    "overclock": { primary: "#FF5E00", secondary: "#FFFFFF", accent: "#BF00FF" },    // Lvl 20
    "singularity": { primary: "#FFFFFF", secondary: "#000000", accent: "#FFEA00" }   // Lvl 25
};

const avatarList = [
    { icon: "⏳", name: "Time Trainee", lvl: 1 },
    { icon: "📜", name: "Log Archivist", lvl: 3 },
    { icon: "📡", name: "Echo Scanner", lvl: 6 },
    { icon: "🎛️", name: "Timeline Fixer", lvl: 9 },
    { icon: "🌌", name: "Void Wanderer", lvl: 12 },
    { icon: "🧠", name: "Memory Weaver", lvl: 15 },
    { icon: "🔮", name: "Paradox Stalker", lvl: 18 },
    { icon: "🛸", name: "Chrono Navigator", lvl: 21 },
    { icon: "💾", name: "Core Historian", lvl: 24 },
    { icon: "🧿", name: "Singularity Nomad", lvl: 27 },
    { icon: "👑", name: "Chronos Overlord", lvl: 30 }
];

const menuBaseTexts = {
    "affirmative": "Formes Affirmatives", "negative": "Formes Négatives", "interrogative": "Formes Interrogatives",
    "short": "Réponses brèves", "qcm": "Mode QCM Mixte", "dictation": "🎧 Mode Dictée",
    "daily": "📅 Le Défi du Jour", "random": "Tout mélangé", "revenge": "👿 Revenge Mode", "duel": "⚔️ Mode Défi",
    "lab": "🧪 Chronos Assembly Lab"
};

const vocabTranslations = {
    "mainframe": "ordinateur central 🖥️", "logs": "journaux d'activité 📊", "source": "code source 💻",
    "code": "code informatique 💻", "breach": "brèche/intrusion 🚨", "crash": "plantage système 💥",
    "virus": "virus informatique 🦠", "diagnostic": "analyse/diagnostic 🔬", "script": "script automatisé 📝",
    "firewall": "pare-feu 🛡️", "chips": "puces/composants 🎛️", "drones": "drones autonomes 🛸",
    "hacker": "pirate réseau 🥷", "armor": "blindage de coque 🧱", "already": "déjà ⏳",
    "recently": "récemment 📅", "before": "auparavant 🕰️", "yesterday": "hier 📅", "night": "nuit 🌙"
};

function verifyStreakOnLoad() {
    let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('had_last_played');
    if (lastPlayed && lastPlayed !== today) {
        let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        if (lastPlayed !== yesterday.toDateString()) localStorage.setItem('had_streak', 0);
    }
}
verifyStreakOnLoad();

function openModal(id) { 
    let el = document.getElementById(id); if(el) el.style.display = "block"; 
    if(id === 'stat-modal') renderStats(); 
}
function closeModal(id) { let el = document.getElementById(id); if(el) el.style.display = "none"; }

function toggleExamMode() {
    if(!isExamMode) {
        let pw = prompt("Entrez le mot de passe Professeur (online123) :");
        if(pw === "online123") { isExamMode = true; closeModal('stat-modal'); alert("Mode EXAMEN activé."); resetGame(); }
        else alert("Accès refusé.");
    } else { isExamMode = false; closeModal('stat-modal'); alert("Mode EXAMEN désactivé."); resetGame(); }
}

function applyTheme(themeName) {
    let t = themes[themeName] || themes["chronosecho"];
    document.documentElement.style.setProperty('--primary', t.primary);
    document.documentElement.style.setProperty('--secondary', t.secondary);
    document.documentElement.style.setProperty('--accent', t.accent);
}

function syncThemeDropdown() {
    const select = document.getElementById('theme-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedTheme = localStorage.getItem('had_theme') || "chronosecho";
    if (!themes[savedTheme]) savedTheme = "chronosecho";

    const themeList = [
        { id: "chronosecho", name: "🔮 Chronos Echo (Base)", lvl: 1 },
        { id: "timefracture", name: "⚡ Time Fracture Core", lvl: 5 },
        { id: "deepmemory", name: "🌸 Deep Memory Weaver", lvl: 10 },
        { id: "quantumvoid", name: "🌌 Quantum Void Hub", lvl: 15 },
        { id: "overclock", name: "🚨 Timeline Overclock", lvl: 20 },
        { id: "singularity", name: "👑 Event Singularity", lvl: 25 }
    ];
    select.innerHTML = themeList.map(t => {
        let isLocked = currentLvl < t.lvl;
        return `<option value="${t.id}" ${isLocked ? 'disabled' : ''}>${t.name} ${isLocked ? `(🔒 Lvl ${t.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedTheme; applyTheme(savedTheme);
}

function saveTheme() { const select = document.getElementById('theme-select'); if(select) { localStorage.setItem('had_theme', select.value); applyTheme(select.value); } }

function playSound(type) {
    if (isMuted || isExamMode) return; 
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination);
        if (type === 'correct') {
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.08, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.25);
        } else if (type === 'wrong') {
            osc.frequency.setValueAtTime(220, ctx.currentTime); osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.3);
            gain.gain.setValueAtTime(0.12, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.3);
        } else if (type === 'levelup') {
            let notes = [261.63, 329.63, 392.00, 523.25];
            notes.forEach((freq, index) => {
                let oscL = ctx.createOscillator(); oscL.connect(gain); oscL.frequency.setValueAtTime(freq, ctx.currentTime + (index * 0.1));
                gain.gain.setValueAtTime(0.08, ctx.currentTime + (index * 0.1)); oscL.start(ctx.currentTime + (index * 0.1)); oscL.stop(ctx.currentTime + (index * 0.1) + 0.2);
            });
        }
    } catch(e) {}
}

function triggerConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 25, spread: 35, origin: { y: 0.85 } }); }
function triggerEndConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 } }); }

function getReconstructedSentence(q) {
    if (q.text.includes(')')) {
        const partsBefore = q.text.split('...');
        const partAfterParenthesis = q.text.substring(q.text.indexOf(')') + 1);
        if (q.text.startsWith('...')) return q.answer + partAfterParenthesis;
        return partsBefore[0] + q.answer + partAfterParenthesis;
    }
    return q.text.replace('...', q.answer);
}

function listenSentence() {
    if (!currentQuestions[qIndex]) return;
    try {
        let isDict = (document.getElementById('mode-select').value === 'dictation');
        let textToSpeak = isDict ? getReconstructedSentence(currentQuestions[qIndex]) : currentQuestions[qIndex].text.replace(/\.\.\./g, " blank ").replace(/\([^)]*\)/g, "");
        let msg = new SpeechSynthesisUtterance(textToSpeak); msg.lang = 'en-US'; window.speechSynthesis.speak(msg);
    } catch(e) {}
}

function normalize(str) { return str.toLowerCase().trim().replace(/’/g, "'").replace(/\bhad not\b/g, "hadn't"); }
function cleanPunctuation(str) { return str.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"").replace(/\s{2,}/g," "); }

function getErrorMarkup(userInput, correctAnswer) {
    let html = `<div>Saisie : `;
    for(let i=0; i < userInput.length; i++) {
        if(correctAnswer[i] && userInput[i].toLowerCase() === correctAnswer[i].toLowerCase()) { html += `<span style="color:white">${userInput[i]}</span>`; }
        else { html += `<del>${userInput.substr(i)}</del>`; break; }
    }
    html += ` ➔ Attendu : <ins>${correctAnswer}</ins></div>`; return html;
}

function calculateCurrentLevel() {
    let completedModes = getSafeLocalStorage('had_completed_modes', []);
    if (completedModes.length < 6) return 1; 
    return Math.min(30, Math.floor(totalXp / 500) + 1);
}

function triggerLevelUp(lvl) {
    playSound('levelup'); let card = document.getElementById('main-card'); if(card) card.classList.add('level-up-flash');
    triggerConfetti();
    let fb = document.getElementById('feedback'); if(fb) fb.innerHTML = `<h2 style="color:gold; animation:shake 0.5s; font-family:'Orbitron';">⭐ LEVEL UP ! ARCHE ${lvl} ⭐</h2>`;
    setTimeout(() => { if(card) card.classList.remove('level-up-flash'); }, 1500);
}

function updateMenuStateAndColors() {
    let completedModes = getSafeLocalStorage('had_completed_modes', []);
    const selectElem = document.getElementById('mode-select'); if (!selectElem) return;
    for (let i = 0; i < selectElem.options.length; i++) {
        let opt = selectElem.options[i]; let val = opt.value;
        if (val === 'revenge' || val === 'duel' || val === 'lab') { opt.style.color = (val === 'revenge' && errorBook.length > 0) ? "#FF4D4D" : "#888888"; continue; }
        if (completedModes.includes(val)) { opt.style.color = "#00FF85"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🟢`; }
        else { opt.style.color = "#FF4D4D"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🔴`; }
    }
}

function syncAvatarDropdown() {
    const select = document.getElementById('avatar-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedAv = localStorage.getItem('had_selected_avatar') || "⏳";
    if (!avatarList.some(av => av.icon === savedAv)) savedAv = "⏳";

    select.innerHTML = avatarList.map(av => {
        let isLocked = currentLvl < av.lvl;
        return `<option value="${av.icon}" ${isLocked ? 'disabled' : ''}>${av.icon} ${av.name} ${isLocked ? `(🔒 Lvl ${av.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedAv;
}
function saveAvatar() { const select = document.getElementById('avatar-select'); if(select) localStorage.setItem('had_selected_avatar', select.value); }

function getAdaptiveQuestion(pool) {
    if (pool.length === 0) return null;
    let hardPattern = /hadn't|gone|seen|written|driven|eaten|spoken|flown|bought|taught/;
    let filtered = [];
    if (combo >= 3 && !isExamMode) {
        filtered = pool.filter(q => hardPattern.test(normalize(q.answer)));
    } else if (combo === 0 && !isExamMode) {
        filtered = pool.filter(q => !hardPattern.test(normalize(q.answer)));
    }
    let selectionList = (filtered.length > 0) ? filtered : pool;
    let randomIdx = Math.floor(Math.random() * selectionList.length);
    let selectedQ = selectionList[randomIdx];
    let indexInPool = pool.indexOf(selectedQ);
    if (indexInPool > -1) pool.splice(indexInPool, 1);
    return selectedQ;
}

function displaySentenceWithHints(q, isDictMode) {
    let sentElem = document.getElementById('sentence'); if (!sentElem) return;
    document.getElementById('vocab-hint-bar').innerText = ""; 
    if (isDictMode || isExamMode) {
        sentElem.innerText = isDictMode ? "🎧 Interceptez l'écho et reconstituez la ligne chronologique complète !" : q.text;
        return;
    }
    let words = q.text.split(" "); sentElem.innerHTML = ""; 
    words.forEach(w => {
        let cleanWord = w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
        if (vocabTranslations[cleanWord]) {
            let span = document.createElement("span"); span.className = "hint-word"; span.innerText = w + " ";
            span.addEventListener("mouseenter", () => showVocabHint(vocabTranslations[cleanWord]));
            span.addEventListener("click", () => showVocabHint(vocabTranslations[cleanWord]));
            sentElem.appendChild(span);
        } else { sentElem.appendChild(document.createTextNode(w + " ")); }
    });
}
function showVocabHint(translation) { document.getElementById('vocab-hint-bar').innerText = `💡 Matrice résiduelle : ${translation}`; }

function resetGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); 
    clearInterval(timerInterval); clearInterval(panicTimer);
    let gz = document.getElementById('game-zone'); if(gz) gz.innerHTML = initialGameZoneHtml;
    qIndex = 0; currentScore = 0; combo = 0; duelChallengerInfo = null; sessionXpEarned = 0; 
    const modeSelect = document.getElementById('mode-select'); const mode = modeSelect ? modeSelect.value : 'affirmative';
    let pToggle = document.getElementById('panic-toggle-zone'); let qCounter = document.getElementById('q-counter-zone');
    let timerDisp = document.getElementById('timer'); let audioBtn = document.getElementById('audio-listen-btn');

    if (mode === 'lab') {
        if(pToggle) pToggle.style.display = 'none'; if(qCounter) qCounter.style.display = 'none';
        if(timerDisp) timerDisp.style.display = 'none'; if(audioBtn) audioBtn.style.display = 'none';
        updateProfileUI(); initMorphologyLab(); return;
    } else {
        if(pToggle) pToggle.style.setProperty('display', 'block', 'important');
        if(qCounter) qCounter.style.setProperty('display', 'flex', 'important');
        if(timerDisp) timerDisp.style.setProperty('display', 'block', 'important');
        if(audioBtn) audioBtn.style.setProperty('display', 'inline-block', 'important');
    }

    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    isQcmMode = (mode === 'qcm');

    let pool = [];
    if (mode === 'duel') {
        let code = prompt("⚔️ Saisissez le token de transmission réseau de votre pair :");
        if (!code) { modeSelect.value = "affirmative"; resetGame(); return; }
        try {
            let decoded = JSON.parse(decodeURIComponent(escape(atob(code)))); duelChallengerInfo = decoded;
            pool = [].concat(...Object.values(questionsData)).filter(q => decoded.qTexts.includes(q.text));
        } catch(e) { alert("Token de transmission altéré."); modeSelect.value = "affirmative"; resetGame(); return; }
    } else if (mode === 'revenge') {
        pool = [...errorBook]; if(pool.length === 0) { gz.innerHTML = `<p style='padding:20px; font-weight:bold;'>Vos fichiers de logs d'antériorité sont impeccables ! 0 anomalie.</p>`; updateProfileUI(); return; }
    } else if (mode === 'random' || mode === 'qcm' || mode === 'dictation') {
        pool = [].concat(...Object.values(questionsData));
    } else if (mode === 'daily') {
        pool = [].concat(...Object.values(questionsData)).sort(() => (new Date().getDate() % 3) - 1.5);
    } else { pool = [...(questionsData[mode] || [])]; }

    roundPool = [...pool]; currentQuestions = [];
    updateProfileUI(); if (!isPanicActive) startNormalTimer();
    loadQuestion();
}

function initMorphologyLab() {
    let sentElem = document.getElementById('sentence'); let intZone = document.getElementById('interaction-zone');
    if(!sentElem || !intZone) return;
    sentElem.innerHTML = `🔬 <span style="color:var(--accent)">Chronos Assembly Lab</span> : Comparez l'évolution des aspects de **TO HAVE** et les participes passés (V3) !`;
    intZone.innerHTML = `
        <select id="lab-verb-select" style="margin-bottom:10px;"></select>
        <select id="lab-aspect-select" style="margin-bottom:10px;">
            <option value="v3">Séquence A : Participe Passé Seul (V3 colonne)</option>
            <option value="presentperfect">Séquence B : Perfect Temporel Actuel (Present Perfect)</option>
            <option value="pastperfect">Séquence C : Écho d'Antériorité Fixe (Past Perfect)</option>
        </select>
        <input type="text" id="lab-output-input" placeholder="Compilation de l'écriture verbale..." autocomplete="off">
        <button class="btn-main" onclick="checkLabChronosAssembly()">Compiler la structure <i class="fas fa-flask"></i></button>
    `;
    
    let selectVerb = document.getElementById('lab-verb-select');
    selectVerb.innerHTML = baseVerbs.map(v => `<option value="${v.base}">${v.base}</option>`).join('');
    let inputField = document.getElementById('lab-output-input'); if(inputField) inputField.focus();
}

function checkLabChronosAssembly() {
    let verbBase = document.getElementById('lab-verb-select').value;
    let aspect = document.getElementById('lab-aspect-select').value;
    let userInput = document.getElementById('lab-output-input').value.trim().toLowerCase().replace(/’/g, "'");
    let fb = document.getElementById('feedback');
    if(!userInput || !fb) return;

    let vObj = baseVerbs.find(v => v.base === verbBase);
    let correct = ""; let explanation = "";

    if (aspect === "v3") {
        correct = vObj.v3; explanation = `Participe passé autonome (V3) du verbe <b>${verbBase}</b>.`;
    } else if (aspect === "presentperfect") {
        correct = `has/have ${vObj.v3}`;
        explanation = `Le Present Perfect s'ancre au présent avec l'auxiliaire dépendant du sujet : <b>has</b> ou <b>have + V3</b>. Saisissez 'has/have ${vObj.v3}'.`;
        // Souplesse d'évaluation pour le Lab
        if(userInput === `have ${vObj.v3}` || userInput === `has ${vObj.v3}`) userInput = `has/have ${vObj.v3}`;
    } else if (aspect === "pastperfect") {
        correct = `had ${vObj.v3}`; explanation = `Le Past Perfect marque l'antériorité totale avec l'auxiliaire invariable au passé : <b>had + V3</b>.`;
    }

    if (userInput === correct) {
        fb.innerHTML = `<div class="error-highlight" style="border-left-color:var(--primary); background:rgba(0,255,133,0.04);"><span style="color:var(--primary); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">🔬 COMPILATION STABLE !</span><p style="margin:5px 0; font-size:1.1rem;">Structure : <b style="color:var(--primary); text-transform:uppercase;">${userInput}</b></p><span style="color:#aaa; font-size:13px;">💡 ${explanation}</span></div>`;
        playSound('correct'); triggerConfetti();
    } else {
        fb.innerHTML = `<div class="error-highlight"><span style="color:var(--error); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">💥 ANOMALIE DE CONFLIT !</span><p style="margin:5px 0; font-size:1.1rem;">Structure désalignée.</p><span style="color:#bbb; font-size:13px;">➔ Attendu : <b>${correct.replace("has/have", "has ou have")}</b><br>💡 ${explanation}</span></div>`;
        playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
    }
}

function startNormalTimer() {
    startTime = Date.now();
    timerInterval = setInterval(() => {
        let elapsed = Math.floor((Date.now() - startTime) / 1000);
        let mins = Math.floor(elapsed / 60).toString().padStart(2, '0'); let secs = (elapsed % 60).toString().padStart(2, '0');
        let timerDisp = document.getElementById('timer'); if(timerDisp) timerDisp.innerText = `${mins}:${secs}`;
    }, 1000);
}

function startPanicCountdown() {
    clearInterval(panicTimer); panicTimeLeft = 8;
    const timerDisplay = document.getElementById('timer'); const pBar = document.getElementById('progress');
    if(timerDisplay) { timerDisplay.innerText = "00:08"; timerDisplay.classList.add('panic-text'); }
    if(pBar) pBar.classList.add('panic');
    panicTimer = setInterval(() => {
        panicTimeLeft--; if(timerDisplay) timerDisplay.innerText = `00:0${panicTimeLeft}`; if(pBar) pBar.style.width = `${(panicTimeLeft / 8) * 100}%`;
        if (panicTimeLeft <= 0) { clearInterval(panicTimer); handleCheck(""); }
    }, 1000);
}

function generateQcmOptions(correctAnswer) {
    let fakes = new Set(); fakes.add(correctAnswer);
    let norm = correctAnswer.toLowerCase();
    
    if (norm.startsWith("had ")) {
        let core = norm.replace("had ", "");
        fakes.add("has " + core); fakes.add("have " + core); fakes.add("did " + core); fakes.add(core);
    } else if (norm.startsWith("hadn't ")) {
        let core = norm.replace("hadn't ", "");
        fakes.add("hasn't " + core); fakes.add("haven't " + core); fakes.add("didn't " + core);
    } else if (norm === "had" || norm === "hadn't") {
        fakes.add("has"); fakes.add("have"); fakes.add("did"); fakes.add("hasn't");
    } else {
        fakes.add(correctAnswer + "ed"); fakes.add(correctAnswer + "ing");
    }

    while(fakes.size < 4) { fakes.add("have " + norm); fakes.add("did"); }
    return Array.from(fakes).sort(() => Math.random() - 0.5);
}

function loadQuestion() {
    if (qIndex >= 10 || (qIndex > 0 && roundPool.length === 0 && !currentQuestions[qIndex])) { endGame(); return; }
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    let pBar = document.getElementById('progress'); let timerDisp = document.getElementById('timer');
    if(pBar) pBar.classList.remove('panic'); if(timerDisp) timerDisp.classList.remove('panic-text');
    if (!isPanicActive && pBar) pBar.style.width = `${(qIndex / 10) * 100}%`;
    else if(isPanicActive) startPanicCountdown();
    
    if (!currentQuestions[qIndex]) {
        let matchedQ = getAdaptiveQuestion(roundPool);
        if (!matchedQ) { endGame(); return; }
        currentQuestions.push(matchedQ);
    }
    const q = currentQuestions[qIndex];
    let curQElem = document.getElementById('current-q'); let fbElem = document.getElementById('feedback'); let comboElem = document.getElementById('combo-display');
    if(curQElem) curQElem.innerText = qIndex + 1; if(fbElem) fbElem.innerHTML = "";
    if(comboElem) comboElem.innerText = (combo > 2 && !isExamMode) ? `x${combo >= 5 ? 3 : 2} 🔥` : "";

    const mode = document.getElementById('mode-select').value; displaySentenceWithHints(q, mode === 'dictation');
    if (mode === 'dictation') setTimeout(listenSentence, 400);
    const intZone = document.getElementById('interaction-zone'); if(!intZone) return;

    if (isQcmMode) {
        let options = generateQcmOptions(q.answer); intZone.innerHTML = `<div class="options-grid"></div>`;
        let grid = intZone.querySelector('.options-grid');
        options.forEach(opt => { 
            let btn = document.createElement('button'); btn.innerText = opt; btn.addEventListener('click', () => handleCheck(opt)); grid.appendChild(btn);
        });
    } else {
        intZone.innerHTML = `<input type="text" id="answer-input" placeholder="${mode==='dictation'?'Réécrivez l\'écho de log complet...':'Réponse...'}" autocomplete="off"><button class="btn-main" id="btn-validate-text">Vérifier <i class="fas fa-bolt"></i></button>`;
        let inputField = document.getElementById('answer-input'); let valBtn = document.getElementById('btn-validate-text');
        if(valBtn) valBtn.addEventListener('click', () => handleCheck());
        if(inputField) { inputField.focus(); inputField.addEventListener("keypress", (e) => { if(e.key === "Enter") handleCheck(); }); }
    }
}

function handleCheck(qcmValue = null) {
    clearInterval(panicTimer); if (!currentQuestions[qIndex]) return;
    const q = currentQuestions[qIndex]; const fb = document.getElementById('feedback'); const inputField = document.getElementById('answer-input');
    const rawInput = qcmValue !== null ? qcmValue : (inputField ? inputField.value : ""); const mode = document.getElementById('mode-select').value;
    
    let cleanInput = normalize(rawInput); let cleanAnswer = normalize(q.answer);
    if (mode === 'dictation') { cleanInput = cleanPunctuation(normalize(rawInput)); cleanAnswer = cleanPunctuation(normalize(getReconstructedSentence(q))); }
    const oldLvl = calculateCurrentLevel();

    if (cleanInput === cleanAnswer) {
        combo++; currentScore++; let mult = (combo >= 5) ? 3 : (combo >= 3) ? 2 : 1; if (isExamMode) mult = 1; totalXp += (10 * mult); sessionXpEarned += (10 * mult); 
        if(!isExamMode && fb) { fb.innerHTML = `<span style="color:var(--primary); font-weight:bold;">🔥 ÉCHO RECONSTITUÉ ! ${mult > 1 ? '(COMBO x'+mult+')' : '(+10 XP)'}</span>`; playSound('correct'); triggerConfetti(); }
        errorBook = errorBook.filter(item => item.text !== q.text);
    } else {
        combo = 0; let catKey = (mode === 'random' || mode === 'qcm' || mode === 'daily' || mode === 'dictation') ? 'affirmative' : mode;
        if(mistakesByCat[catKey] !== undefined) mistakesByCat[catKey]++;
        if(!cleanInput.includes("had") && mode !== "short") mistakesByCat.v3_spelling_errors++;
        if(!isExamMode && fb) {
            let targetAnswer = (mode === 'dictation') ? getReconstructedSentence(q) : q.answer;
            let errorMarkup = isQcmMode ? `Sélection : <span style="color:var(--error)">${rawInput || "Chrono expiré"}</span> ➔ Attendu : <b style="color:var(--primary)">${q.answer}</b>` : getErrorMarkup(rawInput, targetAnswer);
            fb.innerHTML = `<div class="error-highlight">${errorMarkup}</div><div style="color:#aaa; font-size:13px; margin-top:4px;">💡 ${q.rule}</div>`;
            playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
        } else if(fb) fb.innerHTML = `<span style="color:var(--secondary)">Écho enregistré.</span>`;
        if (!errorBook.some(item => item.text === q.text)) errorBook.push(q);
    }
    localStorage.setItem('had_xp', totalXp); localStorage.setItem('had_errors', JSON.stringify(errorBook)); localStorage.setItem('had_mistakes_cat', JSON.stringify(mistakesByCat));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    updateProfileUI(); qIndex++; 
    nextQuestionTimeout = setTimeout(loadQuestion, isExamMode ? 600 : (cleanInput === cleanAnswer ? 1200 : 4500));
}

function updateProfileUI() {
    let currentLvl = calculateCurrentLevel(); let completedModes = getSafeLocalStorage('had_completed_modes', []);
    let xpInCurrentLvl = totalXp % 500; let currentStreak = localStorage.getItem('had_streak') || 0;
    let lvlElem = document.getElementById('player-lvl'); if(lvlElem) lvlElem.innerText = `LVL ${currentLvl}`;
    let streakElem = document.getElementById('streak-display'); if(streakElem) streakElem.innerText = `${currentStreak} 🔥`;
    const xpTextElem = document.getElementById('player-xp-text');
    if (xpTextElem) {
        if (completedModes.length < 6) { xpTextElem.innerText = `${totalXp} XP (Bloqué Lvl 1 : Alignez ${6 - completedModes.length} flux de chroniques 🔴)`; xpTextElem.style.color = "var(--error)"; }
        else { xpTextElem.innerText = currentLvl === 30 ? `${totalXp} XP (MAX)` : `${xpInCurrentLvl} / 500 XP`; xpTextElem.style.color = "var(--primary)"; }
    }
    syncAvatarDropdown(); syncThemeDropdown(); updateMenuStateAndColors(); renderBadgesAndLeaderboard();
}

function renderBadgesAndLeaderboard() {
    let currentLvl = calculateCurrentLevel(); let totalUnlockedBadges = 0;
    for (let l = 1; l <= 30; l++) { if (currentLvl >= l) totalUnlockedBadges++; if (currentLvl >= l && perfectStreaks >= l) totalUnlockedBadges++; if (currentLvl >= l && gamesPlayed >= l * 2) totalUnlockedBadges++; }
    const bZone = document.getElementById('badges');
    if(bZone) bZone.innerHTML = `<div style="width:100%; margin-bottom:5px; font-weight:bold; color:var(--primary); font-family:'Orbitron'; font-size:0.85rem;">Chronologies réparées : ${totalUnlockedBadges} / 90</div><span class="badge-item unlocked">Écho: Lvl ${currentLvl} 🥉</span><span class="badge-item ${perfectStreaks >= currentLvl ? 'unlocked' : ''}">Archiviste (${perfectStreaks}/${currentLvl}) 🥈</span><span class="badge-item ${gamesPlayed >= currentLvl * 2 ? 'unlocked' : ''}">ChronoMaster (${gamesPlayed}/${currentLvl * 2}) 🥇</span>`;
    let highscores = getSafeLocalStorage('had_lb', []); const lbZone = document.getElementById('leaderboard');
    if(lbZone) lbZone.innerHTML = highscores.slice(0, 10).map((s, idx) => `<li><span>#${idx+1} ${s.mode}</span><b style="color:var(--primary)">${s.score}/10 (${s.time})</b></li>`).join('') || `<li><span style="opacity:0.5">Aucune trace de log stable trouvée.</span></li>`;
}

function renderStats() {
    const container = document.getElementById('stats-container'); if (!container) return;
    let diag = (mistakesByCat.v3_spelling_errors > 4) ? "⚠️ Omission de l'auxiliaire prioritaire 'had'. Rappel : toutes les structures du Past Perfect requièrent had/hadn't !" : (mistakesByCat.negative > 4) ? "⚠️ Distorsion sur les paradoxes négatifs. Revoyez l'usage de 'hadn't + V3'." : (gamesPlayed === 0) ? "Fichier de spectre vide. Lancez un cycle pour analyser les anomalies !" : "✅ Indice de concordance temporelle optimal. Maîtrise parfaite de l'antériorité.";
    let xpHistory = getSafeLocalStorage('had_xp_history', []); let displayHistory = [...xpHistory];
    while(displayHistory.length < 7) displayHistory.unshift(0);
    let maxXp = Math.max(...displayHistory, 100); 
    let chartHtml = `<h3 style="color:white; font-family:'Orbitron'; margin-top:25px; font-size:1rem; border-bottom:1px solid #222230; padding-bottom:6px; letter-spacing:0.5px;">📈 Spectre de flux d'antériorité (7 Sessions)</h3><div style="display:flex; align-items:flex-end; justify-content:space-between; height:100px; background:var(--surface-input); padding:20px 10px 5px 10px; border-radius:14px; border:1px solid #222230; margin-top:12px; gap:6px;">`;
    displayHistory.forEach((xp, idx) => {
        let heightPercent = (xp / maxXp) * 100;
        chartHtml += `<div style="display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end; flex:1;"><span style="font-size:10px; font-family:'Orbitron'; color:var(--primary); margin-bottom:2px; font-weight:700;">${xp}</span><div style="width:100%; height:${heightPercent}%; background:linear-gradient(to top, var(--secondary), var(--primary)); border-radius:4px 4px 0 0; box-shadow: 0 0 8px rgba(191,0,255,0.15); min-height:2px;"></div><span style="font-size:9px; color:#555566; margin-top:3px; font-weight:700;">S${idx+1}</span></div>`;
    });
    chartHtml += `</div>`;
    container.innerHTML = `<div class="rule-card" style="border-color:var(--accent); margin-top:10px;"><h3>🩺 Analyse d'Alignement Quantique (Prof)</h3><p>${diag}</p></div><div class="stat-line"><span>Erreurs - Échos Affirmatifs</span><span style="color:var(--error)">${mistakesByCat.affirmative}</span></div><div class="stat-line"><span>Erreurs - Échos Négatifs</span><span style="color:var(--error)">${mistakesByCat.negative}</span></div><div class="stat-line"><span>Erreurs - Échos Interrogatifs</span><span style="color:var(--error)">${mistakesByCat.interrogative}</span></div><div class="stat-line"><span>Omissions de l'auxiliaire 'had'</span><span style="color:var(--accent)">${mistakesByCat.v3_spelling_errors}</span></div><div class="stat-line"><span>Total d'archives stabilisées</span><span style="color:var(--secondary)">${gamesPlayed}</span></div>${chartHtml}`;
}

function copyScoreToClipboard(textToCopy) { navigator.clipboard.writeText(textToCopy).then(() => { alert("Données clonées dans l'infrastructure !"); }); }
function checkDailyStreak() { let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('had_last_played'); let streak = parseInt(localStorage.getItem('had_streak')) || 0; if (lastPlayed) { if (lastPlayed === today) return; let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1); if (lastPlayed === yesterday.toDateString()) streak++; else streak = 1; } else { streak = 1; } localStorage.setItem('had_streak', streak); localStorage.setItem('had_last_played', today); }
function exportSave() { let keys = ['had_xp', 'had_errors', 'had_games', 'had_perfect', 'had_mistakes_cat', 'had_completed_modes', 'had_streak', 'had_last_played', 'had_theme', 'had_selected_avatar', 'had_lb', 'had_xp_history', 'had_muted']; let data = {}; keys.forEach(k => { data[k] = localStorage.getItem(k); }); let base64Code = btoa(unescape(encodeURIComponent(JSON.stringify(data)))); prompt("Copiez ce code d'exportation d'archive Cloud :", base64Code); }

function importSave() { 
    let code = prompt("Collez le manifeste de sauvegarde d'archive Cloud :"); if (!code) return; 
    try { 
        let jsonStr = decodeURIComponent(escape(atob(code))); let data = JSON.parse(jsonStr); 
        Object.keys(data).forEach(k => { if (data[k] !== null && data[k] !== undefined) localStorage.setItem(k, data[k]); }); 
        alert("Archives chronologiques restaurées !"); location.reload(); 
    } catch(e) { alert("Code de manifeste invalide."); } 
}

function resetAllStats() { 
    if(confirm("Émonder l'entièreté des structures mémorielles de l'élève ? Cette action est irréversible.")) { 
        let keys = ['had_xp', 'had_errors', 'had_games', 'had_perfect', 'had_mistakes_cat', 'had_completed_modes', 'had_streak', 'had_last_played', 'had_theme', 'had_selected_avatar', 'had_lb', 'had_xp_history', 'had_muted']; 
        keys.forEach(k => localStorage.removeItem(k)); alert("Dossiers d'archives entièrement purgés !"); location.reload(); 
    } 
}

function toggleMute() { isMuted = !isMuted; localStorage.setItem('had_muted', isMuted); updateAudioButtonUI(); }
function updateAudioButtonUI() { const btn = document.getElementById('audio-toggle-btn'); if (!btn) return; if (isMuted) { btn.innerHTML = `<i class="fas fa-volume-mute" style="color: var(--error);"></i>`; btn.style.borderColor = 'var(--error)'; } else { btn.innerHTML = `<i class="fas fa-volume-up" style="color: var(--primary);"></i>`; btn.style.borderColor = '#2a2a38'; } }

function endGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); clearInterval(timerInterval); clearInterval(panicTimer);
    let pBar = document.getElementById('progress'); if(pBar) pBar.style.width = "100%";
    let timerDisp = document.getElementById('timer'); const finalTime = timerDisp ? timerDisp.innerText : "00:00";
    const selectElem = document.getElementById('mode-select'); const mode = selectElem ? selectElem.value : 'affirmative';
    let modeName = selectElem ? selectElem.options[selectElem.selectedIndex].text.split('(')[0].trim() : 'Fouille';
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    
    gamesPlayed++; localStorage.setItem('had_games', gamesPlayed);
    if (currentScore === 10) { perfectStreaks++; localStorage.setItem('had_perfect', perfectStreaks); if(!isExamMode) triggerEndConfetti(); }
    const oldLvl = calculateCurrentLevel();
    if (mode !== 'revenge' && mode !== 'duel') {
        let done = getSafeLocalStorage('had_completed_modes', []);
        if (!done.includes(mode)) { done.push(mode); localStorage.setItem('had_completed_modes', JSON.stringify(done)); }
    }
    checkDailyStreak();
    let xpHistory = getSafeLocalStorage('had_xp_history', []); xpHistory.push(sessionXpEarned); if (xpHistory.length > 7) xpHistory.shift();
    localStorage.setItem('had_xp_history', JSON.stringify(xpHistory));

    let highscores = getSafeLocalStorage('had_lb', []);
    highscores.push({ mode: modeName + (isPanicActive ? " 🚨" : ""), score: currentScore, time: finalTime, timestamp: Date.now() });
    highscores.sort((a, b) => b.score - a.score || a.time.localeCompare(b.time)); localStorage.setItem('had_lb', JSON.stringify(highscores));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    
    let diagMsg = mistakesByCat.v3_spelling_errors > 3 ? "Axe:OmissionAuxiliaireHad" : mistakesByCat.negative > 3 ? "Axe:FormesHadn't" : "Stable";
    let shareText = `[PAST PERFECT MASTERY] EXAM:${isExamMode?'OUI':'NON'} | Échelon Archiviste Lvl:${newLvl} | Log: ${modeName} | Restitution: ${currentScore}/10 | Horloge Quantique: ${finalTime} | Profil:${diagMsg} | Clé: HAD-${totalXp}X`;
    let duelCode = btoa(unescape(encodeURIComponent(JSON.stringify({ challenger: localStorage.getItem('had_selected_avatar') || "⏳", score: currentScore, time: finalTime, qTexts: currentQuestions.map(q => q.text) }))));

    let gz = document.getElementById('game-zone');
    if(gz) {
        let endHtml = ``;
        if (mode === 'duel' && duelChallengerInfo) {
            let isWinner = (currentScore > duelChallengerInfo.score) || (currentScore === duelChallengerInfo.score && finalTime <= duelChallengerInfo.time);
            endHtml += `<h2 style="color:${isWinner?'var(--primary)':'var(--error)'}; font-family:'Orbitron'; margin-top:20px;">⚔️ ${isWinner ? 'CHRONOLOGIE RECONSTITUÉE ! 🎉' : 'PARADOXE CRITIQUE 💀'}</h2><p style="font-size:1.15rem;">Vos logs : <b>${currentScore}/10</b> (${finalTime})</p><p style="font-size:1.15rem; color:#888;">Adversaire ${duelChallengerInfo.challenger} : <b>${duelChallengerInfo.score}/10</b> (${duelChallengerInfo.time})</p>`;
        } else {
            endHtml += `<h2 style="color:var(--primary); font-family:'Orbitron'; margin-top:20px;">🎮 ${isExamMode ? 'EXAMEN QUANTIQUE SÉCURISÉ' : 'RECONSTITUTION'} TERMINÉE !</h2><p style="font-size:1.2rem;">Lignes de logs indexées : <b style="color:var(--primary)">${currentScore} / 10</b></p><p>Horloge résiduelle : <b style="color:var(--secondary)">${finalTime}</b></p>`;
        }
        endHtml += `<button class="btn-main" id="btn-restart-game">EXPLORER UN AUTRE FLUX ÉCHO</button><button class="btn-main btn-share" style="background:#1c1a24; border-color:var(--accent); color:var(--accent);" onclick="copyScoreToClipboard('${duelCode}')"><i class="fas fa-hand-fist"></i> SYNCHRONISER UN DUEL RÉSEAU (Ami)</button><button class="btn-main btn-share" onclick="copyScoreToClipboard('${shareText}')"><i class="fas fa-copy"></i> TRANSMETTRE LE MANIFESTE ARCHIVISTE (Prof)</button>`;
        gz.innerHTML = endHtml; let rBtn = document.getElementById('btn-restart-game'); if(rBtn) rBtn.addEventListener('click', () => resetGame());
    }
    updateProfileUI();
}

updateAudioButtonUI();
resetGame();