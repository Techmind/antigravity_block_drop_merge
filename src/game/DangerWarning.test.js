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

describe('Danger Warning', () => {
    let gameManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container">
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

    it('should show danger overlay when blocks are near the top', () => {
        // Danger zone is approx 2 blocks from top (e.g., y < 200)
        // Let's place a block high up
        const highBlock = new Block(100, 150, 2, 50);
        gameManager.physicsWorld.addBody(highBlock.body);

        // Force update to check danger multiple times to pass debounce
        for (let i = 0; i < 20; i++) {
            gameManager.checkDangerZone();
        }

        const overlay = document.getElementById('danger-overlay');
        expect(overlay.classList.contains('hidden')).toBe(false);
    });

    it('should hide danger overlay when blocks are safe', () => {
        // Place a block low down
        const lowBlock = new Block(100, 500, 2, 50);
        gameManager.physicsWorld.addBody(lowBlock.body);

        gameManager.checkDangerZone();

        const overlay = document.getElementById('danger-overlay');
        expect(overlay.classList.contains('hidden')).toBe(true);
    });
});
