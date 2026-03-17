// game.js

// helper to create combat entities (players, enemies, commanders)
function createEntity(name, STR, PER, ATK, hp, EnemyDefense=0) {
    return { name, STR, PER, ATK, hp, EnemyDefense };
}

// sample combat templates
const exampleEnemies = {
    minion: createEntity('Minion', 20, 5, 10, 50, 5),
    boss: createEntity('Boss', 100, 50, 30, 1000, 50)
};

// ========== DAILY QUESTS SYSTEM ==========

// Get current date in GMT+7 (YYYY-MM-DD)
function getCurrentDateGMT7() {
    const now = new Date();
    const gmt7 = new Date(now.getTime() + (7 * 60 * 60 * 1000));
    return gmt7.toISOString().split('T')[0];
}

// Check and reset daily quests if needed
function checkAndResetDailyQuests() {
    const today = getCurrentDateGMT7();
    if (gameState.dailyQuests.lastResetDate !== today) {
        gameState.dailyQuests.lastResetDate = today;
        gameState.dailyQuests.progress = {
            pushups: 0,
            situps: 0,
            squats: 0
        };
        gameState.dailyQuests.completed = false;
        // Re-enable the button
        enableDailyQuestButton();
    }
}

// Increment progress for a quest
function incrementQuestProgress(questType) {
    if (gameState.dailyQuests.progress[questType] < 25) {
        gameState.dailyQuests.progress[questType]++;
        
        // Check if all quests are completed
        const allCompleted = Object.values(gameState.dailyQuests.progress).every(p => p >= 25);
        if (allCompleted && !gameState.dailyQuests.completed) {
            gameState.dailyQuests.completed = true;
            completeDailyQuest();
        } else {
            updateDailyQuestModal();
        }
    }
}

// Complete daily quest and show reward selection
function completeDailyQuest() {
    // Ensure quest UI reflects completion, then hide it before showing rewards.
    updateDailyQuestModal();
    closeDailyQuestModal();

    // Show reward selection modal directly (no victory modal for quests)
    showRewardSelectionModal();
}

// Select a quest
function selectDailyQuest(questType) {
    if (gameState.dailyQuests.selectedQuest === null) {
        gameState.dailyQuests.selectedQuest = questType;
        updateDailyQuestModal();
    }
}

// Select reward for daily quest completion
function selectDailyQuestReward(rewardType) {
    gameState.battle.pendingReward = {
        type: 'exp', // dummy
        expReward: 0,
        goldReward: 0,
        shadowFragments: 0,
        isQuest: true,
        selectedReward: rewardType // 'recovery', 'ability', 'lootbox'
    };
    
    // Close selection modal and show reward confirmation modal
    closeRewardSelectionModal();
    showRewardModal();
}

// Create reward selection modal
function createRewardSelectionModal() {
    const modal = document.createElement('div');
    modal.id = 'reward-selection-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-reward-selection-panel">×</button>
            <div class="status-title">CHỌN PHẦN THƯỞNG</div>
            <div class="reward-subtitle">Bạn đã hoàn thành tất cả nhiệm vụ hàng ngày!</div>
            <div class="reward-options" id="reward-options">
                <div class="reward-option" onclick="selectDailyQuestReward('recovery')">
                    <div class="reward-icon">❤️</div>
                    <div class="reward-name">Full Recovery</div>
                    <div class="reward-desc">HP/MP đầy</div>
                </div>
                <div class="reward-option" onclick="selectDailyQuestReward('ability')">
                    <div class="reward-icon">⚡</div>
                    <div class="reward-name">+3 Ability Points</div>
                    <div class="reward-desc">Tăng điểm kỹ năng</div>
                </div>
                <div class="reward-option" onclick="selectDailyQuestReward('lootbox')">
                    <div class="reward-icon">🎁</div>
                    <div class="reward-name">Random Loot Box</div>
                    <div class="reward-desc">Hộp quà ngẫu nhiên</div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById('close-reward-selection-panel').addEventListener('click', closeRewardSelectionModal);
    
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

function showRewardSelectionModal() {
    let modal = document.getElementById('reward-selection-modal');
    if (!modal) modal = createRewardSelectionModal();
    
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeRewardSelectionModal() {
    const modal = document.getElementById('reward-selection-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create daily quest modal
function createDailyQuestModal() {
    const modal = document.createElement('div');
    modal.id = 'daily-quest-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-daily-quest-panel">×</button>
            <div class="status-title">DAILY QUESTS</div>
            <div class="daily-quests-list" id="daily-quests-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById('close-daily-quest-panel').addEventListener('click', closeDailyQuestModal);
    
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Open daily quest modal
function openDailyQuestModal() {
    checkAndResetDailyQuests();
    
    if (gameState.dailyQuests.completed) {
        alert('Bạn đã hoàn thành nhiệm vụ hàng ngày hôm nay!');
        return;
    }
    
    let modal = document.getElementById('daily-quest-modal');
    if (!modal) modal = createDailyQuestModal();
    
    updateDailyQuestModal();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close daily quest modal
function closeDailyQuestModal() {
    const modal = document.getElementById('daily-quest-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Update daily quest modal display
function updateDailyQuestModal() {
    const container = document.getElementById('daily-quests-list');
    if (!container) return;
    
    const quests = [
        { key: 'pushups', name: 'Chống đẩy', icon: '💪' },
        { key: 'situps', name: 'Gập bụng', icon: '🏃' },
        { key: 'squats', name: 'Đứng lên ngồi xuống', icon: '🧘' }
    ];
    
    let html = '';
    quests.forEach(quest => {
        const progress = gameState.dailyQuests.progress[quest.key];
        const isCompleted = progress >= 25;
        
        html += `
            <div class="quest-item ${isCompleted ? 'completed' : 'active'}">
                <div class="quest-icon">${quest.icon}</div>
                <div class="quest-info">
                    <div class="quest-name">${quest.name}</div>
                    <div class="quest-progress">${progress}/25</div>
                </div>
                <button class="quest-increment" onclick="incrementQuestProgress('${quest.key}')" ${isCompleted ? 'disabled' : ''}>+</button>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Disable daily quest button after completion
function disableDailyQuestButton() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (questTile) {
        questTile.classList.add('disabled');
        questTile.style.pointerEvents = 'none';
        questTile.style.opacity = '0.5';
        // Update the description
        const desc = questTile.querySelector('.dungeon-desc');
        if (desc) desc.textContent = 'Đã hoàn thành hôm nay';
    }
}

// Start countdown timer for daily quest reset
function startDailyQuestCountdown() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (!questTile) return;

    const countdownEl = document.createElement('div');
    countdownEl.id = 'daily-quest-countdown';
    countdownEl.style.fontSize = '10px';
    countdownEl.style.color = '#b8def8';
    countdownEl.style.textAlign = 'center';
    countdownEl.style.marginTop = '5px';

    // Insert after the desc
    const desc = questTile.querySelector('.dungeon-desc');
    if (desc) desc.insertAdjacentElement('afterend', countdownEl);

    function updateCountdown() {
        const now = new Date();
        const gmt7 = new Date(now.getTime() + (7 * 60 * 60 * 1000));
        const tomorrow = new Date(gmt7);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const timeLeft = tomorrow - gmt7;
        if (timeLeft <= 0) {
            // Reset happened
            enableDailyQuestButton();
            return;
        }

        const hours = Math.floor(timeLeft / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

        countdownEl.textContent = `Reset: ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        setTimeout(updateCountdown, 1000);
    }

    updateCountdown();
}

// Enable daily quest button (called on reset)
function enableDailyQuestButton() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (questTile) {
        questTile.classList.remove('disabled');
        questTile.style.pointerEvents = 'auto';
        questTile.style.opacity = '1';
        // Update the description
        const desc = questTile.querySelector('.dungeon-desc');
        if (desc) desc.textContent = 'Daily Missions';
    }

    // Remove countdown
    const countdownEl = document.getElementById('daily-quest-countdown');
    if (countdownEl) countdownEl.remove();
}
// System to evaluate hunter/monster power levels based on game progression

// Rank and Level mapping
const rankTable = {
    'E': { minLv: 1, maxLv: 10, rankName: 'E-Rank' },
    'D': { minLv: 11, maxLv: 20, rankName: 'D-Rank' },
    'C': { minLv: 21, maxLv: 30, rankName: 'C-Rank' },
    'B': { minLv: 31, maxLv: 40, rankName: 'B-Rank' },
    'A-Low': { minLv: 41, maxLv: 50, rankName: 'Low A-Rank' },
    'A-Mid': { minLv: 51, maxLv: 60, rankName: 'Mid A-Rank' },
    'A-High': { minLv: 61, maxLv: 70, rankName: 'High A-Rank' },
    'S-Low': { minLv: 71, maxLv: 80, rankName: 'Low S-Rank' },
    'S-Mid': { minLv: 81, maxLv: 90, rankName: 'Mid S-Rank' },
    'S-High': { minLv: 91, maxLv: 100, rankName: 'High S-Rank' },
    'S-Top10': { minLv: 101, maxLv: 110, rankName: 'Top 10 S-Rank' },
    'National': { minLv: 111, maxLv: 150, rankName: 'National-level' }
};

// Base stats for each level (STR, AGI, PER, VIT, INT)
const baseLevelStats = {
    // E-Rank (Lv 1-10)
    1: { str: 10, agi: 10, per: 10, vit: 10, int: 10 },
    2: { str: 12, agi: 11, per: 11, vit: 11, int: 11 },
    3: { str: 14, agi: 12, per: 12, vit: 12, int: 12 },
    4: { str: 16, agi: 13, per: 13, vit: 13, int: 13 },
    5: { str: 18, agi: 14, per: 14, vit: 14, int: 14 },
    6: { str: 20, agi: 15, per: 15, vit: 15, int: 15 },
    7: { str: 22, agi: 16, per: 16, vit: 16, int: 16 },
    8: { str: 24, agi: 17, per: 17, vit: 17, int: 17 },
    9: { str: 26, agi: 18, per: 18, vit: 18, int: 18 },
    10: { str: 28, agi: 19, per: 19, vit: 19, int: 19 },
    // D-Rank (Lv 11-20)
    11: { str: 30, agi: 20, per: 20, vit: 20, int: 20 },
    12: { str: 32, agi: 21, per: 21, vit: 21, int: 21 },
    13: { str: 34, agi: 22, per: 22, vit: 22, int: 22 },
    14: { str: 36, agi: 23, per: 23, vit: 23, int: 23 },
    15: { str: 38, agi: 24, per: 24, vit: 24, int: 24 },
    16: { str: 40, agi: 25, per: 25, vit: 25, int: 25 },
    17: { str: 42, agi: 26, per: 26, vit: 26, int: 26 },
    18: { str: 44, agi: 27, per: 27, vit: 27, int: 27 },
    19: { str: 46, agi: 28, per: 28, vit: 28, int: 28 },
    20: { str: 48, agi: 29, per: 29, vit: 29, int: 29 },
    // C-Rank (Lv 21-30)
    21: { str: 50, agi: 30, per: 30, vit: 30, int: 30 },
    22: { str: 52, agi: 31, per: 31, vit: 31, int: 31 },
    23: { str: 54, agi: 32, per: 32, vit: 32, int: 32 },
    24: { str: 56, agi: 33, per: 33, vit: 33, int: 33 },
    25: { str: 58, agi: 34, per: 34, vit: 34, int: 34 },
    26: { str: 60, agi: 35, per: 35, vit: 35, int: 35 },
    27: { str: 62, agi: 36, per: 36, vit: 36, int: 36 },
    28: { str: 64, agi: 37, per: 37, vit: 37, int: 37 },
    29: { str: 66, agi: 38, per: 38, vit: 38, int: 38 },
    30: { str: 68, agi: 39, per: 39, vit: 39, int: 39 },
    // B-Rank (Lv 31-40)
    31: { str: 70, agi: 40, per: 40, vit: 40, int: 40 },
    32: { str: 72, agi: 41, per: 41, vit: 41, int: 41 },
    33: { str: 74, agi: 42, per: 42, vit: 42, int: 42 },
    34: { str: 76, agi: 43, per: 43, vit: 43, int: 43 },
    35: { str: 78, agi: 44, per: 44, vit: 44, int: 44 },
    36: { str: 80, agi: 45, per: 45, vit: 45, int: 45 },
    37: { str: 82, agi: 46, per: 46, vit: 46, int: 46 },
    38: { str: 84, agi: 47, per: 47, vit: 47, int: 47 },
    39: { str: 86, agi: 48, per: 48, vit: 48, int: 48 },
    40: { str: 88, agi: 49, per: 49, vit: 49, int: 49 },
    // Low A-Rank (Lv 41-50)
    41: { str: 90, agi: 50, per: 50, vit: 50, int: 50 },
    42: { str: 92, agi: 51, per: 51, vit: 51, int: 51 },
    43: { str: 94, agi: 52, per: 52, vit: 52, int: 52 },
    44: { str: 96, agi: 53, per: 53, vit: 53, int: 53 },
    45: { str: 98, agi: 54, per: 54, vit: 54, int: 54 },
    46: { str: 100, agi: 55, per: 55, vit: 55, int: 55 },
    47: { str: 102, agi: 56, per: 56, vit: 56, int: 56 },
    48: { str: 104, agi: 57, per: 57, vit: 57, int: 57 },
    49: { str: 106, agi: 58, per: 58, vit: 58, int: 58 },
    50: { str: 108, agi: 59, per: 59, vit: 59, int: 59 },
    // Mid A-Rank (Lv 51-60)
    51: { str: 110, agi: 60, per: 60, vit: 60, int: 60 },
    52: { str: 112, agi: 61, per: 61, vit: 61, int: 61 },
    53: { str: 114, agi: 62, per: 62, vit: 62, int: 62 },
    54: { str: 116, agi: 63, per: 63, vit: 63, int: 63 },
    55: { str: 118, agi: 64, per: 64, vit: 64, int: 64 },
    56: { str: 120, agi: 65, per: 65, vit: 65, int: 65 },
    57: { str: 122, agi: 66, per: 66, vit: 66, int: 66 },
    58: { str: 124, agi: 67, per: 67, vit: 67, int: 67 },
    59: { str: 126, agi: 68, per: 68, vit: 68, int: 68 },
    60: { str: 128, agi: 69, per: 69, vit: 69, int: 69 },
    // High A-Rank (Lv 61-70)
    61: { str: 130, agi: 70, per: 70, vit: 70, int: 70 },
    62: { str: 132, agi: 71, per: 71, vit: 71, int: 71 },
    63: { str: 134, agi: 72, per: 72, vit: 72, int: 72 },
    64: { str: 136, agi: 73, per: 73, vit: 73, int: 73 },
    65: { str: 138, agi: 74, per: 74, vit: 74, int: 74 },
    66: { str: 140, agi: 75, per: 75, vit: 75, int: 75 },
    67: { str: 142, agi: 76, per: 76, vit: 76, int: 76 },
    68: { str: 144, agi: 77, per: 77, vit: 77, int: 77 },
    69: { str: 146, agi: 78, per: 78, vit: 78, int: 78 },
    70: { str: 148, agi: 79, per: 79, vit: 79, int: 79 },
    // Low S-Rank (Lv 71-80)
    71: { str: 150, agi: 80, per: 80, vit: 80, int: 80 },
    72: { str: 152, agi: 81, per: 81, vit: 81, int: 81 },
    73: { str: 154, agi: 82, per: 82, vit: 82, int: 82 },
    74: { str: 156, agi: 83, per: 83, vit: 83, int: 83 },
    75: { str: 158, agi: 84, per: 84, vit: 84, int: 84 },
    76: { str: 160, agi: 85, per: 85, vit: 85, int: 85 },
    77: { str: 162, agi: 86, per: 86, vit: 86, int: 86 },
    78: { str: 164, agi: 87, per: 87, vit: 87, int: 87 },
    79: { str: 166, agi: 88, per: 88, vit: 88, int: 88 },
    80: { str: 168, agi: 89, per: 89, vit: 89, int: 89 },
    // Mid S-Rank (Lv 81-90)
    81: { str: 170, agi: 90, per: 90, vit: 90, int: 90 },
    82: { str: 172, agi: 91, per: 91, vit: 91, int: 91 },
    83: { str: 174, agi: 92, per: 92, vit: 92, int: 92 },
    84: { str: 176, agi: 93, per: 93, vit: 93, int: 93 },
    85: { str: 178, agi: 94, per: 94, vit: 94, int: 94 },
    86: { str: 180, agi: 95, per: 95, vit: 95, int: 95 },
    87: { str: 182, agi: 96, per: 96, vit: 96, int: 96 },
    88: { str: 184, agi: 97, per: 97, vit: 97, int: 97 },
    89: { str: 186, agi: 98, per: 98, vit: 98, int: 98 },
    90: { str: 188, agi: 99, per: 99, vit: 99, int: 99 },
    // High S-Rank (Lv 91-100)
    91: { str: 190, agi: 100, per: 100, vit: 100, int: 100 },
    92: { str: 192, agi: 101, per: 101, vit: 101, int: 101 },
    93: { str: 194, agi: 102, per: 102, vit: 102, int: 102 },
    94: { str: 196, agi: 103, per: 103, vit: 103, int: 103 },
    95: { str: 198, agi: 104, per: 104, vit: 104, int: 104 },
    96: { str: 200, agi: 105, per: 105, vit: 105, int: 105 },
    97: { str: 202, agi: 106, per: 106, vit: 106, int: 106 },
    98: { str: 204, agi: 107, per: 107, vit: 107, int: 107 },
    99: { str: 206, agi: 108, per: 108, vit: 108, int: 108 },
    100: { str: 208, agi: 109, per: 109, vit: 109, int: 109 },
    // Top 10 S-Rank (Lv 101-110)
    101: { str: 210, agi: 110, per: 110, vit: 110, int: 110 },
    102: { str: 212, agi: 111, per: 111, vit: 111, int: 111 },
    103: { str: 214, agi: 112, per: 112, vit: 112, int: 112 },
    104: { str: 216, agi: 113, per: 113, vit: 113, int: 113 },
    105: { str: 218, agi: 114, per: 114, vit: 114, int: 114 },
    106: { str: 220, agi: 115, per: 115, vit: 115, int: 115 },
    107: { str: 222, agi: 116, per: 116, vit: 116, int: 116 },
    108: { str: 224, agi: 117, per: 117, vit: 117, int: 117 },
    109: { str: 226, agi: 118, per: 118, vit: 118, int: 118 },
    110: { str: 228, agi: 119, per: 119, vit: 119, int: 119 },
    // National-level (Lv 111-130+)
    111: { str: 230, agi: 120, per: 120, vit: 120, int: 120 },
    112: { str: 232, agi: 121, per: 121, vit: 121, int: 121 },
    113: { str: 234, agi: 122, per: 122, vit: 122, int: 122 },
    114: { str: 236, agi: 123, per: 123, vit: 123, int: 123 },
    115: { str: 238, agi: 124, per: 124, vit: 124, int: 124 },
    116: { str: 240, agi: 125, per: 125, vit: 125, int: 125 },
    117: { str: 242, agi: 126, per: 126, vit: 126, int: 126 },
    118: { str: 244, agi: 127, per: 127, vit: 127, int: 127 },
    119: { str: 246, agi: 128, per: 128, vit: 128, int: 128 },
    120: { str: 248, agi: 129, per: 129, vit: 129, int: 129 },
    121: { str: 250, agi: 130, per: 130, vit: 130, int: 130 },
    122: { str: 252, agi: 131, per: 131, vit: 131, int: 131 },
    123: { str: 254, agi: 132, per: 132, vit: 132, int: 132 },
    124: { str: 256, agi: 133, per: 133, vit: 133, int: 133 },
    125: { str: 258, agi: 134, per: 134, vit: 134, int: 134 },
    126: { str: 260, agi: 135, per: 135, vit: 135, int: 135 },
    127: { str: 262, agi: 136, per: 136, vit: 136, int: 136 },
    128: { str: 264, agi: 137, per: 137, vit: 137, int: 137 },
    129: { str: 266, agi: 138, per: 138, vit: 138, int: 138 },
    130: { str: 268, agi: 139, per: 139, vit: 139, int: 139 },
    // National-level Lv.111-150 (Accelerated growth)
    131: { str: 272, agi: 152, per: 150, vit: 149, int: 152 },
    132: { str: 275, agi: 165, per: 161, vit: 159, int: 165 },
    133: { str: 279, agi: 178, per: 172, vit: 169, int: 178 },
    134: { str: 282, agi: 191, per: 183, vit: 179, int: 191 },
    135: { str: 286, agi: 204, per: 194, vit: 189, int: 204 },
    136: { str: 289, agi: 217, per: 205, vit: 199, int: 217 },
    137: { str: 293, agi: 230, per: 216, vit: 209, int: 230 },
    138: { str: 296, agi: 243, per: 227, vit: 219, int: 243 },
    139: { str: 300, agi: 256, per: 238, vit: 229, int: 256 },
    140: { str: 303, agi: 269, per: 249, vit: 239, int: 269 },
    141: { str: 307, agi: 282, per: 260, vit: 249, int: 282 },
    142: { str: 310, agi: 295, per: 271, vit: 259, int: 295 },
    143: { str: 314, agi: 308, per: 282, vit: 269, int: 308 },
    144: { str: 317, agi: 321, per: 293, vit: 279, int: 321 },
    145: { str: 321, agi: 334, per: 304, vit: 289, int: 334 },
    146: { str: 324, agi: 347, per: 315, vit: 299, int: 347 },
    147: { str: 328, agi: 360, per: 326, vit: 309, int: 360 },
    148: { str: 331, agi: 373, per: 337, vit: 319, int: 373 },
    149: { str: 335, agi: 386, per: 348, vit: 329, int: 386 },
    150: { str: 338, agi: 399, per: 359, vit: 339, int: 399 }
};

// Get rank by level
function getRankByLevel(level) {
    level = Math.max(1, Math.min(150, level)); // Clamp to valid range
    for (const key in rankTable) {
        const range = rankTable[key];
        if (level >= range.minLv && level <= range.maxLv) {
            return { key, ...range };
        }
    }
    return rankTable['National'];
}

// Get stats for a given level
function getStatsByLevel(level) {
    level = Math.max(1, Math.min(150, level));
    return baseLevelStats[level] || baseLevelStats[1];
}

// Calculate power index for a hunter based on their level
function getHunterPowerIndex(level) {
    const stats = getStatsByLevel(level);
    // Simple formula: average of all stats
    const avg = (stats.str + stats.agi + stats.per + stats.vit + stats.int) / 5;
    return Math.floor(avg);
}

// Create monster entity with appropriate stats based on rank and type
function createMonster(name, rank, type = 'normal') {
    const rankInfo = rankTable[rank];
    if (!rankInfo) {
        console.error('Invalid rank:', rank);
        return null;
    }
    
    // Use max level of rank for stats base
    const maxLvInRank = rankInfo.maxLv;
    const minLvInRank = rankInfo.minLv;
    
    let baseStat;
    if (type === 'boss') {
        // Boss uses max stats of rank x5
        baseStat = getHunterPowerIndex(maxLvInRank) * 5;
    } else {
        // Normal monster uses random level within rank range x1.5
        const randomLv = minLvInRank + Math.floor(Math.random() * (maxLvInRank - minLvInRank + 1));
        baseStat = getHunterPowerIndex(randomLv) * 1.5;
    }
    
    // Distribute stats
    const str = Math.floor(baseStat * 1.2);
    const per = Math.floor(baseStat * 0.8);
    const atk = Math.floor(baseStat * 0.5);
    const hp = Math.floor(baseStat * 10);
    const defense = Math.floor(baseStat * 0.6);
    
    return createEntity(name, str, per, atk, hp, defense);
}

// player combat stats
const playerCombat = createEntity('Sung Jinwoo', 10, 10, 5, 100, 0);

// Game State Management
const gameState = {
    player: {
        name: 'Sung Jinwoo',
        level: 1,
        maxLevel: 40, // Level cap based on story progression
        title: '',
        job: 'None',
        rank: 'E',
        hp: 100,
        maxHp: 100,
        mp: 100,
        maxMp: 100,
        fatigue: 0, // 0-100, displayed as circle
        stats: {
            str: 10,
            agi: 10,
            per: 10,
            vit: 10,
            int: 10,
            skillPoints: 0
        },
        // Skill system state
        promoted: false,
        skillsUnlocked: {
            passive: [],
            active: [],
            job: []
        },
        // equipment slots used by the bag interface
        equipment: {
            weapon: null,
            helmet: null,
            armor: null,
            gloves: null,
            boots: null,
            necklace: null,
            belt: null,
            ring: null,
            earring: null
        },
        // inventory starts empty; items will be added via gameplay/shop
        inventory: []
    },
    resources: {
        gold: 0,
        exp: 0,
        items: 0,
        shadowFragments: 0,
        runeStones: 0
    },
    commanders: [
        // Mẫu, sẽ được điền bởi player khi chơi
        // {
        //     id: 1,
        //     name: 'Tên Tướng',
        //     level: 1,
        //     rank: 'A',
        //     icon: '⚔️'
        // }
    ],
    dungeons: {
        gold: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: [] // Track highest completed difficulty
        },
        exp: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: []
        },
        shadow: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: []
        }
    },
    keystones: {
        // Keystone dungeons system
        available: [], // List of owned keystones
        dungeons: {
            // 'promotion': { name: 'Promotion Dungeon', level: 40, rewards: {gold: 1000, exp: 500} }
        }
    },
    dailyQuests: {
        lastResetDate: null, // YYYY-MM-DD in GMT+7
        progress: {
            pushups: 0,
            situps: 0,
            squats: 0
        },
        completed: false // true when all quests are done
    },
    battle: {
        // Battle system state
        isInBattle: false,
        currentEnemy: null,
        battleLog: [], // Log of battle events
        dungeonReward: null, // Reward info from dungeon attempt
        inPromotionDungeon: false,
        promotionEnemies: [],
        promotionIndex: 0
    },
    mainQuests: {
        currentArc: 1,
        completedQuests: [], // Array of completed quest IDs
        currentQuestId: 'MQ01', // Current main quest
        levelCap: 40, // Level cap based on arc
        inQuestBattle: false, // Currently in a quest battle
        currentBattleQuestId: null // Which quest is being fought
    }
};

// ========== SAVE/LOAD SYSTEM ==========
// Create a deep copy of initial game state for reset
const initialGameState = JSON.parse(JSON.stringify(gameState));

// Save game to localStorage
function saveGame() {
    try {
        const saveData = JSON.stringify(gameState);
        localStorage.setItem('soloLevelingGameSave', saveData);
        alert('✅ Tải game đã lưu thành công!');
    } catch (error) {
        alert('❌ Lỗi khi lưu game: ' + error.message);
        console.error('Save error:', error);
    }
}

// Load game from localStorage
function loadGame() {
    try {
        const saveData = localStorage.getItem('soloLevelingGameSave');
        if (!saveData) {
            alert('❌ Không tìm thấy dữ liệu lưu trữ!');
            return false;
        }
        
        const loadedState = JSON.parse(saveData);
        
        // Merge loaded state into current gameState
        Object.assign(gameState, loadedState);
        
        // Recalculate display
        recalcPlayerAttributes();
        updateDisplay();
        
        alert('✅ Tải game thành công!');
        return true;
    } catch (error) {
        alert('❌ Lỗi khi tải game: ' + error.message);
        console.error('Load error:', error);
        return false;
    }
}

// Reset game to initial state
function resetGame() {
    try {
        Object.assign(gameState, JSON.parse(JSON.stringify(initialGameState)));
        recalcPlayerAttributes();
        updateDisplay();
    } catch (error) {
        console.error('Reset error:', error);
    }
}

// Check if player died and handle death
function checkPlayerDeath() {
    if (gameState.player.hp <= 0) {
        alert('💀 Người chơi đã chết!\n\n');
        resetGame();
        // Close battle modal if open
        const battleModal = document.getElementById('battle-modal');
        if (battleModal) battleModal.classList.add('hidden');
        document.getElementById('modal-overlay').classList.add('hidden');
        return true;
    }
    return false;
}

// Skill system definitions
const skillDefinitions = {
    passive: [
        {
            id: 'will_to_recover',
            name: 'Will To Recover',
            description: 'Tự hồi lại một phần HP khi HP thấp.',
            unlockLevel: 10
        },
        {
            id: 'longevity',
            name: 'Longevity',
            description: 'Miễn nhiễm trạng thái độc và bleed.',
            unlockLevel: 15
        },
        {
            id: 'detoxification',
            name: 'Detoxification',
            description: 'Tự loại bỏ trạng thái bất lợi khi nó xuất hiện.',
            unlockLevel: 20
        },
        {
            id: 'tenacity',
            name: 'Tenacity',
            description: 'Khi HP <= 30%, sát thương nhận vào giảm 50%.',
            unlockLevel: 25
        },
        {
            id: 'advanced_dagger_techniques',
            name: 'Advanced Dagger Techniques',
            description: 'Tất cả các đòn tấn công sử dụng dao găm tăng 33% sát thương.',
            unlockLevel: 30
        }
    ],
    active: [
        {
            id: 'stealth',
            name: 'Stealth',
            description: 'Tránh hoàn toàn cú đánh tiếp theo của kẻ địch.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 10
        },
        {
            id: 'bloodlust',
            name: 'Bloodlust',
            description: 'Tăng 50% sát thương đòn đánh kế tiếp.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 15
        },
        {
            id: 'quicksilver',
            name: 'Quicksilver',
            description: 'Cho phép tấn công nhanh thêm một lần trong lượt này.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 15
        },
        {
            id: 'mutilation',
            name: 'Mutilation',
            description: 'Đòn đánh mạnh gây 2.5× sát thương.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 25
        },
        {
            id: 'dagger_rush',
            name: 'Dagger Rush',
            description: 'Tấn công nhanh 3 lần với 70% sát thương mỗi lần.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 30
        },
        {
            id: 'rulers_authority',
            name: "Ruler's Authority",
            description: 'Gây thêm 20% sát thương lên kẻ địch.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 30
        },
        {
            id: 'dragons_fear',
            name: "Dragon's Fear",
            description: 'Giảm sát thương kẻ địch gây ra và gây sợ trong vài lượt.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 35
        }
    ],
    job: [
        {
            id: 'shadow_extraction',
            name: 'Shadow Extraction',
            description: 'Triệu hồi binh lính bóng tối gây sát thương phụ mỗi lượt.',
            unlockType: 'promotion'
        },
        {
            id: 'shadow_preservation',
            name: 'Shadow Preservation',
            description: 'Thu hồi lính bóng tối.',
            unlockType: 'promotion'
        },
        {
            id: 'shadow_exchange',
            name: 'Shadow Exchange',
            description: 'Hoàn đổi bóng tối gây sát thương.',
            unlockType: 'job',
            unlockLevel: 80
        },
        {
            id: 'monarchs_domain',
            name: "Monarch's Domain",
            description: 'Sát thương Lính bóng tối gây ra tăng 50%.',
            unlockType: 'job',
            unlockLevel: 60
        }
    ]
};

// ========== MAIN QUEST DATA SYSTEM ==========
const mainQuestData = {
    // ARC 1 - MQ
    'MQ01': { arc: 1, name: 'Thợ săn hạng E yếu nhất', desc: 'Jin-Woo được mệnh danh là thợ săn yếu nhất thế giới.', rewards: { exp: 100, gold: 50 }, unlockCondition: 'start' },
    'MQ02': { arc: 1, name: 'Gánh nặng gia đình', desc: 'Mẹ Jin-Woo rơi vào giấc ngủ vĩnh hằng, em gái đang đi học. Jin-Woo cần kiếm tiền.', rewards: { exp: 150 }, unlockCondition: 'MQ01' },
    'MQ03': { arc: 1, name: 'Lời mời tham gia cổng cấp C', desc: 'Hiệp hội thợ săn mời Jin-Woo tham gia một cổng cấp C.', rewards: { exp: 200 }, unlockCondition: 'MQ02' },
    'MQ04': { arc: 1, name: 'Tập hợp đội', desc: 'Jin-Woo đến điểm tập hợp, gặp các thợ săn khác.', rewards: { exp: 100 }, unlockCondition: 'MQ03' },
    'MQ05': { arc: 1, name: 'Vào cổng cấp C', desc: 'Cả đội tiến vào cổng.', rewards: { exp: 200 }, unlockCondition: 'MQ04' },
    'MQ06': { arc: 1, name: 'Đối đầu với Goblin', desc: 'Trong cổng, gặp bầy Goblin. Jin-Woo chất vật giết được 1 con.', rewards: { exp: 100, item: 'Mana Crystal' }, unlockCondition: 'MQ05', requiresBattle: true, enemy: { name: 'Goblin', str: 25, per: 10, atk: 12, hp: 80, def: 5 } },
    'MQ07': { arc: 1, name: 'Phát hiện đường hầm', desc: 'Sau khi tiêu diệt hết quái, đội phát hiện một đường hầm bí mật.', rewards: { exp: 150 }, unlockCondition: 'MQ06' },
    'MQ08': { arc: 1, name: 'Bỏ phiếu quyết định', desc: 'Cả đội bỏ phiếu và quyết định tiến vào đường hầm.', rewards: { exp: 100 }, unlockCondition: 'MQ07' },
    'MQ09': { arc: 1, name: 'Cánh cổng lớn', desc: 'Đi đến cuối đường hầm, thấy một cánh cổng lớn.', rewards: { exp: 150 }, unlockCondition: 'MQ08' },
    'MQ10': { arc: 1, name: 'Hầm ngục kép', desc: 'Mở cổng, bước vào căn phòng rộng với vô số tượng đá.', rewards: { exp: 200 }, unlockCondition: 'MQ09' },
    'MQ11': { arc: 1, name: 'Cửa phòng đóng lại', desc: 'Cánh cổng phía sau đột ngột đóng lại, giam hãm tất cả.', rewards: { exp: 100 }, unlockCondition: 'MQ10' },
    'MQ12': { arc: 1, name: 'Người đầu tiên hy sinh', desc: 'Một thợ săn hoảng loạn bị tượng đá canh cửa chém chết.', rewards: { exp: 150 }, unlockCondition: 'MQ11' },
    'MQ13': { arc: 1, name: 'Tượng đá lớn thức tỉnh', desc: 'Tượng đá lớn nhất trên ngai vàng đứng dậy và bắt đầu tàn sát.', rewards: { exp: 200 }, unlockCondition: 'MQ12', requiresBattle: true, enemy: { name: 'Stone Statue', str: 60, per: 20, atk: 25, hp: 500, def: 30 } },
    'MQ14': { arc: 1, name: 'Điều răn thứ nhất', desc: 'Jin-Woo đọc tấm bia: "Phải thờ phục thần linh". Anh hướng dẫn mọi người quỳ lạy.', rewards: { exp: 150 }, unlockCondition: 'MQ13' },
    'MQ15': { arc: 1, name: 'Điều răn thứ hai', desc: 'Tượng vẫn tàn sát. Jin-Woo nhớ điều 2: "Phải tôn thờ, ca ngợi thần linh".', rewards: { exp: 200 }, unlockCondition: 'MQ14' },
    'MQ16': { arc: 1, name: 'Tượng đá trở về', desc: 'Tượng đá lớn quay lại ngai vàng ngồi xuống.', rewards: { exp: 150 }, unlockCondition: 'MQ15' },
    'MQ17': { arc: 1, name: 'Tế đàn xuất hiện', desc: 'Một tế đàn xuất hiện ở trung tâm căn phòng.', rewards: { exp: 100 }, unlockCondition: 'MQ16' },
    'MQ18': { arc: 1, name: 'Điều răn thứ ba', desc: 'Jin-Woo cùng mọi người tiến lại quanh tế đàn. Cánh cổng mở ra.', rewards: { exp: 200 }, unlockCondition: 'MQ17' },
    'MQ19': { arc: 1, name: 'Chạy thoát', desc: 'Các tượng đá xung quanh bắt đầu di chuyển gần. Mọi người lần lượt chạy ra.', rewards: { exp: 300 }, unlockCondition: 'MQ18' },
    'MQ20': { arc: 1, name: 'Jin-Woo ở lại', desc: 'Cuối cùng chỉ còn Jin-Woo trên tế đàn, tưởng sắp chết khi cổng gần khép hết.', rewards: { exp: 400 }, unlockCondition: 'MQ19' },
    'MQ21': { arc: 1, name: 'Tỉnh dậy trong bệnh viện', desc: 'Jin-Woo tỉnh dậy trong bệnh viện, trước mắt hiện ra cửa sổ Hệ thống kỳ lạ.', rewards: { exp: 1000, item: 'System Unlocked' }, unlockCondition: 'MQ20', arcChange: 2 },
    
    // ARC 1 - SQ
    'SQ01': { arc: 1, name: 'Chuẩn bị trang bị', desc: 'Jin-Woo mua sắm trang bị cần thiết cho chuyến đi hầm ngục.', rewards: { exp: 50 }, unlockCondition: 'MQ01' },
    'SQ02': { arc: 1, name: 'Quan sát đồng đội', desc: 'Jin-Woo nhận thấy các thợ săn khác mạnh hơn mình rất nhiều.', rewards: { exp: 50 }, unlockCondition: 'MQ03' },
    'SQ03': { arc: 1, name: 'Đọc tấm bia', desc: 'Ghi nhớ 3 điều răn khắc trên bia đá bí ẩn.', rewards: { exp: 50 }, unlockCondition: 'MQ14' },
    'SQ04': { arc: 1, name: 'Kiểm tra sức khỏe', desc: 'Bác sĩ kiểm tra. Jin-Woo bình thường, không có vết thương nào.', rewards: { exp: 50 }, unlockCondition: 'MQ21' },
    'SQ05': { arc: 1, name: 'Gặp lại Joo-Hee', desc: 'Healer Joo-Hee đến thăm, ngạc nhiên vì Jin-Woo hồi phục nhanh.', rewards: { exp: 100 }, unlockCondition: 'MQ21' },
    
    // ARC 2 - MQ
    'MQ22': { arc: 2, name: 'Tỉnh dậy trong bệnh viện (Tiếp)', desc: 'Jin-Woo tỉnh dậy sau sự kiện hầm ngục kép, thấy cửa sổ Hệ thống.', rewards: { exp: 100 }, unlockCondition: 'MQ21' },
    'MQ23': { arc: 2, name: 'Điều tra từ hiệp hội', desc: 'Hai nhân viên hiệp hội thợ săn đến bệnh viện điều tra. Máy đo vẫn hiển thị cấp E.', rewards: { exp: 200 }, unlockCondition: 'MQ22' },
    'MQ24': { arc: 2, name: 'Nhiệm vụ hàng ngày đầu tiên', desc: 'Cửa sổ Hệ thống hiện ra nhiệm vụ hàng ngày, nhưng Jin-Woo quá mệt nên ngủ quên.', rewards: { exp: 0 }, unlockCondition: 'MQ23' },
    'MQ25': { arc: 2, name: 'Khu vực phạt', desc: 'Vì không hoàn thành nhiệm vụ hàng ngày, Jin-Woo bị đưa đến khu vực phạt.', rewards: { exp: 100 }, unlockCondition: 'MQ24' },
    'MQ26': { arc: 2, name: 'Sống sót 4 giờ', desc: 'Hệ thống yêu cầu Jin-Woo sống sót trong khu vực phạt 4 giờ.', rewards: { exp: 500 }, unlockCondition: 'MQ25' },
    'MQ27': { arc: 2, name: 'Trở về từ khu vực phạt', desc: 'Jin-Woo sống sót sau 4 giờ và trở về hiện thực.', rewards: { exp: 300 }, unlockCondition: 'MQ26' },
    'MQ28': { arc: 2, name: 'Quyết tâm làm nhiệm vụ', desc: 'Jin-Woo quyết tâm không bỏ lỡ nhiệm vụ hàng ngày nữa.', rewards: { exp: 100 }, unlockCondition: 'MQ27' },
    'MQ29': { arc: 2, name: 'Nhiệm vụ hàng ngày đầu tiên (hoàn thành)', desc: 'Jin-Woo hoàn thành nhiệm vụ hàng ngày đầu tiên sau khi tỉnh dậy.', rewards: { exp: 200 }, unlockCondition: 'MQ28' },
    'MQ30': { arc: 2, name: 'Khám phá kho đồ', desc: 'Jin-Woo mở kho đồ của Hệ thống và phát hiện một chìa khóa bí ẩn.', rewards: { exp: 100 }, unlockCondition: 'MQ29' },
    'MQ31': { arc: 2, name: 'Chìa khóa hầm ngục', desc: 'Jin-Woo nhận ra đó là chìa khóa mở một hầm ngục đặc biệt.', rewards: { exp: 100, item: 'Keystone Dungeon Key' }, unlockCondition: 'MQ30' },
    'MQ32': { arc: 2, name: 'Quyết định sử dụng chìa khóa', desc: 'Jin-Woo quyết định sử dụng chìa khóa để mở hầm ngục.', rewards: { exp: 100 }, unlockCondition: 'MQ31' },
    'MQ33': { arc: 2, name: 'Vào hầm ngục', desc: 'Jin-Woo bước vào hầm ngục được mở bởi chìa khóa.', rewards: { exp: 200 }, unlockCondition: 'MQ32' },
    'MQ34': { arc: 2, name: 'Đối đầu với bầy sói', desc: 'Trong hầm ngục, Jin-Woo gặp bầy sói Silver Fang.', rewards: { exp: 200 }, unlockCondition: 'MQ33', requiresBattle: true, enemy: { name: 'Silver Fang', str: 35, per: 18, atk: 18, hp: 150, def: 8 } },
    'MQ35': { arc: 2, name: 'Đối đầu với Kasaka', desc: 'Sau khi tiêu diệt bầy sói, Jin-Woo tiến đến phòng boss và gặp Kasaka nhà vàng lạnh lùng.', rewards: { exp: 300 }, unlockCondition: 'MQ34', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 55, per: 28, atk: 35, hp: 400, def: 20 } },
    'MQ36': { arc: 2, name: 'Chiến đấu với Kasaka', desc: 'Jin-Woo chiến đấu với boss Kasaka.', rewards: { exp: 400 }, unlockCondition: 'MQ35', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 55, per: 28, atk: 35, hp: 400, def: 20 } },
    'MQ37': { arc: 2, name: 'Đánh bại Kasaka', desc: 'Jin-Woo đánh bại Kasaka sau một trận chiến căng thẳng.', rewards: { exp: 800 }, unlockCondition: 'MQ36', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 55, per: 28, atk: 35, hp: 400, def: 20 } },
    'MQ38': { arc: 2, name: 'Nhận vũ khí mới', desc: 'Jin-Woo nhận được Kasaka\'s Venom Fang - dao găm C-Rank.', rewards: { exp: 200, item: 'Kasaka\'s Venom Fang' }, unlockCondition: 'MQ37' },
    'MQ39': { arc: 2, name: 'Rời khỏi hầm ngục', desc: 'Jin-Woo hoàn thành hầm ngục và rời khỏi.', rewards: { exp: 200 }, unlockCondition: 'MQ38' },
    'MQ40': { arc: 2, name: 'Đánh giá hành trình', desc: 'Jin-Woo nhìn lại những gì đã trải qua và cảm nhận sức mạnh của mình đang tăng lên.', rewards: { exp: 300 }, unlockCondition: 'MQ39', arcChange: 3 },
    
    // ARC 2 - SQ
    'SQ06': { arc: 2, name: 'Kiểm tra ma lực', desc: 'Đồng ý để nhân viên đo ma lực bằng máy.', rewards: { exp: 100 }, unlockCondition: 'MQ23' },
    'SQ07': { arc: 2, name: 'Nhìn nhận bản thân', desc: 'Jin-Woo tự hỏi vì sao vẫn là E dù có Hệ thống.', rewards: { exp: 50 }, unlockCondition: 'MQ23' },
    'SQ08': { arc: 2, name: 'Khám phá khu vực phạt', desc: 'Tìm hiểu môi trường khu vực phạt bí ẩn.', rewards: { exp: 100 }, unlockCondition: 'MQ25' },
    'SQ09': { arc: 2, name: 'Tránh nguy hiểm', desc: 'Phát hiện và né tránh các mối nguy hiểm trong khu vực phạt.', rewards: { exp: 150 }, unlockCondition: 'MQ25' },
    'SQ10': { arc: 2, name: 'Tìm hiểu phần thưởng', desc: 'Đọc kỹ 3 loại phần thưởng từ nhiệm vụ hàng ngày.', rewards: { exp: 50 }, unlockCondition: 'MQ29' },
    'SQ11': { arc: 2, name: 'Lựa chọn phần thưởng', desc: 'Chọn 1 trong 3 phần thưởng đầu tiên.', rewards: { exp: 100 }, unlockCondition: 'MQ29' },
    'SQ12': { arc: 2, name: 'Kiểm tra chìa khóa', desc: 'Dùng kỹ năng Kiểm tra để xem thông tin chìa khóa.', rewards: { exp: 50 }, unlockCondition: 'MQ31' },
    'SQ13': { arc: 2, name: 'Sử dụng vũ khí mới', desc: 'Jin-Woo dùng vũ khí mới để chiến đấu với quái vật.', rewards: { exp: 100 }, unlockCondition: 'MQ34' },
    'SQ14': { arc: 2, name: 'Càn quét Silver Fang (1)', desc: 'Tiêu diệt 10 Silver Fang.', rewards: { exp: 200, gold: 50 }, unlockCondition: 'MQ34' },
    'SQ15': { arc: 2, name: 'Càn quét Silver Fang (2)', desc: 'Tiêu diệt thêm 15 Silver Fang.', rewards: { exp: 250, gold: 70 }, unlockCondition: 'SQ14' },
    'SQ16': { arc: 2, name: 'Càn quét Silver Fang (3)', desc: 'Tiêu diệt tổng 30 Silver Fang.', rewards: { exp: 300, gold: 100 }, unlockCondition: 'SQ15' },
    'SQ17': { arc: 2, name: 'Kiểm tra vũ khí mới', desc: 'Dùng kỹ năng Kiểm tra để xem chỉ số vũ khí mới.', rewards: { exp: 50 }, unlockCondition: 'MQ37' },
    'SQ18': { arc: 2, name: 'Thử nghiệm vũ khí', desc: 'Jin-Woo thử dùng vũ khí mới trên quái vật.', rewards: { exp: 150 }, unlockCondition: 'MQ37' },
    'SQ19': { arc: 2, name: 'Tích lũy điểm chỉ số', desc: 'Jin-Woo tích lũy điểm chỉ số từ nhiệm vụ hàng ngày.', rewards: { exp: 100 }, unlockCondition: 'MQ40' },
    'SQ20': { arc: 2, name: 'Lên kế hoạch tăng chỉ số', desc: 'Jin-Woo quyết định sẽ tăng chỉ số nào trước.', rewards: { exp: 50 }, unlockCondition: 'SQ19' },
    
    // ARC 3: GẶP YOO JIN-HO VÀ SỰ KIỆN CỔNG CẤP C
    'MQ41': { arc: 3, name: 'Tìm kiếm cổng cấp C', desc: 'Jin-Woo đến hiệp hội thợ săn tìm cổng cấp C.', rewards: { exp: 500 }, unlockCondition: 'MQ40' },
    'MQ42': { arc: 3, name: 'Được đội Kwang chiêu mộ', desc: 'Đội Kwang chiêu mộ Jin-Woo để đủ 8 người.', rewards: { exp: 600 }, unlockCondition: 'MQ41' },
    'MQ43': { arc: 3, name: 'Gặp Yoo Jin-Ho lần đầu', desc: 'Jin-Woo gặp Jin-Ho tại điểm tập hợp.', rewards: { exp: 800 }, unlockCondition: 'MQ42' },
    'MQ44': { arc: 3, name: 'Vào cổng cấp C', desc: 'Cả đội tiến vào cổng cấp C.', rewards: { exp: 1000 }, unlockCondition: 'MQ43' },
    'MQ45': { arc: 3, name: 'Tiêu diệt quái trong cổng', desc: 'Cùng đội tiêu diệt quái trên đường đến phòng boss.', rewards: { exp: 800 }, unlockCondition: 'MQ44' },
    'MQ46': { arc: 3, name: 'Đến phòng boss', desc: 'Cả đội đến trước cửa phòng boss.', rewards: { exp: 500 }, unlockCondition: 'MQ45' },
    'MQ47': { arc: 3, name: 'Bỏ rơi', desc: 'Kwang giả vờ quên đạo cụ, kéo cả đội ra ngoài. Jin-Woo và Jin-Ho bị bỏ lại.', rewards: { exp: 600 }, unlockCondition: 'MQ46' },
    'MQ48': { arc: 3, name: 'Cửa bị san lấp', desc: 'Thành viên đội Kwang dùng chiêu thức san lấp cửa phòng boss.', rewards: { exp: 700 }, unlockCondition: 'MQ47' },
    'MQ49': { arc: 3, name: 'Boss thức tỉnh', desc: 'Con boss thức tỉnh vì động tĩnh, tấn công Jin-Woo và Jin-Ho.', rewards: { exp: 800 }, unlockCondition: 'MQ48' },
    'MQ50': { arc: 3, name: 'Solo boss cấp C', desc: 'Jin-Woo một mình đối đầu với con boss.', rewards: { exp: 2000, item: 'Magic Stone C-Rank' }, unlockCondition: 'MQ49' },
    'MQ51': { arc: 3, name: 'Đội Kwang quay lại', desc: 'Sau khi boss chết, đội Kwang phá cửa vào tính giết người cướp của.', rewards: { exp: 1000 }, unlockCondition: 'MQ50' },
    'MQ52': { arc: 3, name: 'Lần đầu giết người', desc: 'Jin-Woo chiến đấu và giết toàn bộ 6 thành viên đội Kwang.', rewards: { exp: 3000 }, unlockCondition: 'MQ51' },
    'MQ53': { arc: 3, name: 'Ra khỏi cổng', desc: 'Jin-Woo và Jin-Ho ra khỏi cổng, gặp đội điều tra hiệp hội.', rewards: { exp: 1000 }, unlockCondition: 'MQ52' },
    'MQ54': { arc: 3, name: 'Đối phó điều tra', desc: 'Jin-Ho thuyết phục đội điều tra bằng lý do vũ khí cấp cao.', rewards: { exp: 1500 }, unlockCondition: 'MQ53' },
    'MQ55': { arc: 3, name: 'Vượt qua điều tra', desc: 'Cuộc điều tra kết thúc, Jin-Woo không bị nghi ngờ.', rewards: { exp: 1000 }, unlockCondition: 'MQ54' },
    'MQ56': { arc: 3, name: 'Lời mời từ hiệp hội', desc: 'Hiệp hội gọi Jin-Woo tham gia cổng hạng D.', rewards: { exp: 200 }, unlockCondition: 'MQ55' },
    'MQ57': { arc: 3, name: 'Gặp lại đồng đội cũ', desc: 'Tại điểm tập hợp, gặp Joo-Hee, Kim, Song Chi-Yul.', rewards: { exp: 300 }, unlockCondition: 'MQ56' },
    'MQ58': { arc: 3, name: 'Vào cổng hạng D', desc: 'Cả đội tiến vào cổng hạng D.', rewards: { exp: 200 }, unlockCondition: 'MQ57' },
    'MQ59': { arc: 3, name: 'Gặp Kang Tae-Shik', desc: 'Cả đội được giới thiệu về Kang Tae-Shik - thợ săn hạng B.', rewards: { exp: 500 }, unlockCondition: 'MQ58', requiresBattle: true, enemy: { name: 'Kang Tae-Shik', str: 80, per: 40, atk: 50, hp: 800, def: 35 } },
    'MQ60': { arc: 3, name: 'Tiêu diệt boss', desc: 'Jin-Woo tiến đến phòng boss và tiêu diệt boss hầm ngục.', rewards: { exp: 800, item: 'Magic Stone D-Rank' }, unlockCondition: 'MQ59' },
    'MQ61': { arc: 3, name: 'Điều tra từ hiệp hội', desc: 'Quản lý của Kang Tae-Shik đến hiện trường.', rewards: { exp: 300 }, unlockCondition: 'MQ60' },
    'MQ62': { arc: 3, name: 'Jin-Ho tìm gặp Jin-Woo', desc: 'Jin-Ho quay lại tìm Jin-Woo, bày tỏ lòng biết ơn và ngưỡng mộ.', rewards: { exp: 1000 }, unlockCondition: 'MQ61' },
    'MQ63': { arc: 3, name: 'Thiết lập quan hệ đối tác', desc: 'Jin-Woo và Jin-Ho chính thức hợp tác.', rewards: { exp: 1500 }, unlockCondition: 'MQ62' },
    'MQ64': { arc: 3, name: 'Bắt đầu càn quét', desc: 'Jin-Woo cùng Jin-Ho bắt đầu chuỗi càn quét 19 cổng cấp C.', rewards: { exp: 500 }, unlockCondition: 'MQ63' },
    'MQ65': { arc: 3, name: 'Hoàn thành 19 cổng C', desc: 'Jin-Woo và Jin-Ho hoàn thành chuỗi 19 cổng cấp C.', rewards: { exp: 2000, gold: 1000 }, unlockCondition: 'MQ64' },
    'MQ66': { arc: 3, name: 'Trở về nhà', desc: 'Jin-Woo trở về nhà nghỉ ngơi sau chuỗi chinh phục.', rewards: { exp: 300 }, unlockCondition: 'MQ65' },
    'MQ67': { arc: 3, name: 'Bắt đầu càn quét', desc: 'Jin-Woo cùng Jin-Ho bắt đầu chuỗi càn quét 19 cổng cấp C.', rewards: { exp: 500 }, unlockCondition: 'MQ66' },
    'MQ68': { arc: 3, name: 'Chuẩn bị cho thử thách mới', desc: 'Jin-Woo đạt Lv.40, cảm nhận đã đến lúc cho nhiệm vụ chuyển chức.', rewards: { exp: 500, item: 'Promotion Keystone' }, unlockCondition: 'MQ67', arcChange: 4, levelCapChange: 90 },
    
    // ARC 3 - SQ
    'SQ21': { arc: 3, name: 'Làm quen với Jin-Ho', desc: 'Jin-Ho giới thiệu bản thân - con nhà tài phiệt, thợ săn hạng D.', rewards: { exp: 300 }, unlockCondition: 'MQ43' },
    'SQ22': { arc: 3, name: 'Chiến đấu cùng Jin-Ho', desc: 'Quan sát Jin-Ho chiến đấu trong cổng.', rewards: { exp: 200 }, unlockCondition: 'MQ44' },
    'SQ23': { arc: 3, name: 'Bảo vệ Jin-Ho', desc: 'Jin-Ho là thợ săn yếu, cần được bảo vệ trong trận boss.', rewards: { exp: 600 }, unlockCondition: 'MQ50' },
    'SQ24': { arc: 3, name: 'Bảo vệ Jin-Ho lần 2', desc: 'Trong hỗn loạn, Jin-Woo bảo vệ Jin-Ho khỏi đòn tấn công.', rewards: { exp: 500 }, unlockCondition: 'MQ52' },
    'SQ25': { arc: 3, name: 'Hợp tác với hiệp hội', desc: 'Cung cấp lời khai phù hợp với câu chuyện đã thống nhất.', rewards: { exp: 500 }, unlockCondition: 'MQ54' },
    'SQ26': { arc: 3, name: 'Càn quét cổng C (1/19)', desc: 'Hoàn thành 1 cổng cấp C cùng Jin-Ho.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'MQ67' },
    'SQ27': { arc: 3, name: 'Càn quét cổng C (2/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ26' },
    'SQ28': { arc: 3, name: 'Càn quét cổng C (3/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ27' },
    'SQ29': { arc: 3, name: 'Càn quét cổng C (4/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ28' },
    'SQ30': { arc: 3, name: 'Càn quét cổng C (5/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ29' },
    'SQ31': { arc: 3, name: 'Càn quét cổng C (6/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ30' },
    'SQ32': { arc: 3, name: 'Càn quét cổng C (7/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ31' },
    'SQ33': { arc: 3, name: 'Càn quét cổng C (8/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ32' },
    'SQ34': { arc: 3, name: 'Càn quét cổng C (9/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ33' },
    'SQ35': { arc: 3, name: 'Càn quét cổng C (10/19)', desc: 'Đạt mốc 10 cổng!', rewards: { exp: 1000, gold: 500 }, unlockCondition: 'SQ34' },
    'SQ36': { arc: 3, name: 'Càn quét cổng C (11/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ35' },
    'SQ37': { arc: 3, name: 'Càn quét cổng C (12/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ36' },
    'SQ38': { arc: 3, name: 'Càn quét cổng C (13/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ37' },
    'SQ39': { arc: 3, name: 'Càn quét cổng C (14/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ38' },
    'SQ40': { arc: 3, name: 'Càn quét cổng C (15/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ39' },
    'SQ41': { arc: 3, name: 'Càn quét cổng C (16/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ40' },
    'SQ42': { arc: 3, name: 'Càn quét cổng C (17/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ41' },
    'SQ43': { arc: 3, name: 'Càn quét cổng C (18/19)', desc: 'Tiếp tục hoàn thành cổng C.', rewards: { exp: 600, gold: 300 }, unlockCondition: 'SQ42' },
    'SQ44': { arc: 3, name: 'Càn quét cổng C (19/19)', desc: 'Hoàn thành 19 cổng cúng! Đạt Lv.40!', rewards: { exp: 2000, gold: 1000 }, unlockCondition: 'SQ43' },
    'SQ46': { arc: 3, name: 'Chuẩn bị cho cổng D', desc: 'Jin-Woo chuẩn bị trang bị cho hầm ngục D-Rank.', rewards: { exp: 50 }, unlockCondition: 'MQ48' },
    'SQ47': { arc: 3, name: 'Trò chuyện cùng Joo-Hee', desc: 'Joo-Hee hỏi thăm Jin-Woo sau hầm ngục kép.', rewards: { exp: 100 }, unlockCondition: 'MQ49' },
    'SQ48': { arc: 3, name: 'Quan sát 3 tù nhân', desc: 'Jin-Woo để ý 3 tù nhân thợ săn có thái độ khác thường.', rewards: { exp: 50 }, unlockCondition: 'MQ50' },
    'SQ49': { arc: 3, name: 'Đi một mình', desc: 'Jin-Woo đi một mình trong đường hầm của mình.', rewards: { exp: 100 }, unlockCondition: 'MQ51' },
    'SQ50': { arc: 3, name: 'Nhặt Rune Stone', desc: 'Nhặt được Rune Stone từ xác Kang - kỹ năng Ẩn thân.', rewards: { exp: 100, item: 'Rune Stone: Stealth' }, unlockCondition: 'MQ59' },
    'SQ51': { arc: 3, name: 'Học kỹ năng mới', desc: 'Học kỹ năng ẩn thân từ Rune Stone.', rewards: { exp: 100, item: 'Skill: Stealth' }, unlockCondition: 'SQ50' },
    'SQ52': { arc: 3, name: 'Lời cảm ơn', desc: 'Jin-Woo cảm ơn Joo-Hee và Song nhận tội thay anh.', rewards: { exp: 100 }, unlockCondition: 'MQ55' },

    // ARC 4 - MQ Milestones (Compressed)
    'MQ69': { arc: 4, name: 'Trở về nhà sau hành trình', desc: 'Jin-Woo trở về nhà nghỉ ngơi sau chuỗi ngày càn quét 19 cổng.', rewards: { exp: 200 }, unlockCondition: 'MQ68' },
    'MQ70': { arc: 4, name: 'Buổi họp phụ huynh của Jin-Ah', desc: 'Jin-Woo suýt quên hôm nay có buổi họp phụ huynh ở trường của em gái.', rewards: { exp: 300 }, unlockCondition: 'MQ69' },
    'MQ71': { arc: 4, name: 'Gặp giáo viên chủ nhiệm', desc: 'Jin-Woo gặp cô giáo chủ nhiệm của Jin-Ah.', rewards: { exp: 200 }, unlockCondition: 'MQ70' },
    'MQ72': { arc: 4, name: 'Tìm Han Song-Yi', desc: 'Giáo viên nhờ tìm Han Song-Yi - bạn cũ của Jin-Ah đã mất tích.', rewards: { exp: 300 }, unlockCondition: 'MQ71' },
    'MQ73': { arc: 4, name: 'Gặp lại Song-Yi', desc: 'Jin-Woo tìm đến nơi Song-Yi ở và gặp cô bé.', rewards: { exp: 400 }, unlockCondition: 'MQ72' },
    'MQ74': { arc: 4, name: 'Thuyết phục Song-Yi', desc: 'Song-Yi kiên quyết không chịu về học, muốn tiếp tục làm thợ săn.', rewards: { exp: 300 }, unlockCondition: 'MQ73' },
    'MQ75': { arc: 4, name: 'Dẫn Song-Yi vào cổng', desc: 'Jin-Woo đưa Song-Yi vào cổng C để cho thấy sự tàn khốc.', rewards: { exp: 500 }, unlockCondition: 'MQ74' },
    'MQ76': { arc: 4, name: 'Cổng Đỏ xuất hiện', desc: 'Vừa vào cổng, cổng đột ngột biến thành Cổng Đỏ không thể thoát.', rewards: { exp: 500 }, unlockCondition: 'MQ75' },
    'MQ77': { arc: 4, name: 'Gặp đội Guild Bạch Hổ', desc: 'Đội do Kim Chul (A-Rank) dẫn đầu đối mặt Ice Elf.', rewards: { exp: 400 }, unlockCondition: 'MQ76', requiresBattle: true, enemy: { name: 'Ice Elf', str: 45, per: 35, atk: 30, hp: 200, def: 12 } },
    'MQ78': { arc: 4, name: 'Hy sinh của các thợ săn', desc: 'Một thợ săn C-Rank trúng tên Ice Elf và chết.', rewards: { exp: 400 }, unlockCondition: 'MQ77' },
    'MQ79': { arc: 4, name: 'Jin-Woo bảo vệ Song-Yi', desc: 'Jin-Woo kịp thời bảo vệ Song-Yi khỏi mũi tên.', rewards: { exp: 500 }, unlockCondition: 'MQ78' },
    'MQ80': { arc: 4, name: 'Kim Chul bỏ đội', desc: 'Kim Chul tách đội, từ bỏ Jin-Woo và Song-Yi.', rewards: { exp: 300 }, unlockCondition: 'MQ79' },
    'MQ81': { arc: 4, name: 'Park Heejin ở lại', desc: 'Park Heejin quyết định đi theo Jin-Woo vào rừng.', rewards: { exp: 400 }, unlockCondition: 'MQ80' },
    'MQ82': { arc: 4, name: 'Vào rừng băng', desc: 'Jin-Woo, Song-Yi và Park Heejin tiến vào rừng băng.', rewards: { exp: 300 }, unlockCondition: 'MQ81' },
    'MQ83': { arc: 4, name: 'Đối đầu Ice Bear', desc: 'Trong rừng, họ gặp bầy Ice Bear hung dữ.', rewards: { exp: 600 }, unlockCondition: 'MQ82' },
    'MQ84': { arc: 4, name: 'Thủ lĩnh Ice Bear', desc: 'Jin-Woo đối mặt thủ lĩnh bầy Ice Bear.', rewards: { exp: 800 }, unlockCondition: 'MQ83', requiresBattle: true, enemy: { name: 'Ice Bear Alpha', str: 70, per: 25, atk: 45, hp: 600, def: 25 } },
    'MQ85': { arc: 4, name: 'Trích xuất Tank', desc: 'Jin-Woo triệu hồi Tank từ xác thủ lĩnh.', rewards: { exp: 400 }, unlockCondition: 'MQ84' },
    'MQ86': { arc: 4, name: 'Đội gấu bóng tối', desc: 'Jin-Woo trích xuất thêm Ice Bear tạo đội bóng tối.', rewards: { exp: 500 }, unlockCondition: 'MQ85' },
    'MQ87': { arc: 4, name: 'Kim Chul thất bại', desc: 'Kim Chul thất bại bị Ice Elf đuổi chạy về phía Jin-Woo.', rewards: { exp: 400 }, unlockCondition: 'MQ86' },
    'MQ88': { arc: 4, name: 'Kim Chul tra hỏi', desc: 'Kim Chul thấy Jin-Woo còn sống, rút kiếm định tra hỏi.', rewards: { exp: 500 }, unlockCondition: 'MQ87' },
    'MQ89': { arc: 4, name: 'Đánh ngất Kim Chul', desc: 'Jin-Woo nhanh chóng đánh ngất Kim Chul.', rewards: { exp: 600 }, unlockCondition: 'MQ88' },
    'MQ90': { arc: 4, name: 'Trích xuất Iron', desc: 'Jin-Woo triệu hồi Iron từ xác Kim Chul.', rewards: { exp: 500 }, unlockCondition: 'MQ89' },
    'MQ91': { arc: 4, name: 'Ice Elf tiến công', desc: 'Đám Ice Elf theo dấu Kim Chul tìm đến Jin-Woo.', rewards: { exp: 400 }, unlockCondition: 'MQ90' },
    'MQ92': { arc: 4, name: 'Baruka xuất hiện', desc: 'Baruka – thủ lĩnh Ice Elf xuất hiện, sẵn sàng chiến đấu.', rewards: { exp: 600 }, unlockCondition: 'MQ91', requiresBattle: true, enemy: { name: 'Baruka', str: 80, per: 40, atk: 50, hp: 800, def: 35 } },
    'MQ93': { arc: 4, name: 'Trận chiến bắt đầu', desc: 'Jin-Woo cùng Igris đối đầu Baruka.', rewards: { exp: 500 }, unlockCondition: 'MQ92' },
    'MQ94': { arc: 4, name: 'Bất lợi trong chiến', desc: 'Baruka mạnh hơn, dù có Igris vẫn không thể thắng lúc đầu.', rewards: { exp: 600 }, unlockCondition: 'MQ93' },
    'MQ95': { arc: 4, name: 'Lính bóng thêm sự mạnh', desc: 'Với sự hỗ trợ của Tank và Iron, Jin-Woo tách toàn bộ lực.', rewards: { exp: 500 }, unlockCondition: 'MQ94' },
    'MQ96': { arc: 4, name: 'Phối hợp sát thương tập trung', desc: 'Igris, Tank, Iron phối hợp tấn công Baruka.', rewards: { exp: 600 }, unlockCondition: 'MQ95' },
    'MQ97': { arc: 4, name: 'Đánh bại Baruka', desc: 'Jin-Woo, Igris, Tank, Iron đánh bại Baruka.', rewards: { exp: 2000 }, unlockCondition: 'MQ96', arcChange: 5, requiresBattle: true, enemy: { name: 'Baruka', str: 80, per: 40, atk: 50, hp: 800, def: 35 } },
    'MQ98': { arc: 4, name: 'Cổng mở ra', desc: 'Cổng mở ra, cho phép mọi người thoát.', rewards: { exp: 400 }, unlockCondition: 'MQ97' },
    'MQ99': { arc: 4, name: 'Trở về an toàn', desc: 'Jin-Woo, Song-Yi, Park Heejin trở về từ Cổng Đỏ.', rewards: { exp: 300 }, unlockCondition: 'MQ98' },
    'MQ100': { arc: 4, name: 'Song-Yi quy phục', desc: 'Song-Yi đã hiểu sự tàn khốc, đồng ý quay trường.', rewards: { exp: 300 }, unlockCondition: 'MQ99' },
    
    // ARC 4 - SQ
    'SQ53': { arc: 4, name: 'Trò chuyện với Jin-Ah', desc: 'Jin-Ah kể về chuyện học hành và bạn bè.', rewards: { exp: 100 }, unlockCondition: 'MQ70' },
    'SQ54': { arc: 4, name: 'Tìm hiểu Han Song-Yi', desc: 'Jin-Woo nhớ Song-Yi từng tham gia hầm ngục.', rewards: { exp: 150 }, unlockCondition: 'MQ72' },
    'SQ55': { arc: 4, name: 'Chuẩn bị cho chuyến đi', desc: 'Jin-Woo chuẩn bị trang bị và dặn dò Song-Yi.', rewards: { exp: 100 }, unlockCondition: 'MQ75' },
    'SQ56': { arc: 4, name: 'Quan sát đội Bạch Hổ', desc: 'Jin-Woo đánh giá đội hình mạnh và dự sứ dò.', rewards: { exp: 100 }, unlockCondition: 'MQ77' },
    'SQ57': { arc: 4, name: 'Cảnh báo Cổng Đỏ', desc: 'Jin-Woo nhớ lại: không thoát được nếu không hạ boss.', rewards: { exp: 200 }, unlockCondition: 'MQ76' },
    'SQ58': { arc: 4, name: 'An ủi Song-Yi', desc: 'Song-Yi hoảng sợ, Jin-Woo trấn an cô bé.', rewards: { exp: 150 }, unlockCondition: 'MQ79' },
    'SQ59': { arc: 4, name: 'Trò chuyện Park Heejin', desc: 'Park Heejin giải thích lý do không tin Kim Chul.', rewards: { exp: 200 }, unlockCondition: 'MQ81' },
    'SQ60': { arc: 4, name: 'Kiểm tra Tank', desc: 'Jin-Woo thử nghiệm khả năng Tank trong chiến đấu.', rewards: { exp: 300 }, unlockCondition: 'MQ85' },
    'SQ61': { arc: 4, name: 'Giữ bình tĩnh', desc: 'Jin-Woo trấn an Park Heejin và Song-Yi.', rewards: { exp: 200 }, unlockCondition: 'MQ89' },
    'SQ62': { arc: 4, name: 'Kiểm tra vũ khí từ Baruka', desc: 'Jin-Woo kiểm tra Baruka\'s Dagger.', rewards: { exp: 200 }, unlockCondition: 'MQ97' },
    'SQ63': { arc: 4, name: 'Tạm biệt Park Heejin', desc: 'Park Heejin cảm ơn và hứa giữ bí mật.', rewards: { exp: 200 }, unlockCondition: 'MQ99' },
    'SQ64': { arc: 4, name: 'Song-Yi quay lại học', desc: 'Song-Yi đã hiểu sự tàn khốc, đồng ý quay trường.', rewards: { exp: 300 }, unlockCondition: 'MQ100' },
    
    // ARC 5 - MQ Milestones
    'MQ107': { arc: 5, name: 'Chờ đợi kết quả', desc: 'Jin-Woo chờ tái đánh giá để chính thức trở thành thợ săn S-Rank.', rewards: { exp: 200 }, unlockCondition: 'MQ97' },
    'MQ108': { arc: 5, name: 'Nhu cầu phát triển', desc: 'Jin-Woo cảm thấy cần tham gia hầm ngục mạnh hơn.', rewards: { exp: 300 }, unlockCondition: 'MQ107' },
    'MQ109': { arc: 5, name: 'Tìm kiếm cơ hội', desc: 'Jin-Woo tìm nơi tuyển người tham gia hầm A-Rank.', rewards: { exp: 250 }, unlockCondition: 'MQ108' },
    'MQ110': { arc: 5, name: 'Lựa chọn đội khai thác', desc: 'Jin-Woo chọn đội khai thác để tránh phát hiện.', rewards: { exp: 300 }, unlockCondition: 'MQ109' },
    'MQ111': { arc: 5, name: 'Hầm A-Rank đầu tiên', desc: 'Jin-Woo tham gia hầm A-Rank đầu tiên.', rewards: { exp: 400, gold: 200 }, unlockCondition: 'MQ110' },
    'MQ112': { arc: 5, name: 'Hầm A-Rank thứ hai', desc: 'Hầm thứ hai cũng không có gì bất thường.', rewards: { exp: 400, gold: 200 }, unlockCondition: 'MQ111' },
    'MQ113': { arc: 5, name: 'Lời mời từ Son Kihoon', desc: 'Son Kihoon (A-Rank) mời Jin-Woo tham gia hầm A-Rank.', rewards: { exp: 350 }, unlockCondition: 'MQ112' },
    'MQ114': { arc: 5, name: 'Vào hầm A-Rank', desc: 'Cả đội tiến vào hầm A-Rank.', rewards: { exp: 300 }, unlockCondition: 'MQ113' },
    'MQ115': { arc: 5, name: 'Sói nanh bạc xuất hiện', desc: 'Cả đội gặp sói nanh bạc - quái C-Rank.', rewards: { exp: 400 }, unlockCondition: 'MQ114', requiresBattle: true, enemy: { name: 'Silver Fang', str: 40, per: 22, atk: 25, hp: 200, def: 12 } },
    'MQ116': { arc: 5, name: 'Dễ dàng đánh bại sói', desc: 'Cả đội dễ dàng đánh bại bầy sói.', rewards: { exp: 300 }, unlockCondition: 'MQ115' },
    'MQ117': { arc: 5, name: '10 High Orc tấn công', desc: 'Đột nhiên 10 High Orc xuất hiện.', rewards: { exp: 500 }, unlockCondition: 'MQ116', requiresBattle: true, enemy: { name: 'High Orc', str: 65, per: 30, atk: 40, hp: 500, def: 20 } },
    'MQ118': { arc: 5, name: 'Trận chiến khó khăn', desc: 'Cả đội chật vật đánh bại 10 High Orc.', rewards: { exp: 600 }, unlockCondition: 'MQ117' },
    'MQ119': { arc: 5, name: 'Đội 50 High Orc', desc: 'Khi quay về, 50 High Orc xuất hiện bao vây.', rewards: { exp: 500 }, unlockCondition: 'MQ118' },
    'MQ120': { arc: 5, name: 'Bị bắt giải về phòng boss', desc: 'Cả đội bị bắt giải về phòng boss.', rewards: { exp: 300 }, unlockCondition: 'MQ119' },
    'MQ121': { arc: 5, name: 'Phòng Kargalgan', desc: 'Arrive tại phòng: Kargalgan - Đại pháp sư High Orc đang chờ.', rewards: { exp: 400 }, unlockCondition: 'MQ120' },
    'MQ122': { arc: 5, name: 'Sức mạnh Kargalgan', desc: 'Kargalgan thể hiện sức mạnh áp đảo.', rewards: { exp: 500 }, unlockCondition: 'MQ121' },
    'MQ123': { arc: 5, name: 'Lính bóng mưa dâu', desc: 'Trước tình thế, Jin-Woo buộc phải hiện lính bóng.', rewards: { exp: 600 }, unlockCondition: 'MQ122' },
    'MQ124': { arc: 5, name: 'Triệu hồi quân đoàn', desc: 'Jin-Woo triệu hồi Igris, Tank, Iron đối đầu.', rewards: { exp: 400 }, unlockCondition: 'MQ123' },
    'MQ125': { arc: 5, name: 'Chiến đấu Kargalgan', desc: 'Jin-Woo cùng quân đoàn đối đầu Kargalgan.', rewards: { exp: 500 }, unlockCondition: 'MQ124', requiresBattle: true, enemy: { name: 'Kargalgan', str: 100, per: 50, atk: 60, hp: 1200, def: 40 } },
    'MQ126': { arc: 5, name: 'Pháp thuật Kargalgan', desc: 'Kargalgan sử dụng pháp thuật mạnh mẽ.', rewards: { exp: 600 }, unlockCondition: 'MQ125' },
    'MQ127': { arc: 5, name: 'Chiến thuật phối hợp', desc: 'Jin-Woo điều phối phối hợp tấn công lính bóng.', rewards: { exp: 500 }, unlockCondition: 'MQ126' },
    'MQ128': { arc: 5, name: 'Áp đảo Kargalgan', desc: 'Jin-Woo bắt đầu áp đảo Kargalgan.', rewards: { exp: 600 }, unlockCondition: 'MQ127' },
    'MQ129': { arc: 5, name: 'Đánh bại Kargalgan', desc: 'Jin-Woo đánh bại Kargalgan.', rewards: { exp: 2000 }, unlockCondition: 'MQ128', arcChange: 6, levelCapChange: 100, requiresBattle: true, enemy: { name: 'Kargalgan', str: 100, per: 50, atk: 60, hp: 1200, def: 40 } },
    'MQ130': { arc: 5, name: 'Trích xuất Tusk', desc: 'Jin-Woo triệu hồi Tusk từ xác Kargalgan.', rewards: { exp: 500 }, unlockCondition: 'MQ129' },
    'MQ131': { arc: 5, name: 'Giải thoát đội', desc: 'Jin-Woo giải thoát các thợ săn.', rewards: { exp: 400 }, unlockCondition: 'MQ130' },
    'MQ132': { arc: 5, name: 'Giải thích với Son Kihoon', desc: 'Jin-Woo giải thích với Son Kihoon.', rewards: { exp: 300 }, unlockCondition: 'MQ131' },
    'MQ133': { arc: 5, name: 'Rời hầm an toàn', desc: 'Cả đội rời hầm an toàn.', rewards: { exp: 300 }, unlockCondition: 'MQ132' },
    'MQ134': { arc: 5, name: 'Báo cáo Hunter Guild', desc: 'Son Kihoon báo cáo, giấu tên Jin-Woo.', rewards: { exp: 400 }, unlockCondition: 'MQ133' },
    'MQ135': { arc: 5, name: 'Trở về nhà nghỉ ngơi', desc: 'Jin-Woo trở về nhà nghỉ ngơi.', rewards: { exp: 200 }, unlockCondition: 'MQ134' },
    'MQ136': { arc: 5, name: 'Nhìn lại quân đoàn', desc: 'Jin-Woo kiểm tra quân: Igris, Tank, Iron, Tusk.', rewards: { exp: 300 }, unlockCondition: 'MQ135' },
    'MQ137': { arc: 5, name: 'Thông báo tái đánh giá', desc: 'Jin-Woo nhận thông báo tái đánh giá sắp tới.', rewards: { exp: 250 }, unlockCondition: 'MQ136' },
    
    // ARC 5 - SQ
    'SQ65': { arc: 5, name: 'Tìm hiểu Hunter Guild', desc: 'Jin-Woo tìm hiểu về Hunter Guild.', rewards: { exp: 100 }, unlockCondition: 'MQ107' },
    'SQ66': { arc: 5, name: 'Quan sát quy trình khai thác', desc: 'Jin-Woo quan sát cách thức khai thác.', rewards: { exp: 100 }, unlockCondition: 'MQ111' },
    'SQ67': { arc: 5, name: 'Cảm nhận sự khác', desc: 'Jin-Woo cảm sự khác giữa C-Rank và A-Rank.', rewards: { exp: 150 }, unlockCondition: 'MQ112' },
    'SQ68': { arc: 5, name: 'Gặp Son Kihoon', desc: 'Jin-Woo gặp Son Kihoon - thợ săn A-Rank.', rewards: { exp: 150 }, unlockCondition: 'MQ113' },
    'SQ69': { arc: 5, name: 'Nghi ngờ', desc: 'Các thợ săn nghi ngờ vì sao quái C lại trong hầm A.', rewards: { exp: 150 }, unlockCondition: 'MQ116' },
    'SQ70': { arc: 5, name: 'Kiệt sức sau chiến', desc: 'Sau trận chiến, nhiều người kiệt sức.', rewards: { exp: 100 }, unlockCondition: 'MQ118' },
    'SQ71': { arc: 5, name: 'Kiểm tra Tusk', desc: 'Jin-Woo thử khả năng pháp thuật của Tusk.', rewards: { exp: 300 }, unlockCondition: 'MQ130' },
    'SQ72': { arc: 5, name: 'Lòng biết ơn', desc: 'Son Kihoon cảm ơn Jin-Woo cứu mạng.', rewards: { exp: 200 }, unlockCondition: 'MQ131' },
    'SQ73': { arc: 5, name: 'Sắp xếp đội hình lính', desc: 'Jin-Woo lên kế hoạch sử dụng lính bóng.', rewards: { exp: 200 }, unlockCondition: 'MQ136' },
    
    // ARC 6 - MQ Milestones
    'MQ138': { arc: 6, name: 'Sự chú ý của thế giới', desc: 'Sức mạnh Jin-Woo bắt đầu được chú ý quốc tế.', rewards: { exp: 200 }, unlockCondition: 'MQ137' },
    'MQ139': { arc: 6, name: 'Thông tin về đảo Jeju', desc: 'Jin-Woo nhận thông tin về đợt đột kích vào đảo Jeju.', rewards: { exp: 200 }, unlockCondition: 'MQ138' },
    'MQ140': { arc: 6, name: 'Ba lần thất bại', desc: 'Jin-Woo tìm hiểu 3 lần thất bại trước.', rewards: { exp: 300 }, unlockCondition: 'MQ139' },
    'MQ141': { arc: 6, name: 'Mối đe dọa mới', desc: 'Lũ kiến đã tiến hóa có thể bay sang đất liền.', rewards: { exp: 250 }, unlockCondition: 'MQ140' },
    'MQ142': { arc: 6, name: 'Liên minh Hàn-Nhật', desc: 'Hàn Quốc nhờ Nhật Bản, thành lập đội đột kích.', rewards: { exp: 300 }, unlockCondition: 'MQ141' },
    'MQ143': { arc: 6, name: 'Jin-Woo không tham gia chính thức', desc: 'Jin-Woo quyết định không tham gia chính thức.', rewards: { exp: 200 }, unlockCondition: 'MQ142' },
    'MQ144': { arc: 6, name: 'Đội lên đường', desc: 'Đội đột kích Hàn-Nhật tiến vào Jeju.', rewards: { exp: 300 }, unlockCondition: 'MQ143' },
    'MQ145': { arc: 6, name: 'Giao tranh kiến', desc: 'Đội giao tranh với hàng loạt kiến.', rewards: { exp: 400 }, unlockCondition: 'MQ144' },
    'MQ146': { arc: 6, name: 'Tiến tổ kiến', desc: 'Đội thành công tiến sâu tới tổ kiến.', rewards: { exp: 350 }, unlockCondition: 'MQ145' },
    'MQ147': { arc: 6, name: 'Kiến chúa bị tiêu diệt', desc: 'Đội tiêu diệt Kiến chúa.', rewards: { exp: 500 }, unlockCondition: 'MQ146' },
    'MQ148': { arc: 6, name: 'Chiến thắng tạm thời', desc: 'Tưởng thành công, nhưng...', rewards: { exp: 300 }, unlockCondition: 'MQ147' },
    'MQ149': { arc: 6, name: 'Vua kiến xuất hiện', desc: 'Vua kiến (S-Rank Boss) xuất hiện.', rewards: { exp: 500 }, unlockCondition: 'MQ148', requiresBattle: true, enemy: { name: 'Ant King', str: 120, per: 60, atk: 70, hp: 1500, def: 45 } },
    'MQ150': { arc: 6, name: 'Kiến Nhật thảm sát', desc: 'Vua kiến tàn sát S-Rank Nhật Bản.', rewards: { exp: 600 }, unlockCondition: 'MQ149' },
    'MQ151': { arc: 6, name: 'S-Rank Hàn nguy kịch', desc: 'Vua kiến đánh bại S-Rank Hàn Quốc.', rewards: { exp: 500 }, unlockCondition: 'MQ150' },
    'MQ152': { arc: 6, name: 'Dịch chuyển tới Jeju', desc: 'Jin-Woo dịch chuyển tới Jeju.', rewards: { exp: 400 }, unlockCondition: 'MQ151' },
    'MQ153': { arc: 6, name: 'Xuất hiện trên chiến trường', desc: 'Jin-Woo xuất hiện giữa chiến trường.', rewards: { exp: 500 }, unlockCondition: 'MQ152' },
    'MQ154': { arc: 6, name: 'Tiêu diệt 40 kiến', desc: 'Jin-Woo tiêu diệt 40 kiến để tiến tới Vua.', rewards: { exp: 800 }, unlockCondition: 'MQ153', requiresBattle: true, enemy: { name: 'Warrior Ant', str: 85, per: 35, atk: 55, hp: 900, def: 30 } },
    'MQ155': { arc: 6, name: 'Đối mặt Vua kiến', desc: 'Jin-Woo chính thức đối đầu với Vua kiến.', rewards: { exp: 600 }, unlockCondition: 'MQ154', requiresBattle: true, enemy: { name: 'Ant King', str: 120, per: 60, atk: 70, hp: 1500, def: 45 } },
    'MQ156': { arc: 6, name: 'Trận chiến bắt đầu', desc: 'Jin-Woo chiến đấu với Vua kiến.', rewards: { exp: 500 }, unlockCondition: 'MQ155' },
    'MQ157': { arc: 6, name: 'Sức mạnh Vua kiến', desc: 'Vua kiến thể hiện sức mạnh áp đảo.', rewards: { exp: 600 }, unlockCondition: 'MQ156' },
    'MQ158': { arc: 6, name: 'Triệu hồi toàn quân', desc: 'Jin-Woo triệu hồi Igris, Tank, Iron, Tusk.', rewards: { exp: 400 }, unlockCondition: 'MQ157' },
    'MQ159': { arc: 6, name: 'Phối hợp chiến đấu', desc: 'Quân đoàn phối hợp tấn công Vua kiến.', rewards: { exp: 500 }, unlockCondition: 'MQ158' },
    'MQ160': { arc: 6, name: 'Áp đảo Vua kiến', desc: 'Jin-Woo áp đảo Vua kiến.', rewards: { exp: 600 }, unlockCondition: 'MQ159' },
    'MQ161': { arc: 6, name: 'Đòn kết liễu', desc: 'Jin-Woo tung đòn kết liễu, đánh bại Vua kiến.', rewards: { exp: 2000, item: 'Ant King\'s Essence' }, unlockCondition: 'MQ160', requiresBattle: true, enemy: { name: 'Ant King', str: 120, per: 60, atk: 70, hp: 1500, def: 45 } },
    'MQ162': { arc: 6, name: 'Trích xuất Beru', desc: 'Jin-Woo triệu hồi Beru từ xác Vua kiến.', rewards: { exp: 300 }, unlockCondition: 'MQ161' },
    'MQ163': { arc: 6, name: 'Dọn sạch đảo', desc: 'Jin-Woo dọn dẹp kiến còn lại.', rewards: { exp: 500 }, unlockCondition: 'MQ162' },
    'MQ164': { arc: 6, name: 'Các S-Rank tỉnh lại', desc: 'Các S-Rank tỉnh lại, thấy mình được cứu.', rewards: { exp: 300 }, unlockCondition: 'MQ163' },
    'MQ165': { arc: 6, name: 'Kiến còn sót lại', desc: 'Jin-Woo tiếp tục dọn dẹp 20 con kiến còn lại trên đảo.', rewards: { exp: 600 }, unlockCondition: 'MQ164', requiresBattle: true, enemy: { name: 'Soldier Ant', str: 75, per: 30, atk: 45, hp: 700, def: 25 } },
    'MQ166': { arc: 6, name: 'Rời khỏi Jeju', desc: 'Jin-Woo cùng S-Rank rời đảo.', rewards: { exp: 400 }, unlockCondition: 'MQ165' },
    'MQ167': { arc: 6, name: 'Báo cáo thành công', desc: 'Chiến dịch Jeju thành công nhờ Jin-Woo.', rewards: { exp: 500 }, unlockCondition: 'MQ166' },
    'MQ168': { arc: 6, name: 'Chú ý quốc tế', desc: 'Sức mạnh Jin-Woo được chú ý thế giới.', rewards: { exp: 300 }, unlockCondition: 'MQ167' },
    'MQ169': { arc: 6, name: 'Anh hùng được công nhận', desc: 'Jin-Woo được công nhận là anh hùng. Kết thúc arc 6!', rewards: { exp: 2000 }, unlockCondition: 'MQ168' },
    
    // ARC 6 - SQ
    'SQ74': { arc: 6, name: 'Danh sách S-Rank', desc: 'Jin-Woo xem danh sách S-Rank tham gia.', rewards: { exp: 100 }, unlockCondition: 'MQ142' },
    'SQ75': { arc: 6, name: 'Cảm sự nguy hiểm', desc: 'Jin-Woo cảm sự nguy hiểm qua Hệ thống.', rewards: { exp: 200 }, unlockCondition: 'MQ151' },
    'SQ76': { arc: 6, name: 'Bảo vệ S-Rank Hàn', desc: 'Jin-Woo bảo vệ S-Rank Hàn sống sót.', rewards: { exp: 300 }, unlockCondition: 'MQ154' },
    'SQ77': { arc: 6, name: 'Cứu người sống sót', desc: 'Jin-Woo tìm và cứu S-Rank sống sót.', rewards: { exp: 300 }, unlockCondition: 'MQ163' },
    'SQ78': { arc: 6, name: 'Cha Hae-In cảm ơn', desc: 'Cha Hae-In cảm ơn Jin-Woo cứu mạng.', rewards: { exp: 300 }, unlockCondition: 'MQ165' },
    'SQ79': { arc: 6, name: 'Kết thúc thị nhân', desc: 'Jin-Woo hoàn thành tất cả nhiệm vụ phụ trong arc 6.', rewards: { exp: 500 }, unlockCondition: 'SQ78' }
};

function getSkillIcon(skill) {
    const map = {
        will_to_recover: '❤️',
        longevity: '🛡️',
        detoxification: '🧪',
        tenacity: '🦾',
        advanced_dagger_techniques: '🗡️',
        stealth: '🕵️‍♂️',
        bloodlust: '🔥',
        quicksilver: '⚡',
        mutilation: '🩸',
        dagger_rush: '💨',
        rulers_authority: '👑',
        dragons_fear: '🐉',
        shadow_extraction: '👥',
        shadow_preservation: '✨',
        shadow_exchange: '🔄',
        monarchs_domain: '🏰'
    };
    return map[skill.id] || '✨';
}

function hasSkill(skillId) {
    const { passive, active, job } = gameState.player.skillsUnlocked;
    return passive.includes(skillId) || active.includes(skillId) || job.includes(skillId);
}

function unlockSkill(skillId) {
    if (hasSkill(skillId)) return false;

    const type = ['passive', 'active', 'job'].find(t => skillDefinitions[t].some(s => s.id === skillId));
    if (!type) return false;
    gameState.player.skillsUnlocked[type].push(skillId);
    console.log(`Skill unlocked: ${skillId}`);
    return true;
}

function refreshSkillUnlocks() {
    const level = gameState.player.level;

    // Passive skills unlock by level
    skillDefinitions.passive.forEach(skill => {
        if (level >= skill.unlockLevel && !hasSkill(skill.id)) {
            unlockSkill(skill.id);
        }
    });

    // Job skills unlock on promotion (and optionally level)
    if (gameState.player.promoted) {
        skillDefinitions.job.forEach(skill => {
            const meetsLevel = !skill.unlockLevel || level >= skill.unlockLevel;
            if (meetsLevel && !hasSkill(skill.id)) {
                unlockSkill(skill.id);
            }
        });
    }
}

function applyPassiveDamageReduction(damage) {
    if (hasSkill('tenacity')) {
        const p = gameState.player;
        if (p.hp / p.maxHp <= 0.3) {
            return Math.ceil(damage * 0.5);
        }
    }
    return damage;
}

function applyPassiveAfterDamage() {
    const p = gameState.player;
    if (hasSkill('will_to_recover') && p.hp / p.maxHp <= 0.35) {
        const heal = Math.ceil(p.maxHp * 0.05);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        addBattleLog(`❤️ Will to Recover hồi ${heal} HP`);
    }
    // Additional passives like longevity/detox can be added here.
}

function getUnlockedBattleSkills() {
    // Active skills + job skills are usable in battle
    const active = gameState.player.skillsUnlocked.active || [];
    const job = gameState.player.skillsUnlocked.job || [];
    return [...active, ...job];
}

// Ensure player starts with appropriate skills unlocked
refreshSkillUnlocks();

// Initialize the game UI
document.addEventListener('DOMContentLoaded', () => {
    initializeUI();
    setupEventListeners();
    updateDisplay();
});

// Initialize UI with player data
function initializeUI() {
    // recalc derived numbers
    recalcPlayerAttributes();
    // Update player rank based on initial level
    updatePlayerRankByLevel();
    // ensure current hp/mp start at max
    const p = gameState.player;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.fatigue = 0;
    // set default avatar picture if not assigned
    const avatar = document.getElementById('avatar-img');
    if (avatar && !avatar.src) {
        avatar.src = 'https://via.placeholder.com/120x160?text=Jinwoo';
    }
    // Update header resources
    document.getElementById('gold-display').textContent = gameState.resources.gold;
    document.getElementById('exp-display').textContent = gameState.resources.exp;
    document.getElementById('items-display').textContent = gameState.resources.items;

    // keep canvas player in sync with main state for map mode
    if (typeof player !== 'undefined') {
        player.level = gameState.player.level;
        player.exp = gameState.resources.exp;
        player.gold = gameState.resources.gold;
        player.hp = gameState.player.hp;
        player.maxHp = gameState.player.maxHp;
        player.mp = gameState.player.mp;
        player.maxMp = gameState.player.maxMp;
        player.inventory = gameState.player.inventory;
    }
    // inventory starts empty; nothing to auto-equip yet
    
    // Initialize keystone status
    updateKeystoneStatus();
    
    // Initialize main quest system
    initializeMainQuest();
}

// Setup all event listeners
function setupEventListeners() {
    // Profile icon click
    const profileIcon = document.getElementById('profile-icon');
    if (profileIcon) {
        profileIcon.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Profile icon clicked');
            openProfileModal();
        });
    } else {
        console.warn('profile-icon not found');
    }

    // Close profile modal (header X)
    const closeBtn = document.getElementById('close-profile');
    if (closeBtn) closeBtn.addEventListener('click', closeProfileModal);
    // Close panel button - with proper event handling
    const closePanelBtn = document.getElementById('close-profile-panel');
    if (closePanelBtn) {
        closePanelBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeProfileModal();
        });
    }

    // Modal overlay click
    const modalOverlay = document.getElementById('modal-overlay');
    modalOverlay.addEventListener('click', (e) => {
        // Close whichever modal is open
        const profileModal = document.getElementById('profile-modal');
        const commandersModal = document.getElementById('commanders-modal');
        const bagModal = document.getElementById('bag-modal');
        const shopModal = document.getElementById('shop-modal');
        const dungeonModal = document.getElementById('dungeon-modal');
        const powerRatingModal = document.getElementById('power-rating-modal');
        const keystoneModal = document.getElementById('keystone-modal');
        const victoryModal = document.getElementById('victory-modal');
        const rewardModal = document.getElementById('reward-modal');
        const rewardSelectionModal = document.getElementById('reward-selection-modal');
        const dailyQuestModal = document.getElementById('daily-quest-modal');
        const battleModal = document.getElementById('battle-modal');
        
        if (profileModal && !profileModal.classList.contains('hidden')) {
            closeProfileModal();
        } else if (commandersModal && !commandersModal.classList.contains('hidden')) {
            closeCommandersModal();
        } else if (bagModal && !bagModal.classList.contains('hidden')) {
            closeBagModal();
        } else if (shopModal && !shopModal.classList.contains('hidden')) {
            closeShopModal();
        } else if (dungeonModal && !dungeonModal.classList.contains('hidden')) {
            closeDungeonModal();
        } else if (powerRatingModal && !powerRatingModal.classList.contains('hidden')) {
            closePowerRatingModal();
        } else if (keystoneModal && !keystoneModal.classList.contains('hidden')) {
            closeKeystoneModal();
        } else if (victoryModal && !victoryModal.classList.contains('hidden')) {
            closeVictoryModal();
        } else if (rewardModal && !rewardModal.classList.contains('hidden')) {
            declineBattleRewards();
        } else if (rewardSelectionModal && !rewardSelectionModal.classList.contains('hidden')) {
            closeRewardSelectionModal();
        } else if (dailyQuestModal && !dailyQuestModal.classList.contains('hidden')) {
            closeDailyQuestModal();
        } else if (document.getElementById('skill-selection-modal') && !document.getElementById('skill-selection-modal').classList.contains('hidden')) {
            closeSkillSelection();
        } else if (battleModal && !battleModal.classList.contains('hidden')) {
            closeBattleModal();
        }
    });

    // Modal panel click (prevent closing when clicking inside)
    const profilePanel = document.querySelector('.profile-panel');
    if (profilePanel) profilePanel.addEventListener('click', (e) => e.stopPropagation());

    // Footer buttons
    document.getElementById('bag-btn').addEventListener('click', openBagModal);

    document.getElementById('skills-btn').addEventListener('click', () => {
        openSkillTreeModal();
    });

    document.getElementById('shop-btn').addEventListener('click', openShopModal);

    document.getElementById('story-btn').addEventListener('click', () => {
        openMainQuestModal();
    });

    // Commanders button
    document.getElementById('commanders-btn').addEventListener('click', () => {
        console.log('Tướng Lĩnh Bóng Tối');
        openCommandersModal();
    });

    // Power Rating button
    document.getElementById('power-rating-btn').addEventListener('click', () => {
        console.log('Chỉ Số Sức Mạnh');
        openPowerRatingModal();
    });

    // Keystone Dungeons button
    document.getElementById('keystone-btn').addEventListener('click', () => {
        if (gameState.keystones.available.includes('promotion')) {
            openPromotionDungeonModal();
        } else if (gameState.keystones.available.length === 0) {
            alert('🔒 Bạn chưa có bất kỳ chìa khóa nào! Hãy tiếp tục chân truyện để nhận được chìa khóa.');
            return;
        } else {
            console.log('Hầm Ngục Chìa Khóa');
            openKeystoneModal();
        }
    });

    // Dungeon tiles
    document.querySelectorAll('.dungeon-tile').forEach((tile, index) => {
        tile.addEventListener('click', () => {
            const typeMatch = tile.className.match(/dungeon-(gold|exp|quest|power-rating|shadow|keystone)/);
            if (!typeMatch) return;
            
            const type = typeMatch[1];
            if (type === 'gold' || type === 'exp' || type === 'shadow') {
                console.log('Dungeon clicked:', type);
                openDungeonModal(type);
            } else if (type === 'quest') {
                console.log('Daily Quests');
                openDailyQuestModal();
            } else if (type === 'power-rating') {
                // Already handled by specific button listener above
                return;
            }
        });
    });

    // Ripple effect for buttons (timed, purple glow)
    document.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;

        const rect = button.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'ripple';

        const size = Math.max(rect.width, rect.height) * 1.2;
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

        button.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    });
}


// Open profile modal
function openProfileModal() {
    try {
        const modal = document.getElementById('profile-modal');
        const overlay = document.getElementById('modal-overlay');
        
        if (!modal) {
            console.error('profile-modal element not found');
            return;
        }
        if (!overlay) {
            console.error('modal-overlay element not found');
            return;
        }
        
        console.log('Opening profile modal...');
        
        // ensure derived values up to date
        recalcPlayerAttributes();
        // Update profile display
        updateProfileDisplay();
        
        modal.classList.remove('hidden');
        overlay.classList.remove('hidden');
        modal.classList.add('pulse-glow');
        console.log('Profile modal opened successfully');
    } catch (error) {
        console.error('Error in openProfileModal:', error);
    }
}

// Close profile modal
function closeProfileModal() {
    try {
        const modal = document.getElementById('profile-modal');
        const overlay = document.getElementById('modal-overlay');
        
        if (!modal || !overlay) {
            console.warn('Modal or overlay not found when closing');
            return;
        }
        
        modal.classList.add('hidden');
        overlay.classList.add('hidden');
        modal.classList.remove('pulse-glow');
    } catch (error) {
        console.error('Error in closeProfileModal:', error);
    }
}

// Open commanders modal
function openCommandersModal() {
    // Create a commanders modal if it doesn't exist
    let commandersModal = document.getElementById('commanders-modal');
    
    if (!commandersModal) {
        commandersModal = document.createElement('div');
        commandersModal.id = 'commanders-modal';
        commandersModal.className = 'modal';
        commandersModal.innerHTML = `
            <div class="commanders-panel">
                <div class="profile-header">
                    <span>Tướng Lĩnh Bóng Tối</span>
                    <button class="close-btn" id="close-commanders">×</button>
                </div>
                <div class="commanders-list" id="commanders-list">
                    <div class="no-commanders">Chưa thu thập tướng lĩnh nào</div>
                </div>
            </div>
        `;
        document.body.appendChild(commandersModal);
        
        // Add close button listener
        document.getElementById('close-commanders').addEventListener('click', closeCommandersModal);
    }
    
    // Update commanders list
    updateCommandersList();
    
    // Add panel click listener to prevent overlay close
    const commandersPanel = document.querySelector('.commanders-panel');
    if (commandersPanel) {
        commandersPanel.addEventListener('click', (e) => e.stopPropagation());
    }
    
    commandersModal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Update commanders list display
function updateCommandersList() {
    const commandersList = document.getElementById('commanders-list');
    
    if (!commandersList) return;
    
    if (gameState.commanders.length === 0) {
        commandersList.innerHTML = '<div class="no-commanders">Chưa thu thập tướng lĩnh nào</div>';
        return;
    }
    
    commandersList.innerHTML = gameState.commanders.map(cmd => `
        <div class="commander-card">
            <div class="commander-avatar">${cmd.icon || '⚔️'}</div>
            <div class="commander-info">
                <div class="commander-name">${cmd.name}</div>
                <div class="commander-level">Lv ${cmd.level}</div>
                <div class="commander-rank">Rank: ${cmd.rank}</div>
            </div>
        </div>
    `).join('');
}

// Close commanders modal
function closeCommandersModal() {
    const modal = document.getElementById('commanders-modal');
    const overlay = document.getElementById('modal-overlay');
    
    if (modal) modal.classList.add('hidden');
    overlay.classList.add('hidden');
}

// ---------- Shop Items ----------
const shopEquipment = [ 
    // Helmets (E-D-C ranks + S rank quest variant)
    { id: 'shop-h1', name: 'Leather Cap', type: 'equipment', subType: 'helmet', rank: 'E', icon: '⛑️', price: 50, stats: { vit: 2 } },
    { id: 'shop-h2', name: 'Iron Helmet', type: 'equipment', subType: 'helmet', rank: 'D', icon: '⛑️', price: 100, stats: { vit: 4, damageReduction: 0.03 } },
    { id: 'shop-h3', name: 'Steel Helm', type: 'equipment', subType: 'helmet', rank: 'C', icon: '⛑️', price: 300, stats: { vit: 7, damageReduction: 0.05 } },
    { id: 'shop-h4', name: 'Red Knight\'s Helmet', type: 'equipment', subType: 'helmet', rank: 'S', icon: '⛑️', price: 15000, stats: { str: 30, vit: 15, damageReduction: 0.15 } },
    
    // === WEAPONS BY TYPE ===
    // Swords (Kiếm đơn) - Single blade, balanced
    { id: 'shop-w-sword-e', name: 'Wooden Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'E', icon: '⚔️', price: 80, stats: { ATK: 1 } },
    { id: 'shop-w-sword-d', name: 'Iron Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'D', icon: '⚔️', price: 600, stats: { ATK: 4 } },
    { id: 'shop-w-sword-c', name: 'Steel Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'C', icon: '⚔️', price: 800, stats: { ATK: 12, str: 2 } },
    { id: 'shop-w-sword-b', name: 'Mithril Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'B', icon: '⚔️', price: 1200, stats: { ATK: 30, str: 5 } },
    { id: 'shop-w-sword-a', name: 'Legendary Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'A', icon: '⚔️', price: 5500, stats: { ATK: 50, str: 8 } },
    
    // Rapiers (Rapier) - Fast, precision strikes
    { id: 'shop-w-rapier-c', name: 'Elegant Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'C', icon: '🗡️', price: 300, stats: { ATK: 10, per: 4 } },
    { id: 'shop-w-rapier-b', name: 'Duelist\'s Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'B', icon: '🗡️', price: 1400, stats: { ATK: 28, per: 8 } },
    { id: 'shop-w-rapier-a', name: 'Grand Master Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'A', icon: '🗡️', price: 6000, stats: { ATK: 45, per: 12 } },
    
    // Greatswords (Đại Kiếm) - Slow, heavy damage
    { id: 'shop-w-gs-d', name: 'Heavy Saber', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'D', icon: '⚔️', price: 200, stats: { ATK: 7, str: 3 } },
    { id: 'shop-w-gs-c', name: 'Claymore', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'C', icon: '⚔️', price: 500, stats: { ATK: 22, str: 6 } },
    { id: 'shop-w-gs-b', name: 'Executioner\'s Axe', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'B', icon: '⚔️', price: 1600, stats: { ATK: 50, str: 10 } },
    { id: 'shop-w-gs-a', name: 'Titan\'s Cleaver', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'A', icon: '⚔️', price: 7000, stats: { ATK: 70, str: 15 } },
    
    // Daggers (Dao găm) - Fast attacks, piercing
    { id: 'shop-w-dagger-e', name: 'Rusty Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'E', icon: '🔪', price: 60, stats: { ATK: 2, per: 1 }, onHitEffects: [{ type: 'bleed', damagePerTurn: 2, duration: 1, chance: 0.3 }] },
    { id: 'shop-w-dagger-d', name: 'Bone Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'D', icon: '🔪', price: 500, stats: { ATK: 5, per: 2 }, onHitEffects: [{ type: 'bleed', damagePerTurn: 3, duration: 2, chance: 0.35 }] },
    { id: 'shop-w-dagger-c', name: 'Poison Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'C', icon: '🔪', price: 800, stats: { ATK: 14, per: 4 }, onHitEffects: [{ type: 'poison', damagePerTurn: 4, duration: 3, chance: 0.4 }] },
    { id: 'shop-w-dagger-b', name: 'Assassin\'s Blade', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'B', icon: '🔪', price: 1300, stats: { ATK: 35, per: 7 }, onHitEffects: [{ type: 'poison', damagePerTurn: 6, duration: 3, chance: 0.45 }] },
    { id: 'shop-knight-killer', name: 'Knight Killer', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'B', icon: '🔪', price: 2500, stats: { ATK: 75 }, onHitEffects: [{ type: 'armor', multiplier: 1.25, chance: 1 }] },
    { id: 'shop-w-dagger-a', name: 'Deathstrike Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'A', icon: '🔪', price: 6500, stats: { ATK: 55, per: 11 }, onHitEffects: [{ type: 'poison', damagePerTurn: 10, duration: 3, chance: 0.5 }] },
    
    // Bows (Cung) - Ranged, precision-based
    { id: 'shop-w-bow-d', name: 'Wooden Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'D', icon: '🏹', price: 700, stats: { ATK: 6, per: 3, agi: 2 } },
    { id: 'shop-w-bow-c', name: 'Ranger\'s Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'C', icon: '🏹', price: 800, stats: { ATK: 16, per: 6, agi: 4 } },
    { id: 'shop-w-bow-b', name: 'Master Archer\'s Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'B', icon: '🏹', price: 1550, stats: { ATK: 38, per: 9, agi: 7 } },
    { id: 'shop-w-bow-a', name: 'Celestial Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'A', icon: '🏹', price: 6800, stats: { ATK: 58, per: 14, agi: 10 } },
    
    // Gauntlets / Fist Weapons (Găng tay vũ khí) - Martial arts, close combat
    { id: 'shop-w-gaunt-e', name: 'Leather Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'E', icon: '👊', price: 100, stats: { ATK: 1, agi: 1 } },
    { id: 'shop-w-gaunt-d', name: 'Iron Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'D', icon: '👊', price: 900, stats: { ATK: 5, str: 1, agi: 2 } },
    { id: 'shop-w-gaunt-c', name: 'Steel Gauntlets', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'C', icon: '👊', price: 3500, stats: { ATK: 13, str: 3, agi: 3 } },
    { id: 'shop-w-gaunt-b', name: 'Dragon Fists', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'B', icon: '👊', price: 1700, stats: { ATK: 32, str: 8, agi: 5 } },
    { id: 'shop-w-gaunt-a', name: 'Emperor\'s Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'A', icon: '👊', price: 7200, stats: { ATK: 52, str: 12, agi: 8 } },
    
    // Magic Staff (Quyền Trượng) - Magic-based, INT scaling
    { id: 'shop-w-staff-e', name: 'Apprentice Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'E', icon: '🔱', price: 120, stats: { ATK: 2, int: 2, mp: 10 } },
    { id: 'shop-w-staff-d', name: 'Mage Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'D', icon: '🔱', price: 250, stats: { ATK: 6, int: 5, mp: 25 } },
    { id: 'shop-w-staff-c', name: 'Arcane Rod', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'C', icon: '🔱', price: 400, stats: { ATK: 16, int: 8, mp: 40 } },
    { id: 'shop-w-staff-b', name: 'Sorcerer\'s Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'B', icon: '🔱', price: 1850, stats: { ATK: 40, int: 15, mp: 70 } },
    { id: 'shop-w-staff-a', name: 'Grand Magician\'s Rod', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'A', icon: '🔱', price: 7600, stats: { ATK: 62, int: 25, mp: 120 } },
    
    // Armor
    { id: 'shop-a1', name: 'Cloth Robe', type: 'equipment', subType: 'armor', rank: 'E', icon: '🛡️', price: 100, stats: { vit: 1 } },
    { id: 'shop-a2', name: 'Leather Armor', type: 'equipment', subType: 'armor', rank: 'D', icon: '🛡️', price: 800, stats: { vit: 4, damageReduction: 0.02 } },
    { id: 'shop-a3', name: 'High Knight\'s Chestplate', type: 'equipment', subType: 'armor', rank: 'B', icon: '🛡️', price: 1800, stats: { vit: 10, damageReduction: 0.07 } },
    
    // Gloves
    { id: 'shop-g1', name: 'Cloth Gloves', type: 'equipment', subType: 'gloves', rank: 'E', icon: '👊', price: 70, stats: { per: 1 } },
    { id: 'shop-g2', name: 'Leather Gloves', type: 'equipment', subType: 'gloves', rank: 'D', icon: '👊', price: 500, stats: { per: 3 } },
    { id: 'shop-g3', name: 'Archer\'s Gloves', type: 'equipment', subType: 'gloves', rank: 'C', icon: '👊', price: 3500, stats: { per: 5 } },
    { id: 'shop-g4', name: 'High Knight\'s Gauntlet', type: 'equipment', subType: 'gloves', rank: 'B', icon: '👊', price: 1200, stats: { per: 7, damageReduction: 0.03 } },
    
    // Boots
    { id: 'shop-b1', name: 'Novice Boots', type: 'equipment', subType: 'boots', rank: 'E', icon: '🥾', price: 90, stats: { agi: 1 } },
    { id: 'shop-b2', name: 'Leather Boots', type: 'equipment', subType: 'boots', rank: 'D', icon: '🥾', price: 650, stats: { agi: 4 } },
    { id: 'shop-b3', name: 'Assassin\'s Shoes', type: 'equipment', subType: 'boots', rank: 'B', icon: '🥾', price: 1600, stats: { agi: 10 } },
    
    // Necklaces
    { id: 'shop-n1', name: 'Wooden Pendant', type: 'equipment', subType: 'necklace', rank: 'E', icon: '📿', price: 110, stats: { mp: 5 } },
    { id: 'shop-n2', name: 'Silver Necklace', type: 'equipment', subType: 'necklace', rank: 'D', icon: '📿', price: 750, stats: { mp: 15 } },
    { id: 'shop-n3', name: 'Warden\'s Necklace', type: 'equipment', subType: 'necklace', rank: 'B', icon: '📿', price: 1400, stats: { agi: 10 } },
    
    // Rings
    { id: 'shop-r1', name: 'Brass Ring', type: 'equipment', subType: 'ring', rank: 'E', icon: '💍', price: 130, stats: { int: 1 } },
    { id: 'shop-r2', name: 'Silver Ring', type: 'equipment', subType: 'ring', rank: 'D', icon: '💍', price: 450, stats: { int: 3 } },
    { id: 'shop-r3', name: 'High Magician\'s Ring', type: 'equipment', subType: 'ring', rank: 'A', icon: '💍', price: 8000, stats: { int: 20 } },
    
    // Belts (Thắt lưng) - Direct VIT bonus
    { id: 'shop-belt-e', name: 'Cloth Belt', type: 'equipment', subType: 'belt', rank: 'E', icon: '🔗', price: 80, stats: { vit: 1 } },
    { id: 'shop-belt-d', name: 'Leather Belt', type: 'equipment', subType: 'belt', rank: 'D', icon: '🔗', price: 100, stats: { vit: 3 } },
    { id: 'shop-belt-c', name: 'Steel Belt', type: 'equipment', subType: 'belt', rank: 'C', icon: '🔗', price: 300, stats: { vit: 6 } },
    { id: 'shop-belt-b', name: 'Knight\'s Belt', type: 'equipment', subType: 'belt', rank: 'B', icon: '🔗', price: 1500, stats: { vit: 12 } },
    { id: 'shop-belt-a', name: 'Guardian\'s Belt', type: 'equipment', subType: 'belt', rank: 'A', icon: '🔗', price: 7200, stats: { vit: 20 } },
    { id: 'shop-belt-s', name: 'Divine Belt', type: 'equipment', subType: 'belt', rank: 'S', icon: '🔗', price: 20000, stats: { vit: 30 } }
];

// ---------- Shop UI ----------

function createShopModal() {
    const modal = document.createElement('div');
    modal.id = 'shop-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="shop-panel">
            <button class="status-close" id="close-shop-panel">×</button>
            <div class="status-title" style="text-align: center; letter-spacing: 8px;">SHOP</div>
            <div class="shop-tabs">
                <div class="shop-tab active" data-filter="all">🛡️ All</div>
                <div class="shop-tab" data-filter="helmet">⛑️ Helmets</div>
                <div class="shop-tab" data-filter="weapon">⚔️ Weapons</div>
                <div class="shop-tab" data-filter="armor">🛡️ Armor</div>
                <div class="shop-tab" data-filter="gloves">👊 Gloves</div>
                <div class="shop-tab" data-filter="boots">🥾 Boots</div>
                <div class="shop-tab" data-filter="necklace">📿 Necklaces</div>
                <div class="shop-tab" data-filter="belt">🔗 Belts</div>
                <div class="shop-tab" data-filter="ring">💍 Rings</div>
            </div>
            <div class="shop-items" id="shop-items"></div>
            <div class="shop-gold-display">💰 Gold: <span id="shop-gold-amount">0</span></div>
        </div>
    `;
    document.body.appendChild(modal);

    // close button listener
    document.getElementById('close-shop-panel').addEventListener('click', closeShopModal);
    // prevent overlay closing when clicking inside
    const shopPanel = modal.querySelector('.shop-panel');
    shopPanel.addEventListener('click', e => e.stopPropagation());

    // tab click handling
    modal.querySelectorAll('.shop-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            filterShopItems(tab.getAttribute('data-filter'));
        });
    });

    return modal;
}

function openShopModal() {
    let modal = document.getElementById('shop-modal');
    if (!modal) {
        modal = createShopModal();
    }
    updateShopDisplay('all');
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeShopModal() {
    const modal = document.getElementById('shop-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function filterShopItems(filter = 'all') {
    updateShopDisplay(filter);
}

function updateShopDisplay(filter = 'all') {
    const container = document.getElementById('shop-items');
    if (!container) return;

    // Update gold display
    const goldDisplay = document.getElementById('shop-gold-amount');
    if (goldDisplay) goldDisplay.textContent = gameState.resources.gold;

    let items = shopEquipment;
    if (filter !== 'all') {
        items = items.filter(i => i.subType === filter);
    }

    // Organize by rank
    const rankOrder = ['E', 'D', 'C', 'B', 'A', 'S'];
    items.sort((a, b) => rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank));

    container.innerHTML = items.map(item => {
        const statText = item.stats ? Object.entries(item.stats).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' • ') : '';
        const effectText = item.onHitEffect ? `• Effect: ${item.onHitEffect.type}` : '';
        const tooltip = statText ? `${statText} ${effectText}`.trim() : '';
        return `
        <div class="shop-item rank-${item.rank}" title="${tooltip}">
            <div class="shop-item-icon">${item.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${item.name}</div>
                <div class="shop-item-rank">RANK ${item.rank}</div>
                ${statText ? `<div class="shop-item-stats">${statText}${effectText ? ' • ' + effectText : ''}</div>` : ''}
            </div>
            <div class="shop-item-price">💰 ${item.price.toLocaleString()}</div>
            <button class="shop-buy-btn" data-id="${item.id}">BUY</button>
        </div>
    `;
    }).join('');

    // Add buy button listeners
    container.querySelectorAll('.shop-buy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const itemId = btn.getAttribute('data-id');
            purchaseItem(itemId);
        });
    });
}

function purchaseItem(itemId) {
    const item = shopEquipment.find(i => i.id === itemId);
    if (!item) return;

    if (gameState.resources.gold < item.price) {
        alert('💵 Gold không đủ! Cần ' + item.price + ' Gold nhưng bạn chỉ có ' + gameState.resources.gold);
        return;
    }

    // Deduct gold
    gameState.resources.gold -= item.price;
    updateDisplay();

    // Create inventory item (remove id prefix)
    const inventoryItem = {
        id: Date.now(),
        name: item.name,
        type: item.type,
        subType: item.subType,
        icon: item.icon,
        rank: item.rank,
        stats: item.stats || {},
        onHitEffect: item.onHitEffect
    };

    // Add to inventory
    addItem(inventoryItem);
    alert('✅ Đã mua ' + item.name + '!');

    // Refresh shop display
    const active = document.querySelector('.shop-tab.active');
    const filter = active ? active.getAttribute('data-filter') : 'all';
    updateShopDisplay(filter);
}

// ---------- Bag / Inventory UI ----------

// create bag modal HTML structure the first time it's needed
function createBagModal() {
    const modal = document.createElement('div');
    modal.id = 'bag-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="bag-panel">
            <button class="status-close" id="close-bag-panel">×</button>
            <div class="status-title">INVENTORY</div>
            <div class="bag-content">
                <div class="equipment-section">
                    <div class="equipment-grid">
                        <div class="equip-weapon-row">
                            <div id="equip-weapon" class="equipment-slot" title="Weapon"></div>
                        </div>
                        <div class="equip-main">
                            <div class="equip-col">
                                <div id="equip-helmet" class="equipment-slot" title="Helmet (Giáp đầu)"></div>
                                <div id="equip-armor" class="equipment-slot" title="Armor"></div>
                                <div id="equip-gloves" class="equipment-slot" title="Gloves"></div>
                                <div id="equip-boots" class="equipment-slot" title="Boots"></div>
                            </div>
                            <div class="equipment-center" id="bag-character-img">
                                <img src="" alt="Jinwoo" style="max-width:100%;max-height:100%;" />
                            </div>
                            <div class="equip-col">
                                <div id="equip-necklace" class="equipment-slot" title="Necklace"></div>
                                <div id="equip-belt" class="equipment-slot" title="Belt"></div>
                                <div id="equip-ring" class="equipment-slot" title="Ring"></div>
                                <div id="equip-earring" class="equipment-slot" title="Earring"></div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="inventory-section">
                    <div class="inventory-tabs">
                        <div class="tab active" data-cat="all">📦 All</div>
                        <div class="tab" data-cat="equipment">⚔️ Equipment</div>
                        <div class="tab" data-cat="potion">🧪 Potion</div>
                        <div class="tab" data-cat="other">🔶 Other</div>
                    </div>
                    <div class="inventory-grid" id="inventory-grid"></div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // close button listener
    document.getElementById('close-bag-panel').addEventListener('click', closeBagModal);
    // prevent overlay closing when clicking inside
    const bagPanel = modal.querySelector('.bag-panel');
    bagPanel.addEventListener('click', e => e.stopPropagation());

    // tab click handling
    modal.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            filterInventory(tab.getAttribute('data-cat'));
        });
    });

    // Allow clicking equipped items to unequip them
    ['helmet','weapon','armor','gloves','boots','necklace','belt','ring','earring'].forEach(slot => {
        const el = modal.querySelector(`#equip-${slot}`);
        if (el) {
            el.addEventListener('click', () => {
                unequipItem(slot);
            });
        }
    });

    return modal;
}

function openBagModal() {
    let modal = document.getElementById('bag-modal');
    if (!modal) {
        modal = createBagModal();
    }
    updateBagDisplay('all');
    updateEquipmentDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeBagModal() {
    const modal = document.getElementById('bag-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// update inventory slots based on filter category - display fixed grid with empty slots
function updateBagDisplay(filter = 'all') {
    const grid = document.getElementById('inventory-grid');
    if (!grid) return;
    
    let items = gameState.player.inventory || [];
    
    // Filter items based on category
    switch (filter) {
        case 'equipment':
            items = items.filter(i => i.type === 'equipment');
            break;
        case 'potion':
            items = items.filter(i => i.type === 'potion');
            break;
        case 'other':
            items = items.filter(i => i.type === 'other');
            break;
        case 'all':
            // all items are already in the array, keep them as is
            break;
    }
    
    // Create grid with 24 slots (fixed size: 6x4)
    const maxSlots = 24;
    let slotHTML = '';
    
    // Add item slots
    for (let i = 0; i < maxSlots; i++) {
        if (i < items.length) {
            // Slot with item
            const item = items[i];
            const statTooltip = item.stats ? Object.entries(item.stats).map(([k,v]) => `${k.toUpperCase()}: ${v}`).join(' | ') : '';
            const rankTooltip = item.rank ? `Rank: ${item.rank}` : '';

            // Build effect description (supports single or multi effects)
            const effects = [];
            if (item.onHitEffect) {
                effects.push(item.onHitEffect.type);
            }
            if (item.onHitEffects) {
                if (Array.isArray(item.onHitEffects)) {
                    item.onHitEffects.forEach(e => { if (e.type) effects.push(e.type); });
                } else if (item.onHitEffects.type) {
                    effects.push(item.onHitEffects.type);
                }
            }
            const effectTooltip = effects.length ? `Effect: ${[...new Set(effects)].join(', ')}` : '';

            const details = [rankTooltip, statTooltip, effectTooltip].filter(Boolean).join(' | ');
            const fullTitle = details ? `${item.name} (${details})` : item.name;
            slotHTML += `<div class="inventory-slot filled" data-item-id="${item.id}" title="${fullTitle}">${item.icon || '?'}</div>`;
        } else {
            // Empty slot
            slotHTML += `<div class="inventory-slot empty"></div>`;
        }
    }
    
    grid.innerHTML = slotHTML;

    // Attach click handlers to use items
    grid.querySelectorAll('.inventory-slot.filled').forEach(slot => {
        slot.addEventListener('click', () => {
            const itemId = slot.getAttribute('data-item-id');
            if (itemId) {
                useItemById(itemId);
            }
        });
    });
}

function filterInventory(cat) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const tab = document.querySelector(`.tab[data-cat="${cat}"]`);
    if (tab) tab.classList.add('active');
    updateBagDisplay(cat);
}

function updateEquipmentDisplay() {
    const eq = gameState.player.equipment || {};
    ['helmet','weapon','armor','gloves','boots','necklace','belt','ring','earring'].forEach(slot => {
        const el = document.getElementById(`equip-${slot}`);
        if (el) {
            if (eq[slot]) {
                const item = eq[slot];
                const statTooltip = item.stats ? Object.entries(item.stats).map(([k,v]) => `${k.toUpperCase()}: ${v}`).join(' | ') : '';

                // Build effect tooltip (supports both single and multiple hit effects)
                const effects = [];
                if (item.onHitEffect) effects.push(item.onHitEffect.type);
                if (item.onHitEffects) {
                    if (Array.isArray(item.onHitEffects)) {
                        item.onHitEffects.forEach(e => { if (e.type) effects.push(e.type); });
                    } else if (item.onHitEffects.type) {
                        effects.push(item.onHitEffects.type);
                    }
                }
                // Check for damage reduction
                if (item.stats && item.stats.damageReduction) {
                    effects.push(`DMG Reduction -${(item.stats.damageReduction * 100).toFixed(0)}%`);
                }
                const effectTooltip = effects.length ? ` | Effect: ${[...new Set(effects)].join(', ')}` : '';

                el.textContent = item.icon || '';
                el.title = statTooltip ? `${item.name} (${statTooltip}${effectTooltip})` : item.name;
            } else {
                el.textContent = '';
                const slotLabel = slot === 'helmet' ? 'Helmet (Giáp đầu)' : slot.charAt(0).toUpperCase() + slot.slice(1);
                el.title = slotLabel;
            }
        }
    });
    // optionally set character image
    const img = document.querySelector('#bag-character-img img');
    if (img) img.src = document.getElementById('avatar-img').src || '';
}

// ---------- Hầm ngục System ----------

// Keystone Dungeons configuration
const keystoneConfig = {
    promotion: {
        name: 'Promotion Dungeon',
        icon: '⚡',
        minLv: 40,
        goldReward: 5000,
        expReward: 8000,
        description: 'Hầm ngục chuyển chức - Bước tiến quan trọng'
    }
};

// Shadow Dungeon configuration (similar to other dungeons)
const shadowDungeonConfig = {
    difficulties: [
        { level: 1, minLv: 1, shadowFragments: 5, goldReward: 50, expReward: 30 },
        { level: 2, minLv: 10, shadowFragments: 10, goldReward: 100, expReward: 60 },
        { level: 3, minLv: 20, shadowFragments: 15, goldReward: 150, expReward: 100 },
        { level: 4, minLv: 30, shadowFragments: 25, goldReward: 250, expReward: 180 },
        { level: 5, minLv: 40, shadowFragments: 40, goldReward: 400, expReward: 300 },
        { level: 6, minLv: 50, shadowFragments: 60, goldReward: 600, expReward: 450 },
        { level: 7, minLv: 60, shadowFragments: 85, goldReward: 850, expReward: 650 },
        { level: 8, minLv: 70, shadowFragments: 110, goldReward: 1100, expReward: 900 },
        { level: 9, minLv: 80, shadowFragments: 150, goldReward: 1500, expReward: 1300 },
        { level: 10, minLv: 90, shadowFragments: 200, goldReward: 2000, expReward: 1800 }
    ]
};

// Monster templates for dungeons (matched by difficulty level and dungeon type)
const monsterTemplates = {
    gold: [
        { name: 'Goblin', level: 1, str: 12, per: 8, ATK: 2, hp: 50, defense: 2 },
        { name: 'Orc Scout', level: 2, str: 18, per: 10, ATK: 3, hp: 80, defense: 3 },
        { name: 'Troll', level: 3, str: 26, per: 12, ATK: 4, hp: 120, defense: 5 },
        { name: 'Dark Elf', level: 4, str: 32, per: 16, ATK: 5, hp: 150, defense: 6 },
        { name: 'Demon', level: 5, str: 42, per: 20, ATK: 6, hp: 200, defense: 8 },
        { name: 'Wyvern', level: 6, str: 55, per: 25, ATK: 7, hp: 270, defense: 10 },
        { name: 'Dragon Slime', level: 7, str: 70, per: 30, ATK: 8, hp: 350, defense: 12 },
        { name: 'Shadow Beast', level: 8, str: 88, per: 36, ATK: 9, hp: 440, defense: 14 },
        { name: 'Chaos Golem', level: 9, str: 110, per: 42, ATK: 10, hp: 550, defense: 18 },
        { name: 'Ancient Dragon', level: 10, str: 140, per: 50, ATK: 12, hp: 700, defense: 20 }
    ],
    exp: [
        { name: 'Weak Goblin', level: 1, str: 14, per: 10, ATK: 2, hp: 60, defense: 2 },
        { name: 'Orc Warrior', level: 2, str: 22, per: 12, ATK: 3, hp: 100, defense: 3 },
        { name: 'Forest Troll', level: 3, str: 32, per: 14, ATK: 4, hp: 150, defense: 5 },
        { name: 'Dark Knight', level: 4, str: 40, per: 20, ATK: 5, hp: 180, defense: 7 },
        { name: 'Demon Guard', level: 5, str: 52, per: 24, ATK: 6, hp: 240, defense: 9 },
        { name: 'Sky Wyvern', level: 6, str: 68, per: 30, ATK: 7, hp: 320, defense: 12 },
        { name: 'Cursed Dragon', level: 7, str: 88, per: 36, ATK: 8, hp: 410, defense: 14 },
        { name: 'Nightmare Beast', level: 8, str: 110, per: 44, ATK: 9, hp: 510, defense: 16 },
        { name: 'Abyssal Lord', level: 9, str: 135, per: 50, ATK: 10, hp: 630, defense: 20 },
        { name: 'Eternal Sovereign', level: 10, str: 170, per: 60, ATK: 12, hp: 800, defense: 24 }
    ],
    shadow: [
        { name: 'Shadow Imp', level: 1, str: 16, per: 12, ATK: 2, hp: 70, defense: 2 },
        { name: 'Shadow Assassin', level: 2, str: 26, per: 16, ATK: 3, hp: 110, defense: 4 },
        { name: 'Shade Guardian', level: 3, str: 38, per: 18, ATK: 4, hp: 160, defense: 6 },
        { name: 'Dark Specter', level: 4, str: 48, per: 24, ATK: 5, hp: 200, defense: 8 },
        { name: 'Shadow Overlord', level: 5, str: 62, per: 30, ATK: 6, hp: 260, defense: 10 },
        { name: 'Void Wyvern', level: 6, str: 80, per: 36, ATK: 7, hp: 350, defense: 13 },
        { name: 'Abyss Dragon', level: 7, str: 104, per: 42, ATK: 8, hp: 450, defense: 16 },
        { name: 'Primordial Shadow', level: 8, str: 132, per: 50, ATK: 9, hp: 560, defense: 18 },
        { name: 'Eclipse Deity', level: 9, str: 165, per: 58, ATK: 10, hp: 690, defense: 22 },
        { name: 'Void Incarnate', level: 10, str: 210, per: 70, ATK: 12, hp: 860, defense: 26 }
    ],
    promotion: {
        knight: { name: 'Knight', str: 100, per: 50, ATK: 20, hp: 500, defense: 30 },
        boss: { name: 'Blood Red Commander Igris', str: 300, per: 150, ATK: 50, hp: 5000, defense: 100 }
    }
};

// Dungeon difficulty configuration
const dungeonConfig = {
    difficulties: [
        { level: 1, minLv: 1, goldReward: 100, expReward: 50 },
        { level: 2, minLv: 10, goldReward: 200, expReward: 120 },
        { level: 3, minLv: 20, goldReward: 350, expReward: 250 },
        { level: 4, minLv: 30, goldReward: 500, expReward: 420 },
        { level: 5, minLv: 40, goldReward: 700, expReward: 650 },
        { level: 6, minLv: 50, goldReward: 1000, expReward: 1000 },
        { level: 7, minLv: 60, goldReward: 1300, expReward: 1400 },
        { level: 8, minLv: 70, goldReward: 1600, expReward: 1800 },
        { level: 9, minLv: 80, goldReward: 2000, expReward: 2400 },
        { level: 10, minLv: 90, goldReward: 2500, expReward: 3200 }
    ]
};

// Get current date in GMT+7
function getCurrentDateGMT7() {
    const now = new Date();
    const offset = 7; // GMT+7
    const utcHours = now.getUTCHours();
    const utcMinutes = now.getUTCMinutes();
    const utcSeconds = now.getUTCSeconds();
    const utcDate = now.getUTCDate();
    const utcMonth = now.getUTCMonth();
    const utcYear = now.getUTCFullYear();
    
    const gmtDate = new Date(Date.UTC(utcYear, utcMonth, utcDate, utcHours, utcMinutes, utcSeconds));
    gmtDate.setUTCHours(gmtDate.getUTCHours() + offset);
    
    // Return as YYYY-MM-DD format for comparison
    const year = gmtDate.getUTCFullYear();
    const month = String(gmtDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(gmtDate.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Reset daily entries if needed
function resetDungeonDailyEntries(dungeonType) {
    const dungeon = gameState.dungeons[dungeonType];
    const currentDate = getCurrentDateGMT7();
    
    if (dungeon.lastEntryDate !== currentDate) {
        dungeon.dailyEntries = 0;
        dungeon.lastEntryDate = currentDate;
    }
}

// Check if can enter dungeon
function canEnterDungeon(dungeonType) {
    resetDungeonDailyEntries(dungeonType);
    return gameState.dungeons[dungeonType].dailyEntries < 6;
}

// Check if difficulty is unlocked
function isDifficultyUnlocked(dungeonType, difficulty) {
    if (difficulty === 1) return true; // Always can attempt difficulty 1
    const completedMax = Math.max(...gameState.dungeons[dungeonType].completedDifficulties, 0);
    return difficulty <= completedMax + 1;
}

// Complete dungeon difficulty
function completeDungeonDifficulty(dungeonType, difficulty) {
    const completed = gameState.dungeons[dungeonType].completedDifficulties;
    if (!completed.includes(difficulty)) {
        completed.push(difficulty);
        completed.sort((a, b) => a - b);
    }
    gameState.dungeons[dungeonType].dailyEntries++;
    resetDungeonDailyEntries(dungeonType);
}

// Open dungeon modal
function openDungeonModal(dungeonType) {
    // Check daily limit
    resetDungeonDailyEntries(dungeonType);
    
    let modal = document.getElementById('dungeon-modal');
    if (!modal) {
        modal = createDungeonModal();
    }
    
    // Update dungeon display
    let title = '💰 Hầm Ngục Vàng';
    if (dungeonType === 'exp') {
        title = '⭐ Hầm Ngục EXP';
    } else if (dungeonType === 'shadow') {
        title = '🌑 Hầm Ngục Bóng Tối';
    }
    document.getElementById('dungeon-modal-title').textContent = title;
    
    // Store current dungeon type
    modal.dataset.dungeonType = dungeonType;
    
    // Update difficulty list
    updateDungeonDifficultiesList(dungeonType);
    
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close dungeon modal
function closeDungeonModal() {
    const modal = document.getElementById('dungeon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create dungeon modal structure
function createDungeonModal() {
    const modal = document.createElement('div');
    modal.id = 'dungeon-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="dungeon-panel">
            <button class="status-close" id="close-dungeon-panel">×</button>
            <div class="status-title" id="dungeon-modal-title">💰 Hầm Ngục Vàng</div>
            <div class="dungeon-info">
                <div class="daily-limit-display">Vào hôm nay: <span id="daily-entries">0</span>/6</div>
            </div>
            <div class="difficulties-list" id="difficulties-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-dungeon-panel').addEventListener('click', closeDungeonModal);
    
    // prevent overlay closing when clicking inside
    const dungeonPanel = modal.querySelector('.dungeon-panel');
    dungeonPanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update difficulties list display
function updateDungeonDifficultiesList(dungeonType) {
    const container = document.getElementById('difficulties-list');
    const dungeon = gameState.dungeons[dungeonType];
    
    resetDungeonDailyEntries(dungeonType);
    
    // Update daily entries display
    document.getElementById('daily-entries').textContent = dungeon.dailyEntries;
    
    if (!container) return;
    
    // Select appropriate difficulty config
    const difficulties = dungeonType === 'shadow' ? shadowDungeonConfig.difficulties : dungeonConfig.difficulties;
    
    container.innerHTML = difficulties.map(diff => {
        const isUnlocked = isDifficultyUnlocked(dungeonType, diff.level);
        const isCompleted = dungeon.completedDifficulties.includes(diff.level);
        const canEnter = canEnterDungeon(dungeonType);
        
        const lockClass = isUnlocked ? '' : 'locked';
        const completeClass = isCompleted ? 'completed' : '';
        
        let rewardType = '';
        if (dungeonType === 'gold') {
            rewardType = `💰 ${diff.goldReward}`;
        } else if (dungeonType === 'shadow') {
            rewardType = `🌑 ${diff.shadowFragments} Mảnh`;
        } else {
            rewardType = `⭐ ${diff.expReward}`;
        }
        
        return `
            <div class="difficulty-card ${lockClass} ${completeClass}">
                <div class="difficulty-header">
                    <span class="difficulty-level">Độ Khó ${diff.level}</span>
                    ${isCompleted ? '<span class="completed-badge">✓ DONE</span>' : ''}
                </div>
                <div class="difficulty-minlv">Yêu cầu: Lv.${diff.minLv}</div>
                <div class="difficulty-reward">${rewardType}</div>
                <button class="difficulty-btn ${!canEnter || !isUnlocked ? 'disabled' : ''}" 
                        onclick="attemptDungeon('${dungeonType}', ${diff.level})"
                        ${!canEnter || !isUnlocked ? 'disabled' : ''}>
                    ${!isUnlocked ? '🔒 Khóa' : canEnter ? 'Vào' : '💤 Đầy'}
                </button>
            </div>
        `;
    }).join('');
}

// Attempt to complete dungeon difficulty
function attemptDungeon(dungeonType, difficulty) {
    // Get appropriate config
    const config = dungeonType === 'shadow' ? shadowDungeonConfig : dungeonConfig;
    const dungeonConfig_diff = config.difficulties.find(d => d.level === difficulty);
    if (!dungeonConfig_diff) return;
    
    // Check if can enter
    if (!canEnterDungeon(dungeonType)) {
        alert('❌ Bạn đã hết lượt vào hôm nay! (Tối đa 6 lần/ngày)');
        return;
    }
    
    // Check if unlocked
    if (!isDifficultyUnlocked(dungeonType, difficulty)) {
        alert('🔒 Phải hoàn thành độ khó ' + (difficulty - 1) + ' trước!');
        return;
    }
    
    // Check minimum level
    if (gameState.player.level < dungeonConfig_diff.minLv) {
        alert('⚠️ Bạn chưa đủ level! Yêu cầu: Lv.' + dungeonConfig_diff.minLv);
        return;
    }
    
    // Complete dungeon (mark as entered)
    completeDungeonDifficulty(dungeonType, difficulty);
    
    // Get monster template and create enemy
    const monsterTemplate = monsterTemplates[dungeonType][difficulty - 1];
    if (!monsterTemplate) return;
    
    const enemy = {
        name: monsterTemplate.name,
        STR: monsterTemplate.str,
        PER: monsterTemplate.per,
        ATK: monsterTemplate.ATK,
        hp: monsterTemplate.hp,
        maxHp: monsterTemplate.hp,
        EnemyDefense: monsterTemplate.defense
    };
    
    // Store dungeon reward info for after battle
    gameState.battle.dungeonReward = {
        type: dungeonType,
        difficulty: difficulty,
        goldReward: dungeonConfig_diff.goldReward,
        expReward: dungeonConfig_diff.expReward,
        shadowFragments: dungeonConfig_diff.shadowFragments,
        isQuest: false
    };
    
    // Open battle modal
    openBattleModal(enemy);
}

// ========== POWER RATING MODAL ==========

// Open power rating modal
function openPowerRatingModal() {
    let modal = document.getElementById('power-rating-modal');
    if (!modal) {
        modal = createPowerRatingModal();
    }
    updatePowerRatingDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close power rating modal
function closePowerRatingModal() {
    const modal = document.getElementById('power-rating-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create power rating modal structure
function createPowerRatingModal() {
    const modal = document.createElement('div');
    modal.id = 'power-rating-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="power-rating-panel">
            <button class="status-close" id="close-power-rating-panel">×</button>
            <div class="status-title">📊 CHỈ SỐ SỨC MẠNH</div>
            <div class="power-rating-info">
                <div class="power-rating-display">
                    <div class="power-stat-row">
                        <span class="power-stat-label">Level:</span>
                        <span class="power-stat-value" id="pr-level">1</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Rank:</span>
                        <span class="power-stat-value" id="pr-rank">E-Rank</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Power Index:</span>
                        <span class="power-stat-value" id="pr-power">10</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Range:</span>
                        <span class="power-stat-value" id="pr-range">Lv.1-10</span>
                    </div>
                </div>
                <div class="power-description" id="pr-description">
                    Thợ săn yếu nhất. Thường phải tránh các cuộc đụng độ.
                </div>
                <div class="power-monster-info">
                    <div class="monster-title">Thông Tin Quái Vật</div>
                    <div class="monster-row">
                        <span>Quái Vật Thường: </span>
                        <span id="pr-monster-normal">Power x1.5</span>
                    </div>
                    <div class="monster-row">
                        <span>Boss Cùng Rank: </span>
                        <span id="pr-monster-boss">Power x5</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-power-rating-panel').addEventListener('click', closePowerRatingModal);
    // prevent overlay closing when clicking inside
    const powerPanel = modal.querySelector('.power-rating-panel');
    powerPanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update power rating display
function updatePowerRatingDisplay() {
    const hunterInfo = getCurrentHunterInfo();
    
    document.getElementById('pr-level').textContent = hunterInfo.level;
    document.getElementById('pr-rank').textContent = hunterInfo.rank;
    document.getElementById('pr-power').textContent = hunterInfo.powerIndex;
    document.getElementById('pr-range').textContent = `Lv.${hunterInfo.minLv}-${hunterInfo.maxLv}`;
    document.getElementById('pr-description').textContent = getPowerRatingDescription(hunterInfo.rankKey);
    
    // Monster info
    const normalMonsterPower = Math.floor(hunterInfo.powerIndex * 1.5);
    const bossMonsterPower = Math.floor(hunterInfo.powerIndex * 5);
    
    document.getElementById('pr-monster-normal').textContent = `~${normalMonsterPower} (x1.5)`;
    document.getElementById('pr-monster-boss').textContent = `${bossMonsterPower} (x5)`;
}

// ========== KEYSTONE DUNGEONS MODAL ==========

// Open promotion dungeon modal
function openPromotionDungeonModal() {
    let modal = document.getElementById('promotion-dungeon-modal');
    if (!modal) {
        modal = createPromotionDungeonModal();
    }
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close promotion dungeon modal
function closePromotionDungeonModal() {
    const modal = document.getElementById('promotion-dungeon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create promotion dungeon modal
function createPromotionDungeonModal() {
    const modal = document.createElement('div');
    modal.id = 'promotion-dungeon-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-promotion-dungeon-panel">×</button>
            <div class="status-title">HẦM NGỤC CHUYỂN CHỨC</div>
            <div class="promotion-info">
                <p>Bạn có muốn vào hầm ngục chuyển chức?</p>
                <p>Yêu cầu: Sở hữu chìa khóa hầm ngục chuyển chức</p>
            </div>
            <div class="modal-actions">
                <button class="battle-btn" id="enter-promotion-btn">Có</button>
                <button class="battle-btn" id="cancel-promotion-btn">Không</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-promotion-dungeon-panel').addEventListener('click', closePromotionDungeonModal);
    document.getElementById('enter-promotion-btn').addEventListener('click', () => {
        closePromotionDungeonModal();
        startPromotionDungeon();
    });
    document.getElementById('cancel-promotion-btn').addEventListener('click', closePromotionDungeonModal);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Start promotion dungeon
function startPromotionDungeon() {
    // Set flag to disable potions
    gameState.battle.inPromotionDungeon = true;

    // Create enemy list: 30 knights + 1 boss
    const knightTemplate = monsterTemplates.promotion.knight;
    const bossTemplate = monsterTemplates.promotion.boss;

    gameState.battle.promotionEnemies = [];
    for (let i = 0; i < 30; i++) {
        gameState.battle.promotionEnemies.push({
            name: `${knightTemplate.name} ${i + 1}`,
            STR: knightTemplate.str,
            PER: knightTemplate.per,
            ATK: knightTemplate.ATK,
            hp: knightTemplate.hp,
            maxHp: knightTemplate.hp,
            EnemyDefense: knightTemplate.defense
        });
    }
    gameState.battle.promotionEnemies.push({
        name: bossTemplate.name,
        STR: bossTemplate.str,
        PER: bossTemplate.per,
        ATK: bossTemplate.ATK,
        hp: bossTemplate.hp,
        maxHp: bossTemplate.hp,
        EnemyDefense: bossTemplate.defense
    });

    gameState.battle.promotionIndex = 0;

    // Start with first enemy
    startPromotionBattle();
}

// Start battle with current promotion enemy
function startPromotionBattle() {
    const enemy = gameState.battle.promotionEnemies[gameState.battle.promotionIndex];
    if (!enemy) return;

    // Initialize battle state
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    // Reset temporary battle effects
    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldier = null;
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    // Reset the log UI and enable action buttons
    const logContainer = document.getElementById('battle-log');
    if (logContainer) {
        logContainer.innerHTML = '<div class="log-entry">Trận chiến bắt đầu...</div>';
    }
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = false;

    // Set enemy info
    document.getElementById('enemy-name').textContent = enemy.name;

    // Update displays
    updateBattleDisplay();

    // Show modal
    let modal = document.getElementById('battle-modal');
    if (!modal) {
        modal = createBattleModal();
    }
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Override handleBattleVictory for promotion
function handlePromotionVictory() {
    // ensure bar shows zero properly
    updateBattleDisplay();

    gameState.battle.promotionIndex++;

    if (gameState.battle.promotionIndex < gameState.battle.promotionEnemies.length) {
        // Next enemy
        addBattleLog(`🎯 Tiếp tục với kẻ địch tiếp theo...`);
        setTimeout(() => {
            startPromotionBattle();
        }, 2000);
    } else {
        // All defeated, show reward
        showPromotionRewardModal();
    }
}

// Show promotion reward modal
function showPromotionRewardModal() {
    let modal = document.getElementById('reward-modal');
    if (!modal) modal = createRewardModal();

    const reward = {
        type: 'promotion',
        isQuest: false,
        job: 'Shadow Monarch',
        runeStone: 'Ruler\'s Authority',
        skills: ['Shadow Extraction', 'Shadow Preservation']
    };

    // Update header/title
    const titleEl = document.getElementById('reward-title');
    const subtitleEl = document.getElementById('reward-subtitle');
    if (titleEl) titleEl.textContent = 'PROMOTION REWARD';
    if (subtitleEl) subtitleEl.textContent = '[Job Advancement Completed.]';

    // Populate reward list
    const rewardLines = [
        '1. JOB: Shadow Monarch',
        '2. Rune Stone Skill: Ruler\'s Authority',
        '3. Job Skill: Shadow Extraction',
        '4. Job Skill: Shadow Preservation'
    ];

    const listContainer = document.getElementById('reward-list');
    if (listContainer) {
        listContainer.innerHTML = rewardLines.map(line => `<div class="reward-item">${line}</div>`).join('');
    }

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');

    // Store reward
    gameState.battle.pendingReward = reward;
}

// Accept promotion rewards
function acceptPromotionRewards() {
    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    // Apply rewards
    gameState.player.job = reward.job;
    addRuneStones(1); // For Ruler's Authority
    reward.skills.forEach(skill => unlockSkill(skill));

    // Update display
    updateProfileDisplay();

    // Close reward modal
    closeRewardModal();

    // Show extraction modal
    showExtractionModal();
}

// Show extraction modal
function showExtractionModal() {
    let modal = document.getElementById('extraction-modal');
    if (!modal) {
        modal = createExtractionModal();
    }
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Create extraction modal
function createExtractionModal() {
    const modal = document.createElement('div');
    modal.id = 'extraction-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-extraction-panel">×</button>
            <div class="status-title">TRÍCH XUẤT BÓNG</div>
            <div class="extraction-info">
                <p>Bạn có muốn trích xuất bóng của Igris?</p>
                <p>Igris sẽ trở thành Shadow Soldier với chỉ số Mid A-Rank Hunter.</p>
            </div>
            <div class="modal-actions">
                <button class="battle-btn" id="extract-yes-btn">Có</button>
                <button class="battle-btn" id="extract-no-btn">Không</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-extraction-panel').addEventListener('click', () => {
        closeExtractionModal();
        endPromotionDungeon();
    });
    document.getElementById('extract-yes-btn').addEventListener('click', () => {
        extractIgrisShadow();
        closeExtractionModal();
        endPromotionDungeon();
    });
    document.getElementById('extract-no-btn').addEventListener('click', () => {
        closeExtractionModal();
        endPromotionDungeon();
    });

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Close extraction modal
function closeExtractionModal() {
    const modal = document.getElementById('extraction-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Extract Igris shadow
function extractIgrisShadow() {
    // Add Igris as commander with Mid A-Rank stats (level 51-60)
    const igrisCommander = {
        name: 'Igris',
        rank: 'Mid A-Rank',
        level: 55,
        STR: 200,
        AGI: 180,
        PER: 160,
        VIT: 220,
        INT: 140,
        unlocked: true
    };
    gameState.commanders.push(igrisCommander);
    updateCommandersDisplay();
}

// End promotion dungeon
function endPromotionDungeon() {
    // Remove promotion key
    const index = gameState.keystones.available.indexOf('promotion');
    if (index !== -1) {
        gameState.keystones.available.splice(index, 1);
        updateKeystoneStatus();
    }

    // Reset flag
    gameState.battle.inPromotionDungeon = false;

    // Close battle modal
    closeBattleModal();
}

// ========== MAIN QUEST SYSTEM ==========

function initializeMainQuest() {
    // Set first quest if not already set
    if (!gameState.mainQuests.currentQuestId) {
        gameState.mainQuests.currentQuestId = 'MQ01';
        gameState.mainQuests.currentArc = 1;
        gameState.mainQuests.levelCap = 40;
    }
}

function openMainQuestModal() {
    let modal = document.getElementById('main-quest-modal');
    if (!modal) {
        modal = createMainQuestModal();
    }
    updateMainQuestDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeMainQuestModal() {
    const modal = document.getElementById('main-quest-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function createMainQuestModal() {
    const modal = document.createElement('div');
    modal.id = 'main-quest-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel" style="max-height: 80vh; overflow-y: auto;">
            <button class="status-close" id="close-main-quest-panel">×</button>
            <div class="status-title">📖 CỐT TRUYỆN</div>
            <div class="main-quest-info" id="main-quest-info"></div>
            <div class="main-quest-list" id="main-quest-list" style="max-height: 60vh; overflow-y: auto;"></div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-main-quest-panel').addEventListener('click', closeMainQuestModal);
    
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function updateMainQuestDisplay() {
    // Show current quest info
    const questId = gameState.mainQuests.currentQuestId;
    const quest = mainQuestData[questId];
    
    if (!quest) return;

    const infoHtml = `
        <div style="border: 1px solid #0f4; padding: 10px; margin-bottom: 15px; border-radius: 5px;">
            <div style="font-size: 14px; color: #b8def8;">Arc ${quest.arc} | Quest: ${questId}</div>
            <div style="font-size: 18px; color: #0f4; margin: 5px 0; font-weight: bold;">${quest.name}</div>
            <div style="font-size: 13px; color: #ccc; margin: 5px 0;">${quest.desc}</div>
            <div style="font-size: 12px; color: #0af; margin-top: 8px;">
                <div>💰 EXP: ${quest.rewards.exp}</div>
                ${quest.rewards.gold ? `<div>💵 Gold: ${quest.rewards.gold}</div>` : ''}
                ${quest.rewards.item ? `<div>🎁 Item: ${quest.rewards.item}</div>` : ''}
            </div>
            ${quest.requiresBattle ? `
                <button class="battle-btn" onclick="startMainQuestBattle('${questId}')" style="margin-top: 10px; width: 100%;">⚔️ Bắt Đầu Chiến Đấu</button>
            ` : `
                <button class="battle-btn" onclick="completeMainQuest('${questId}')" style="margin-top: 10px; width: 100%;">✓ Hoàn Thành Quest</button>
            `}
        </div>
    `;
    
    document.getElementById('main-quest-info').innerHTML = infoHtml;

    // Show quest list
    const listHtml = `
        <div style="border-top: 1px solid #0f4; padding-top: 10px;">
            <div style="font-size: 14px; color: #0f4; margin-bottom: 10px; font-weight: bold;">Danh Sách Quest (Arc ${gameState.mainQuests.currentArc}):</div>
            ${Object.entries(mainQuestData)
                .filter(([id, q]) => q.arc === gameState.mainQuests.currentArc)
                .map(([id, q]) => {
                    const isCompleted = gameState.mainQuests.completedQuests.includes(id);
                    const isCurrent = id === questId;
                    const statusColor = isCompleted ? '#888' : isCurrent ? '#0f4' : '#666';
                    const statusIcon = isCompleted ? '✓' : isCurrent ? '→' : ' ';
                    return `
                        <div style="padding: 8px; margin: 5px 0; border-left: 3px solid ${statusColor}; padding-left: 10px; color: ${statusColor};">
                            ${statusIcon} ${id}: ${q.name} ${isCompleted ? '[Hoàn Thành]' : ''}
                        </div>
                    `;
                }).join('')
            }
        </div>
    `;
    
    document.getElementById('main-quest-list').innerHTML = listHtml;
}

function completeMainQuest(questId) {
    const quest = mainQuestData[questId];
    if (!quest) return;

    if (gameState.mainQuests.completedQuests.includes(questId)) {
        alert('📌 Quest này đã được hoàn thành rồi!');
        return;
    }

    // Apply rewards
    if (quest.rewards.exp) {
        addExp(quest.rewards.exp);
        addBattleLog(`📋 Quest "${quest.name}" hoàn thành! +${quest.rewards.exp} EXP`);
    }
    if (quest.rewards.gold) {
        addGold(quest.rewards.gold);
    }
    if (quest.rewards.item === 'Promotion Keystone') {
        gameState.keystones.available.push('promotion');
        updateKeystoneStatus();
        addBattleLog(`🔑 Nhận được Keystone Dungeon!`);
    }
    if (quest.rewards.item === 'Keystone Dungeon Key') {
        gameState.keystones.available.push('promotion');
        updateKeystoneStatus();
    }

    // Grant quest reward equipment if defined
    if (quest.rewards.item && specialQuestItems[quest.rewards.item]) {
        addItem({ ...specialQuestItems[quest.rewards.item] });
        addBattleLog(`🎁 Nhận được trang bị: ${quest.rewards.item}!`);
    }

    // Mark as completed
    gameState.mainQuests.completedQuests.push(questId);

    // Update level cap if needed
    if (quest.levelCapChange) {
        gameState.mainQuests.levelCap = quest.levelCapChange;
        gameState.player.maxLevel = quest.levelCapChange;
        addBattleLog(`⬆️ Giới hạn level tăng lên ${quest.levelCapChange}!`);
    }

    // Change arc if needed
    if (quest.arcChange) {
        gameState.mainQuests.currentArc = quest.arcChange;
        addBattleLog(`📖 Arc ${quest.arcChange} mở khóa!`);
    }

    // Find next quest - check unlockCondition (only Main quests)
    let nextQuestId = null;
    for (const [id, q] of Object.entries(mainQuestData)) {
        // Only consider Main quests (MQ), not Side quests (SQ)
        if (id.startsWith('MQ') && q.unlockCondition === questId && !gameState.mainQuests.completedQuests.includes(id)) {
            nextQuestId = id;
            break;
        }
    }

    if (nextQuestId) {
        gameState.mainQuests.currentQuestId = nextQuestId;
        addBattleLog(`📌 Quest mới mở khóa: ${mainQuestData[nextQuestId].name}`);
    }

    updateDisplay();
    updateMainQuestDisplay();
    alert(`✅ Quest "${quest.name}" hoàn thành!\n\n+${quest.rewards.exp} EXP`);
}

// Start a main quest battle
function startMainQuestBattle(questId) {
    const quest = mainQuestData[questId];
    if (!quest || !quest.requiresBattle || !quest.enemy) {
        alert('❌ Quest này không yêu cầu trận chiến!');
        return;
    }

    // Mark as in quest battle
    gameState.mainQuests.inQuestBattle = true;
    gameState.mainQuests.currentBattleQuestId = questId;

    // Create enemy from quest data
    // Monster stats scale with the player's current level (≈ Hunter power x1.5 for normal mobs)
    const isBoss = /boss|vua/i.test(quest.enemy.name) || /boss|vua/i.test(quest.name);
    const multiplier = isBoss ? 5 : 1.5;
    const playerPower = getHunterPowerIndex(gameState.player.level);
    const baseStat = Math.floor(playerPower * multiplier);

    const enemy = {
        name: quest.enemy.name,
        STR: Math.max(1, Math.floor(baseStat * 1.2)),
        PER: Math.max(1, Math.floor(baseStat * 0.8)),
        ATK: Math.max(1, Math.floor(baseStat * 0.5)),
        hp: Math.max(1, Math.floor(baseStat * 10)),
        maxHp: Math.max(1, Math.floor(baseStat * 10)),
        EnemyDefense: Math.max(0, Math.floor(baseStat * 0.6))
    };

    // Start battle
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.dungeonReward = {
        exp: quest.rewards.exp,
        gold: quest.rewards.gold || 0,
        gold_amount: quest.rewards.gold || 0
    };

    // Close quest modal and show battle UI
    closeMainQuestModal();
    setTimeout(() => {
        openBattleModal(enemy);
        addBattleLog(`⚔️ Chiến đấu bắt đầu!`);
        addBattleLog(`👹 Đối thủ: ${enemy.name}`);
        updateBattleDisplay();
    }, 100);
}

// Complete main quest after winning battle
function completeMainQuestAfterBattle(questId) {
    gameState.mainQuests.inQuestBattle = false;
    gameState.mainQuests.currentBattleQuestId = null;
    
    // Close battle modal
    closeBattleModal();
    
    // Complete the quest
    completeMainQuest(questId);
    
    // Reopen quest modal to show next quest
    setTimeout(() => {
        openMainQuestModal();
    }, 500);
}

// Open keystone modal
function openKeystoneModal() {
    let modal = document.getElementById('keystone-modal');
    if (!modal) {
        modal = createKeystoneModal();
    }
    updateKeystoneModalDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close keystone modal
function closeKeystoneModal() {
    const modal = document.getElementById('keystone-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create keystone modal structure
function createKeystoneModal() {
    const modal = document.createElement('div');
    modal.id = 'keystone-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="keystone-panel">
            <button class="status-close" id="close-keystone-panel">×</button>
            <div class="status-title">🔑 CHÌA KHÓA HẦM NGỤC</div>
            <div class="keystones-list" id="keystones-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-keystone-panel').addEventListener('click', closeKeystoneModal);
    // prevent overlay closing when clicking inside
    const keystonePanel = modal.querySelector('.keystone-panel');
    keystonePanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update keystone modal display
function updateKeystoneModalDisplay() {
    const container = document.getElementById('keystones-list');
    if (!container) return;
    
    container.innerHTML = gameState.keystones.available.map(keystoneType => {
        const config = keystoneConfig[keystoneType];
        if (!config) return '';
        
        return `
            <div class="keystone-card">
                <div class="keystone-header">
                    <span class="keystone-icon">${config.icon}</span>
                    <span class="keystone-name">${config.name}</span>
                </div>
                <div class="keystone-minlv">Min Lv: ${config.minLv}</div>
                <div class="keystone-rewards">
                    <div>💰 ${config.goldReward}</div>
                    <div>⭐ ${config.expReward}</div>
                </div>
                <div class="keystone-description">${config.description}</div>
                <button class="keystone-use-btn" onclick="useKeystone('${keystoneType}')">
                    Sử Dụng Chìa Khóa
                </button>
            </div>
        `;
    }).join('');
}

// Use keystone
function useKeystone(keystoneType) {
    const config = keystoneConfig[keystoneType];
    if (!config) return;
    
    // Check level requirement
    if (gameState.player.level < config.minLv) {
        alert(`⚠️ Bạn chưa đủ level! Yêu cầu: Lv.${config.minLv}`);
        return;
    }
    
    // Remove keystone from inventory
    const index = gameState.keystones.available.indexOf(keystoneType);
    if (index > -1) {
        gameState.keystones.available.splice(index, 1);
    }
    
    // Award rewards
    addGold(config.goldReward);
    addExp(config.expReward);

    // Promotion dungeon unlocks job skills
    if (keystoneType === 'promotion') {
        gameState.player.promoted = true;
        gameState.player.job = 'Shadow Monarch';
        gameState.player.title = 'Monarch';
        refreshSkillUnlocks();
        updateProfileDisplay();
        alert('🔓 Bạn đã chuyển chức! Kỹ năng Job đã được mở khóa.');
    }

    alert(`✅ Thắng! Nhận được 💰 ${config.goldReward} Gold và ⭐ ${config.expReward} EXP`);
    
    // Update displays
    updateKeystoneStatus();
    updateKeystoneModalDisplay();
}

// ========== BATTLE SYSTEM ==========

// Create battle modal structure
function createBattleModal() {
    const modal = document.createElement('div');
    modal.id = 'battle-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-battle-panel">×</button>
            <div class="status-title">⚔️ BATTLE</div>

            <!-- Top row: player + enemy -->
            <div class="battle-top">
                <div class="battle-side player-side">
                    <div class="battle-entity">
                        <div class="entity-name" id="player-name">Sung Jinwoo</div>
                        <div class="entity-bars">
                            <div class="entity-hp">
                                <div class="hp-bar-bg">
                                    <div class="hp-bar-fill" id="player-hp-bar"></div>
                                </div>
                                <div class="hp-text" id="player-hp-text">100/100</div>
                            </div>
                            <div class="entity-mp">
                                <div class="mp-bar-bg">
                                    <div class="mp-bar-fill" id="player-mp-bar"></div>
                                </div>
                                <div class="mp-text" id="player-mp-text">100/100</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="battle-side enemy-side">
                    <div class="battle-entity">
                        <div class="entity-name" id="enemy-name">Enemy</div>
                        <div class="entity-hp">
                            <div class="hp-bar-bg">
                                <div class="hp-bar-fill" id="enemy-hp-bar"></div>
                            </div>
                            <div class="hp-text" id="enemy-hp-text">100/100</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Battle log below the two sides -->
            <div class="battle-log" id="battle-log">
                <div class="log-entry">Trận chiến bắt đầu...</div>
            </div>

            <!-- Action buttons -->
            <div class="battle-actions">
                <button class="battle-btn attack-btn" id="battle-attack-btn">⚔️ Attack</button>
                <button class="battle-btn skills-btn" id="battle-skills-btn">✨ Skills</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Event listeners
    document.getElementById('close-battle-panel').addEventListener('click', closeBattleModal);
    document.getElementById('battle-attack-btn').addEventListener('click', () => performAttack());
    document.getElementById('battle-skills-btn').addEventListener('click', openSkillSelection);

    // Prevent overlay closing when clicking inside
    const battlePanel = modal.querySelector('.battle-panel');
    battlePanel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Create victory modal (shown immediately after winning)
function createVictoryModal() {
    const modal = document.createElement('div');
    modal.id = 'victory-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-victory-panel">×</button>
            <div class="status-title">🎉 Hoàn thành!</div>
            <div class="victory-message">Bạn đã chiến thắng kẻ địch!</div>
            <div class="modal-actions">
                <button class="battle-btn" id="victory-continue-btn">Tiếp tục</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-victory-panel').addEventListener('click', closeVictoryModal);
    document.getElementById('victory-continue-btn').addEventListener('click', () => {
        closeVictoryModal();
        showRewardModal();
    });

    // Prevent closing when clicking inside
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function showVictoryModal() {
    let modal = document.getElementById('victory-modal');
    if (!modal) modal = createVictoryModal();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeVictoryModal() {
    const modal = document.getElementById('victory-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create reward modal (shown after victory confirmation)
function createRewardModal() {
    const modal = document.createElement('div');
    modal.id = 'reward-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-reward-panel">×</button>
            <div class="status-title" id="reward-title">REWARD INFO</div>
            <div class="reward-subtitle" id="reward-subtitle">[You got rewards.]</div>
            <div class="reward-list" id="reward-list"></div>
            <div class="reward-question">Accept this rewards?</div>
            <div class="modal-actions">
                <button class="battle-btn" id="reward-accept-btn">Yes</button>
                <button class="battle-btn" id="reward-decline-btn">No</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-reward-panel').addEventListener('click', () => {
        declineBattleRewards();
    });
    document.getElementById('reward-accept-btn').addEventListener('click', acceptBattleRewards);
    document.getElementById('reward-decline-btn').addEventListener('click', declineBattleRewards);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function showRewardModal() {
    let modal = document.getElementById('reward-modal');
    if (!modal) modal = createRewardModal();

    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    // Determine if this reward is from a daily quest
    const isQuestReward = reward.isQuest === true;

    // Update header/title based on type
    const titleEl = document.getElementById('reward-title');
    const subtitleEl = document.getElementById('reward-subtitle');
    if (titleEl) titleEl.textContent = isQuestReward ? 'QUEST INFO' : 'REWARD INFO';
    if (subtitleEl) subtitleEl.textContent = isQuestReward ? '[You got rewards.]' : '[Battle rewards received.]';

    // Populate reward list
    const rewardLines = [];
    let lineNumber = 1;

    if (isQuestReward) {
        const selectedReward = reward.selectedReward;
        if (selectedReward === 'recovery') {
            rewardLines.push(`${lineNumber}. Full Recovery`);
        } else if (selectedReward === 'ability') {
            rewardLines.push(`${lineNumber}. Ability points +3`);
        } else if (selectedReward === 'lootbox') {
            rewardLines.push(`${lineNumber}. Random Loot Box`);
        }
    }

    // For quest rewards we only show the chosen reward.
    if (!isQuestReward) {
        if (reward.type === 'gold') {
            rewardLines.push(`${lineNumber}. Gold: ${reward.goldReward}`);
        } else if (reward.type === 'shadow') {
            rewardLines.push(`${lineNumber}. Shadow Fragments: ${reward.shadowFragments}`);
        } else {
            rewardLines.push(`${lineNumber}. EXP: ${reward.expReward}`);
        }
    }

    // Fallback if nothing was pushed (e.g., invalid selection)
    if (rewardLines.length === 0) {
        rewardLines.push('No reward selected.');
    }

    const listContainer = document.getElementById('reward-list');
    if (listContainer) {
        listContainer.innerHTML = rewardLines.map(line => `<div class="reward-item">${line}</div>`).join('');
    }

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeRewardModal() {
    const modal = document.getElementById('reward-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Open battle modal and start battle with enemy
function openBattleModal(enemy) {
    let modal = document.getElementById('battle-modal');
    if (!modal) {
        modal = createBattleModal();
    }

    // Initialize battle state
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    // Reset temporary battle effects
    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldier = null;
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    // Reset the log UI and enable action buttons
    const logContainer = document.getElementById('battle-log');
    if (logContainer) {
        logContainer.innerHTML = '<div class="log-entry">Trận chiến bắt đầu...</div>';
    }
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = false;

    // Set enemy info
    document.getElementById('enemy-name').textContent = enemy.name;

    // Update displays
    updateBattleDisplay();

    // Show modal
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close battle modal
function closeBattleModal() {
    const modal = document.getElementById('battle-modal');
    if (modal) modal.classList.add('hidden');

    // Close any open skill-selection popup
    closeSkillSelection();

    // Only hide overlay if there are no other open modals
    const anyOpen = Array.from(document.querySelectorAll('.modal')).some(m => !m.classList.contains('hidden'));
    if (!anyOpen) {
        document.getElementById('modal-overlay').classList.add('hidden');
    }

    // Reset battle state
    gameState.battle.isInBattle = false;
    gameState.battle.currentEnemy = null;
    gameState.battle.pendingReward = null;
}

// Update battle display with current HP/MP and color thresholds
function updateBattleDisplay() {
    const player = gameState.player;
    const enemy = gameState.battle.currentEnemy;
    
    if (!enemy) return;
    
    // Update player HP
    const playerHpPercent = Math.max(0,(player.hp / player.maxHp) * 100);
    const phBar = document.getElementById('player-hp-bar');
    phBar.style.width = playerHpPercent + '%';
    updateHpColor(phBar, playerHpPercent);
    document.getElementById('player-hp-text').textContent = `${Math.max(0, Math.floor(player.hp))}/${player.maxHp}`;
    
    // Update player MP
    const playerMpPercent = (player.mp / player.maxMp) * 100;
    const pmBar = document.getElementById('player-mp-bar');
    if (pmBar) {
        pmBar.style.width = playerMpPercent + '%';
        // MP always blue, but could flash when low
        document.getElementById('player-mp-text').textContent = `${Math.max(0, Math.floor(player.mp))}/${player.maxMp}`;
    }
    
    // Update enemy HP
    const enemyHpPercent = Math.max(0,(enemy.hp / enemy.maxHp) * 100);
    const ehBar = document.getElementById('enemy-hp-bar');
    ehBar.style.width = enemyHpPercent + '%';
    updateHpColor(ehBar, enemyHpPercent);
    document.getElementById('enemy-hp-text').textContent = `${Math.max(0, Math.floor(enemy.hp))}/${enemy.maxHp}`;
}

// Add battle log entry
function addBattleLog(message) {
    const logContainer = document.getElementById('battle-log');
    if (!logContainer) return;
    
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.textContent = message;
    logContainer.appendChild(entry);
    
    // Auto scroll to latest
    logContainer.scrollTop = logContainer.scrollHeight;
}

// helper to update hp bar color/animation
function updateHpColor(barElement, percent) {
    barElement.classList.remove('hp-green','hp-yellow','hp-red','hp-blink');
    if (percent >= 70) {
        barElement.classList.add('hp-green');
    } else if (percent >= 30) {
        barElement.classList.add('hp-yellow');
    } else {
        barElement.classList.add('hp-red','hp-blink');
    }
}

// Handle battle victory - show victory modal then reward modal
function handleBattleVictory() {
    // ensure bar shows zero properly
    updateBattleDisplay();

    if (gameState.battle.inPromotionDungeon) {
        handlePromotionVictory();
        return;
    }

    // Check if this is a main quest battle
    if (gameState.mainQuests.inQuestBattle && gameState.mainQuests.currentBattleQuestId) {
        const questId = gameState.mainQuests.currentBattleQuestId;
        addBattleLog(`✅ Chiến đấu quest hoàn thành!`);
        // Auto-complete the quest
        setTimeout(() => {
            completeMainQuestAfterBattle(questId);
        }, 500);
        return;
    }

    const reward = gameState.battle.dungeonReward;
    if (!reward) return;

    // Store reward temporarily until player accepts
    gameState.battle.pendingReward = reward;

    addBattleLog(`✅ ${gameState.battle.currentEnemy.name} bị tiêu diệt!`);
    addBattleLog(`🎉 Bạn chiến thắng!`);

    // Disable action buttons
    document.getElementById('battle-attack-btn').disabled = true;
    document.getElementById('battle-skills-btn').disabled = true;

    // Close any skill selection panel that might be open
    closeSkillSelection();

    // Show victory dialog first, then reward dialog
    showVictoryModal();
}

// Apply rewards stored in gameState.battle.pendingReward
function acceptBattleRewards() {
    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    const isQuestReward = reward.isQuest === true;

    // If this is a daily quest reward, apply only the chosen reward
    if (isQuestReward) {
        const selectedReward = reward.selectedReward;

        if (selectedReward === 'recovery') {
            gameState.player.hp = gameState.player.maxHp;
            gameState.player.mp = gameState.player.maxMp;
            addBattleLog(`💡 Full Recovery: HP/MP đầy`);
        } else if (selectedReward === 'ability') {
            gameState.player.stats.skillPoints = (gameState.player.stats.skillPoints || 0) + 3;
            addBattleLog(`💡 +3 Ability Points`);
        } else if (selectedReward === 'lootbox') {
            addItem({
                name: 'Random Loot Box',
                type: 'other',
                icon: '🎁'
            });
            addBattleLog(`💡 Random Loot Box đã thêm vào inventory`);
        }
    } else if (reward.type === 'promotion') {
        acceptPromotionRewards();
        return;
    } else {
        // Normal dungeon rewards
        let rewardMsg = '';
        if (reward.type === 'gold') {
            addGold(reward.goldReward);
            rewardMsg = `💰 ${reward.goldReward} Gold`;
        } else if (reward.type === 'shadow') {
            addShadowFragments(reward.shadowFragments);
            addRuneStones(1);
            rewardMsg = `🌑 ${reward.shadowFragments} Mảnh Bóng Tối + 1 Rune`;
        } else if (reward.type === 'exp') {
            addExp(reward.expReward);
            rewardMsg = `⭐ ${reward.expReward} EXP`;
        }

        addBattleLog(`🎁 Nhận được ${rewardMsg}`);

        // Refresh dungeon display if needed
        setTimeout(() => {
            if (document.getElementById('dungeon-modal') && !document.getElementById('dungeon-modal').classList.contains('hidden')) {
                updateDungeonDifficultiesList(reward.type);
            }
        }, 100);
    }

    // Clear pending reward
    gameState.battle.pendingReward = null;

    // For quest rewards, close all modals and return to main screen
    if (isQuestReward) {
        closeRewardModal();
        closeDailyQuestModal();
        // Disable the daily quest button
        disableDailyQuestButton();
        // Start countdown timer
        startDailyQuestCountdown();
    } else {
        // Close everything and return to main screen
        closeRewardModal();
        closeBattleModal();
    }
}

function declineBattleRewards() {
    // Player declined rewards; just close dialogs and battle window
    gameState.battle.pendingReward = null;
    closeRewardModal();
    closeBattleModal();
}

// Perform attack action
function performAttack() {
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;

    // Apply any active status effects on the enemy before attacking
    processEnemyStatusEffects();
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;

    const player = gameState.player;
    const enemy = gameState.battle.currentEnemy;
    const playerStats = getPlayerCombatStats();

    // Calculate damage using existing damage formula
    const damageResult = calculateDamage(
        { STR: playerStats.STR, PER: playerStats.PER, ATK: playerStats.ATK },
        { EnemyDefense: playerStats.Defense }
    );

    // Apply player damage multipliers (e.g., Monarch's Domain)
    let damage = damageResult.damage;
    if (gameState.battle.playerDamageMultiplier) {
        damage = Math.ceil(damage * gameState.battle.playerDamageMultiplier);
    }
    enemy.hp -= damage;

    // Log attack
    let logMsg = `⚔️ Bạn tấn công: ${damage} sát thương`;
    if (damageResult.isCrit) {
        logMsg += ` 💥 CRITICAL!`;
    }
    addBattleLog(logMsg);

    // Apply on-hit effects (poison/bleed/stun/armor bonus) from equipment
    const equipBonus = getEquipmentBonuses();

    // Apply on-hit status effects (bleed/burn/poison/stun)
    equipBonus.onHitEffects.forEach(effect => {
        if (Math.random() < (effect.chance || 0)) {
            gameState.battle.enemyStatus = gameState.battle.enemyStatus || [];
            gameState.battle.enemyStatus.push({ ...effect });
            addBattleLog(`🧪 Địch dính hiệu ứng ${effect.type} (${effect.duration || '??'} lượt)`);
        }
    });

    // Apply armor-based damage bonus (special weapon)
    const armorBonus = equipBonus.onHitEffects.find(e => e.type === 'armor' && e.multiplier);
    if (armorBonus && enemy.EnemyDefense > 0) {
        damage = Math.ceil(damage * armorBonus.multiplier);
        addBattleLog(`⚔️ Tăng sát thương do đối thủ mặc giáp (${Math.round((armorBonus.multiplier-1)*100)}%)`);
    }

    // Check if enemy is dead
    if (enemy.hp <= 0) {
        handleBattleVictory();
        return;
    }

    updateBattleDisplay();

    // Enemy counter attack
    setTimeout(() => {
        if (!gameState.battle.isInBattle || enemy.hp <= 0) return;

        // If enemy is stunned, skip its turn
        if (gameState.battle.enemyStunned) {
            addBattleLog(`😵 Địch bị choáng, bỏ lỡ lượt!`);
            gameState.battle.enemyStunned = false;
            document.getElementById('battle-attack-btn').disabled = false;
            document.getElementById('battle-skills-btn').disabled = false;
            return;
        }

        const playerDefense = playerStats.Defense;
        const enemyDamageResult = calculateDamage(
            { STR: Math.floor(enemy.STR * 0.8), PER: Math.floor(enemy.PER * 0.8), ATK: Math.floor(enemy.ATK * 0.8) },
            { EnemyDefense: playerDefense }
        );

        let enemyDamage = enemyDamageResult.damage;
        
        // Apply damage reduction from equipped armor/helmet
        const equipBonus = getEquipmentBonuses();
        const totalReduction = (equipBonus.damageReduction || 0);
        const reducedDamage = Math.ceil(enemyDamage * (1 - totalReduction));
        
        if (totalReduction > 0) {
            addBattleLog(`🛡️ Giáp bảo vệ: giảm ${Math.round(totalReduction * 100)}% sát thương`);
        }
        
        player.hp -= reducedDamage;

        addBattleLog(`💢 ${enemy.name} tấn công: ${reducedDamage} sát thương`);

        if (!checkPlayerDeath()) {
            document.getElementById('battle-attack-btn').disabled = false;
            document.getElementById('battle-skills-btn').disabled = false;
        } else {
            document.getElementById('battle-attack-btn').disabled = true;
            document.getElementById('battle-skills-btn').disabled = true;
        }

        updateBattleDisplay();
    }, 1000);
}

// Create skill tree modal (main UI, shows all owned/locked skills)
function openSkillTreeModal() {
    let modal = document.getElementById('skill-tree-modal');
    if (!modal) modal = createSkillTreeModal();

    refreshSkillUnlocks();
    updateSkillTreeDisplay();

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function createSkillTreeModal() {
    const modal = document.createElement('div');
    modal.id = 'skill-tree-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="skill-tree-panel">
            <button class="status-close" id="close-skill-tree">×</button>
            <div class="status-title">KỸ NĂNG</div>
            <div class="skill-xp-row">
                <div class="skill-xp-label">EXP: <span id="skill-xp-text">0/0</span></div>
                <div class="skill-xp-bar"><div class="skill-xp-fill" id="skill-xp-fill"></div></div>
            </div>
            <div class="skill-tabs">
                <div class="skill-tab active" data-tab="passive">Passive</div>
                <div class="skill-tab" data-tab="active">Active</div>
                <div class="skill-tab" data-tab="job">Job</div>
            </div>
            <div class="skill-list" id="skill-tree-list"></div>
            <div class="skill-footer">Rune Stones: <span id="rune-stone-count">0</span></div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-skill-tree').addEventListener('click', () => {
        modal.classList.add('hidden');
        document.getElementById('modal-overlay').classList.add('hidden');
    });

    const panel = modal.querySelector('.skill-tree-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    modal.querySelectorAll('.skill-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            modal.querySelectorAll('.skill-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            updateSkillTreeDisplay();
        });
    });

    return modal;
}

function updateSkillTreeDisplay() {
    const container = document.getElementById('skill-tree-list');
    if (!container) return;

    const activeTab = document.querySelector('.skill-tab.active');
    const tab = activeTab ? activeTab.getAttribute('data-tab') : 'passive';

    const runeCountEl = document.getElementById('rune-stone-count');
    if (runeCountEl) runeCountEl.textContent = gameState.resources.runeStones;

    const xpTextEl = document.getElementById('skill-xp-text');
    const xpFillEl = document.getElementById('skill-xp-fill');
    const level = gameState.player.level;
    const currentExp = gameState.resources.exp;
    const nextThreshold = getExpThreshold(level);
    if (xpTextEl) xpTextEl.textContent = `${currentExp}/${nextThreshold}`;
    if (xpFillEl) xpFillEl.style.width = `${Math.min(100, Math.floor((currentExp / nextThreshold) * 100))}%`;

    const unlocked = gameState.player.skillsUnlocked;

    const skills = skillDefinitions[tab] || [];
    container.innerHTML = skills.map(skill => {
        const isUnlocked = hasSkill(skill.id);
        let unlockText = '';

        if (isUnlocked) {
            unlockText = 'Đã mở khóa';
        } else if (skill.unlockType === 'promotion') {
            unlockText = gameState.player.promoted ? 'Mở khi đạt level tương ứng' : 'Mở sau khi chuyển chức';
        } else if (skill.unlockType === 'job' && skill.unlockLevel) {
            unlockText = `Mở khi Lv ${skill.unlockLevel}`;
        } else if (skill.unlockType === 'rune') {
            unlockText = `Mở bằng Rune (${skill.runeCost || 1})`;
        } else if (skill.unlockLevel) {
            unlockText = `Mở khi Lv ${skill.unlockLevel}`;
        } else {
            unlockText = 'Chưa mở';
        }

        const canUnlock = !isUnlocked && tab === 'active' && skill.unlockType === 'rune' && gameState.resources.runeStones >= (skill.runeCost || 1);
        const unlockButton = canUnlock ? `<button class="skill-unlock" data-skill="${skill.id}">Unlock (${skill.runeCost || 1} Rune)</button>` : '';

        const icon = getSkillIcon(skill);
        const levelBadge = !isUnlocked && skill.unlockLevel ? `<span class="skill-badge level">Lv ${gameState.player.level}/${skill.unlockLevel}</span>` : '';
        const progressBar = !isUnlocked && skill.unlockLevel ? `<div class="skill-progress"><div class="skill-progress-fill" style="width: ${Math.min(100, Math.floor((gameState.player.level / skill.unlockLevel) * 100))}%;"></div></div>` : '';

        return `
            <div class="skill-entry ${isUnlocked ? 'unlocked' : 'locked'}">
                <div class="skill-header">
                    <div class="skill-icon">${icon}</div>
                    <div class="skill-name">${skill.name}</div>
                </div>
                <div class="skill-desc">${skill.description}</div>
                <div class="skill-status">${unlockText} ${levelBadge}</div>
                ${progressBar}
                ${unlockButton}
            </div>
        `;
    }).join('');

    // Attach unlock button listeners
    container.querySelectorAll('.skill-unlock').forEach(btn => {
        btn.addEventListener('click', () => {
            const skillId = btn.getAttribute('data-skill');
            unlockActiveSkill(skillId);
        });
    });
}

function unlockActiveSkill(skillId) {
    const skill = skillDefinitions.active.find(s => s.id === skillId);
    if (!skill) return;
    const cost = skill.runeCost || 1;
    if (gameState.resources.runeStones < cost) {
        alert('🔮 Không đủ Rune Stone!');
        return;
    }
    gameState.resources.runeStones -= cost;
    unlockSkill(skillId);
    updateDisplay();
    updateSkillTreeDisplay();
    alert(`✅ Đã mở khóa kỹ năng: ${skill.name}`);
}

// Close skill tree modal (use overlay close)
function closeSkillTreeModal() {
    const modal = document.getElementById('skill-tree-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Update the battle skill selection to show unlocked active/job skills
function updateSkillSelectionDisplay() {
    const container = document.getElementById('skills-grid');
    if (!container) return;

    const skillIds = getUnlockedBattleSkills();
    if (!skillIds.length) {
        container.innerHTML = `<div class="skill-item">Bạn chưa mở khóa Kỹ năng nào. Hãy mở khóa chúng trong bảng Skills.</div>`;
        return;
    }

    const playerMp = gameState.player.mp;
    container.innerHTML = skillIds.map(id => {
        const skill = [...skillDefinitions.active, ...skillDefinitions.job].find(s => s.id === id);
        if (!skill) return '';

        const canUse = playerMp >= (skill.mpCost || 0);
        return `
            <div class="skill-item">
                <button class="skill-btn" data-skill="${skill.id}" ${!canUse ? 'disabled' : ''}>
                    <div class="skill-icon">✨</div>
                    <div class="skill-name">${skill.name}</div>
                    <div class="skill-desc">${skill.description}</div>
                    ${skill.mpCost ? `<div class="skill-cost">MP: ${skill.mpCost}</div>` : ''}
                    ${!canUse ? `<div class="skill-note">Không đủ MP</div>` : ''}
                </button>
            </div>
        `;
    }).join('');

    // bind buttons
    container.querySelectorAll('.skill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const skillId = btn.getAttribute('data-skill');
            selectSkill(skillId);
        });
    });
}

// Ensure skills stay in sync when opening battle
function openSkillSelection() {
    if (!gameState.battle.isInBattle) return;

    let modal = document.getElementById('skill-selection-modal');
    if (!modal) {
        modal = createSkillSelectionModal();
    }
    refreshSkillUnlocks();
    updateSkillSelectionDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function createSkillSelectionModal() {
    const modal = document.createElement('div');
    modal.id = 'skill-selection-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-skill-selection-panel">×</button>
            <div class="status-title">KỸ NĂNG</div>
            <div class="skill-selection-instructions">Chọn kỹ năng bạn muốn sử dụng trong trận chiến.</div>
            <div class="skills-grid" id="skills-grid"></div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-skill-selection-panel').addEventListener('click', closeSkillSelection);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Close skill selection modal
function closeSkillSelection() {
    const modal = document.getElementById('skill-selection-modal');
    if (modal) modal.classList.add('hidden');

    // Only hide overlay if there are no other open modals
    const anyOpen = Array.from(document.querySelectorAll('.modal')).some(m => !m.classList.contains('hidden'));
    if (!anyOpen) {
        document.getElementById('modal-overlay').classList.add('hidden');
    }
}

// Select and use a skill
function selectSkill(skillId) {
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;

    const allSkills = [...skillDefinitions.active, ...skillDefinitions.job];
    const skill = allSkills.find(s => s.id === skillId);
    if (!skill) return;

    const player = gameState.player;
    if (skill.mpCost) {
        if (player.mp < skill.mpCost) {
            alert('❌ Không đủ MP!');
            return;
        }
        player.mp -= skill.mpCost;
    }

    // Apply skill effects (basic implementation)
    const enemy = gameState.battle.currentEnemy;
    const playerStats = getPlayerCombatStats();

    const baseDamage = calculateDamage(
        { STR: playerStats.STR, PER: playerStats.PER, ATK: playerStats.ATK },
        { EnemyDefense: enemy.EnemyDefense }
    ).damage;

    let damage = baseDamage;
    if (gameState.battle.playerDamageMultiplier) {
        damage = Math.ceil(damage * gameState.battle.playerDamageMultiplier);
    }
    let logExtra = '';

    if (skill.id === 'bloodlust') {
        damage = Math.floor(baseDamage * 1.5);
        logExtra = ' (Bloodlust)';
    } else if (skill.id === 'quicksilver') {
        // Two quick strikes
        damage = Math.floor(baseDamage * 0.75);
        for (let i = 0; i < 2; i++) {
            enemy.hp -= damage;
            addBattleLog(`⚡ ${skill.name} (${i + 1}/2): ${damage} sát thương`);
            if (enemy.hp <= 0) break;
        }
        closeSkillSelection();
        if (enemy.hp <= 0) {
            handleBattleVictory();
            return;
        }
        updateBattleDisplay();
        setTimeout(() => {
            if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
            enemyCounterAttack();
        }, 1000);
        return;
    } else if (skill.id === 'mutilation') {
        damage = Math.floor(baseDamage * 2.5);
    } else if (skill.id === 'dagger_rush') {
        damage = Math.floor(baseDamage * 0.7);
        // apply 3 hits
        for (let i = 0; i < 3; i++) {
            enemy.hp -= damage;
            addBattleLog(`✨ ${skill.name} (${i + 1}/3): ${damage} sát thương`);
            if (enemy.hp <= 0) break;
        }
        closeSkillSelection();
        if (enemy.hp <= 0) {
            handleBattleVictory();
            return;
        }
        updateBattleDisplay();
        setTimeout(() => {
            if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
            enemyCounterAttack();
        }, 1000);
        return;
    } else if (skill.id === 'stealth') {
        gameState.battle.stealthActive = true;
        addBattleLog(`🕵️‍♂️ ${skill.name}: Bạn tránh được cú đánh tiếp theo!`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'rulers_authority') {
        gameState.battle.enemyDamageMultiplier = 0.7;
        gameState.battle.enemyDamageBuffTurns = 3;
        addBattleLog(`👑 ${skill.name}: Giảm sát thương địch trong 3 lượt.`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'dragons_fear') {
        // Reduce enemy damage for a few turns
        gameState.battle.enemyDamageMultiplier = 0.75;
        gameState.battle.enemyDamageBuffTurns = 3;
        addBattleLog(`🐉 ${skill.name}: Kẻ địch sợ hãi, giảm sát thương trong 3 lượt.`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'shadow_extraction') {
        gameState.battle.shadowSoldier = { damage: 10, turns: 5 };
        addBattleLog(`🗡️ ${skill.name}: Triệu hồi binh lính bóng tối!`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'shadow_preservation') {
        gameState.battle.shadowRegenTurns = 5;
        addBattleLog(`🛡️ ${skill.name}: Tự hồi HP trong 5 lượt.`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'shadow_exchange') {
        const swap = Math.min(player.hp, enemy.hp);
        player.hp += swap;
        enemy.hp -= swap;
        addBattleLog(`🔄 ${skill.name}: Hoán đổi ${swap} HP với kẻ địch.`);
    } else if (skill.id === 'monarchs_domain') {
        gameState.battle.monarchDomainTurns = 3;
        addBattleLog(`👑 ${skill.name}: Tăng sức mạnh và giảm sát thương trong 3 lượt.`);
    }

    enemy.hp -= damage;
    addBattleLog(`✨ ${skill.name}: ${damage} sát thương${logExtra}`);

    closeSkillSelection();

    if (enemy.hp <= 0) {
        handleBattleVictory();
        return;
    }

    updateBattleDisplay();
    setTimeout(() => {
        if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
        enemyCounterAttack();
    }, 1000);
}

function enemyCounterAttack() {
    const player = gameState.player;
    const enemy = gameState.battle.currentEnemy;

    if (!enemy) return;

    if (gameState.battle.stealthActive) {
        addBattleLog('🕵️‍♂️ Bạn tránh được đòn tấn công nhờ Stealth!');
        gameState.battle.stealthActive = false;
        return;
    }

    const playerStats = getPlayerCombatStats();
    let enemyDamageResult = calculateDamage(
        { STR: Math.floor(enemy.STR * 0.8), PER: Math.floor(enemy.PER * 0.8), ATK: Math.floor(enemy.ATK * 0.8) },
        { EnemyDefense: playerStats.Defense }
    );

    let damage = enemyDamageResult.damage;
    if (gameState.battle.enemyDamageMultiplier) {
        damage = Math.ceil(damage * gameState.battle.enemyDamageMultiplier);
    }
    damage = applyPassiveDamageReduction(damage);

    player.hp -= damage;
    addBattleLog(`💢 ${enemy.name} tấn công: ${damage} sát thương`);

    applyPassiveAfterDamage();

    if (!checkPlayerDeath()) {
        document.getElementById('battle-attack-btn').disabled = false;
        document.getElementById('battle-skills-btn').disabled = false;
    } else {
        document.getElementById('battle-attack-btn').disabled = true;
        document.getElementById('battle-skills-btn').disabled = true;
    }

    if (gameState.battle.enemyDamageBuffTurns > 0) {
        gameState.battle.enemyDamageBuffTurns -= 1;
        if (gameState.battle.enemyDamageBuffTurns === 0) {
            gameState.battle.enemyDamageMultiplier = 1;
        }
    }

    if (gameState.battle.shadowSoldier && gameState.battle.shadowSoldier.turns > 0) {
        enemy.hp -= gameState.battle.shadowSoldier.damage;
        addBattleLog(`👥 Binh lính bóng tối gây ${gameState.battle.shadowSoldier.damage} sát thương`);
        gameState.battle.shadowSoldier.turns -= 1;
    }

    if (gameState.battle.shadowRegenTurns > 0) {
        const heal = Math.ceil(gameState.player.maxHp * 0.05);
        gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + heal);
        addBattleLog(`✨ Shadow Preservation hồi ${heal} HP`);
        gameState.battle.shadowRegenTurns -= 1;
    }

    if (gameState.battle.monarchDomainTurns > 0) {
        gameState.battle.monarchDomainTurns -= 1;
        if (gameState.battle.monarchDomainTurns === 0) {
            gameState.battle.playerDamageMultiplier = 1;
            gameState.battle.enemyDamageMultiplier = 1;
        }
    }

    updateBattleDisplay();
}


// Update profile display
function updateProfileDisplay() {
    const p = gameState.player;
    
    // Level
    document.getElementById('player-level-name').textContent = p.level;
    // Job and title on right
    document.getElementById('player-job').textContent = p.job || 'None';
    document.getElementById('player-title').textContent = p.title || 'None';
    // Rank
    document.getElementById('player-rank').textContent = p.rank || 'E';
    
    // HP and MP bars
    const hpPercent = (p.hp / p.maxHp) * 100;
    const mpPercent = (p.mp / p.maxMp) * 100;
    
    document.getElementById('hp-fill').style.width = hpPercent + '%';
    document.getElementById('mp-fill').style.width = mpPercent + '%';
    document.getElementById('hp-value').textContent = `${p.hp}/${p.maxHp}`;
    document.getElementById('mp-value').textContent = `${p.mp}/${p.maxMp}`;
    
    // display derived attributes if desired
    // optional speed display element if exists
    const speedEl = document.getElementById('speed-value');
    if (speedEl) speedEl.textContent = p.speed || 0;
    
    // Fatigue circle (circumference = 2*π*r = 2*π*25 ≈ 157)
    const circumference = 157;
    const fatigueOffset = (p.fatigue / 100) * circumference;
    document.getElementById('fatigue-circle').style.strokeDashoffset = fatigueOffset;
    
    // Stats
    const equipBonus = getEquipmentBonuses();
    const formatStat = (base, bonus) => {
        if (!bonus) return `${base}`;
        return `${base} (+${bonus})`;
    };

    document.getElementById('str-value').textContent = formatStat(p.stats.str, equipBonus.str);
    document.getElementById('agi-value').textContent = formatStat(p.stats.agi, equipBonus.agi);
    document.getElementById('per-value').textContent = formatStat(p.stats.per, equipBonus.per);
    document.getElementById('vit-value').textContent = formatStat(p.stats.vit, equipBonus.vit);
    document.getElementById('int-value').textContent = formatStat(p.stats.int, equipBonus.int);

    const sv = document.getElementById('speed-value');
    if (sv) sv.textContent = p.speed || 0;
    document.getElementById('skill-point-value').textContent = p.stats.skillPoints;

    // enable stat click if skill points available
    const stats = ['str','agi','per','vit','int'];
    stats.forEach(stat => {
        const el = document.getElementById(`${stat}-value`);
        if (!el) return;
        el.style.cursor = p.stats.skillPoints > 0 ? 'pointer' : 'default';
        el.onclick = p.stats.skillPoints > 0 ? () => {
            if (p.stats.skillPoints > 0) {
                p.stats[stat]++;
                p.stats.skillPoints--;
                recalcPlayerAttributes();
                updateProfileDisplay();
            }
        } : null;
    });
}

// Update general display
function updateDisplay() {
    document.getElementById('gold-display').textContent = gameState.resources.gold;
    document.getElementById('exp-display').textContent = gameState.resources.exp;
    document.getElementById('items-display').textContent = gameState.resources.items;
    document.getElementById('shadow-fragments-display').textContent = gameState.resources.shadowFragments;
}

// damage calculation formulas according to new system
// attacker and defender are objects with properties STR, PER, ATK / EnemyDefense
function calculateDamage(attacker, defender) {
    // 3.1 BaseAttack = STR × ATK
    const baseAttack = attacker.STR * attacker.ATK;
    // 3.2 DamageAfterDefense = max(1, BaseAttack - EnemyDefense)
    const damageAfterDefense = Math.max(1, baseAttack - (defender.EnemyDefense || 0));
    // 3.3 CritChance = min(1.0, PER × 0.0025) // using fraction
    const critChance = Math.min(1.0, attacker.PER * 0.0025);
    // 3.4 CritMultiplier = 1.5 + (PER × 0.005)
    const critMultiplier = 1.5 + (attacker.PER * 0.005);
    // roll
    const isCrit = Math.random() < critChance;
    const final = isCrit ? damageAfterDefense * critMultiplier : damageAfterDefense;
    return {
        damage: Math.floor(final),
        isCrit,
        critChance,
        critMultiplier,
        damageAfterDefense,
        baseAttack
    };
}

// Example function to apply damage to a target object and return result
function applyDamage(attacker, defender) {
    const result = calculateDamage(attacker, defender);
    defender.hp = Math.max(0, (defender.hp || 0) - result.damage);
    return result;
}

// recalc derived attributes whenever stats change
function recalcPlayerAttributes() {
    const p = gameState.player;
    const level = p.level;
    
    // Store old max values
    const oldMaxHp = p.maxHp;
    const oldMaxMp = p.maxMp;
    
    const equipBonus = getEquipmentBonuses();

    // Different HP/MP formulas for different level ranges
    if (level <= 110) {
        // Early game formula (Lv.1-110)
        p.maxHp = 100 + ((p.stats.vit + (equipBonus.vit || 0)) * 10) + (equipBonus.hp || 0);
        p.maxMp = 100 + ((p.stats.int + (equipBonus.int || 0)) * 5) + (equipBonus.mp || 0);
    } else {
        // Late game formula (Lv.111-150) - accelerated scaling
        p.maxHp = 1000 + ((level - 110) * 100) + ((p.stats.vit + (equipBonus.vit || 0)) * 300) + (equipBonus.hp || 0);
        p.maxMp = 100 + ((p.stats.int + (equipBonus.int || 0)) * 164) + (equipBonus.mp || 0);
    }
    
    // if current was at previous max, refill to new max
    if (p.hp >= oldMaxHp) {
        p.hp = p.maxHp;
    }
    // similar for mana
    if (p.mp >= oldMaxMp) {
        p.mp = p.maxMp;
    }
    // agi sets speed (includes equipment bonuses)
    p.speed = p.stats.agi + (equipBonus.agi || 0);
    // option: adjust combat template if needed
}

// Apply equipment bonuses to the player (used for max HP/MP and combat stats)
function getEquipmentBonuses() {
    const eq = gameState.player.equipment || {};
    const bonus = {
        str: 0,
        per: 0,
        agi: 0,
        vit: 0,
        int: 0,
        hp: 0,
        mp: 0,
        ATK: 0,
        defense: 0,
        damageReduction: 0,
        onHitEffects: []
    };

    Object.values(eq).forEach(item => {
        if (!item) return;
        if (item.stats) {
            Object.entries(item.stats).forEach(([key, value]) => {
                // Support legacy weaponAttack key as well as new ATK key
                if (key === 'weaponAttack') key = 'ATK';
                bonus[key] = (bonus[key] || 0) + value;
            });
        }
        // Support both single onHitEffect and array onHitEffects
        if (item.onHitEffect) {
            bonus.onHitEffects.push(item.onHitEffect);
        }
        if (item.onHitEffects) {
            if (Array.isArray(item.onHitEffects)) {
                bonus.onHitEffects.push(...item.onHitEffects);
            } else {
                bonus.onHitEffects.push(item.onHitEffects);
            }
        }
    });

    return bonus;
}

// Loot box contents
const lootTable = [
    { item: { name: 'Health Potion', type: 'consumable', icon: '🧪', effect: 'heal', value: 50 }, weight: 30 },
    { item: { name: 'Mana Potion', type: 'consumable', icon: '🔋', effect: 'mana', value: 50 }, weight: 30 },
    { item: { name: 'Sword +5', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 5 } }, weight: 10 },
    { item: { name: 'Armor +5', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 5 } }, weight: 10 },
    { item: { name: 'Gloves +3', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { PER: 3 } }, weight: 10 },
    { item: { name: 'Boots +3', type: 'equipment', subType: 'boots', icon: '👢', stats: { AGI: 3 } }, weight: 5 },
    { item: { name: 'Rare Gem', type: 'other', icon: '💎', special: true }, weight: 5 }
];

function openLootBox(itemId) {
    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const lootBox = inv[index];
    if (lootBox.name !== 'Random Loot Box') return;

    // Remove loot box
    inv.splice(index, 1);

    // Calculate total weight
    const totalWeight = lootTable.reduce((sum, entry) => sum + entry.weight, 0);

    // Random select
    let random = Math.random() * totalWeight;
    let selectedItem = null;
    for (const entry of lootTable) {
        random -= entry.weight;
        if (random <= 0) {
            selectedItem = { ...entry.item };
            break;
        }
    }

    if (!selectedItem) selectedItem = lootTable[0].item; // Fallback

    // Assign unique id
    selectedItem.id = Date.now() + Math.random();

    // Add to inventory
    inv.push(selectedItem);

    // Show notification
    alert(`🎁 Bạn đã mở Loot Box và nhận được: ${selectedItem.name}!`);

    // Update display
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    updateDisplay();
}

function useConsumable(itemId) {
    if (gameState.battle.inPromotionDungeon) {
        alert('❌ Không thể sử dụng potion trong hầm ngục chuyển chức!');
        return;
    }

    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const item = inv[index];
    if (item.type !== 'consumable') return;

    // Apply effect
    if (item.effect === 'heal') {
        gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + item.value);
        alert(`🧪 Sử dụng ${item.name}: Hồi phục ${item.value} HP!`);
    } else if (item.effect === 'mana') {
        gameState.player.mp = Math.min(gameState.player.maxMp, gameState.player.mp + item.value);
        alert(`🔋 Sử dụng ${item.name}: Hồi phục ${item.value} MP!`);
    } else {
        alert('Hiệu ứng chưa được hỗ trợ.');
        return;
    }

    // Remove item
    inv.splice(index, 1);

    // Update displays
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    updateDisplay();
}

function useItemById(itemId) {
    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const item = inv[index];

    if (item.type === 'equipment') {
        equipItemById(itemId);
    } else if (item.type === 'consumable') {
        useConsumable(itemId);
    } else if (item.type === 'other') {
        if (item.name === 'Random Loot Box') {
            openLootBox(itemId);
        } else {
            // Other items
            alert('Không thể sử dụng vật phẩm này.');
        }
    }
}

function equipItemById(itemId) {
    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const item = inv[index];
    if (item.type !== 'equipment') return;

    const slot = item.subType;
    const currentlyEquipped = gameState.player.equipment[slot];

    // Remove from inventory
    inv.splice(index, 1);

    // If something is already equipped, return it to inventory
    if (currentlyEquipped) {
        inv.push(currentlyEquipped);
    }

    gameState.player.equipment[slot] = item;
    recalcPlayerAttributes();
    updateEquipmentDisplay();
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
}

function unequipItem(slot) {
    const item = gameState.player.equipment[slot];
    if (!item) return;

    // Prevent unequipping if inventory is full
    if (gameState.player.inventory.length >= 24) {
        alert('🎒 Kho đồ đã đầy. Vui lòng giải phóng chỗ trước khi tháo trang bị.');
        return;
    }

    gameState.player.inventory.push(item);
    gameState.player.equipment[slot] = null;
    recalcPlayerAttributes();
    updateEquipmentDisplay();
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
}

function getPlayerCombatStats() {
    const baseStats = getStatsByLevel(gameState.player.level);
    const playerStats = gameState.player.stats || {};
    const equipment = getEquipmentBonuses();

    // Ensure player-allocated stats are respected (take the higher value)
    const str = Math.max(baseStats.str, playerStats.str || 0);
    const per = Math.max(baseStats.per, playerStats.per || 0);
    const agi = Math.max(baseStats.agi, playerStats.agi || 0);
    const vit = Math.max(baseStats.vit, playerStats.vit || 0);
    const intl = Math.max(baseStats.int, playerStats.int || 0);

    // Base combat stats rely on level scaling and allocated stats; equipment adds on top
    const stats = {
        STR: str + (equipment.str || 0),
        PER: per + (equipment.per || 0),
        AGI: agi + (equipment.agi || 0),
        INT: intl + (equipment.int || 0),
        ATK: 5 + (equipment.ATK || 0),
        // Defense is derived from VIT but equipment can add a flat defense bonus
        Defense: (vit + (equipment.vit || 0)) * 2 + (equipment.defense || 0)
    };

    // Apply passive skills impacting combat stats
    if (hasSkill('advanced_dagger_techniques')) {
        stats.ATK = Math.ceil(stats.ATK * 1.33);
    }

    return stats;
}

// Applies status effects on the enemy every turn (called at the start of player's next action)
function processEnemyStatusEffects() {
    const status = gameState.battle.enemyStatus || [];
    if (!status.length) return;

    const enemy = gameState.battle.currentEnemy;
    if (!enemy) return;

    // Reset stun flag every turn (recomputed by effects)
    gameState.battle.enemyStunned = false;

    const remaining = [];
    status.forEach(effect => {
        if (effect.duration <= 0) return;

        // Stun effect: prevent enemy counterattack for a turn
        if (effect.type === 'stun') {
            gameState.battle.enemyStunned = true;
            addBattleLog(`⚡ Địch bị choáng, bỏ lỡ lượt! (${effect.duration} lượt)`);
        }

        const dmg = effect.damagePerTurn || 0;
        if (dmg > 0) {
            enemy.hp = Math.max(0, enemy.hp - dmg);
            addBattleLog(`🩸 [${effect.type}] +${dmg} damage (${effect.duration} lượt còn lại)`);
        }

        effect.duration -= 1;
        if (effect.duration > 0) {
            remaining.push(effect);
        }
    });

    gameState.battle.enemyStatus = remaining;

    // If enemy died from status effects, trigger victory
    if (enemy.hp <= 0) {
        handleBattleVictory();
    }
}

// leveling
function levelUp() {
    const p = gameState.player;
    
    // Check level cap from main quest progress
    const levelCap = gameState.mainQuests.levelCap;
    if (p.level >= levelCap) {
        addBattleLog(`🔒 Bạn đã đạt giới hạn level ${levelCap}. Hãy tiếp tục cốt truyện để mở khóa!`);
        return;
    }
    
    p.level += 1;
    // Clamp to max level based on quest progress
    p.level = Math.min(levelCap, p.level);
    // Update rank based on new level
    updatePlayerRankByLevel();
    // Unlock any new passive/job skills
    refreshSkillUnlocks();
    // restore resources
    recalcPlayerAttributes();
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.fatigue = 0;
    // maybe give skill point
    p.stats.skillPoints += 5;
    
    // Grant keystone at Lv. 40
    if (p.level === 40 && levelCap >= 40) {
        if (grantKeystone('promotion')) {
            alert('🔓 Bạn đã nhận được Chìa Khóa Hầm Ngục Chuyển Chức! Hãy kiểm tra mục "Keystone Dungeons"');
        }
    }
    
    updateProfileDisplay();
    updateDisplay();
}

// Update player rank based on their level
function updatePlayerRankByLevel() {
    const rankInfo = getRankByLevel(gameState.player.level);
    gameState.player.rank = rankInfo.key.includes('-') ? rankInfo.key.replace('-', ' ') : rankInfo.key;
}

// Grant keystone to player
function grantKeystone(keystoneType) {
    if (!gameState.keystones.available.includes(keystoneType)) {
        gameState.keystones.available.push(keystoneType);
        updateKeystoneStatus();
        return true;
    }
    return false;
}

// Update keystone tile status
function updateKeystoneStatus() {
    const keystoneBtn = document.getElementById('keystone-btn');
    const keystoneDesc = document.getElementById('keystone-desc');
    if (!keystoneBtn || !keystoneDesc) return;
    
    if (gameState.keystones.available.length === 0) {
        keystoneBtn.classList.remove('unlocked');
        keystoneDesc.textContent = '🔒 Locked - No Keys';
    } else {
        keystoneBtn.classList.add('unlocked');
        keystoneDesc.textContent = `🔑 ${gameState.keystones.available.length} Key(s)`;
    }
}

function addGold(amount) {
    gameState.resources.gold += amount;
    updateDisplay();
}

function getExpThreshold(level) {
    // Progressive EXP requirements that increase with level
    if (level <= 50) {
        return 100 * level;
    } else if (level <= 100) {
        return 150 * level;
    } else if (level <= 130) {
        return 250 * level;
    } else {
        // Levels 131-150: even higher scaling
        return 400 * level;
    }
}

function addExp(amount) {
    gameState.resources.exp += amount;
    updateDisplay();
    // Check if current exp passes the threshold and level up if needed
    while (true) {
        const threshold = getExpThreshold(gameState.player.level);
        if (gameState.resources.exp >= threshold) {
            gameState.resources.exp -= threshold;
            levelUp();
        } else {
            break;
        }
    }
}

function addShadowFragments(amount) {
    gameState.resources.shadowFragments += amount;
    updateDisplay();
}

function addRuneStones(amount) {
    gameState.resources.runeStones += amount;
    updateDisplay();
}

// Add an item to the player's inventory and refresh the bag if open
function addItem(item) {
    if (!item.id) {
        item.id = Date.now() + Math.random();
    }
    gameState.player.inventory.push(item);
    // keep item count in header
    gameState.resources.items = gameState.player.inventory.length;
    updateDisplay();
    // if bag modal is visible, update its grid (preserve current filter)
    const bagModal = document.getElementById('bag-modal');
    if (bagModal && !bagModal.classList.contains('hidden')) {
        // determine active category
        const active = document.querySelector('.tab.active');
        const cat = active ? active.getAttribute('data-cat') : 'all';
        updateBagDisplay(cat);
    }
}

// Special quest item definitions (auto-granted by main quests)
const specialQuestItems = {
    "Kasaka's Venom Fang": {
        name: "Kasaka's Venom Fang",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'dagger',
        rank: 'C',
        icon: '🔪',
        stats: { ATK: 25 },
        onHitEffects: [
            { type: 'bleed', damagePerTurn: 6, duration: 2, chance: 0.5 },
            { type: 'stun', duration: 1, chance: 0.3 }
        ]
    }
};

function damagePlayer(amount) {
    gameState.player.hp = Math.max(0, gameState.player.hp - amount);
    updateProfileDisplay();
    checkPlayerDeath();
}

function healPlayer(amount) {
    gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + amount);
    updateProfileDisplay();
}

function setPlayerFatigue(value) {
    gameState.player.fatigue = Math.max(0, Math.min(100, value));
    updateProfileDisplay();
}

// ========== POWER RATING DISPLAY HELPERS ==========

// Get current hunter rank info
function getCurrentHunterInfo() {
    const level = gameState.player.level;
    const rankInfo = getRankByLevel(level);
    const powerIndex = getHunterPowerIndex(level);
    return {
        level,
        rank: rankInfo.rankName,
        rankKey: rankInfo.key,
        powerIndex,
        minLv: rankInfo.minLv,
        maxLv: rankInfo.maxLv
    };
}

// Get power rating description
function getPowerRatingDescription(rankKey) {
    const descriptions = {
        'E': 'Thợ săn yếu nhất. Thường phải tránh các cuộc đụng độ.',
        'D': 'Thợ săn trung bình. Có thể xử lý các nhiệm vụ cơ bản.',
        'C': 'Thợ săn lành nghề. Có khả năng đáng kể trong chiến đấu.',
        'B': 'Thợ săn mạnh. Có thể đối mặt với các nhiệm vụ nguy hiểm. Lv.40 mở hầm ngục chuyển chức.',
        'A-Low': 'Thợ săn A-Rank cấp thấp. Sức mạnh vượt trội.',
        'A-Mid': 'Thợ săn A-Rank cấp trung bình. Sức mạnh nổi bật.',
        'A-High': 'Thợ săn A-Rank cấp cao. Cấp độ quốc tế.',
        'S-Low': 'Thợ săn S-Rank cấp thấp. Quá nhân loại.',
        'S-Mid': 'Thợ săn S-Rank cấp trung bình. Sức mạnh tuyệt vời.',
        'S-High': 'Thợ săn S-Rank cấp cao. Đỉnh cao của nhân loại.',
        'S-Top10': 'Top 10 thợ săn S-Rank trên thế giới. Huyền thoại sống.',
        'National': 'Thợ săn cấp quốc gia. Sự tồn tại của họ là tài sản quốc gia.'
    };
    return descriptions[rankKey] || 'Không xác định';
}

// Get monster difficulty comparison
function getMonsterPowerInfo(rank, type = 'normal') {
    const rankInfo = rankTable[rank];
    if (!rankInfo) return null;
    
    const hunterMaxStats = getHunterPowerIndex(rankInfo.maxLv);
    const multiplier = type === 'boss' ? 5 : 1.5;
    const monsterStats = Math.floor(hunterMaxStats * multiplier);
    
    return {
        rank: rankInfo.rankName,
        hunterStats: hunterMaxStats,
        monsterStats,
        type: type === 'boss' ? 'Boss' : 'Quái vật thường',
        multiplier: multiplier + 'x'
    };
}

// Add a new commander
function addCommander(name, level = 1, rank = 'F', icon = '⚔️') {
    const commander = {
        id: gameState.commanders.length + 1,
        name: name,
        level: level,
        rank: rank,
        icon: icon
    };
    gameState.commanders.push(commander);
    
    // Update list if modal is open
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal && !commandersModal.classList.contains('hidden')) {
        updateCommandersList();
    }
    
    return commander;
}

// Remove a commander
function removeCommander(commanderId) {
    gameState.commanders = gameState.commanders.filter(cmd => cmd.id !== commanderId);
    updateCommandersList();
}

// Combat helper
function fight(attacker, defender) {
    const res = applyDamage(attacker, defender);
    console.log(`${attacker.name} hits ${defender.name} for ${res.damage}${res.isCrit ? ' (CRIT!)' : ''}`);
    return res;
}

// example usage (can be called from console)
// fight(playerCombat, exampleEnemies.minion);
// fight(playerCombat, exampleEnemies.boss);

// Parse quests from README.md content
const readmeContent = `Solo Leveling Quest list`;

function parseQuests(content) {
    const lines = content.split('\n');
    const quests = [];
    let currentArc = '';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('ARC ')) {
            currentArc = line;
        } else if (line.match(/^\d+\s+MQ|SQ|HQ/)) {
            const parts = line.split('\t');
            if (parts.length >= 6) {
                quests.push({
                    arc: currentArc,
                    level: parseInt(parts[0]),
                    id: parts[1],
                    name: parts[2],
                    description: parts[3],
                    requirement: parts[4],
                    reward: parts[5]
                });
            }
        }
    }
    return quests;
}

const quests = parseQuests(readmeContent);

// fallback elements for any legacy code that may still use them
const statsDiv = document.getElementById('stats') ? document.getElementById('stats') : {innerHTML: ''};
const inventoryDiv = document.getElementById('inventory') ? document.getElementById('inventory') : {innerHTML: ''};

// legacy canvas/battle/map section removed
