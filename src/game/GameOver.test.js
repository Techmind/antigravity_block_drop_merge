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

describe('Game Over Logic', () => {
    let gameManager;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container">
                <div id="combo-display" class="hidden"></div>
                <div id="danger-overlay" class="hidden"></div>
                <div id="game-over-screen" class="hidden"></div>
                <div id="final-score"></div>
                <canvas id="world"></canvas>
            </div>
            <div id="score">0</div>
            <div id="start-screen"></div>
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

    it('should trigger game over even with slight jitter', () => {
        // Place a block high up (danger zone)
        const block = new Block(100, 50, 2, 50); // y=50 is well above limitY=100
        gameManager.physicsWorld.addBody(block.body);

        // Simulate 4 seconds of time (threshold is 3s)
        // But introduce "jitter" where velocity is sometimes high enough to be considered "moving"
        // Current threshold is 0.5. Let's say it spikes to 0.6 occasionally.

        // We need to manually advance the game loop
        for (let i = 0; i < 240; i++) { // 240 frames = 4 seconds
            // Jitter every 10 frames
            if (i % 10 === 0) {
                block.body.velocity.y = 0.6; // Moving! Should reset timer in OLD logic
            } else {
                block.body.velocity.y = 0; // Stationary
            }
            gameManager.checkGameOver();
        }

        // With "leaky bucket", the timer should have accumulated enough to trigger game over
        // despite the jitter resets.
        expect(gameManager.isPlaying).toBe(false);
        expect(document.getElementById('game-over-screen').classList.contains('hidden')).toBe(false);
    });
});
