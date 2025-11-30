import { describe, it, expect } from 'vitest';
import { Block } from './Block.js';

describe('Block', () => {
    it('should initialize with correct value', () => {
        const block = new Block(0, 0, 2, 60);
        expect(block.value).toBe(2);
    });

    it('should return correct color for value 2', () => {
        const block = new Block(0, 0, 2, 60);
        expect(block.getColor()).toBe('#00FFFF');
    });

    it('should upgrade value correctly', () => {
        const block = new Block(0, 0, 2, 60);
        block.upgrade();
        expect(block.value).toBe(4);
        expect(block.getColor()).toBe('#800080');
    });
});
