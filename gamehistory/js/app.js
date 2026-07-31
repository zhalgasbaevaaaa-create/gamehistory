/* ==========================================================================
   Тарихи Фото Охота Квесті - Басты Скрипт (JavaScript)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. Ойын деректері мен күйі (State Management)
    // ----------------------------------------------------------------------
    const gameState = {
        currentTaskIndex: 0, // 0 = start, 1..6 = tasks, 7 = end
        totalTasks: 6,
        isSoundEnabled: true,
        startTime: null,
        timerInterval: null,
        elapsedSeconds: 0,
        completedTasks: new Set(),
        
        // Canvas сурет салу күйі
        drawing: false,
        tool: 'pencil', // 'pencil' немесе 'eraser'
        color: '#ef4444',
        lineWidth: 4,
        zoomLevel: 1.0
    };

    // Тапсырмалар анықтамасы
    const tasksData = [
        {
            id: 'start-quest',
            title: 'Квестке қош келдіңіз!',
            desc: 'Барлық тапсырмаларды ретімен шешіп, шыққан сөздер бойынша суретке түсіңіз.'
        },
        {
            id: 'улы отан согысы',
            title: '1-тапсырма: Фото-суреттегі жасырын мән',
            desc: 'Берілген суреттегі әріптер мен сөздерді оқып, жасырын орынның атын табыңыз:',
            audioFile: 'assets/audio/task1.mp3',
            type: 'image',
            imgSrc: 'assets/images/task1_war.png',
            validAnswers: ['улы отан согысы', 'ұлы отан соғысы', 'ұлы отан согысы', 'великая отечественная война'],
            hint: 'Суретте Ұлы Отан соғысы монументіне байланысты сөз жасырылған.'
        },
        {
            id: 'деканат',
            title: '2-тапсырма: Лабиринт құпиясы',
            desc: 'Лабиринт арқылы дұрыс жолды тауып, жолдағы әріптерден сөз құраңыз (Суретте сурет салу құралын пайдалана аласыз):',
            audioFile: 'assets/audio/деканат.mp3',
            type: 'image',
            imgSrc: 'assets/images/task2_dekanat.png',
            validAnswers: ['деканат', 'деканатты'],
            hint: 'Лабиринттен «Д - Е - К - А - Н - А - Т» әріптері жиналады.'
        },
        {
            id: 'белый ангар',
            title: '3-тапсырма: Сағаттық шифр',
            desc: 'Сағат уақыты (⏰) мен төмендегі шифрлық кестені сәйкестендіріп, сөзді табыңыз:',
            audioFile: 'assets/audio/белый_ангар.mp3',
            type: 'hangar',
            imgSrc: 'assets/images/task3_hangar.png',
            validAnswers: ['белый ангар', 'ак ангар', 'ақ ангар'],
            hint: 'Сағат көрсеткіштері мен минуттық бағандарды сәйкестендіріңіз.'
        },
        {
            id: 'студент магазин',
            title: '4-тапсырма: Күнтізбе мен әліпби',
            desc: '2025 жылдың Қаңтар айының күнтізбесі мен әліпби реті бойынша сөзді шешіңіз (Күнтізбедегі күндерді басып көріңіз):',
            audioFile: 'assets/audio/студент_магазин.mp3',
            type: 'calendar',
            validAnswers: ['студент магазин', 'студент дүкені', 'студент дукенi'],
            hint: 'Қаңтар 2025 күнтізбесіндегі көрсетілген апта күндерінің даталарын әліпби әріптеріне айналдырыңыз.'
        },
        {
            id: 'корпус одина',
            title: '5-тапсырма: Координаталық тор',
            desc: 'Төменде берілген тордағы координаталар бойынша сөзді құрастырыңыз:',
            subDesc: 'Координаталар: e2  f5  a2  d5  h3  e6  g8  f5  a6  d1  g2  g6',
            audioFile: 'assets/audio/корпус_одина.mp3',
            type: 'checker',
            validAnswers: ['корпус одина', 'корпус один', '1 корпус', 'корпус 1'],
            hint: 'Шахмат тақтасындағы берілген әріп пен санның қиылысындағы әріптерді тізіңіз.'
        },
        {
            id: 'будка охраника',
            title: '6-тапсырма: Қатесі бар өрнектер',
            desc: 'Қате математикалық өрнектерді басып өшіріңіз (сызыңыз). Дұрыс өрнектердің қасындағы әріптерден сөз құраңыз:',
            audioFile: 'assets/audio/будка_охраника.mp3',
            type: 'equations',
            validAnswers: ['будка охраника', 'будка охраны', 'будка охраник', 'күзетші будкасы'],
            hint: 'Тек математикалық тұрғыдан ДҰРЫС теңдеулердің әріптерін ретімен оқыңыз.'
        },
        {
            id: 'end-quest',
            title: 'Құттықтаймыз!',
            desc: 'Барлық тапсырмалар сәтті аяқталды!',
            audioFile: 'assets/audio/congratulations.mp3'
        }
    ];

    // ----------------------------------------------------------------------
    // 2. DOM Элементтерін алу
    // ----------------------------------------------------------------------
    const elProgressBar = document.getElementById('progress-bar');
    const elProgressText = document.getElementById('progress-text');
    const elTimerDisplay = document.getElementById('timer-display');
    const elSoundBtn = document.getElementById('sound-toggle-btn');
    const elHintBtn = document.getElementById('hint-btn');
    const elRestartBtn = document.getElementById('restart-btn');
    const elTaskCard = document.getElementById('task-card');
    
    // Модаль терезе
    const elModal = document.getElementById('hint-modal');
    const elModalText = document.getElementById('modal-hint-text');
    const elModalClose = document.getElementById('modal-close-btn');

    // Drawing Canvas элементтері
    const elDrawingToolbar = document.getElementById('drawing-toolbar');
    const elToolPencil = document.getElementById('tool-pencil');
    const elToolEraser = document.getElementById('tool-eraser');
    const elColorPicker = document.getElementById('tool-color');
    const elSizePicker = document.getElementById('tool-size');
    const elClearCanvasBtn = document.getElementById('tool-clear');

    // ----------------------------------------------------------------------
    // 3. Дыбыстық жүйе (Web Audio API & Audio Elements)
    // ----------------------------------------------------------------------
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    function playBeep(type) {
        if (!gameState.isSoundEnabled) return;
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);

            if (type === 'success') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
                osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3); // A5
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.3);
            } else if (type === 'error') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(180, audioCtx.currentTime);
                osc.frequency.setValueAtTime(130, audioCtx.currentTime + 0.15);
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.3);
            } else if (type === 'click') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.05);
            }
        } catch (e) {
            console.warn('Audio Context error:', e);
        }
    }

    function playVoiceAudio(audioSrc, textFallback) {
        if (!gameState.isSoundEnabled) return;
        
        if (audioSrc) {
            const audio = new Audio(audioSrc);
            audio.play().catch(() => {
                speakTextFallback(textFallback);
            });
        } else if (textFallback) {
            speakTextFallback(textFallback);
        }
    }

    function speakTextFallback(text) {
        if ('speechSynthesis' in window && gameState.isSoundEnabled) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'ru-RU';
            utterance.rate = 0.95;
            window.speechSynthesis.speak(utterance);
        }
    }

    // ----------------------------------------------------------------------
    // 4. Таймер және Прогресс басқару
    // ----------------------------------------------------------------------
    function startTimer() {
        if (gameState.timerInterval) return;
        gameState.startTime = Date.now() - (gameState.elapsedSeconds * 1000);
        gameState.timerInterval = setInterval(() => {
            gameState.elapsedSeconds = Math.floor((Date.now() - gameState.startTime) / 1000);
            updateTimerDisplay();
        }, 1000);
    }

    function stopTimer() {
        if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
            gameState.timerInterval = null;
        }
    }

    function updateTimerDisplay() {
        const mins = Math.floor(gameState.elapsedSeconds / 60).toString().padStart(2, '0');
        const secs = (gameState.elapsedSeconds % 60).toString().padStart(2, '0');
        elTimerDisplay.textContent = `${mins}:${secs}`;
    }

    function updateProgress() {
        const idx = gameState.currentTaskIndex;
        if (idx === 0) {
            elProgressBar.style.width = '0%';
            elProgressText.textContent = 'Дайындық...';
        } else if (idx > gameState.totalTasks) {
            elProgressBar.style.width = '100%';
            elProgressText.textContent = 'Квест аяқталды!';
        } else {
            const pct = Math.round((idx / gameState.totalTasks) * 100);
            elProgressBar.style.width = `${pct}%`;
            elProgressText.textContent = `Тапсырма: ${idx} / ${gameState.totalTasks}`;
        }
    }

    // ----------------------------------------------------------------------
    // 5. Жауапты Нормализациялау (String Normalization)
    // ----------------------------------------------------------------------
    function normalizeAnswer(str) {
        if (!str) return '';
        return str
            .toLowerCase()
            .trim()
            .replace(/[ёе]/g, 'е')
            .replace(/[ұу]/g, 'у')
            .replace(/[өо]/g, 'о')
            .replace(/[үу]/g, 'у')
            .replace(/[ңн]/g, 'н')
            .replace(/[ғг]/g, 'г')
            .replace(/[қк]/g, 'к')
            .replace(/[іиi]/g, 'и')
            .replace(/[һх]/g, 'х')
            .replace(/\s+/g, ' ');
    }

    function checkAnswer(userInput, validAnswers) {
        const normUser = normalizeAnswer(userInput);
        return validAnswers.some(ans => normalizeAnswer(ans) === normUser);
    }

    // ----------------------------------------------------------------------
    // 6. Тапсырманы Рендерлеу (Render Task UI)
    // ----------------------------------------------------------------------
    function renderTask(index) {
        gameState.currentTaskIndex = index;
        updateProgress();

        const task = tasksData[index];
        elTaskCard.innerHTML = '';

        // Canvas саймандар панелін тек суреті бар тапсырмаларда көрсету
        if (task.type === 'image') {
            elDrawingToolbar.style.display = 'flex';
        } else {
            elDrawingToolbar.style.display = 'none';
        }

        // 6.1. Бастапқы экран (Start)
        if (index === 0) {
            elTaskCard.innerHTML = `
                <div class="welcome-screen">
                    <div class="welcome-icon">🎯</div>
                    <h1 class="welcome-title">Сәлем, Қатысушы!</h1>
                    <div class="welcome-text">
                        Квест тапсырмаларын кезегімен шешіңіз, шыққан сөздерді жазып отырыңыз. <br>
                        Шыққан орындарға барып, суретке түсіңіз, коллаж жасап, Instagram Stories-ке салғанда <b>abs.edu.kz</b> парақшасын белгілеңіз! <br>
                        ⏰ <b>Дедлайн:</b> сейсенбі, 17:00
                    </div>
                    <button id="start-quest-btn" class="big-btn">
                        🚀 Квестті бастау
                    </button>
                </div>
            `;
            document.getElementById('start-quest-btn').addEventListener('click', () => {
                playBeep('click');
                startTimer();
                renderTask(1);
            });
            return;
        }

        // 6.2. Соңғы экран (End Quest)
        if (index > gameState.totalTasks) {
            stopTimer();
            playBeep('success');
            playVoiceAudio(task.audioFile, 'Поздравляем! Квест успешно пройден!');
            
            const mins = Math.floor(gameState.elapsedSeconds / 60);
            const secs = gameState.elapsedSeconds % 60;

            elTaskCard.innerHTML = `
                <div class="finish-screen">
                    <div class="finish-icon">🎉</div>
                    <h1 class="finish-title">Тамаша! Квест Аяқталды!</h1>
                    <div class="finish-text">
                        Сіз барлық 6 тапсырманы <b>${mins} мин ${secs} сек</b> ішінде сәтті орындадыңыз!
                    </div>
                    
                    <div class="task-list-summary">
                        <h3>📍 Табылған 6 орын тізімі:</h3>
                        <ol>
                            <li>Ұлы Отан соғысы монументі / ескерткіші</li>
                            <li>Деканат</li>
                            <li>Белый ангар</li>
                            <li>Студент магазин</li>
                            <li>Корпус 1</li>
                            <li>Будка охраны</li>
                        </ol>
                    </div>

                    <div class="welcome-text" style="border-color: var(--accent-color); background: #fef3c7;">
                        📸 <b>Келесі қадам:</b> Осы орындарға барып суретке түсіңіз, коллаж жасап, Instagram Stories-ке жариялаңыз және <b>@abs.edu.kz</b> парақшасын белгілеңіз!
                    </div>

                    <button id="restart-game-btn" class="big-btn">
                        🔄 Қайтадан бастау
                    </button>
                </div>
            `;
            document.getElementById('restart-game-btn').addEventListener('click', () => {
                playBeep('click');
                gameState.elapsedSeconds = 0;
                updateTimerDisplay();
                renderTask(0);
            });
            return;
        }

        // 6.3. Тапсырмалар (Tasks 1..6)
        const headerHTML = `
            <div class="task-header">
                <div class="task-title">
                    <span>${task.title}</span>
                </div>
                <div class="task-desc">${task.desc}</div>
                ${task.subDesc ? `<div style="font-weight:bold; margin-top:6px; color:var(--primary-color);">${task.subDesc}</div>` : ''}
            </div>
        `;

        let bodyHTML = '';

        // Тапсырма түріне қарай мазмұн қалыптастыру
        if (task.type === 'image') {
            bodyHTML = `
                <div class="media-container" id="media-box">
                    <div class="zoom-controls">
                        <button class="zoom-btn" id="zoom-in">+</button>
                        <button class="zoom-btn" id="zoom-out">−</button>
                        <button class="zoom-btn" id="zoom-reset">⟲</button>
                    </div>
                    <img src="${task.imgSrc}" alt="Task Image" class="task-img" id="task-img">
                    <canvas class="canvas-overlay" id="drawing-canvas"></canvas>
                </div>
            `;
        } else if (task.type === 'hangar') {
            bodyHTML = `
                <div style="text-align:center; width:100%;">
                    <img src="${task.imgSrc}" alt="Clock Hangar" style="max-width:300px; height:auto; margin-bottom:12px;">
                    <div style="overflow-x:auto;">
                        <table class="cipher-table">
                            <thead>
                                <tr>
                                    <th>⏰</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>10</th><th>11</th><th>12</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><th>00</th><td>ё</td><td>э</td><td>щ</td><td>о</td><td>я</td><td>т</td><td>ч</td><td>ъ</td><td>т</td><td>а</td><td>д</td><td>к</td></tr>
                                <tr><th>10</th><td>в</td><td>ф</td><td>в</td><td>э</td><td>х</td><td>ь</td><td>з</td><td>н</td><td>ж</td><td>э</td><td>ш</td><td>о</td></tr>
                                <tr><th>15</th><td>ь</td><td>к</td><td>г</td><td>з</td><td>л</td><td>ф</td><td>с</td><td>т</td><td>ц</td><td>п</td><td>ы</td><td>—</td></tr>
                                <tr><th>20</th><td>ш</td><td>ц</td><td>ш</td><td>й</td><td>ч</td><td>ъ</td><td>ш</td><td>з</td><td>и</td><td>к</td><td>к</td><td>п</td></tr>
                                <tr><th>30</th><td>ъ</td><td>м</td><td>у</td><td>ъ</td><td>ю</td><td>ё</td><td>ю</td><td>д</td><td>о</td><td>ч</td><td>в</td><td>м</td></tr>
                                <tr><th>40</th><td>п</td><td>с</td><td>и</td><td>з</td><td>м</td><td>ё</td><td>ю</td><td>т</td><td>б</td><td>в</td><td>я</td><td>щ</td></tr>
                                <tr><th>45</th><td>х</td><td>ц</td><td>ж</td><td>ч</td><td>щ</td><td>и</td><td>у</td><td>ж</td><td>д</td><td>м</td><td>я</td><td>п</td></tr>
                                <tr><th>50</th><td>с</td><td>о</td><td>э</td><td>д</td><td>ф</td><td>е</td><td>с</td><td>ь</td><td>у</td><td>х</td><td>щ</td><td>р</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        } else if (task.type === 'calendar') {
            bodyHTML = `
                <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:20px; width:100%;">
                    <div class="calendar-widget">
                        <div class="calendar-header">📅 Қаңтар 2025</div>
                        <div class="calendar-grid">
                            <div class="day-name">Дс</div><div class="day-name">Сс</div><div class="day-name">Ср</div>
                            <div class="day-name">Бс</div><div class="day-name">Жм</div><div class="day-name">Сн</div>
                            <div class="day-name">Жк</div>
                            
                            <!-- Қаңтар 2025 сәрсенбіде басталады (1-31) -->
                            <div class="day-cell empty"></div><div class="day-cell empty"></div>
                            ${Array.from({length: 31}, (_, i) => `<div class="day-cell" data-day="${i+1}">${i+1}</div>`).join('')}
                        </div>
                    </div>

                    <div style="flex:1; min-width:250px; background:#f8fafc; padding:12px; border-radius:12px; border:1px solid #cbd5e1; font-size:0.88rem; line-height:1.6;">
                        <div style="font-weight:bold; color:var(--primary-color); margin-bottom:6px;">🔍 Мәндер тізімі:</div>
                        <ol style="padding-left:20px;">
                            <li>3-ші жексенбі (19)</li><li>3-ші дүйсенбі (20)</li><li>3-ші сейсенбі (21)</li>
                            <li>1-ші жексенбі (5)</li><li>1-ші дүйсенбі (6)</li><li>3-ші сәрсенбі (15)</li>
                            <li>3-ші дүйсенбі (20)</li><li>2-ші сейсенбі (14)</li><li>1-ші сәрсенбі (1)</li>
                            <li>1-ші сенбі (4)</li><li>1-ші сәрсенбі (1)</li><li>2-ші бейсенбі (9)</li>
                            <li>2-ші жұма (10)</li><li>3-ші сәрсенбі (15)</li>
                        </ol>
                        <div style="margin-top:8px; font-weight:600; color:#b45309;">💡 Кілті: Дата саны = Әліпбидегі әріп реті (А=1, Б=2, В=3...)</div>
                    </div>
                </div>
            `;
        } else if (task.type === 'checker') {
            bodyHTML = `
                <div style="overflow-x:auto; width:100%;">
                    <table class="checker-grid">
                        <tr>
                            <td class="cell-header"></td><td class="cell-header">a</td><td class="cell-header">b</td><td class="cell-header">c</td><td class="cell-header">d</td><td class="cell-header">e</td><td class="cell-header">f</td><td class="cell-header">g</td><td class="cell-header">h</td>
                        </tr>
                        <tr><td class="cell-header">1</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">и</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">ц</td></tr>
                        <tr><td class="cell-header">2</td><td class="cell-dark">р</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">к</td><td class="cell-light"></td><td class="cell-dark">н</td><td class="cell-light"></td></tr>
                        <tr><td class="cell-header">3</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">у</td></tr>
                        <tr><td class="cell-header">4</td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">г</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">э</td><td class="cell-light"></td></tr>
                        <tr><td class="cell-header">5</td><td class="cell-light"></td><td class="cell-dark">ы</td><td class="cell-light"></td><td class="cell-dark">п</td><td class="cell-light"></td><td class="cell-dark">о</td><td class="cell-light"></td><td class="cell-dark"></td></tr>
                        <tr><td class="cell-header">6</td><td class="cell-dark">д</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">с</td><td class="cell-light"></td><td class="cell-dark">а</td><td class="cell-light"></td></tr>
                        <tr><td class="cell-header">7</td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td></tr>
                        <tr><td class="cell-header">8</td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark"></td><td class="cell-light"></td><td class="cell-dark">[бос]</td><td class="cell-light"></td></tr>
                    </table>
                </div>
            `;
        } else if (task.type === 'equations') {
            const eqList = [
                { eq: '8 + 4 > 13 - 12', letter: 'б', correct: true },
                { eq: '16 - 6 = 10', letter: 'у', correct: true },
                { eq: '11 + 4 < 12 + 3', letter: 'м', correct: false },
                { eq: '18 - 13 = 8', letter: 'ю', correct: false },
                { eq: '9 + 6 > 19 - 17', letter: 'д', correct: true },
                { eq: '3 + 14 = 15', letter: 'д', correct: false },
                { eq: '11 - 10 > 14 - 2', letter: 'а', correct: false },
                { eq: '6 + 12 = 13', letter: 'б', correct: false },
                { eq: '15 - 1 = 14', letter: 'к', correct: true },
                { eq: '5 + 5 > 2 + 10', letter: 'т', correct: false },
                { eq: '13 + 1 = 13', letter: 'э', correct: false },
                { eq: '15 - 13 > 4 + 10', letter: 'л', correct: false },
                { eq: '16 - 12 > 13 - 12', letter: 'а', correct: true },
                { eq: '4 + 15 = 16', letter: 'в', correct: false },
                { eq: '8 - 4 > 1 + 18', letter: 'ч', correct: false },
                { eq: '10 + 7 = 17', letter: 'о', correct: true },
                { eq: '18 + 1 < 17 - 15', letter: 'и', correct: false },
                { eq: '16 - 4 = 7', letter: 'г', correct: false },
                { eq: '20 - 15 > 15 + 1', letter: 'ф', correct: false },
                { eq: '8 + 8 = 16', letter: 'х', correct: true },
                { eq: '20 - 11 > 17 - 4', letter: 'т', correct: false },
                { eq: '3 + 5 = 10', letter: 'х', correct: false },
                { eq: '16 + 1 > 17 + 2', letter: 'б', correct: false },
                { eq: '3 + 11 = 14', letter: 'р', correct: true },
                { eq: '9 + 1 > 12 + 1', letter: 'ё', correct: false },
                { eq: '11 - 8 = 7', letter: 'о', correct: false },
                { eq: '6 + 2 > 15 + 2', letter: 'й', correct: false },
                { eq: '3 + 8 = 11', letter: 'а', correct: true },
                { eq: '8 + 10 < 1 + 6', letter: 'и', correct: false },
                { eq: '4 - 1 = 6', letter: 'х', correct: false },
                { eq: '5 + 10 = 11', letter: 'с', correct: false },
                { eq: '2 - 1 < 1 + 6', letter: 'н', correct: true },
                { eq: '2 + 7 > 14 - 11', letter: 'и', correct: true },
                { eq: '10 + 5 = 15', letter: 'к', correct: true },
                { eq: '6 + 2 = 6', letter: 'р', correct: false },
                { eq: '5 + 11 > 10 + 7', letter: 'и', correct: false },
                { eq: '16 - 13 > 2 + 11', letter: 'щ', correct: false },
                { eq: '15 - 3 = 12', letter: 'а', correct: true },
                { eq: '3 - 1 < 4 - 3', letter: 'л', correct: false }
            ];

            bodyHTML = `
                <div class="equations-grid">
                    ${eqList.map((item, idx) => `
                        <div class="eq-item" data-idx="${idx}">
                            <span>${item.eq}</span>
                            <span class="eq-letter">${item.letter}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const answerHTML = `
            <div class="answer-section">
                <form class="answer-form" id="answer-form">
                    <input type="text" id="answer-input" class="answer-input" placeholder="Жауабыңызды жазыңыз..." autocomplete="off">
                    <button type="submit" class="submit-btn">
                        <span>Тексеру</span> ➔
                    </button>
                </form>
                <div class="feedback-msg" id="feedback-msg"></div>
            </div>
        `;

        elTaskCard.innerHTML = headerHTML + `<div class="task-body">${bodyHTML}</div>` + answerHTML;

        // 6.4. Оқиға өңдеушілері (Event Listeners for Current Task)
        
        // Күнтізбе күндерін басу
        if (task.type === 'calendar') {
            document.querySelectorAll('.day-cell[data-day]').forEach(cell => {
                cell.addEventListener('click', () => {
                    playBeep('click');
                    const day = cell.getAttribute('data-day');
                    const inp = document.getElementById('answer-input');
                    inp.focus();
                });
            });
        }

        // Өрнектерді сызу/басу
        if (task.type === 'equations') {
            document.querySelectorAll('.eq-item').forEach(item => {
                item.addEventListener('click', () => {
                    playBeep('click');
                    item.classList.toggle('crossed');
                });
            });
        }

        // Canvas Орнату (Тек сурет бар тапсырмаларда)
        if (task.type === 'image') {
            setupCanvasControls();
        }

        // Жауапты Тексеру
        const form = document.getElementById('answer-form');
        const input = document.getElementById('answer-input');
        const feedback = document.getElementById('feedback-msg');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = input.value;
            if (!val.trim()) return;

            if (checkAnswer(val, task.validAnswers)) {
                playBeep('success');
                feedback.className = 'feedback-msg success';
                feedback.innerHTML = '✅ Дұрыс! Келесі тапсырмаға өтуде...';

                // Дыбыстық жазбаны ойнату
                playVoiceAudio(task.audioFile, task.validAnswers[0]);

                gameState.completedTasks.add(index);
                
                setTimeout(() => {
                    renderTask(index + 1);
                }, 1200);
            } else {
                playBeep('error');
                feedback.className = 'feedback-msg error';
                feedback.innerHTML = '❌ Қате! Қайтадан байқап көрмексіз бе?';
                input.select();
            }
        });
    }

    // ----------------------------------------------------------------------
    // 7. Canvas сурет салу және масштабтау функциялары
    // ----------------------------------------------------------------------
    function setupCanvasControls() {
        const img = document.getElementById('task-img');
        const canvas = document.getElementById('drawing-canvas');
        if (!img || !canvas) return;

        function resizeCanvas() {
            canvas.width = img.clientWidth;
            canvas.height = img.clientHeight;
        }

        if (img.complete) {
            resizeCanvas();
        } else {
            img.onload = resizeCanvas;
        }

        window.addEventListener('resize', resizeCanvas);

        const ctx = canvas.getContext('2d');

        function getPos(e) {
            const rect = canvas.getBoundingClientRect();
            let clientX = e.clientX;
            let clientY = e.clientY;

            if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            }

            return {
                x: clientX - rect.left,
                y: clientY - rect.top
            };
        }

        function startDraw(e) {
            gameState.drawing = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        }

        function draw(e) {
            if (!gameState.drawing) return;
            e.preventDefault();
            const pos = getPos(e);

            if (gameState.tool === 'eraser') {
                ctx.clearRect(pos.x - gameState.lineWidth * 2, pos.y - gameState.lineWidth * 2, gameState.lineWidth * 4, gameState.lineWidth * 4);
            } else {
                ctx.strokeStyle = gameState.color;
                ctx.lineWidth = gameState.lineWidth;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
            }
        }

        function stopDraw() {
            gameState.drawing = false;
        }

        canvas.addEventListener('mousedown', startDraw);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDraw);
        canvas.addEventListener('mouseleave', stopDraw);

        canvas.addEventListener('touchstart', startDraw, { passive: false });
        canvas.addEventListener('touchmove', draw, { passive: false });
        canvas.addEventListener('touchend', stopDraw);

        // Zoom түймелері
        const btnZoomIn = document.getElementById('zoom-in');
        const btnZoomOut = document.getElementById('zoom-out');
        const btnZoomReset = document.getElementById('zoom-reset');

        if (btnZoomIn && btnZoomOut && btnZoomReset) {
            btnZoomIn.addEventListener('click', () => {
                gameState.zoomLevel = Math.min(gameState.zoomLevel + 0.25, 2.5);
                applyZoom();
            });
            btnZoomOut.addEventListener('click', () => {
                gameState.zoomLevel = Math.max(gameState.zoomLevel - 0.25, 0.75);
                applyZoom();
            });
            btnZoomReset.addEventListener('click', () => {
                gameState.zoomLevel = 1.0;
                applyZoom();
            });
        }

        function applyZoom() {
            img.style.transform = `scale(${gameState.zoomLevel})`;
            img.style.transformOrigin = 'center center';
            canvas.style.transform = `scale(${gameState.zoomLevel})`;
            canvas.style.transformOrigin = 'center center';
        }
    }

    // Canvas саймандар оқиғалары
    elToolPencil.addEventListener('click', () => {
        gameState.tool = 'pencil';
        elToolPencil.classList.add('active');
        elToolEraser.classList.remove('active');
        playBeep('click');
    });

    elToolEraser.addEventListener('click', () => {
        gameState.tool = 'eraser';
        elToolEraser.classList.add('active');
        elToolPencil.classList.remove('active');
        playBeep('click');
    });

    elColorPicker.addEventListener('change', (e) => {
        gameState.color = e.target.value;
        gameState.tool = 'pencil';
        elToolPencil.classList.add('active');
        elToolEraser.classList.remove('active');
    });

    elSizePicker.addEventListener('change', (e) => {
        gameState.lineWidth = parseInt(e.target.value, 10);
    });

    elClearCanvasBtn.addEventListener('click', () => {
        const canvas = document.getElementById('drawing-canvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            playBeep('click');
        }
    });

    // ----------------------------------------------------------------------
    // 8. Жалпы түймелер мен Модальді басқару
    // ----------------------------------------------------------------------
    elSoundBtn.addEventListener('click', () => {
        gameState.isSoundEnabled = !gameState.isSoundEnabled;
        elSoundBtn.textContent = gameState.isSoundEnabled ? '🔊 Дыбыс: Қосулы' : '🔇 Дыбыс: Өшірулі';
        playBeep('click');
    });

    elHintBtn.addEventListener('click', () => {
        playBeep('click');
        const task = tasksData[gameState.currentTaskIndex];
        if (task && task.hint) {
            elModalText.textContent = task.hint;
        } else {
            elModalText.textContent = 'Бұл кезеңде қосымша көмек жоқ.';
        }
        elModal.classList.add('active');
    });

    elModalClose.addEventListener('click', () => {
        playBeep('click');
        elModal.classList.remove('active');
    });

    elModal.addEventListener('click', (e) => {
        if (e.target === elModal) {
            elModal.classList.remove('active');
        }
    });

    elRestartBtn.addEventListener('click', () => {
        if (confirm('Квестті басынан қайта бастағыңыз келе ме?')) {
            playBeep('click');
            stopTimer();
            gameState.elapsedSeconds = 0;
            updateTimerDisplay();
            renderTask(0);
        }
    });

    // ----------------------------------------------------------------------
    // 9. Алғашқы іске қосу
    // ----------------------------------------------------------------------
    renderTask(0);
});
