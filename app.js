// ==========================================================================
// STATE MANAGEMENT & DEFAULT CONFIG
// ==========================================================================
const DEFAULT_STATE = {
    turnDuration: 25,       // seconds
    levelDuration: 25 * 60, // seconds (25 minutes)
    initialAttempts: 3,     // extension attempts
    players: [],            // Array of: { id, name, attempts: number, eliminated: boolean }
    activePlayerIndex: 0,
    currentLevel: 1,        // Level 1 to 14
    levelTimeLeft: 25 * 60, // seconds
    turnTimeLeft: 25,       // seconds
    isGameRunning: false,   // if tournament has started
    isTurnRunning: false,   // if active player turn timer is ticking
    soundEnabled: true,
    currentHand: 1,         // Current poker hand/round
    turnsPlayedInHand: 0,   // Turns taken in the current hand
    isHandPaused: false,    // True when hand finishes and asks to deal/shuffle
    levelsCount: 14         // Number of blind levels (configurable)
};

let state = { ...DEFAULT_STATE };
let timerInterval = null;

// Web Audio API context placeholder
let audioCtx = null;

// ==========================================================================
// SOUND SYNTHESIZER (WEB AUDIO API)
// ==========================================================================
/**
 * Synthesizes a tone at a given frequency, duration, waveform and volume.
 * This runs natively in the browser without loading external audio assets.
 */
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
        
        // Anti-pop envelope
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
        console.warn("Audio playback not allowed or failed:", e);
    }
}

// Pre-defined sounds
function playWarningBeep() {
    // Quick high pitch beep
    playTone(987.77, 0.08, 'sine', 0.15); // B5 note
}

function playTurnEndBeep() {
    // Double casino synth beep (C5 -> G5)
    playTone(523.25, 0.12, 'sine', 0.2); 
    setTimeout(() => {
        playTone(783.99, 0.2, 'sine', 0.2);
    }, 120);
}

function playLevelChangeAlarm() {
    // Premium arpeggio chime (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, index) => {
        setTimeout(() => {
            playTone(freq, 0.35, 'triangle', 0.2);
        }, index * 100);
    });
}

function playExtensionSound() {
    // Joyful quick success chime (A4 -> E5)
    playTone(440, 0.08, 'sine', 0.15);
    setTimeout(() => {
        playTone(659.25, 0.15, 'sine', 0.15);
    }, 80);
}

function playButtonPress() {
    // Quick low click
    playTone(330, 0.04, 'sine', 0.05);
}

function playHandCompleteChime() {
    // Elegant arpeggio for hand completed (C5 -> E5 -> G5)
    playTone(523.25, 0.1, 'sine', 0.2);
    setTimeout(() => playTone(659.25, 0.1, 'sine', 0.2), 80);
    setTimeout(() => playTone(783.99, 0.2, 'sine', 0.2), 160);
}

// ==========================================================================
// DOM ELEMENT SELECTORS
// ==========================================================================
// Screens
const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');
const restoreBanner = document.getElementById('restore-banner');

// Setup Inputs
const inputTurnTime = document.getElementById('input-turn-time');
const inputLevelTime = document.getElementById('input-level-time');
const inputAttempts = document.getElementById('input-attempts');
const inputPlayerName = document.getElementById('input-player-name');
const btnAddPlayer = document.getElementById('btn-add-player');
const setupPlayersList = document.getElementById('setup-players-list');
const btnStartGame = document.getElementById('btn-start-game');

// Setup Restore Buttons
const btnRestore = document.getElementById('btn-restore');
const btnDiscard = document.getElementById('btn-discard');

// Game Displays
const displayLevelName = document.getElementById('display-level-name');
const levelTimerText = document.getElementById('level-timer-text');
const levelProgressFill = document.getElementById('level-progress-fill');
const activePlayerName = document.getElementById('active-player-name');
const turnTimerText = document.getElementById('turn-timer-text');
const turnTimerRing = document.getElementById('turn-timer-ring');
const extensionBonusLabel = document.getElementById('extension-bonus-label');

// Hand Displays
const displayHandNumber = document.getElementById('display-hand-number');
const displayHandProgress = document.getElementById('display-hand-progress');
const handProgressFill = document.getElementById('hand-progress-fill');
const handAlertBanner = document.getElementById('hand-alert-banner');
const handBadge = document.getElementById('hand-badge');

// Game Controls
const btnLevelPlayPause = document.getElementById('btn-level-play-pause');
const btnLevelSkip = document.getElementById('btn-level-skip');
const btnResetGame = document.getElementById('btn-reset-game');
const btnToggleSound = document.getElementById('btn-toggle-sound');
const soundStatusText = document.getElementById('sound-status-text');
const btnTestSound = document.getElementById('btn-test-sound');

const btnTurnPlayPause = document.getElementById('btn-turn-play-pause');
const btnTurnPlayPauseText = document.getElementById('btn-turn-play-pause-text');
const btnUseExtension = document.getElementById('btn-use-extension');
const btnNextTurn = document.getElementById('btn-next-turn');

// Players List (In Game)
const btnAddPlayerMid = document.getElementById('btn-add-player-mid');
const midAddPlayerWrapper = document.getElementById('mid-add-player-wrapper');
const inputPlayerNameMid = document.getElementById('input-player-name-mid');
const btnSavePlayerMid = document.getElementById('btn-save-player-mid');
const btnCancelPlayerMid = document.getElementById('btn-cancel-player-mid');
const gamePlayersTableBody = document.getElementById('game-players-table-body');

// Level Timeline List
const levelsTimelineContainer = document.getElementById('levels-timeline-container');

// Modals
const modalConfirmReset = document.getElementById('modal-confirm-reset');
const btnConfirmReset = document.getElementById('btn-confirm-reset');
const btnCancelReset = document.getElementById('btn-cancel-reset');

// ==========================================================================
// SESSION PERSISTENCE (LOCAL STORAGE)
// ==========================================================================
const LOCAL_STORAGE_KEY = 'poker_timer_session_state';

function saveSession() {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
}

function loadSession() {
    try {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.error("Error loading session:", e);
    }
    return null;
}

function clearSession() {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
}

function checkSavedSession() {
    const saved = loadSession();
    if (saved && saved.isGameRunning) {
        restoreBanner.classList.remove('hidden');
    } else {
        restoreBanner.classList.add('hidden');
    }
}

// ==========================================================================
// RENDER & UI UPDATES
// ==========================================================================

/**
 * Format seconds to MM:SS string
 */
function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Refreshes setup players list
 */
function renderSetupPlayers() {
    setupPlayersList.innerHTML = '';
    
    if (state.players.length === 0) {
        setupPlayersList.innerHTML = `<li class="empty-list-placeholder">Añade al menos 2 jugadores para comenzar</li>`;
        btnStartGame.disabled = true;
        return;
    }
    
    state.players.forEach((player) => {
        const li = document.createElement('li');
        li.className = 'player-item-setup';
        li.innerHTML = `
            <span class="player-item-name">${escapeHTML(player.name)}</span>
            <button class="btn-delete-player" data-id="${player.id}" title="Eliminar">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
        `;
        setupPlayersList.appendChild(li);
    });
    
    // Enable start game button if there are at least 2 players
    btnStartGame.disabled = state.players.length < 2;
}

/**
 * Renders the timeline showing all 14 blind levels
 */
function renderLevelsTimeline() {
    levelsTimelineContainer.innerHTML = '';
    
    // Render levels dynamically based on levelsCount
    for (let i = 1; i <= state.levelsCount; i++) {
        const item = document.createElement('div');
        let statusClass = '';
        if (i < state.currentLevel) {
            statusClass = 'completed';
        } else if (i === state.currentLevel) {
            statusClass = 'active';
        }
        
        item.className = `timeline-item ${statusClass}`;
        item.innerHTML = `
            <div class="timeline-item-title">Tiempo ${i}</div>
            <div class="timeline-item-duration">${Math.floor(state.levelDuration / 60)} min</div>
        `;
        levelsTimelineContainer.appendChild(item);
    }
    
    // Scroll active item into view within container
    const activeItem = levelsTimelineContainer.querySelector('.timeline-item.active');
    if (activeItem) {
        activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
}

/**
 * Renders the interactive players list table in game dashboard
 */
function renderGamePlayersTable() {
    gamePlayersTableBody.innerHTML = '';
    
    if (state.players.length === 0) {
        return;
    }
    
    state.players.forEach((player, index) => {
        const tr = document.createElement('tr');
        const isActive = index === state.activePlayerIndex;
        
        let rowClass = 'player-row';
        if (isActive) rowClass += ' active';
        if (player.eliminated) rowClass += ' eliminated';
        
        tr.className = rowClass;
        tr.innerHTML = `
            <td>
                <div class="player-name-cell">
                    <span class="status-dot"></span>
                    <span>${escapeHTML(player.name)}</span>
                    ${isActive ? '<span class="badge badge-emerald">En Turno</span>' : ''}
                </div>
            </td>
            <td>
                <span class="attempts-badge">${player.attempts} / ${state.initialAttempts}</span>
            </td>
            <td>
                <div class="attempts-actions">
                    <button class="btn-attempt-adjust btn-sub" data-id="${player.id}" ${player.eliminated ? 'disabled' : ''}>-</button>
                    <button class="btn-attempt-adjust btn-add" data-id="${player.id}" ${player.eliminated ? 'disabled' : ''}>+</button>
                </div>
            </td>
            <td>
                <button class="btn-delete-player" data-id="${player.id}" title="Eliminar Jugador (Eliminado)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </td>
        `;
        gamePlayersTableBody.appendChild(tr);
    });
}

/**
 * Updates the screen displays based on current state (timer values, badge names)
 */
function updateDashboardDisplays() {
    // Level Timer Display
    displayLevelName.textContent = `Tiempo ${state.currentLevel}`;
    levelTimerText.textContent = formatTime(state.levelTimeLeft);
    
    // Level Progress Bar
    const progressPercent = (state.levelTimeLeft / state.levelDuration) * 100;
    levelProgressFill.style.width = `${progressPercent}%`;
    
    // Active players count (excluding eliminated ones)
    const activePlayersCount = state.players.filter(p => !p.eliminated).length;
    
    // Hand Display Update
    if (displayHandNumber) {
        displayHandNumber.textContent = `Mano #${state.currentHand}`;
        displayHandProgress.textContent = `Turnos: ${state.turnsPlayedInHand} de ${activePlayersCount}`;
        
        const handProgressPercent = activePlayersCount > 0 ? (state.turnsPlayedInHand / activePlayersCount) * 100 : 0;
        handProgressFill.style.width = `${handProgressPercent}%`;
        
        if (state.isHandPaused) {
            handAlertBanner.classList.remove('hidden');
            handBadge.textContent = "Mano Completada";
            handBadge.className = "badge badge-gold pulse-badge";
        } else {
            handAlertBanner.classList.add('hidden');
            handBadge.textContent = "Mesa en Juego";
            handBadge.className = "badge badge-gold";
        }
    }

    // Turn Display
    const activePlayer = getActivePlayer();
    if (activePlayer) {
        activePlayerName.textContent = activePlayer.name;
        // Extension Button Label
        extensionBonusLabel.textContent = `+${state.turnDuration}s`;
        
        // Enable or disable extension button
        if (activePlayer.attempts > 0 && !playerHasUsedAllAttempts(activePlayer) && !state.isHandPaused) {
            btnUseExtension.disabled = false;
        } else {
            btnUseExtension.disabled = true;
        }
    } else {
        activePlayerName.textContent = "Sin Jugadores";
        btnUseExtension.disabled = true;
    }
    
    // Active Turn Timer
    turnTimerText.textContent = state.turnTimeLeft;
    
    // Ring progress circle (SVG circumference is 440)
    const ringOffset = 440 - (440 * (state.turnTimeLeft / state.turnDuration));
    turnTimerRing.style.strokeDashoffset = ringOffset;
    
    // Low time visual cue (less than or equal to 5 seconds remaining)
    if (state.turnTimeLeft <= 5 && state.isTurnRunning) {
        turnTimerText.classList.add('time-warning-pulse');
        turnTimerRing.style.stroke = 'var(--color-danger)';
    } else {
        turnTimerText.classList.remove('time-warning-pulse');
        turnTimerRing.style.stroke = 'var(--color-emerald)';
    }
    
    // Buttons state
    // Level Play Pause Icon
    const levelPlayIcon = btnLevelPlayPause.querySelector('.icon-play');
    const levelPauseIcon = btnLevelPlayPause.querySelector('.icon-pause');
    const levelBtnText = btnLevelPlayPause.querySelector('.btn-text');
    
    if (state.isGameRunning && timerInterval) {
        levelPlayIcon.classList.add('hidden');
        levelPauseIcon.classList.remove('hidden');
        levelBtnText.textContent = "Pausar Reloj";
    } else {
        levelPlayIcon.classList.remove('hidden');
        levelPauseIcon.classList.add('hidden');
        levelBtnText.textContent = "Iniciar Reloj";
    }
    
    // Turn Play Pause Icon
    const turnPlayIcon = btnTurnPlayPause.querySelector('.turn-icon-play');
    const turnPauseIcon = btnTurnPlayPause.querySelector('.turn-icon-pause');
    
    if (state.isTurnRunning) {
        turnPlayIcon.classList.add('hidden');
        turnPauseIcon.classList.remove('hidden');
        btnTurnPlayPauseText.textContent = "Pausar Turno";
    } else {
        turnPlayIcon.classList.remove('hidden');
        turnPauseIcon.classList.add('hidden');
        if (state.isHandPaused) {
            btnTurnPlayPauseText.textContent = "Iniciar Siguiente Mano";
        } else {
            btnTurnPlayPauseText.textContent = "Reanudar Turno";
        }
    }
}

// Helper: Escape HTML to prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// ==========================================================================
// TOURNAMENT ENGINE / TIMERS
// ==========================================================================

function getActivePlayer() {
    if (state.players.length === 0) return null;
    return state.players[state.activePlayerIndex];
}

function playerHasUsedAllAttempts(player) {
    return player.attempts <= 0;
}

/**
 * Checks if a session setup has valid configuration inputs
 */
function validateConfigInputs() {
    const turn = parseInt(inputTurnTime.value);
    const lvl = parseInt(inputLevelTime.value);
    const atts = parseInt(inputAttempts.value);
    
    return !isNaN(turn) && turn >= 5 && !isNaN(lvl) && lvl >= 1 && !isNaN(atts) && atts >= 0;
}

/**
 * Initializes and starts the tournament game loop
 */
function startTournamentLoop() {
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        let stateChanged = false;
        
        // 1. Level Blind Clock Countdown
        // Level timer ticks only if game is running (timerInterval exists & game is not paused overall)
        if (state.isGameRunning) {
            state.levelTimeLeft--;
            stateChanged = true;
            
            // Level ended
            if (state.levelTimeLeft <= 0) {
                state.currentLevel++;
                
                // Max level capped at levelsCount
                if (state.currentLevel > state.levelsCount) {
                    state.currentLevel = state.levelsCount;
                    // Keep level running, or stop. Let's reset level timer anyway for endless tournament play
                    state.levelTimeLeft = state.levelDuration;
                } else {
                    state.levelTimeLeft = state.levelDuration;
                }
                
                playLevelChangeAlarm();
                renderLevelsTimeline();
            }
        }
        
        // 2. Active Player Turn Countdown
        if (state.isTurnRunning) {
            state.turnTimeLeft--;
            stateChanged = true;
            
            // Beep on last 5 seconds
            if (state.turnTimeLeft <= 5 && state.turnTimeLeft > 0) {
                playWarningBeep();
            }
            
            // Turn timer expired
            if (state.turnTimeLeft <= 0) {
                playTurnEndBeep();
                // Pass turn to next player automatically
                advanceToNextPlayer();
            }
        }
        
        if (stateChanged) {
            updateDashboardDisplays();
            saveSession();
        }
    }, 1000);
}

/**
 * Pauses all timers
 */
function pauseAllTimers() {
    state.isTurnRunning = false;
    // We don't change state.isGameRunning because it tracks if the level clock is running, 
    // but when we pause the level timer, we pause that.
    saveSession();
    updateDashboardDisplays();
}

/**
 * Advance turn to the next non-eliminated player
 */
function advanceToNextPlayer() {
    if (state.players.length === 0) return;
    
    const activePlayers = state.players.filter(p => !p.eliminated);
    const activePlayersCount = activePlayers.length;
    
    if (activePlayersCount <= 1) {
        // Only 1 or 0 players left, tournament essentially ended or paused
        state.isTurnRunning = false;
        state.turnTimeLeft = state.turnDuration;
        saveSession();
        updateDashboardDisplays();
        renderGamePlayersTable();
        return;
    }
    
    // Increment turns taken in the current hand
    state.turnsPlayedInHand++;
    
    // Advance player index
    let nextIndex = state.activePlayerIndex;
    let found = false;
    
    // Scan loop to find the next player index who is not eliminated
    for (let i = 0; i < state.players.length; i++) {
        nextIndex = (nextIndex + 1) % state.players.length;
        if (!state.players[nextIndex].eliminated) {
            found = true;
            break;
        }
    }
    
    if (found) {
        state.activePlayerIndex = nextIndex;
        state.turnTimeLeft = state.turnDuration;
    }
    
    // Check if the current Hand / Round of turns is completed
    if (state.turnsPlayedInHand >= activePlayersCount) {
        // HAND COMPLETED!
        state.turnsPlayedInHand = 0;
        state.currentHand++;
        state.isTurnRunning = false;
        state.isHandPaused = true;
        playHandCompleteChime();
    } else {
        playButtonPress();
    }
    
    renderGamePlayersTable();
    updateDashboardDisplays();
    saveSession();
}

/**
 * Transitions from Setup Screen to Game Screen
 */
function goToGameScreen() {
    setupScreen.classList.remove('active');
    setupScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    renderLevelsTimeline();
    renderGamePlayersTable();
    updateDashboardDisplays();
    
    // Setup the tournament loop (it will handle countdown ticks)
    startTournamentLoop();
}

/**
 * Transitions from Game Screen back to Setup Screen
 */
function goToSetupScreen() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    gameScreen.classList.add('hidden');
    setupScreen.classList.remove('hidden');
    setupScreen.classList.add('active');
    
    renderSetupPlayers();
    checkSavedSession();
}

// ==========================================================================
// EVENT LISTENERS & HANDLERS
// ==========================================================================

// --- Setup Screen Events ---

// Add player input Enter key
inputPlayerName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleAddPlayerSetup();
    }
});

btnAddPlayer.addEventListener('click', (e) => {
    e.preventDefault();
    handleAddPlayerSetup();
});

function handleAddPlayerSetup() {
    const name = inputPlayerName.value.trim();
    if (!name) return;
    
    // Add player structure
    const newPlayer = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        name: name,
        attempts: parseInt(inputAttempts.value) || 3,
        eliminated: false
    };
    
    state.players.push(newPlayer);
    inputPlayerName.value = '';
    inputPlayerName.focus();
    
    playButtonPress();
    renderSetupPlayers();
    saveSession();
}

// Delete player in setup screen list
setupPlayersList.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('.btn-delete-player');
    if (!deleteBtn) return;
    
    const id = deleteBtn.getAttribute('data-id');
    state.players = state.players.filter(p => p.id !== id);
    
    playButtonPress();
    renderSetupPlayers();
    saveSession();
});

// Start game button
btnStartGame.addEventListener('click', () => {
    const inputLevelsCount = document.getElementById('input-levels-count');
    if (!validateConfigInputs() || !inputLevelsCount || isNaN(parseInt(inputLevelsCount.value))) {
        alert("Por favor introduce valores de configuración válidos.");
        return;
    }
    
    // Update state config values
    state.turnDuration = parseInt(inputTurnTime.value);
    state.levelDuration = parseInt(inputLevelTime.value) * 60;
    state.initialAttempts = parseInt(inputAttempts.value);
    state.levelsCount = parseInt(inputLevelsCount.value) || 14;
    
    // Initialize timing variables
    state.levelTimeLeft = state.levelDuration;
    state.turnTimeLeft = state.turnDuration;
    state.currentLevel = 1;
    state.activePlayerIndex = 0;
    state.currentHand = 1;
    state.turnsPlayedInHand = 0;
    state.isHandPaused = false;
    
    // Adjust all players' attempts to match the initial config just in case
    state.players.forEach(p => {
        p.attempts = state.initialAttempts;
        p.eliminated = false;
    });
    
    state.isGameRunning = true;
    state.isTurnRunning = true;
    
    playButtonPress();
    saveSession();
    goToGameScreen();
});

// Restore previous session
btnRestore.addEventListener('click', () => {
    const saved = loadSession();
    if (saved) {
        state = saved;
        playButtonPress();
        goToGameScreen();
    }
});

// Discard saved session
btnDiscard.addEventListener('click', () => {
    clearSession();
    restoreBanner.classList.add('hidden');
    playButtonPress();
});

// --- Game Dashboard Events ---

// Play/Pause Level Timer
btnLevelPlayPause.addEventListener('click', () => {
    playButtonPress();
    state.isGameRunning = !state.isGameRunning;
    
    // Automatically toggle turn running status to match level running status
    // (If level is running, turn timer runs. If level pauses, turn timer pauses).
    state.isTurnRunning = state.isGameRunning;
    
    updateDashboardDisplays();
    saveSession();
});

// Skip Level
btnLevelSkip.addEventListener('click', () => {
    playButtonPress();
    state.currentLevel++;
    if (state.currentLevel > state.levelsCount) {
        state.currentLevel = state.levelsCount;
    }
    state.levelTimeLeft = state.levelDuration;
    
    playLevelChangeAlarm();
    renderLevelsTimeline();
    updateDashboardDisplays();
    saveSession();
});

// Sound Toggle Button
btnToggleSound.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    
    // Update button visual state
    const soundOnIcon = btnToggleSound.querySelector('.sound-on-icon');
    const soundOffIcon = btnToggleSound.querySelector('.sound-off-icon');
    
    if (state.soundEnabled) {
        btnToggleSound.classList.add('active');
        soundOnIcon.classList.remove('hidden');
        soundOffIcon.classList.add('hidden');
        soundStatusText.textContent = "Sonido Activo";
        playButtonPress();
    } else {
        btnToggleSound.classList.remove('active');
        soundOnIcon.classList.add('hidden');
        soundOffIcon.classList.remove('hidden');
        soundStatusText.textContent = "Sonido Silenciado";
    }
    saveSession();
});

// Test Tone
btnTestSound.addEventListener('click', () => {
    playTone(440, 0.25, 'sine', 0.15); // Standard A4 note
});

// Active Turn Pause / Play
btnTurnPlayPause.addEventListener('click', () => {
    playButtonPress();
    if (state.isHandPaused) {
        state.isHandPaused = false;
        state.isTurnRunning = true;
    } else {
        state.isTurnRunning = !state.isTurnRunning;
    }
    updateDashboardDisplays();
    saveSession();
});

// Use Extension Time (+25s / turnDuration)
btnUseExtension.addEventListener('click', () => {
    const activePlayer = getActivePlayer();
    if (!activePlayer || activePlayer.eliminated || activePlayer.attempts <= 0) return;
    
    // Deduct attempt and add time
    activePlayer.attempts--;
    state.turnTimeLeft += state.turnDuration;
    
    playExtensionSound();
    renderGamePlayersTable();
    updateDashboardDisplays();
    saveSession();
});

// Pass Turn
btnNextTurn.addEventListener('click', () => {
    if (state.isHandPaused) {
        state.isHandPaused = false;
        state.isTurnRunning = true;
        updateDashboardDisplays();
        saveSession();
    } else {
        advanceToNextPlayer();
    }
});

// Reset Tournament (triggers Modal)
btnResetGame.addEventListener('click', () => {
    playButtonPress();
    modalConfirmReset.classList.remove('hidden');
});

btnCancelReset.addEventListener('click', () => {
    playButtonPress();
    modalConfirmReset.classList.add('hidden');
});

btnConfirmReset.addEventListener('click', () => {
    playButtonPress();
    modalConfirmReset.classList.add('hidden');
    clearSession();
    
    // Reinitialize state
    state = { 
        ...DEFAULT_STATE,
        soundEnabled: state.soundEnabled, // preserve sound preferences
        players: [] // clear players list completely
    };
    
    goToSetupScreen();
});

// Mid-Game Player Adding controls
btnAddPlayerMid.addEventListener('click', () => {
    playButtonPress();
    midAddPlayerWrapper.classList.toggle('hidden');
    inputPlayerNameMid.focus();
});

btnCancelPlayerMid.addEventListener('click', () => {
    playButtonPress();
    midAddPlayerWrapper.classList.add('hidden');
    inputPlayerNameMid.value = '';
});

btnSavePlayerMid.addEventListener('click', () => {
    handleAddPlayerMid();
});

inputPlayerNameMid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        handleAddPlayerMid();
    }
});

function handleAddPlayerMid() {
    const name = inputPlayerNameMid.value.trim();
    if (!name) return;
    
    const newPlayer = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        name: name,
        attempts: state.initialAttempts,
        eliminated: false
    };
    
    state.players.push(newPlayer);
    inputPlayerNameMid.value = '';
    midAddPlayerWrapper.classList.add('hidden');
    
    playButtonPress();
    renderGamePlayersTable();
    updateDashboardDisplays();
    saveSession();
}

// Table events (sub/add attempts and remove player)
gamePlayersTableBody.addEventListener('click', (e) => {
    const btnSub = e.target.closest('.btn-sub');
    const btnAdd = e.target.closest('.btn-add');
    const btnDelete = e.target.closest('.btn-delete-player');
    
    if (btnSub) {
        const id = btnSub.getAttribute('data-id');
        const p = state.players.find(x => x.id === id);
        if (p && p.attempts > 0) {
            p.attempts--;
            playButtonPress();
            renderGamePlayersTable();
            updateDashboardDisplays();
            saveSession();
        }
    }
    
    if (btnAdd) {
        const id = btnAdd.getAttribute('data-id');
        const p = state.players.find(x => x.id === id);
        if (p) {
            p.attempts++;
            playButtonPress();
            renderGamePlayersTable();
            updateDashboardDisplays();
            saveSession();
        }
    }
    
    if (btnDelete) {
        const id = btnDelete.getAttribute('data-id');
        handleEliminateOrDeletePlayer(id);
    }
});

/**
 * Handle eliminating or deleting player mid-game.
 * Eliminating will flag them as eliminated. If they are the active player, 
 * we must advance the turn index before applying elimination.
 */
function handleEliminateOrDeletePlayer(id) {
    const playerIndex = state.players.findIndex(x => x.id === id);
    if (playerIndex === -1) return;
    
    const player = state.players[playerIndex];
    playButtonPress();
    
    // Confirmation before deleting
    const confirmDelete = confirm(`¿Seguro que deseas eliminar a ${player.name} de la partida?`);
    if (!confirmDelete) return;
    
    const isActive = playerIndex === state.activePlayerIndex;
    
    // Instead of just flagging as eliminated, the user wants "borrar jugadores que fueron eliminados" (remove them entirely)
    if (isActive) {
        // If the active player is removed, advance turn first
        advanceToNextPlayer();
    }
    
    // Filter out the player
    state.players = state.players.filter(p => p.id !== id);
    
    // Correct the active index if needed
    // (If active index is now out of bounds due to array shrinking, loop around to 0)
    if (state.activePlayerIndex >= state.players.length) {
        state.activePlayerIndex = Math.max(0, state.players.length - 1);
    }
    
    // Correct the turnsPlayedInHand if it exceeds the new active players count
    const activeCount = state.players.filter(p => !p.eliminated).length;
    if (state.turnsPlayedInHand >= activeCount) {
        state.turnsPlayedInHand = 0;
    }
    
    // If no players are left, we must go back to setup or pause
    if (state.players.length === 0) {
        state.isGameRunning = false;
        state.isTurnRunning = false;
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        alert("Todos los jugadores han sido eliminados. Volviendo a la pantalla de configuración.");
        goToSetupScreen();
    } else {
        renderGamePlayersTable();
        updateDashboardDisplays();
        saveSession();
    }
}

// ==========================================================================
// APP INITIALIZATION
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
    // 1. Initial render of setup screen state
    renderSetupPlayers();
    
    // 2. Check if a valid session exists in LocalStorage
    checkSavedSession();
});
