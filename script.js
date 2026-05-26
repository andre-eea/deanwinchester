// --- CENTRAL GAME STATE ENGINE ---
let engineState = {
    score: 0,
    timeRemaining: 30,
    activeHunt: false,
    tapeDriveActive: false,
    clockThread: null,
    spawnThread: null,
    audioContext: null,
    audioBuffer: null,      // Stores decoded track binary in active memory
    audioSourceNode: null,  // Points directly to the live streaming channel
    gainNode: null          // Decibel volume adapter box
};

// --- DOM ELEMENT SELECTION CACHE ---
const dom = {
    canvas: document.getElementById('hunting-ground'),
    score: document.getElementById('score-val'),
    timer: document.getElementById('timer-val'),
    feedback: document.getElementById('game-feedback'),
    actionBtn: document.getElementById('action-btn'),
    tapeBtn: document.getElementById('tape-btn'),
    tapeStatus: document.getElementById('tape-status'),
    leftSpindle: document.getElementById('left-spindle'),
    rightSpindle: document.getElementById('right-spindle'),
    card: document.getElementById('intel-card'),
    cardFront: document.getElementById('card-front-trigger'),
    cardBack: document.getElementById('card-back-trigger'),
    tapPrompt: document.getElementById('tap-prompt')
};

// --- CORE MINIGAME COMBAT LOOPS ---
function engageHuntSequence() {
    if (engineState.activeHunt) return;

    engineState.activeHunt = true;
    engineState.score = 0;
    engineState.timeRemaining = 30;
    
    dom.score.textContent = engineState.score;
    dom.timer.textContent = engineState.timeRemaining;
    dom.feedback.textContent = "Dean: 'Machete ready. Let's send these bastards back to hell!'";
    dom.actionBtn.style.visibility = 'hidden';
    dom.tapPrompt.style.display = 'none';

    // Main Countdown Loop
    engineState.clockThread = setInterval(() => {
        engineState.timeRemaining--;
        dom.timer.textContent = engineState.timeRemaining;
        
        if (engineState.timeRemaining <= 0) {
            terminateHuntSequence();
        }
    }, 1000);

    // Dynamic Target Generation System
    engineState.spawnThread = setInterval(generateBestiaryEntities, 550);
}

function generateBestiaryEntities() {
    if (!engineState.activeHunt) return;

    const entity = document.createElement('div');
    entity.classList.add('spawn-target');

    // Probability Matrix: 55% Demon, 30% Pie, 15% Leviathan Hazard
    const spawnRoll = Math.random();
    let entityClass = 'demon';

    if (spawnRoll > 0.55 && spawnRoll <= 0.85) {
        entityClass = 'pie';
        entity.classList.add('target-pie');
    } else if (spawnRoll > 0.85) {
        entityClass = 'leech';
        entity.classList.add('target-leech');
    } else {
        entity.classList.add('target-demon');
    }

    // Precise canvas constraint math for clean mobile placement
    const canvasBoundX = dom.canvas.clientWidth - 46;
    const canvasBoundY = dom.canvas.clientHeight - 46;
    
    entity.style.left = `${Math.max(4, Math.random() * canvasBoundX)}px`;
    entity.style.top = `${Math.max(4, Math.random() * canvasBoundY)}px`;

    // High performance mobile touch interface pointer routing
    const executeTargetStrike = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!engineState.activeHunt) return;

        if (entityClass === 'demon') {
            engineState.score += 15;
            dom.feedback.textContent = "Banishment complete! Black smoke cleared. (+15)";
        } else if (entityClass === 'pie') {
            engineState.score += 40;
            dom.feedback.textContent = "Dean: 'Oh, man, I hit the jackpot!' (+40)";
        } else if (entityClass === 'leech') {
            engineState.score -= 30;
            dom.feedback.textContent = "Leviathan bite! Borax needed immediately! (-30)";
        }

        dom.score.textContent = engineState.score;
        entity.remove();
    };

    entity.addEventListener('pointerdown', executeTargetStrike);
    dom.canvas.appendChild(entity);

    // Entity lifespan loop
    setTimeout(() => {
        if (entity.parentNode === dom.canvas) {
            entity.remove();
        }
    }, 950);
}

function terminateHuntSequence() {
    engineState.activeHunt = false;
    clearInterval(engineState.clockThread);
    clearInterval(engineState.spawnThread);
    
    dom.canvas.querySelectorAll('.spawn-target').forEach(el => el.remove());
    dom.actionBtn.style.visibility = 'visible';
    dom.actionBtn.textContent = "Fire Up the Impala";
    dom.tapPrompt.style.display = 'block';

    if (engineState.score >= 180) {
        dom.feedback.textContent = `Hunt Successful! Score: ${engineState.score}. Dean: 'You're a natural. Grab a beer.'`;
    } else {
        dom.feedback.textContent = `Score: ${engineState.score}. Dean: 'Check the lore books. We missed a few.'`;
    }
}

// --- DEAN'S HIGH-PERFORMANCE CASSETTE ENGINE ---
async function runAudioEngine() {
    // 1. If tape deck is clicked off, cut the audio source immediately
    if (!engineState.tapeDriveActive) {
        if (engineState.audioSourceNode) {
            try { engineState.audioSourceNode.stop(); } catch(e) {}
            engineState.audioSourceNode = null;
        }
        return;
    }
    
    try {
        // 2. Initialize the master hardware audio context if it doesn't exist
        if (!engineState.audioContext) {
            engineContext = window.AudioContext || window.webkitAudioContext;
            engineState.audioContext = new engineContext();
            engineState.gainNode = engineState.audioContext.createGain();
            // Set master cassette deck volume limits (0.0 to 1.0)
            engineState.gainNode.gain.setValueAtTime(0.35, engineState.audioContext.currentTime);
            engineState.gainNode.connect(engineState.audioContext.destination);
        }

        // 3. Resume audio system state pipeline if browser suspended it on initialization
        if (engineState.audioContext.state === 'suspended') {
            await engineState.audioContext.resume();
        }

        // 4. Download and Stream track to memory buffer if it hasn't been cached yet
        if (!engineState.audioBuffer) {
            dom.tapeStatus.textContent = "LOADING...";
            dom.tapeStatus.style.color = "#ca8a04"; // Yellow caution state
            
            // Map directly to your raw music track file name
            const fileUrl = "Metallica_-_Some_Kind_of_Monster_(SkySound.cc).mp3"; 
            
            const response = await fetch(fileUrl);
            const arrayBuffer = await response.arrayBuffer();
            
            // Convert binary stream data directly into audio nodes
            engineState.audioBuffer = await engineState.audioContext.decodeAudioData(arrayBuffer);
            
            // Protection fallback layer if user switched off deck while file was fetching
            if (!engineState.tapeDriveActive) return;
            
            dom.tapeStatus.textContent = "PLAYING";
            dom.tapeStatus.style.color = "#22c55e";
        }

        // 5. Fire up the audio playback stream
        engineState.audioSourceNode = engineState.audioContext.createBufferSource();
        engineState.audioSourceNode.buffer = engineState.audioBuffer;
        engineState.audioSourceNode.loop = true; // Auto-loop enabled for continuous playback

        // Connect the pipeline out to the master soundcard output
        engineState.audioSourceNode.connect(engineState.gainNode);
        engineState.audioSourceNode.start(0);

    } catch(audioError) {
        console.error("Bunker audio array failed to initialize:", audioError);
        dom.tapeStatus.textContent = "ERROR";
        dom.tapeStatus.style.color = "#ef4444";
    }
}

// --- COMPONENT EVENT BINDINGS ---
dom.actionBtn.addEventListener('click', engageHuntSequence);

dom.tapeBtn.addEventListener('click', () => {
    engineState.tapeDriveActive = !engineState.tapeDriveActive;
    if (engineState.tapeDriveActive) {
        dom.tapeBtn.textContent = "Eject Tape";
        dom.tapeStatus.textContent = "PLAYING";
        dom.tapeStatus.style.color = "#22c55e";
        dom.leftSpindle.style.animation = "spin 1.8s linear infinite";
        dom.rightSpindle.style.animation = "spin 1.8s linear infinite";
        runAudioEngine(); // Executes the async fetch & playback engine
    } else {
        dom.tapeBtn.textContent = "Load Cassette";
        dom.tapeStatus.textContent = "STOPPED";
        dom.tapeStatus.style.color = "#ef4444";
        dom.leftSpindle.style.animation = "none";
        dom.rightSpindle.style.animation = "none";
        runAudioEngine(); // Cuts source pipeline channels directly
    }
});

// Case folder dossier interaction triggers
dom.cardFront.addEventListener('click', () => dom.card.classList.add('flipped'));
dom.cardBack.addEventListener('click', (e) => {
    e.stopPropagation();
    dom.card.classList.remove('flipped');
});