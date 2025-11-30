import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameManager } from './GameManager.js';
import { Block } from './Block.js';
import Matter from 'matter-js';

// Mock SoundManager
vi.mock('./SoundManager', () => {
    return {
        SoundManager: class {
            constructor() {
                this.playPop = vi.fn();
            }
        }
    };
});

describe('Spawn Safety', () => {
    let gameManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container">
                <div id="combo-display" class="hidden"></div>
                <div id="danger-overlay" class="hidden"></div>
                <canvas id="world"></canvas>
            </div>
            <div id="score">0</div>
            <div id="start-screen"></div>
            <div id="game-over-screen"></div>
            <button id="start-btn"></button>
            <button id="restart-btn"></button>
            <button id="hammer-btn"></button>
            <button id="swap-btn"></button>
            <div id="preview-blocks"></div>
            <div id="coin-balance"></div>
        `;

        // Mock canvas context
        const canvas = document.getElementById('world');
        canvas.getContext = vi.fn(() => ({
            scale: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
            fill: vi.fn(),
            closePath: vi.fn(),
            setLineDash: vi.fn(),
            fillText: vi.fn(),
        }));

        gameManager = new GameManager();
        gameManager.init();
        gameManager.startGame();
    });

    it('should recover from stuck state (no block, canSpawn false)', () => {
        // Simulate stuck state
        gameManager.currentBlock = null;
        gameManager.fallingBlock = null;
        gameManager.canSpawn = false;

        // Run update loop multiple times to trigger safety net
        // We expect the safety net to kick in after some frames (e.g. 10-60)
        for (let i = 0; i < 100; i++) {
            gameManager.update();
        }

        // Should have spawned a block or at least reset canSpawn
        expect(gameManager.canSpawn).toBe(true);
        // If it spawned, currentBlock might be set (unless it failed to spawn due to blockage)
        // But the key is that the game is not indefinitely stuck with canSpawn=false
    });

    it('should recover if falling block never settles', () => {
        // Simulate a falling block that keeps moving
        const block = new Block(100, 100, 2, 50);
        gameManager.physicsWorld.addBody(block.body);
        gameManager.fallingBlock = block;
        gameManager.canSpawn = false;

        // Mock velocity to be always high enough to prevent settling
        block.body.velocity.y = 1;

        // Run update loop for enough frames to trigger timeout (e.g. 3 seconds = ~180 frames)
        for (let i = 0; i < 200; i++) {
            gameManager.update();
        }

        // Should have cleared fallingBlock and allowed spawn
        expect(gameManager.fallingBlock).toBe(null);
        expect(gameManager.canSpawn).toBe(true);
    });
});
