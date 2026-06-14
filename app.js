// ==========================================================================
// POKER TIMER — DUAL TIMER APP
// ==========================================================================

// ── State ──
const state = {
    // Config (set from setup)
    minutesTotal: 25 * 60,  // total seconds for minutes timer
    turnTotal: 25,          // total seconds for seconds/turn timer
    extraTime: 15,          // seconds to add per extension

    // Minutes timer
    minutesLeft: 25 * 60,
    minutesRunning: false,
    minutesEnded: false,

    // Seconds timer
    secondsLeft: 25,
    secondsRunning: false,
    secondsEnded: false,

    // Sound
    soundEnabled: true
};

let minutesInterval = null;
let secondsInterval = null;
let audioCtx = null;

// ==========================================================================
// SOUND SYNTHESIZER (WEB AUDIO API)
// ==========================================================================
function playTone(freq, duration, type = 'sine', volume = 0.1) {
    if (!state.soundEnabled) return;
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
        console.warn("Audio playback failed:", e);
    }
}

function playWarningBeep() {
    playTone(987.77, 0.08, 'sine', 0.15);
}

function playTimerEndAlarm() {
    // Premium casino alarm arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50];
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.3, 'triangle', 0.22), i * 120);
    });
}

function playExtensionSound() {
    playTone(440, 0.08, 'sine', 0.15);
    setTimeout(() => playTone(659.25, 0.15, 'sine', 0.15), 80);
}

function playButtonPress() {
    playTone(330, 0.04, 'sine', 0.05);
}

// ==========================================================================
// DOM SELECTORS
// ==========================================================================
const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');

// Setup inputs
const inputMinutes = document.getElementById('input-minutes');
const inputSeconds = document.getElementById('input-seconds');
const inputTurnSeconds = document.getElementById('input-turn-seconds');
const inputExtraTime = document.getElementById('input-extra-time');
const btnStart = document.getElementById('btn-start');

// Minutes timer
const minutesTimerDisplay = document.getElementById('minutes-timer-display');
const minutesProgressFill = document.getElementById('minutes-progress-fill');
const btnMinutesPlayPause = document.getElementById('btn-minutes-play-pause');
const btnMinutesReset = document.getElementById('btn-minutes-reset');
const timerMinutesCard = document.getElementById('timer-minutes-card');

// Seconds timer
const secondsTimerDisplay = document.getElementById('seconds-timer-display');
const secondsTimerRing = document.getElementById('seconds-timer-ring');
const btnSecondsPlayPause = document.getElementById('btn-seconds-play-pause');
const btnSecondsReset = document.getElementById('btn-seconds-reset');
const btnExtension = document.getElementById('btn-extension');
const extensionLabel = document.getElementById('extension-label');
const timerSecondsCard = document.getElementById('timer-seconds-card');

// Bottom bar
const btnSoundToggle = document.getElementById('btn-sound-toggle');
const btnBackSetup = document.getElementById('btn-back-setup');

// ==========================================================================
// UTILITY
// ==========================================================================
function formatTime(totalSeconds) {
    if (totalSeconds < 0) totalSeconds = 0;
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Ring circumference: 2 * PI * 88 ≈ 553
const RING_CIRCUMFERENCE = 2 * Math.PI * 88;

// ==========================================================================
// RENDER / UI UPDATES
// ==========================================================================
function updateMinutesDisplay() {
    minutesTimerDisplay.textContent = formatTime(state.minutesLeft);

    // Progress bar
    const percent = state.minutesTotal > 0
        ? (state.minutesLeft / state.minutesTotal) * 100
        : 0;
    minutesProgressFill.style.width = `${percent}%`;

    // Critical state (last 30 seconds)
    if (state.minutesLeft <= 30 && state.minutesLeft > 0 && !state.minutesEnded) {
        minutesTimerDisplay.classList.add('time-critical');
        minutesTimerDisplay.classList.remove('time-ended');
    } else if (state.minutesEnded || state.minutesLeft <= 0) {
        minutesTimerDisplay.classList.remove('time-critical');
        minutesTimerDisplay.classList.add('time-ended');
    } else {
        minutesTimerDisplay.classList.remove('time-critical', 'time-ended');
    }

    // Card state classes
    timerMinutesCard.classList.toggle('timer-running', state.minutesRunning);
    timerMinutesCard.classList.toggle('timer-ended', state.minutesEnded);

    // Play/Pause icon
    const playIcon = btnMinutesPlayPause.querySelector('.icon-play');
    const pauseIcon = btnMinutesPlayPause.querySelector('.icon-pause');
    if (state.minutesRunning) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
    } else {
        playIcon.classList.remove('hidden');
        pauseIcon.classList.add('hidden');
    }
}

function updateSecondsDisplay() {
    secondsTimerDisplay.textContent = state.secondsLeft;

    // Ring progress
    const offset = state.turnTotal > 0
        ? RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * (state.secondsLeft / state.turnTotal))
        : 0;
    secondsTimerRing.style.strokeDashoffset = offset;

    // Critical state (last 5 seconds)
    if (state.secondsLeft <= 5 && state.secondsLeft > 0 && !state.secondsEnded) {
        secondsTimerDisplay.classList.add('time-critical');
        secondsTimerDisplay.classList.remove('time-ended');
        secondsTimerRing.style.stroke = 'var(--color-danger)';
    } else if (state.secondsEnded || state.secondsLeft <= 0) {
        secondsTimerDisplay.classList.remove('time-critical');
        secondsTimerDisplay.classList.add('time-ended');
        secondsTimerRing.style.stroke = 'var(--color-danger)';
    } else {
        secondsTimerDisplay.classList.remove('time-critical', 'time-ended');
        secondsTimerRing.style.stroke = 'var(--color-emerald)';
    }

    // Card state classes
    timerSecondsCard.classList.toggle('timer-running', state.secondsRunning);
    timerSecondsCard.classList.toggle('timer-ended', state.secondsEnded);

    // Play/Pause icon
    const playIcon = btnSecondsPlayPause.querySelector('.icon-play');
    const pauseIcon = btnSecondsPlayPause.querySelector('.icon-pause');
    if (state.secondsRunning) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
    } else {
        playIcon.classList.remove('hidden');
        pauseIcon.classList.add('hidden');
    }

    // Extension label
    extensionLabel.textContent = `+${state.extraTime}s`;
}

// ==========================================================================
// TIMER ENGINES
// ==========================================================================
function startMinutesTimer() {
    if (minutesInterval) clearInterval(minutesInterval);
    if (state.minutesEnded) return;

    state.minutesRunning = true;
    updateMinutesDisplay();

    minutesInterval = setInterval(() => {
        state.minutesLeft--;

        // Warning beep at last 5 seconds
        if (state.minutesLeft <= 5 && state.minutesLeft > 0) {
            playWarningBeep();
        }

        if (state.minutesLeft <= 0) {
            state.minutesLeft = 0;
            playTimerEndAlarm();
            // Auto-reset and keep running
            state.minutesLeft = state.minutesTotal;
        }

        updateMinutesDisplay();
    }, 1000);
}

function pauseMinutesTimer() {
    state.minutesRunning = false;
    if (minutesInterval) {
        clearInterval(minutesInterval);
        minutesInterval = null;
    }
    updateMinutesDisplay();
}

function resetMinutesTimer() {
    pauseMinutesTimer();
    state.minutesLeft = state.minutesTotal;
    state.minutesEnded = false;
    updateMinutesDisplay();
}

function startSecondsTimer() {
    if (secondsInterval) clearInterval(secondsInterval);
    if (state.secondsEnded) return;

    state.secondsRunning = true;
    updateSecondsDisplay();

    secondsInterval = setInterval(() => {
        state.secondsLeft--;

        // Warning beep at last 5 seconds
        if (state.secondsLeft <= 5 && state.secondsLeft > 0) {
            playWarningBeep();
        }

        if (state.secondsLeft <= 0) {
            state.secondsLeft = 0;
            playTimerEndAlarm();
            // Auto-reset and keep running
            state.secondsLeft = state.turnTotal;
        }

        updateSecondsDisplay();
    }, 1000);
}

function pauseSecondsTimer() {
    state.secondsRunning = false;
    if (secondsInterval) {
        clearInterval(secondsInterval);
        secondsInterval = null;
    }
    updateSecondsDisplay();
}

function resetSecondsTimer(autoStart = true) {
    pauseSecondsTimer();
    state.secondsLeft = state.turnTotal;
    state.secondsEnded = false;
    updateSecondsDisplay();
    if (autoStart) {
        startSecondsTimer();
    }
}

// ==========================================================================
// SCREEN TRANSITIONS
// ==========================================================================
function goToGameScreen() {
    setupScreen.classList.remove('active');
    setupScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');

    updateMinutesDisplay();
    updateSecondsDisplay();
    updateSoundButton();
}

function goToSetupScreen() {
    // Stop everything
    pauseMinutesTimer();
    pauseSecondsTimer();

    gameScreen.classList.add('hidden');
    setupScreen.classList.remove('hidden');
    setupScreen.classList.add('active');
}

// ==========================================================================
// SOUND TOGGLE
// ==========================================================================
function updateSoundButton() {
    const onIcon = btnSoundToggle.querySelector('.icon-sound-on');
    const offIcon = btnSoundToggle.querySelector('.icon-sound-off');

    if (state.soundEnabled) {
        btnSoundToggle.classList.add('sound-active');
        onIcon.classList.remove('hidden');
        offIcon.classList.add('hidden');
    } else {
        btnSoundToggle.classList.remove('sound-active');
        onIcon.classList.add('hidden');
        offIcon.classList.remove('hidden');
    }
}

// ==========================================================================
// EVENT LISTENERS
// ==========================================================================

// ── Setup ──
btnStart.addEventListener('click', () => {
    const mins = parseInt(inputMinutes.value) || 0;
    const secs = parseInt(inputSeconds.value) || 0;
    const turnSecs = parseInt(inputTurnSeconds.value) || 25;
    const extra = parseInt(inputExtraTime.value) || 15;

    const totalMinutesSeconds = mins * 60 + secs;

    if (totalMinutesSeconds < 1) {
        alert("El temporizador general debe ser de al menos 1 segundo.");
        return;
    }
    if (turnSecs < 5) {
        alert("El temporizador de turno debe ser de al menos 5 segundos.");
        return;
    }
    if (extra < 1) {
        alert("El tiempo extra debe ser de al menos 1 segundo.");
        return;
    }

    // Set state
    state.minutesTotal = totalMinutesSeconds;
    state.minutesLeft = totalMinutesSeconds;
    state.minutesRunning = false;
    state.minutesEnded = false;

    state.turnTotal = turnSecs;
    state.secondsLeft = turnSecs;
    state.secondsRunning = false;
    state.secondsEnded = false;

    state.extraTime = extra;

    playButtonPress();
    goToGameScreen();
});

// ── Minutes Timer Controls ──
btnMinutesPlayPause.addEventListener('click', () => {
    playButtonPress();
    if (state.minutesRunning) {
        pauseMinutesTimer();
        pauseSecondsTimer();
    } else {
        if (state.minutesEnded) {
            resetMinutesTimer();
        }
        startMinutesTimer();
        // Also start seconds timer to keep both in sync
        if (!state.secondsRunning && !state.secondsEnded) {
            startSecondsTimer();
        }
    }
});

btnMinutesReset.addEventListener('click', () => {
    playButtonPress();
    resetMinutesTimer();
});

// ── Seconds Timer Controls ──
btnSecondsPlayPause.addEventListener('click', () => {
    playButtonPress();
    if (state.secondsRunning) {
        pauseSecondsTimer();
        pauseMinutesTimer();
    } else {
        if (state.secondsEnded) {
            resetSecondsTimer();
        }
        startSecondsTimer();
        // Also start minutes timer to keep both in sync
        if (!state.minutesRunning && !state.minutesEnded) {
            startMinutesTimer();
        }
    }
});

btnSecondsReset.addEventListener('click', () => {
    playButtonPress();
    resetSecondsTimer();
});

// ── Extension Button ──
btnExtension.addEventListener('click', () => {
    playExtensionSound();
    state.secondsLeft += state.extraTime;
    // If was ended, revive
    if (state.secondsEnded) {
        state.secondsEnded = false;
    }
    updateSecondsDisplay();
});

// ── Bottom Bar ──
btnSoundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    if (state.soundEnabled) playButtonPress();
    updateSoundButton();
});

btnBackSetup.addEventListener('click', () => {
    playButtonPress();
    if (state.minutesRunning || state.secondsRunning) {
        const confirm_ = confirm("Los temporizadores están corriendo. ¿Deseas volver a la configuración?");
        if (!confirm_) return;
    }
    goToSetupScreen();
});

// ==========================================================================
// INIT
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
    updateSoundButton();
});
