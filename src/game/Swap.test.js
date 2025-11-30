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

describe('Swap Functionality', () => {
    let gameManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container">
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
        // Give enough coins
        gameManager.economyManager.coins = 1000;
    });

    it('should swap two blocks correctly', () => {
        // Create two blocks manually
        const blockA = new Block(100, 100, 2, 50);
        const blockB = new Block(200, 100, 4, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        // Activate swap mode
        gameManager.toggleSwapMode();
        expect(gameManager.isSwapActive).toBe(true);

        // Select first block
        gameManager.handleSwapClick(100, 100);
        expect(gameManager.swapSelection).toContain(blockA);
        expect(blockA.body.render.strokeStyle).toBe('#ffff00'); // Highlighted

        // Select second block
        gameManager.handleSwapClick(200, 100);

        // Assertions
        // Positions should be swapped
        expect(blockA.body.position.x).toBe(200);
        expect(blockB.body.position.x).toBe(100);

        // Mode should be deactivated
        expect(gameManager.isSwapActive).toBe(false);

        // Coins spent
        expect(gameManager.economyManager.coins).toBe(850); // 1000 - 150
    });

    it('should allow swapping non-adjacent blocks', () => {
        // Create two blocks far apart
        const blockA = new Block(50, 100, 2, 50);
        const blockB = new Block(400, 500, 8, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        gameManager.toggleSwapMode();

        gameManager.handleSwapClick(50, 100);
        gameManager.handleSwapClick(400, 500);

        // Should swap
        expect(blockA.body.position.x).toBe(400);
        expect(blockA.body.position.y).toBe(500);
        expect(blockB.body.position.x).toBe(50);
        expect(blockB.body.position.y).toBe(100);
    });
});
