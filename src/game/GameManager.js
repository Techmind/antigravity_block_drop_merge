import { PhysicsWorld } from './PhysicsWorld.js';
import { Block } from './Block.js';
import { InputHandler } from './InputHandler.js';
import { EconomyManager } from './EconomyManager.js';
import { SoundManager } from './SoundManager.js';
import Matter from 'matter-js';

export class GameManager {
    constructor() {
        this.physicsWorld = new PhysicsWorld('game-container');
        this.score = 0;
        this.isPlaying = false;

        // UI Elements
        this.scoreElement = document.getElementById('score');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.startBtn = document.getElementById('start-btn');
        this.startBtn = document.getElementById('start-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.dangerOverlay = document.getElementById('danger-overlay');

        this.currentBlock = null;
        this.fallingBlock = null;
        this.canSpawn = true;
        this.gameOverTimer = 0;
        this.gameOverTimer = 0;
        this.gameOverThreshold = 3000; // 3 seconds
        this.dangerTimer = 0;
        this.dangerThreshold = 200; // 0.2 seconds debounce

        this.comboCount = 0;
        this.comboTimer = null;
        this.comboDisplay = document.getElementById('combo-display');
        this.sessionMaxBlock = 0; // Track max block for economy rewards

        this.spawnSafetyTimer = 0; // Timer for stuck detection
        this.fallingBlockTimer = 0; // Timer for falling block timeout

        this.laneCount = 5;
        this.blockQueue = [];
        this.initQueue();

        this.soundManager = new SoundManager();

        this.economyManager = new EconomyManager();

        this.isHammerActive = false;
        this.hammerCost = 100;
        this.hammerBtn = document.getElementById('hammer-btn');

        this.isSwapActive = false;
        this.swapCost = 150;
        this.swapBtn = document.getElementById('swap-btn');
        this.swapSelection = []; // Array to hold selected blocks [blockA, blockB]

        this.inputHandler = new InputHandler(
            document.getElementById('game-container'),
            (x, y) => this.handleInputMove(x, y),
            (x, y) => this.handleInputRelease(x, y)
        );

        this.physicsWorld.onCollision = (event) => this.handleCollisions(event);

        // Game Loop (Logic)
        setInterval(() => this.update(), 1000 / 60);

        this.bindEvents();
    }

    init() {
        this.physicsWorld.init();
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.hammerBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent triggering game input
            this.toggleHammerMode();
        });
        // Also prevent mousedown/touchstart on the button from triggering input handler
        this.hammerBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        this.hammerBtn.addEventListener('touchstart', (e) => e.stopPropagation());

        this.swapBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleSwapMode();
        });
        this.swapBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        this.swapBtn.addEventListener('touchstart', (e) => e.stopPropagation());
    }

    startGame() {
        this.isPlaying = true;
        this.score = 0;
        this.updateScore(0);
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');

        this.spawnBlock();
    }

    initQueue() {
        for (let i = 0; i < 3; i++) {
            this.blockQueue.push(this.generateNextValue());
        }
    }

    generateNextValue() {
        // Random power of 2 from 2 to 64
        // Weights: 2 (40%), 4 (30%), 8 (15%), 16 (10%), 32 (4%), 64 (1%)
        const rand = Math.random();
        if (rand < 0.40) return 2;
        if (rand < 0.70) return 4;
        if (rand < 0.85) return 8;
        if (rand < 0.95) return 16;
        if (rand < 0.99) return 32;
        return 64;
    }

    spawnBlock() {
        if (!this.isPlaying || !this.canSpawn) return;

        // Check if spawn area is clear
        const spawnY = 50;
        const laneWidth = this.physicsWorld.width / this.laneCount;
        // Check center lane first as default spawn
        const laneIndex = 2;
        const x = this.getLaneX(laneIndex);

        // Simple check: query a region around spawn point
        // Block size is roughly laneWidth
        const checkRadius = laneWidth * 0.45;
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);

        // Check if any body overlaps with the spawn circle/box
        const isBlocked = bodies.some(body => {
            if (body.label !== 'block') return false;
            // Simple circle distance check is enough and fast
            const dx = body.position.x - x;
            const dy = body.position.y - spawnY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            return dist < (checkRadius * 2); // If distance is less than sum of radii (approx)
        });

        if (isBlocked) {
            // Area blocked, retry soon
            setTimeout(() => this.spawnBlock(), 100);
            return;
        }

        // Get next value from queue
        const value = this.blockQueue.shift();
        this.blockQueue.push(this.generateNextValue());

        // Update preview UI (TODO: Add UI for this)
        this.updatePreviewUI();

        this.currentBlock = new Block(x, spawnY, value, laneWidth);
        this.currentBlock.laneIndex = laneIndex;

        // Make the block static initially so it doesn't fall
        Matter.Body.setStatic(this.currentBlock.body, true);

        this.physicsWorld.addBody(this.currentBlock.body);
    }

    getLaneX(laneIndex) {
        const laneWidth = this.physicsWorld.width / this.laneCount;
        return laneIndex * laneWidth + laneWidth / 2;
    }

    handleInputMove(x, y) {
        if (!this.isPlaying) return;

        if (this.isHammerActive || this.isSwapActive) {
            // Power-up mode: just track for potential highlight (optional)
            return;
        }

        if (!this.currentBlock) return;

        // Map x to lane
        const laneWidth = this.physicsWorld.width / this.laneCount;
        let laneIndex = Math.floor(x / laneWidth);
        laneIndex = Math.max(0, Math.min(laneIndex, this.laneCount - 1));

        if (this.currentBlock.laneIndex !== laneIndex) {
            this.currentBlock.laneIndex = laneIndex;
            const newX = this.getLaneX(laneIndex);

            Matter.Body.setPosition(this.currentBlock.body, {
                x: newX,
                y: this.currentBlock.body.position.y
            });
        }
    }

    updatePreviewUI() {
        const previewElement = document.getElementById('preview-blocks');
        if (previewElement) {
            previewElement.textContent = this.blockQueue.join(', ');
        }
    }

    handleInputRelease(x, y) {
        if (!this.isPlaying) return;

        if (this.isHammerActive) {
            console.log('Hammer active, executing at', x, y);
            this.executeHammer(x, y);
            return;
        }

        if (this.isSwapActive) {
            this.handleSwapClick(x, y);
            return;
        }

        if (this.currentBlock) {
            // Release the block
            Matter.Body.setStatic(this.currentBlock.body, false);
            this.fallingBlock = this.currentBlock;
            this.fallingBlockTimer = 0; // Reset timer
            this.currentBlock = null;
            this.canSpawn = false;
        } else if (this.fallingBlock) {
            // Fast drop
            Matter.Body.setVelocity(this.fallingBlock.body, { x: 0, y: 50 }); // Increased from 20 to 50
            this.soundManager.playPop();
        }
    }

    toggleHammerMode() {
        if (this.isHammerActive) {
            this.isHammerActive = false;
            this.hammerBtn.classList.remove('active');
        } else {
            // Deactivate other modes
            if (this.isSwapActive) this.toggleSwapMode();

            if (this.economyManager.hasEnough(this.hammerCost)) {
                this.isHammerActive = true;
                this.hammerBtn.classList.add('active');
            } else {
                // Feedback: Not enough coins
                this.hammerBtn.style.backgroundColor = 'red';
                setTimeout(() => this.hammerBtn.style.backgroundColor = '', 200);
            }
        }
    }

    toggleSwapMode() {
        if (this.isSwapActive) {
            this.isSwapActive = false;
            this.swapBtn.classList.remove('active');
            this.swapSelection = []; // Clear selection
            this.updateSwapVisuals(); // Reset visuals
        } else {
            // Deactivate other modes
            if (this.isHammerActive) this.toggleHammerMode();

            if (this.economyManager.hasEnough(this.swapCost)) {
                this.isSwapActive = true;
                this.swapBtn.classList.add('active');
            } else {
                this.swapBtn.style.backgroundColor = 'red';
                setTimeout(() => this.swapBtn.style.backgroundColor = '', 200);
            }
        }
    }

    handleSwapClick(x, y) {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const collisions = Matter.Query.point(bodies, { x, y });

        let clickedBlock = null;
        for (const body of collisions) {
            if (body.label === 'block' && body.plugin.block) {
                clickedBlock = body.plugin.block;
                break;
            }
        }

        if (!clickedBlock) return;

        // If already selected, deselect
        if (this.swapSelection.includes(clickedBlock)) {
            this.swapSelection = this.swapSelection.filter(b => b !== clickedBlock);
            this.updateSwapVisuals();
            return;
        }

        this.swapSelection.push(clickedBlock);
        this.updateSwapVisuals();

        if (this.swapSelection.length === 2) {
            const blockA = this.swapSelection[0];
            const blockB = this.swapSelection[1];

            // Swap any two blocks
            this.swapBlocks(blockA, blockB);
            this.economyManager.spendCoins(this.swapCost);
            this.toggleSwapMode(); // Deactivate
        }
    }

    updateSwapVisuals() {
        // Reset all blocks visuals first (inefficient but safe)
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        for (const body of bodies) {
            if (body.label === 'block') {
                body.render.strokeStyle = '#ffffff';
                body.render.lineWidth = 1;
            }
        }

        // Highlight selected
        for (const block of this.swapSelection) {
            block.body.render.strokeStyle = '#ffff00'; // Yellow highlight
            block.body.render.lineWidth = 5;
        }
    }

    swapBlocks(blockA, blockB) {
        const posA = { ...blockA.body.position };
        const posB = { ...blockB.body.position };

        Matter.Body.setPosition(blockA.body, posB);
        Matter.Body.setPosition(blockB.body, posA);

        // Update lane index if needed (approximate)
        const laneWidth = this.physicsWorld.width / this.laneCount;
        blockA.laneIndex = Math.floor(posB.x / laneWidth);
        blockB.laneIndex = Math.floor(posA.x / laneWidth);

        // Reset velocities to prevent chaos
        Matter.Body.setVelocity(blockA.body, { x: 0, y: 0 });
        Matter.Body.setVelocity(blockB.body, { x: 0, y: 0 });
    }

    // Real implementation of hammer action, called by handleInputRelease with coords
    executeHammer(x, y) {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const collisions = Matter.Query.point(bodies, { x, y });

        console.log('Hammer query at', x, y, 'found', collisions.length, 'bodies');

        for (const body of collisions) {
            if (body.label === 'block') {
                // Destroy block
                this.physicsWorld.removeBody(body);
                this.economyManager.spendCoins(this.hammerCost);
                this.toggleHammerMode(); // Deactivate after use

                // If we destroyed the falling block, reset it
                if (body === this.fallingBlock?.body) {
                    this.fallingBlock = null;
                    this.scheduleSpawn();
                }

                break; // Only destroy one
            }
        }
    }

    handleCollisions(event) {
        const pairs = event.pairs;

        for (let i = 0; i < pairs.length; i++) {
            const bodyA = pairs[i].bodyA;
            const bodyB = pairs[i].bodyB;

            // Check if both are blocks
            if (bodyA.label === 'block' && bodyB.label === 'block') {
                const blockA = bodyA.plugin.block;
                const blockB = bodyB.plugin.block;

                if (blockA && blockB && blockA.value === blockB.value && !blockA.toDestroy && !blockB.toDestroy) {
                    // Do not merge if one of them is the currently controlled block
                    if (blockA === this.currentBlock || blockB === this.currentBlock) continue;

                    this.mergeBlocks(blockA, blockB);
                }
            }
        }
    }

    mergeBlocks(blockA, blockB) {
        // Mark as toDestroy to prevent multiple merges in same frame
        blockA.toDestroy = true;
        blockB.toDestroy = true;

        // Determine survivor (lower one usually, or arbitrary)
        // Let's keep blockA and upgrade it, destroy blockB
        // Actually, better to create a new body at midpoint or keep one.
        // The prompt says: "The block with the lower Y position stays"

        let survivor, victim;
        if (blockA.body.position.y > blockB.body.position.y) {
            survivor = blockA;
            victim = blockB;
        } else {
            survivor = blockB;
            victim = blockA;
        }

        // Reset destroy flag for survivor as we reuse it (or its logic)
        survivor.toDestroy = false;

        // Upgrade survivor
        survivor.upgrade();

        // Update score
        this.updateScore(survivor.value);

        // Economy: Reward coins only on new milestones (>= 256)
        if (survivor.value >= 256 && survivor.value > this.sessionMaxBlock) {
            this.economyManager.addCoins(20);
            this.sessionMaxBlock = survivor.value;
            // TODO: Visual feedback for milestone
        }

        // Combo System
        this.comboCount++;
        this.showComboUI(this.comboCount);

        // Reset combo timer
        if (this.comboTimer) clearTimeout(this.comboTimer);
        this.comboTimer = setTimeout(() => {
            this.comboCount = 0;
            this.comboDisplay.classList.add('hidden');
        }, 1000); // 1 second window

        // Remove victim
        this.physicsWorld.removeBody(victim.body);

        // Update fallingBlock reference if needed
        if (this.fallingBlock === victim) {
            this.fallingBlock = survivor;
        } else if (this.fallingBlock === survivor) {
            // Keep it as survivor
        }

        // Optional: Add pop force
        Matter.Body.setVelocity(survivor.body, { x: 0, y: -5 });
    }

    update() {
        if (!this.isPlaying) return;

        this.checkGameOver();
        this.checkDangerZone();
        this.checkSpawnSafety();
        this.enforceLaneAlignment();
        this.checkFallingBlock();
        this.checkHorizontalMerges();
    }

    checkFallingBlock() {
        if (this.fallingBlock) {
            // Check if destroyed (merged)
            if (this.fallingBlock.toDestroy) {
                // If falling block is destroyed, we might want to wait or spawn.
                // But usually mergeBlocks handles the logic.
                // Let's rely on the fact that if it's destroyed, it's removed.
                // We should check if it's still in the world?
                // Actually, mergeBlocks logic below updates fallingBlock if needed.
            }

            // Check if stationary
            const body = this.fallingBlock.body;
            // We need to check if body is still in world
            const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
            if (!bodies.includes(body)) {
                // Body removed (merged as victim)
                // If we didn't reassign fallingBlock, then we can spawn
                // But mergeBlocks should handle reassignment if we want to track the survivor
                // If we don't track survivor, we just spawn.
                // Let's assume if it's gone, we spawn.
                this.fallingBlock = null;
                this.scheduleSpawn();
                return;
            }

            if (Math.abs(body.velocity.y) < 0.1 && Math.abs(body.velocity.x) < 0.1) {
                this.fallingBlock = null;
                this.scheduleSpawn();
            } else {
                // Timeout check
                this.fallingBlockTimer += 1000 / 60;
                if (this.fallingBlockTimer > 2000) { // 2 seconds timeout
                    console.warn('Falling block timeout: Forcing spawn');
                    this.fallingBlock = null;
                    this.scheduleSpawn();
                }
            }
        } else if (!this.currentBlock && !this.canSpawn) {
            // If no falling block and no current block, but canSpawn is false, 
            // it means we lost track or just started.
            // But we set canSpawn = false on release.
            // So this handles the case where fallingBlock became null.
            // Wait, scheduleSpawn sets canSpawn = true.
        }
    }

    scheduleSpawn() {
        if (!this.canSpawn) {
            this.canSpawn = true;
            this.spawnBlock();
        }
    }

    checkHorizontalMerges() {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const laneWidth = this.physicsWorld.width / this.laneCount;

        for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
                const bodyA = bodies[i];
                const bodyB = bodies[j];

                if (bodyA.label !== 'block' || bodyB.label !== 'block') continue;
                if (bodyA.isStatic || bodyB.isStatic) continue;

                const blockA = bodyA.plugin.block;
                const blockB = bodyB.plugin.block;

                if (blockA.value !== blockB.value) continue;
                if (blockA.toDestroy || blockB.toDestroy) continue;

                // Do not merge if one of them is the currently controlled block
                if (blockA === this.currentBlock || blockB === this.currentBlock) continue;

                const dx = Math.abs(bodyA.position.x - bodyB.position.x);
                const dy = Math.abs(bodyA.position.y - bodyB.position.y);

                // Check if blocks are horizontally adjacent (within one lane width)
                // They should be at roughly the same height (dy < 20 to account for slight settling differences)
                // and horizontally close (within lane width + tolerance for adjacent lanes)
                if (dx > 10 && dx < laneWidth + 30 && dy < 20) {
                    // Ensure both blocks are stationary before horizontal merge
                    // Relaxed threshold to allow blocks that are settling
                    if (Math.abs(bodyA.velocity.y) < 0.5 && Math.abs(bodyB.velocity.y) < 0.5 &&
                        Math.abs(bodyA.velocity.x) < 0.5 && Math.abs(bodyB.velocity.x) < 0.5) {
                        this.mergeBlocks(blockA, blockB);
                    }
                }
            }
        }
    }

    checkGameOver() {
        // Check if any block is above the limit line (e.g., y < 100) and is relatively stationary
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const limitY = 100; // Top of the container roughly

        let dangerDetected = false;

        for (const body of bodies) {
            if (body.label === 'block' && body.position.y < limitY) {
                // Relaxed velocity threshold to account for jitter
                if (Math.abs(body.velocity.y) < 1.0 && Math.abs(body.velocity.x) < 1.0) {
                    // Check if it's not the current spawning block
                    if (this.currentBlock && body === this.currentBlock.body) continue;

                    dangerDetected = true;
                    break;
                }
            }
        }

        // Leaky bucket: increase timer when danger, decrease slowly when safe
        if (dangerDetected) {
            this.gameOverTimer += 1000 / 60; // Add frame time (approx 16ms)
            if (this.gameOverTimer > this.gameOverThreshold) {
                this.gameOver();
            }
        } else {
            // Leak the timer slowly instead of resetting to 0
            this.gameOverTimer = Math.max(0, this.gameOverTimer - (1000 / 60) * 0.5);
        }
    }

    checkDangerZone() {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const dangerY = 200; // Approx 2 blocks from top (assuming block is ~50-80px)

        let isDanger = false;
        for (const body of bodies) {
            if (body.label === 'block' && body.position.y < dangerY) {
                // Ignore current falling/controlled block
                if (body.isStatic) continue; // Ignore static blocks (currentBlock)
                if (this.currentBlock && body === this.currentBlock.body) continue;
                if (this.fallingBlock && body === this.fallingBlock.body) continue;

                // Check if it's relatively stable
                if (Math.abs(body.velocity.y) < 1) {
                    isDanger = true;
                    break;
                }
            }
        }

        if (isDanger) {
            this.dangerTimer += 1000 / 60;
            if (this.dangerTimer > this.dangerThreshold) {
                this.dangerOverlay.classList.remove('hidden');
            }
        } else {
            this.dangerTimer = 0;
            this.dangerOverlay.classList.add('hidden');
        }
    }

    checkSpawnSafety() {
        // If no block is active, no block is falling, but we can't spawn...
        if (!this.currentBlock && !this.fallingBlock && !this.canSpawn) {
            this.spawnSafetyTimer++;
            // If stuck for > 30 frames (0.5s), force reset
            if (this.spawnSafetyTimer > 30) {
                console.warn('Spawn safety triggered: Resetting spawn state');
                this.canSpawn = true;
                this.spawnSafetyTimer = 0;
                this.scheduleSpawn();
            }
        } else {
            this.spawnSafetyTimer = 0;
        }
    }

    enforceLaneAlignment() {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const laneWidth = this.physicsWorld.width / this.laneCount;

        for (const body of bodies) {
            if (body.label === 'block' && !body.isStatic) {
                // Skip current block if it's being controlled (though it's static usually until drop)
                if (this.currentBlock && body === this.currentBlock.body) continue;

                // Check if moving slowly
                if (Math.abs(body.velocity.x) < 0.5) {
                    // Find nearest lane center
                    const currentX = body.position.x;
                    const laneIndex = Math.floor(currentX / laneWidth);
                    const targetX = laneIndex * laneWidth + laneWidth / 2;

                    // Apply gentle force or set position if very close
                    const diff = targetX - currentX;
                    if (Math.abs(diff) > 1) {
                        // Gentle nudge
                        Matter.Body.setPosition(body, {
                            x: currentX + diff * 0.1,
                            y: body.position.y
                        });
                    }
                }
            }
        }
    }

    restartGame() {
        this.physicsWorld.clear();
        this.startGame();
    }

    updateScore(points) {
        this.score += points;
        this.scoreElement.textContent = this.score;
    }

    gameOver() {
        this.isPlaying = false;
        document.getElementById('final-score').textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');
    }

    showComboUI(count) {
        if (count < 2) return; // Only show for 2+ merges
        this.comboDisplay.textContent = `Combo x${count}!`;
        this.comboDisplay.classList.remove('hidden');
        this.comboDisplay.style.opacity = '1';

        // Reset animation
        this.comboDisplay.style.animation = 'none';
        this.comboDisplay.offsetHeight; /* trigger reflow */
        this.comboDisplay.style.animation = 'popIn 0.2s ease-out';
    }

    debugState() {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        console.log('=== GAME STATE DEBUG ===');
        console.log('isPlaying:', this.isPlaying);
        console.log('canSpawn:', this.canSpawn);
        console.log('currentBlock:', this.currentBlock ? {
            value: this.currentBlock.value,
            inWorld: bodies.includes(this.currentBlock.body),
            pos: this.currentBlock.body.position
        } : 'null');
        console.log('fallingBlock:', this.fallingBlock ? {
            value: this.fallingBlock.value,
            inWorld: bodies.includes(this.fallingBlock.body),
            pos: this.fallingBlock.body.position,
            velocity: this.fallingBlock.body.velocity
        } : 'null');
        console.log('spawnSafetyTimer:', this.spawnSafetyTimer);
        console.log('Total bodies:', bodies.length);
        console.log('Block Queue:', this.blockQueue);
        console.log('========================');
        return 'Check console for details';
    }

    debugField() {
        const bodies = Matter.Composite.allBodies(this.physicsWorld.engine.world);
        const blocks = bodies
            .filter(b => b.label === 'block' && b.plugin.block)
            .map(b => ({
                value: b.plugin.block.value,
                x: Math.round(b.position.x),
                y: Math.round(b.position.y),
                vx: b.velocity.x.toFixed(2),
                vy: b.velocity.y.toFixed(2),
                static: b.isStatic
            }))
            .sort((a, b) => b.y - a.y); // Sort by y (bottom to top)

        console.log('=== FIELD STATE ===');
        console.log('Blocks (bottom to top):');
        blocks.forEach((block, i) => {
            console.log(`${i}: [${block.value}] at (${block.x}, ${block.y}) vel:(${block.vx}, ${block.vy}) static:${block.static}`);
        });

        // Group by approximate Y position to show rows
        const rows = {};
        blocks.forEach(block => {
            const rowKey = Math.round(block.y / 10) * 10; // Group by 10px
            if (!rows[rowKey]) rows[rowKey] = [];
            rows[rowKey].push(block);
        });

        console.log('\nRows (same Y ±5px):');
        Object.keys(rows).sort((a, b) => b - a).forEach(y => {
            const row = rows[y];
            if (row.length > 1) {
                console.log(`Y~${y}: ${row.map(b => `[${b.value}]@${b.x}`).join(' ')}`);
                // Check for potential merges
                for (let i = 0; i < row.length; i++) {
                    for (let j = i + 1; j < row.length; j++) {
                        const dx = Math.abs(row[i].x - row[j].x);
                        if (row[i].value === row[j].value) {
                            console.log(`  -> [${row[i].value}] at ${row[i].x} and ${row[j].x} (dx=${dx}) - ${dx < 70 ? 'SHOULD MERGE' : 'too far'}`);
                        }
                    }
                }
            }
        });
        console.log('==================');
        return 'Check console for field visualization';
    }
}
