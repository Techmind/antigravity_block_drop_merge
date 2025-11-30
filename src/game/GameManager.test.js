import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameManager } from './GameManager.js';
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
import { Block } from './Block.js';
import Matter from 'matter-js';

// Mock PhysicsWorld and DOM
vi.mock('./PhysicsWorld.js', () => {
    return {
        PhysicsWorld: class {
            constructor() {
                this.width = 500;
                this.height = 800;
                this.engine = { world: {} };
            }
            init() { }
            addBody() { }
            removeBody() { }
            clearBodies() { }
        }
    };
});

// Mock DOM elements
document.getElementById = vi.fn((id) => {
    return {
        addEventListener: vi.fn(),
        classList: {
            add: vi.fn(),
            remove: vi.fn()
        },
        textContent: ''
    };
});

describe('GameManager Merge Logic', () => {
    let gameManager;

    beforeEach(() => {
        gameManager = new GameManager();
        gameManager.isPlaying = true;

        // Mock Matter.Body.setVelocity
        vi.spyOn(Matter.Body, 'setVelocity').mockImplementation(() => { });
    });

    it('should merge two blocks with same value', () => {
        const blockA = new Block(0, 100, 2, 60); // Lower Y (higher value)
        const blockB = new Block(0, 0, 2, 60);   // Higher Y (lower value)

        // Mock physics bodies
        blockA.body = { position: { y: 100 }, label: 'block', plugin: { block: blockA }, render: { fillStyle: '' } };
        blockB.body = { position: { y: 0 }, label: 'block', plugin: { block: blockB }, render: { fillStyle: '' } };

        gameManager.mergeBlocks(blockA, blockB);

        expect(blockA.value).toBe(4); // Survivor upgraded
        expect(gameManager.score).toBe(4); // Score updated
    });

    it('should select lower block as survivor', () => {
        const blockA = new Block(0, 100, 2, 60); // Lower (y=100)
        const blockB = new Block(0, 0, 2, 60);   // Higher (y=0)

        blockA.body = { position: { y: 100 }, label: 'block', plugin: { block: blockA }, render: { fillStyle: '' } };
        blockB.body = { position: { y: 0 }, label: 'block', plugin: { block: blockB }, render: { fillStyle: '' } };

        const removeSpy = vi.spyOn(gameManager.physicsWorld, 'removeBody');

        gameManager.mergeBlocks(blockA, blockB);

        expect(blockA.value).toBe(4);
        expect(removeSpy).toHaveBeenCalledWith(blockB.body);
    });

    it('should maintain a queue of 3 blocks', () => {
        expect(gameManager.blockQueue.length).toBe(3);

        const initialQueue = [...gameManager.blockQueue];
        gameManager.spawnBlock();

        expect(gameManager.blockQueue.length).toBe(3);
        expect(gameManager.blockQueue.length).toBe(3);
        // We can't guarantee the first item is different because it's random (could be 2 then 2)
        // But we know the new first item should be the old second item
        expect(gameManager.blockQueue[0]).toBe(initialQueue[1]); // Shifted
        expect(gameManager.blockQueue[1]).toBe(initialQueue[2]); // Shifted
    });
});
