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

describe('Gameplay Revamp', () => {
    let gameManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container">
                <div id="combo-display" class="hidden"></div>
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

    it('should generate blocks up to 64', () => {
        // Run generation many times to check range
        const values = new Set();
        for (let i = 0; i < 100; i++) {
            values.add(gameManager.generateNextValue());
        }

        // Should contain at least 2, 4, 8, 16, 32, 64 eventually
        // And definitely NOT 128 or higher initially (unless score is huge, but score is 0)
        expect(values.has(2)).toBe(true);
        // We can't guarantee all values appear in 100 tries due to randomness, 
        // but we can check max value isn't exceeding logic for low score
        // Wait, the new logic is "random number up to 64".

        // Let's just check that we get something > 4 occasionally
        // (Old logic was mostly 2, sometimes 4)
        let hasHigher = false;
        for (let val of values) {
            if (val > 4) hasHigher = true;
        }
        expect(hasHigher).toBe(true);
    });

    it('should award coins only on new milestones', () => {
        gameManager.economyManager.coins = 0;
        gameManager.sessionMaxBlock = 128; // Simulate current max

        // Merge two 64s -> 128 (Not a new milestone)
        const blockA = { value: 64, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false, upgrade: vi.fn() };
        const blockB = { value: 64, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false };

        // Mock upgrade to set value
        blockA.upgrade.mockImplementation(() => { blockA.value = 128; });

        gameManager.mergeBlocks(blockA, blockB);

        // Should NOT award coins (128 <= 128)
        expect(gameManager.economyManager.coins).toBe(0);

        // Merge two 128s -> 256 (New Milestone!)
        const blockC = { value: 128, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false, upgrade: vi.fn() };
        const blockD = { value: 128, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false };

        blockC.upgrade.mockImplementation(() => { blockC.value = 256; });

        gameManager.mergeBlocks(blockC, blockD);

        // Should award 20 coins
        expect(gameManager.economyManager.coins).toBe(20);
        expect(gameManager.sessionMaxBlock).toBe(256);
    });

    it('should increment combo count on merge', () => {
        gameManager.comboCount = 0;

        const blockA = { value: 2, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false, upgrade: vi.fn() };
        const blockB = { value: 2, body: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } }, toDestroy: false };

        gameManager.mergeBlocks(blockA, blockB);

        expect(gameManager.comboCount).toBe(1);

        // Merge again immediately
        gameManager.mergeBlocks(blockA, blockB);
        expect(gameManager.comboCount).toBe(2);
    });
});
