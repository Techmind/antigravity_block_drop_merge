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

describe('Horizontal Merge', () => {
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

    it('should merge blocks in adjacent lanes at same height', () => {
        // Create two blocks with same value in adjacent lanes
        // Assuming lane width is ~96px (480px / 5 lanes)
        const blockA = new Block(48, 700, 8, 50);
        const blockB = new Block(144, 700, 8, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        // Make them non-static and stationary
        Matter.Body.setStatic(blockA.body, false);
        Matter.Body.setStatic(blockB.body, false);
        Matter.Body.setVelocity(blockA.body, { x: 0, y: 0 });
        Matter.Body.setVelocity(blockB.body, { x: 0, y: 0 });

        // Check horizontal merges
        console.log('Before merge - blockA:', blockA.value, blockA.body.position, 'toDestroy:', blockA.toDestroy);
        console.log('Before merge - blockB:', blockB.value, blockB.body.position, 'toDestroy:', blockB.toDestroy);
        console.log('blockA velocity:', blockA.body.velocity);
        console.log('blockB velocity:', blockB.body.velocity);
        console.log('blockA isStatic:', blockA.body.isStatic);
        console.log('blockB isStatic:', blockB.body.isStatic);

        const bodies = Matter.Composite.allBodies(gameManager.physicsWorld.engine.world);
        console.log('Total bodies in world:', bodies.length);
        console.log('Block bodies in world:', bodies.filter(b => b.label === 'block').length);

        gameManager.checkHorizontalMerges();
        console.log('After merge - blockA toDestroy:', blockA.toDestroy);
        console.log('After merge - blockB toDestroy:', blockB.toDestroy);

        // Exactly one block should be marked for destruction (victim)
        // The other (survivor) should have toDestroy = false
        const destroyCount = [blockA.toDestroy, blockB.toDestroy].filter(Boolean).length;
        expect(destroyCount).toBe(1);
    });

    it('should merge blocks with slight vertical offset', () => {
        // Blocks at Y=704 and Y=705 (1px difference)
        const blockA = new Block(48, 705, 8, 50);
        const blockB = new Block(144, 704, 8, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        Matter.Body.setVelocity(blockA.body, { x: 0, y: 0 });
        Matter.Body.setVelocity(blockB.body, { x: 0, y: 0 });

        gameManager.checkHorizontalMerges();

        const destroyCount = [blockA.toDestroy, blockB.toDestroy].filter(Boolean).length;
        expect(destroyCount).toBe(1);
    });

    it('should NOT merge blocks that are too far apart', () => {
        // Blocks 2 lanes apart (192px)
        const blockA = new Block(48, 700, 8, 50);
        const blockB = new Block(240, 700, 8, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        Matter.Body.setVelocity(blockA.body, { x: 0, y: 0 });
        Matter.Body.setVelocity(blockB.body, { x: 0, y: 0 });

        gameManager.checkHorizontalMerges();

        // Neither should be destroyed (toDestroy should be undefined or false)
        expect(blockA.toDestroy).toBeFalsy();
        expect(blockB.toDestroy).toBeFalsy();
    });

    it('should NOT merge blocks with different values', () => {
        const blockA = new Block(48, 700, 4, 50);
        const blockB = new Block(144, 700, 8, 50);

        gameManager.physicsWorld.addBody(blockA.body);
        gameManager.physicsWorld.addBody(blockB.body);

        Matter.Body.setVelocity(blockA.body, { x: 0, y: 0 });
        Matter.Body.setVelocity(blockB.body, { x: 0, y: 0 });

        gameManager.checkHorizontalMerges();

        expect(blockA.toDestroy).toBeFalsy();
        expect(blockB.toDestroy).toBeFalsy();
    });
});
