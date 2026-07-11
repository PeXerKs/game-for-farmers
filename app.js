// Harvest Valley - Game for Farmers
// Core Game Logic, State Management, Audio Synthesizer, and LocalStorage Auto-save

// Seed Store Catalog configuration
const SEED_CATALOG = [
    { id: 'wheat', name: 'Wheat', cost: 10, reward: 18, xp: 15, growTime: 5, levelRequired: 1, sprite: '🌾', color: '#f39c12' },
    { id: 'carrot', name: 'Carrot', cost: 20, reward: 38, xp: 30, growTime: 12, levelRequired: 2, sprite: '🥕', color: '#e67e22' },
    { id: 'tomato', name: 'Tomato', cost: 45, reward: 90, xp: 60, growTime: 25, levelRequired: 3, sprite: '🍅', color: '#e74c3c' },
    { id: 'pumpkin', name: 'Pumpkin', cost: 90, reward: 200, xp: 120, growTime: 60, levelRequired: 4, sprite: '🎃', color: '#d35400' },
    { id: 'strawberry', name: 'Strawberry', cost: 180, reward: 420, xp: 250, growTime: 120, levelRequired: 5, sprite: '🍓', color: '#ff4757' },
    { id: 'golden_corn', name: 'Golden Corn', cost: 400, reward: 1000, xp: 600, growTime: 300, levelRequired: 6, sprite: '🌽', color: '#ffd32a' }
];

// Weather cycle setup (duration in seconds)
const WEATHER_TYPES = {
    sunny: { name: 'Sunny', desc: 'Crops grow normally. Soil dries out slightly faster.', icon: 'sun', color: '#f39c12', waterEvapMultiplier: 1.5 },
    rainy: { name: 'Rainy', desc: 'Rain automatically waters all crop plots!', icon: 'cloud-rain', color: '#2980b9', waterEvapMultiplier: 0 },
    cloudy: { name: 'Cloudy', desc: 'Nice overcast sky. Soil dries out very slowly.', icon: 'cloud', color: '#7f8c8d', waterEvapMultiplier: 0.5 }
};
const WEATHER_CYCLE_DURATION = 45; // seconds

// --- STATE MANAGEMENT ---
let state = {
    coins: 100,
    xp: 0,
    level: 1,
    plots: Array.from({ length: 9 }, (_, i) => ({
        id: i,
        planted: null,          // Seed object if planted
        growthProgress: 0,     // 0 to 100
        water: 0,              // 0 to 100
        harvestable: false
    })),
    selectedSeed: null,       // Seed id
    selectedTool: 'hand',     // 'hand' or 'water'
    totalHarvests: 0,
    weather: 'sunny',
    weatherTimeLeft: WEATHER_CYCLE_DURATION,
    audioEnabled: true
};

// --- AUDIO SYNTHESIZER ---
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    if (!state.audioEnabled) return;
    initAudio();
    if (!audioCtx) return;

    try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        const now = audioCtx.currentTime;

        if (type === 'click') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
            gainNode.gain.setValueAtTime(0.15, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'plant') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.15);
            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (type === 'water') {
            // Noise/Water trickle simulation
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.25);
            gainNode.gain.setValueAtTime(0.1, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else if (type === 'harvest') {
            // Satisfying double ping
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523.25, now); // C5
            osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
            osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.25); // B5
            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.linearRampToValueAtTime(0.01, now + 0.35);
            osc.start(now);
            osc.stop(now + 0.35);
        } else if (type === 'levelUp') {
            // Arpeggio
            const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
            notes.forEach((freq, idx) => {
                const noteOsc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();
                noteOsc.connect(noteGain);
                noteGain.connect(audioCtx.destination);
                
                noteOsc.type = 'triangle';
                noteOsc.frequency.setValueAtTime(freq, now + idx * 0.08);
                noteGain.gain.setValueAtTime(0.15, now + idx * 0.08);
                noteGain.gain.linearRampToValueAtTime(0.01, now + idx * 0.08 + 0.25);
                noteOsc.start(now + idx * 0.08);
                noteOsc.stop(now + idx * 0.08 + 0.25);
            });
        }
    } catch (e) {
        console.warn("Audio playback failed: ", e);
    }
}

// --- UTILITIES ---
function saveGame() {
    localStorage.setItem('harvest_valley_save', JSON.stringify(state));
}

function loadGame() {
    const saved = localStorage.getItem('harvest_valley_save');
    if (saved) {
        try {
            const loaded = JSON.parse(saved);
            state = { ...state, ...loaded };
            // Standardize structures just in case
            if (state.plots.length !== 9) {
                state.plots = Array.from({ length: 9 }, (_, i) => ({
                    id: i,
                    planted: null,
                    growthProgress: 0,
                    water: 0,
                    harvestable: false
                }));
            }
        } catch (e) {
            console.error("Failed to parse save game:", e);
        }
    }
}

function getXpRequired(lvl) {
    return lvl * 100 + (lvl - 1) * 50;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'info';
    if (type === 'success') icon = 'check-circle-2';
    if (type === 'danger') icon = 'alert-triangle';

    toast.innerHTML = `
        <i data-lucide="${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();

    // Auto-remove toast element from DOM
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// --- RENDERING & UI UPDATES ---
function updateHUD() {
    document.getElementById('coin-count').innerText = state.coins;
    document.getElementById('level-num').innerText = state.level;
    document.getElementById('stat-harvests').innerText = state.totalHarvests;

    const nextLvlXp = getXpRequired(state.level);
    const xpPercent = Math.min(100, (state.xp / nextLvlXp) * 100);
    document.getElementById('xp-bar-inner').style.width = `${xpPercent}%`;
    document.getElementById('xp-text').innerText = `${state.xp} / ${nextLvlXp} XP`;

    // Audio icon update
    const audioIcon = document.getElementById('audio-icon');
    const audioText = document.getElementById('audio-text');
    if (state.audioEnabled) {
        audioIcon.setAttribute('data-lucide', 'volume-2');
        audioText.innerText = 'Sound: On';
    } else {
        audioIcon.setAttribute('data-lucide', 'volume-x');
        audioText.innerText = 'Sound: Off';
    }
    lucide.createIcons();
}

function renderShop() {
    const list = document.getElementById('shop-seeds-list');
    list.innerHTML = '';

    SEED_CATALOG.forEach(seed => {
        const isLocked = state.level < seed.levelRequired;
        const isSelected = state.selectedSeed === seed.id;
        const card = document.createElement('div');
        card.className = `seed-card ${isLocked ? 'locked' : ''} ${isSelected ? 'selected' : ''}`;
        
        if (!isLocked) {
            card.onclick = () => {
                playSound('click');
                state.selectedSeed = isSelected ? null : seed.id;
                state.selectedTool = 'hand';
                document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
                document.getElementById('tool-hand').classList.add('active');
                renderShop();
            };
        }

        card.innerHTML = `
            <div class="seed-icon-wrapper" style="text-shadow: 0 0 10px ${seed.color}44;">
                ${seed.sprite}
            </div>
            <div class="seed-info">
                <div class="seed-name">
                    <span>${seed.name}</span>
                    <span class="seed-cost"><i data-lucide="coins" style="width:12px;height:12px;"></i>${seed.cost}</span>
                </div>
                <div class="seed-details">
                    <span>Time: ${seed.growTime}s</span>
                    <span>Reward: +${seed.reward}c</span>
                    <span>+${seed.xp} XP</span>
                </div>
            </div>
            ${isLocked ? `
                <div class="lock-overlay">
                    <i data-lucide="lock"></i>
                    <span>Unlock Lvl ${seed.levelRequired}</span>
                </div>
            ` : ''}
        `;
        list.appendChild(card);
    });

    const unlockedCount = SEED_CATALOG.filter(s => state.level >= s.levelRequired).length;
    document.getElementById('stat-unlocked').innerText = `${unlockedCount} / ${SEED_CATALOG.length}`;
    lucide.createIcons();
}

function renderPlots() {
    const grid = document.getElementById('farm-grid');
    grid.innerHTML = '';

    state.plots.forEach(plot => {
        const plotEl = document.createElement('div');
        plotEl.className = `farm-plot ${plot.water > 0 ? 'watered' : ''} ${plot.planted ? 'growing' : ''} ${plot.harvestable ? 'harvestable' : ''}`;
        
        plotEl.onclick = () => handlePlotClick(plot.id);

        let interior = '';
        if (plot.planted) {
            // Growth Visual Stages: Seed (0-33%), Sprout (34-66%), Growing (67-99%), Mature (100%)
            let stageSprite = '🌱'; // default sprout
            let stageName = 'Sprout';
            
            if (plot.growthProgress < 33) {
                stageSprite = '🟤'; // Seed in soil
                stageName = 'Seed';
            } else if (plot.growthProgress >= 100) {
                stageSprite = plot.planted.sprite;
                stageName = 'Ready!';
            } else if (plot.growthProgress >= 66) {
                stageSprite = '🌿'; // Plant growing
                stageName = 'Growing';
            }

            interior += `<div class="crop-sprite">${stageSprite}</div>`;
            
            if (plot.harvestable) {
                interior += `<div class="plot-info ready-text">Harvest!</div>`;
            } else {
                interior += `<div class="plot-info">${stageName} (${Math.floor(plot.growthProgress)}%)</div>`;
            }
        }

        // Show warning/badge if the plot needs water (when it's dry and a plant is growing)
        if (plot.water <= 0 && plot.planted && !plot.harvestable) {
            interior += `
                <div class="plot-water-badge" style="background: hsla(0, 80%, 25%, 0.8); border-color: var(--color-danger); color: var(--color-danger);">
                    <i data-lucide="droplet"></i>
                </div>
            `;
        } else if (plot.water > 0) {
            interior += `
                <div class="plot-water-badge">
                    <i data-lucide="droplet"></i>
                </div>
            `;
        }

        plotEl.innerHTML = interior;
        grid.appendChild(plotEl);
    });
    lucide.createIcons();
}

function updateWeatherUI() {
    const weatherInfo = WEATHER_TYPES[state.weather];
    const card = document.getElementById('weather-card');
    const iconEl = document.getElementById('weather-icon');
    const textEl = document.getElementById('weather-text');
    const descEl = document.getElementById('weather-desc');
    const badgeEl = document.getElementById('weather-badge');

    // Update body class for visual rain overlay
    document.body.className = `weather-${state.weather}`;

    // Update widget layout
    card.className = `weather-widget weather-${state.weather}`;
    iconEl.setAttribute('data-lucide', weatherInfo.icon);
    textEl.innerText = weatherInfo.name;
    descEl.innerText = weatherInfo.desc;
    
    // Style the status badge
    badgeEl.style.color = weatherInfo.color;
    badgeEl.style.borderColor = weatherInfo.color;

    lucide.createIcons();
}

function spawnSparkles(e, color = '#ffd32a') {
    // If no click event coordinates, return
    if (!e || !e.clientX) return;

    const body = document.body;
    for (let i = 0; i < 8; i++) {
        const p = document.createElement('div');
        p.className = 'sparkle';
        p.style.backgroundColor = color;
        p.style.left = `${e.clientX}px`;
        p.style.top = `${e.clientY}px`;
        
        // Random trajectory
        const angle = Math.random() * Math.PI * 2;
        const distance = 30 + Math.random() * 50;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        
        p.style.setProperty('--tx', `${tx}px`);
        p.style.setProperty('--ty', `${ty}px`);
        
        body.appendChild(p);
        setTimeout(() => p.remove(), 600);
    }
}

// --- GAME ACTIONS ---
function handlePlotClick(plotId) {
    initAudio();
    const plot = state.plots[plotId];
    const clickEvent = window.event;

    // 1. HARVEST CROP
    if (plot.harvestable) {
        playSound('harvest');
        const seed = plot.planted;
        state.coins += seed.reward;
        
        // Add XP and check Level Up
        state.xp += seed.xp;
        const nextLvlXp = getXpRequired(state.level);
        let leveledUp = false;
        
        while (state.xp >= nextLvlXp) {
            state.xp -= nextLvlXp;
            state.level += 1;
            leveledUp = true;
        }

        state.totalHarvests += 1;
        
        // Clean plot
        plot.planted = null;
        plot.growthProgress = 0;
        plot.harvestable = false;
        
        spawnSparkles(clickEvent, '#ffd32a');
        showToast(`Harvested ${seed.name}! Earned +${seed.reward} coins, +${seed.xp} XP!`, 'success');
        
        if (leveledUp) {
            playSound('levelUp');
            showToast(`LEVEL UP! You are now level ${state.level}! New seeds unlocked.`, 'success');
            renderShop();
        }

        saveGame();
        updateHUD();
        renderPlots();
        return;
    }

    // 2. WATER PLOT
    if (state.selectedTool === 'water') {
        if (plot.water < 100) {
            playSound('water');
            plot.water = 100;
            spawnSparkles(clickEvent, '#2980b9');
            saveGame();
            renderPlots();
        }
        return;
    }

    // 3. PLANT SEED
    if (state.selectedTool === 'hand' && state.selectedSeed) {
        if (plot.planted) {
            showToast("A crop is already growing here!", "danger");
            return;
        }

        const seed = SEED_CATALOG.find(s => s.id === state.selectedSeed);
        if (!seed) return;

        if (state.coins < seed.cost) {
            showToast("Not enough coins to buy this seed!", "danger");
            playSound('click');
            return;
        }

        // Buy and plant
        playSound('plant');
        state.coins -= seed.cost;
        plot.planted = { ...seed };
        plot.growthProgress = 0;
        plot.harvestable = false;

        spawnSparkles(clickEvent, seed.color);
        saveGame();
        updateHUD();
        renderPlots();
    }
}

// --- TICK GAME ENGINE ---
function tick() {
    // 1. Weather Update
    state.weatherTimeLeft -= 1;
    if (state.weatherTimeLeft <= 0) {
        // Change weather
        const keys = Object.keys(WEATHER_TYPES);
        let nextWeather = state.weather;
        while (nextWeather === state.weather) {
            nextWeather = keys[Math.floor(Math.random() * keys.length)];
        }
        state.weather = nextWeather;
        state.weatherTimeLeft = WEATHER_CYCLE_DURATION;
        updateWeatherUI();
        showToast(`Weather changed to ${WEATHER_TYPES[state.weather].name}!`, 'info');
    }

    // Weather progress bar calculation
    const weatherPercent = (state.weatherTimeLeft / WEATHER_CYCLE_DURATION) * 100;
    document.getElementById('weather-timer').style.transform = `scaleX(${weatherPercent / 100})`;

    // 2. Plots Update
    const weatherConfig = WEATHER_TYPES[state.weather];
    
    state.plots.forEach(plot => {
        // Handle Rain auto-watering
        if (state.weather === 'rainy') {
            plot.water = Math.min(100, plot.water + 15);
        } else {
            // Evaporate water
            const evap = 1.8 * weatherConfig.waterEvapMultiplier;
            plot.water = Math.max(0, plot.water - evap);
        }

        // Handle Crop Growth
        if (plot.planted && !plot.harvestable) {
            // Only grows if plot is watered
            if (plot.water > 0) {
                // Growth speed depends on seed's growTime. Loop runs every 1 second.
                const growthSpeed = 100 / plot.planted.growTime;
                plot.growthProgress = Math.min(100, plot.growthProgress + growthSpeed);
                
                if (plot.growthProgress >= 100) {
                    plot.harvestable = true;
                }
            }
        }
    });

    renderPlots();
    saveGame();
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    loadGame();
    updateHUD();
    renderShop();
    renderPlots();
    updateWeatherUI();

    // Event listener setup
    document.getElementById('tool-hand').addEventListener('click', (e) => {
        playSound('click');
        state.selectedTool = 'hand';
        document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
        e.currentTarget.classList.add('active');
    });

    document.getElementById('tool-water').addEventListener('click', (e) => {
        playSound('click');
        state.selectedTool = 'water';
        state.selectedSeed = null; // deselect seeds
        document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
        e.currentTarget.classList.add('active');
        renderShop();
    });

    document.getElementById('toggle-audio').addEventListener('click', () => {
        state.audioEnabled = !state.audioEnabled;
        if (state.audioEnabled) {
            initAudio();
            playSound('click');
        }
        updateHUD();
        saveGame();
    });

    document.getElementById('reset-game').addEventListener('click', () => {
        if (confirm("Are you sure you want to reset all your farming progress? This cannot be undone!")) {
            localStorage.removeItem('harvest_valley_save');
            state = {
                coins: 100,
                xp: 0,
                level: 1,
                plots: Array.from({ length: 9 }, (_, i) => ({
                    id: i,
                    planted: null,
                    growthProgress: 0,
                    water: 0,
                    harvestable: false
                })),
                selectedSeed: null,
                selectedTool: 'hand',
                totalHarvests: 0,
                weather: 'sunny',
                weatherTimeLeft: WEATHER_CYCLE_DURATION,
                audioEnabled: true
            };
            playSound('click');
            updateHUD();
            renderShop();
            renderPlots();
            updateWeatherUI();
            showToast("Farm progress reset!", "info");
        }
    });

    // Start central game loop (every 1 second)
    setInterval(tick, 1000);
});
