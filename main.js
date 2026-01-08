// ============================================
// GAME CONSTANTS
// ============================================
const GRID_SIZE = 6;
const TILE_SIZE = 100;
const MAX_POKEMON_PER_TEAM = 3;

// ============================================
// POKEMON TEMPLATES
// ============================================
const POKEMON_TEMPLATES = {
    pikachu: {
        name: 'Pikachu',
        maxHp: 100,
        moveRange: 3,
        attackRange: 1,
        attackDamage: 25,
        special: {
            name: 'Thunder',
            damage: 50,
            range: 2,
            cooldown: 3,
        },
        color: '#FFD700'
    },
    charmander: {
        name: 'Charmander',
        maxHp: 120,
        moveRange: 2,
        attackRange: 1,
        attackDamage: 30,
        special: {
            name: 'Flamethrower',
            damage: 60,
            range: 2,
            cooldown: 3,
        },
        color: '#FF4500'
    },
    squirtle: {
        name: 'Squirtle',
        maxHp: 130,
        moveRange: 2,
        attackRange: 1,
        attackDamage: 20,
        special: {
            name: 'Water Gun',
            damage: 45,
            range: 3,
            cooldown: 2,
        },
        color: '#4169E1'
    }
};

// ============================================
// GAME STATE
// ============================================
const game = {
    canvas: null,
    ctx: null,
    playerTeam: [],
    enemyTeam: [],
    currentTurn: 'player', // 'player' or 'enemy'
    selectedPokemon: null,
    highlightedTiles: [],
    actionMode: null, // null, 'move', 'attack', 'special'
};

// ============================================
// INITIALIZATION
// ============================================
function init() {
    game.canvas = document.getElementById('gameCanvas');
    game.ctx = game.canvas.getContext('2d');

    // Create player team (bottom of grid)
    game.playerTeam = [
        createPokemon('pikachu', 1, 5, 'player'),
        createPokemon('charmander', 2, 5, 'player'),
        createPokemon('squirtle', 3, 5, 'player'),
    ];

    // Create enemy team (top of grid)
    game.enemyTeam = [
        createPokemon('pikachu', 1, 0, 'enemy'),
        createPokemon('charmander', 2, 0, 'enemy'),
        createPokemon('squirtle', 3, 0, 'enemy'),
    ];

    // Set up input
    game.canvas.addEventListener('click', handleClick);

    // Initial draw
    draw();
}

function createPokemon(templateName, x, y, team) {
    const template = POKEMON_TEMPLATES[templateName];
    return {
        ...template,
        x,
        y,
        team,
        hp: template.maxHp,
        specialCooldown: 0,
        hasActed: false,
    };
}

// ============================================
// RENDERING
// ============================================
function draw() {
    const ctx = game.ctx;
    ctx.clearRect(0, 0, game.canvas.width, game.canvas.height);

    drawGrid();
    drawHighlightedTiles();
    drawPokemon();
    drawUI();
}

function drawGrid() {
    const ctx = game.ctx;
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;

    for (let x = 0; x <= GRID_SIZE; x++) {
        ctx.beginPath();
        ctx.moveTo(x * TILE_SIZE, 0);
        ctx.lineTo(x * TILE_SIZE, GRID_SIZE * TILE_SIZE);
        ctx.stroke();
    }

    for (let y = 0; y <= GRID_SIZE; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * TILE_SIZE);
        ctx.lineTo(GRID_SIZE * TILE_SIZE, y * TILE_SIZE);
        ctx.stroke();
    }
}

function drawHighlightedTiles() {
    const ctx = game.ctx;

    for (const tile of game.highlightedTiles) {
        ctx.fillStyle = tile.color;
        ctx.fillRect(
            tile.x * TILE_SIZE,
            tile.y * TILE_SIZE,
            TILE_SIZE,
            TILE_SIZE
        );
    }
}

function drawPokemon() {
    const ctx = game.ctx;
    const allPokemon = [...game.playerTeam, ...game.enemyTeam];

    for (const pokemon of allPokemon) {
        if (pokemon.hp <= 0) continue;

        const centerX = pokemon.x * TILE_SIZE + TILE_SIZE / 2;
        const centerY = pokemon.y * TILE_SIZE + TILE_SIZE / 2;

        // Draw circle for Pokemon
        ctx.fillStyle = pokemon.color;
        if (pokemon === game.selectedPokemon) {
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 4;
        } else {
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
        }

        ctx.beginPath();
        ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw HP bar
        const hpBarWidth = 60;
        const hpBarHeight = 8;
        const hpBarX = centerX - hpBarWidth / 2;
        const hpBarY = centerY + 40;

        ctx.fillStyle = '#000';
        ctx.fillRect(hpBarX, hpBarY, hpBarWidth, hpBarHeight);

        const hpPercent = pokemon.hp / pokemon.maxHp;
        ctx.fillStyle = hpPercent > 0.5 ? '#0f0' : hpPercent > 0.25 ? '#ff0' : '#f00';
        ctx.fillRect(hpBarX, hpBarY, hpBarWidth * hpPercent, hpBarHeight);

        // Draw name
        ctx.fillStyle = '#FFF';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pokemon.name.substring(0, 4), centerX, centerY - 45);

        // Show acted status
        if (pokemon.hasActed && pokemon.team === game.currentTurn) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawUI() {
    // Update info display
    document.getElementById('turnInfo').textContent =
        `Turn: ${game.currentTurn === 'player' ? 'Player' : 'Enemy'}`;

    if (game.selectedPokemon) {
        const p = game.selectedPokemon;
        document.getElementById('selectedInfo').textContent =
            `${p.name} | HP: ${p.hp}/${p.maxHp} | Special CD: ${p.specialCooldown}`;
    } else {
        document.getElementById('selectedInfo').textContent =
            game.currentTurn === 'player'
                ? 'Click your Pokémon to select, then click action'
                : 'Enemy is thinking...';
    }
}

// ============================================
// INPUT HANDLING
// ============================================
function handleClick(event) {
    if (game.currentTurn !== 'player') return;

    const rect = game.canvas.getBoundingClientRect();
    const clickX = Math.floor((event.clientX - rect.left) / TILE_SIZE);
    const clickY = Math.floor((event.clientY - rect.top) / TILE_SIZE);

    // If we're in action mode, try to execute action
    if (game.actionMode && game.selectedPokemon) {
        executeAction(clickX, clickY);
        return;
    }

    // Try to select a Pokemon
    const clickedPokemon = findPokemonAt(clickX, clickY);

    if (clickedPokemon && clickedPokemon.team === 'player' && !clickedPokemon.hasActed) {
        selectPokemon(clickedPokemon);
    } else if (game.selectedPokemon) {
        // Show action menu
        showActionMenu(clickX, clickY);
    }
}

function selectPokemon(pokemon) {
    game.selectedPokemon = pokemon;
    game.highlightedTiles = [];
    game.actionMode = null;
    draw();
}

function showActionMenu(clickX, clickY) {
    const p = game.selectedPokemon;

    // Simple logic: if clicked empty tile in move range, move
    // If clicked enemy in attack range, attack
    // Otherwise show move range

    const distance = Math.abs(clickX - p.x) + Math.abs(clickY - p.y);
    const target = findPokemonAt(clickX, clickY);

    if (target && target.team === 'enemy' && distance <= p.attackRange) {
        // Basic attack
        attack(p, target);
    } else if (target && target.team === 'enemy' &&
               distance <= p.special.range && p.specialCooldown === 0) {
        // Special attack
        specialAttack(p, target);
    } else if (!target && distance <= p.moveRange) {
        // Move
        movePokemon(p, clickX, clickY);
    } else {
        // Show move range
        showMoveRange(p);
    }
}

function showMoveRange(pokemon) {
    game.highlightedTiles = [];

    for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
            const distance = Math.abs(x - pokemon.x) + Math.abs(y - pokemon.y);

            if (distance <= pokemon.moveRange && !findPokemonAt(x, y)) {
                game.highlightedTiles.push({ x, y, color: 'rgba(0, 255, 0, 0.3)' });
            }
        }
    }

    draw();
}

function executeAction(clickX, clickY) {
    // This is a simplified version - action is determined in showActionMenu
    game.actionMode = null;
    game.highlightedTiles = [];
    draw();
}

// ============================================
// GAME ACTIONS
// ============================================
function movePokemon(pokemon, targetX, targetY) {
    if (findPokemonAt(targetX, targetY)) return;

    pokemon.x = targetX;
    pokemon.y = targetY;
    pokemon.hasActed = true;

    game.selectedPokemon = null;
    game.highlightedTiles = [];

    checkEndTurn();
    draw();
}

function attack(attacker, target) {
    target.hp -= attacker.attackDamage;
    attacker.hasActed = true;

    if (target.hp < 0) target.hp = 0;

    game.selectedPokemon = null;
    game.highlightedTiles = [];

    checkEndTurn();
    checkGameOver();
    draw();
}

function specialAttack(attacker, target) {
    target.hp -= attacker.special.damage;
    attacker.specialCooldown = attacker.special.cooldown;
    attacker.hasActed = true;

    if (target.hp < 0) target.hp = 0;

    game.selectedPokemon = null;
    game.highlightedTiles = [];

    checkEndTurn();
    checkGameOver();
    draw();
}

// ============================================
// TURN MANAGEMENT
// ============================================
function checkEndTurn() {
    const currentTeam = game.currentTurn === 'player' ? game.playerTeam : game.enemyTeam;
    const allActed = currentTeam.every(p => p.hp <= 0 || p.hasActed);

    if (allActed) {
        endTurn();
    }
}

function endTurn() {
    if (game.currentTurn === 'player') {
        // Switch to enemy turn
        game.currentTurn = 'enemy';
        game.enemyTeam.forEach(p => p.hasActed = false);

        setTimeout(() => {
            executeEnemyTurn();
        }, 500);
    } else {
        // Switch to player turn
        game.currentTurn = 'player';
        game.playerTeam.forEach(p => {
            p.hasActed = false;
            if (p.specialCooldown > 0) p.specialCooldown--;
        });
    }

    draw();
}

// ============================================
// AI (VERY SIMPLE)
// ============================================
function executeEnemyTurn() {
    const activeEnemies = game.enemyTeam.filter(p => p.hp > 0 && !p.hasActed);

    if (activeEnemies.length === 0) {
        endTurn();
        return;
    }

    const enemy = activeEnemies[0];
    const targets = game.playerTeam.filter(p => p.hp > 0);

    if (targets.length === 0) {
        endTurn();
        return;
    }

    // Find closest target
    let closestTarget = targets[0];
    let closestDistance = getDistance(enemy, closestTarget);

    for (const target of targets) {
        const distance = getDistance(enemy, target);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestTarget = target;
        }
    }

    // If target is in attack range, attack
    if (closestDistance <= enemy.attackRange) {
        attack(enemy, closestTarget);
        setTimeout(() => executeEnemyTurn(), 800);
        return;
    }

    // If target is in special range and special is ready, use special
    if (closestDistance <= enemy.special.range && enemy.specialCooldown === 0) {
        specialAttack(enemy, closestTarget);
        setTimeout(() => executeEnemyTurn(), 800);
        return;
    }

    // Otherwise, move toward target
    const newPos = moveToward(enemy, closestTarget);
    if (newPos) {
        movePokemon(enemy, newPos.x, newPos.y);
    } else {
        enemy.hasActed = true;
    }

    setTimeout(() => executeEnemyTurn(), 800);
}

function moveToward(pokemon, target) {
    const possibleMoves = [];

    for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
            const moveDistance = Math.abs(x - pokemon.x) + Math.abs(y - pokemon.y);

            if (moveDistance > 0 && moveDistance <= pokemon.moveRange && !findPokemonAt(x, y)) {
                const targetDistance = Math.abs(x - target.x) + Math.abs(y - target.y);
                possibleMoves.push({ x, y, distance: targetDistance });
            }
        }
    }

    if (possibleMoves.length === 0) return null;

    // Pick the move that gets closest to target
    possibleMoves.sort((a, b) => a.distance - b.distance);
    return possibleMoves[0];
}

// ============================================
// UTILITIES
// ============================================
function findPokemonAt(x, y) {
    const allPokemon = [...game.playerTeam, ...game.enemyTeam];
    return allPokemon.find(p => p.x === x && p.y === y && p.hp > 0);
}

function getDistance(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function checkGameOver() {
    const playerAlive = game.playerTeam.some(p => p.hp > 0);
    const enemyAlive = game.enemyTeam.some(p => p.hp > 0);

    if (!playerAlive) {
        setTimeout(() => {
            alert('Game Over! Enemy wins!');
            location.reload();
        }, 500);
    } else if (!enemyAlive) {
        setTimeout(() => {
            alert('Victory! You win!');
            location.reload();
        }, 500);
    }
}

// ============================================
// START GAME
// ============================================
window.addEventListener('load', init);
