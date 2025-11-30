import { vi } from 'vitest';

export class SoundManager {
    constructor() {
        this.context = {
            state: 'running',
            resume: vi.fn(),
            createOscillator: () => ({
                connect: vi.fn(),
                start: vi.fn(),
                stop: vi.fn(),
                frequency: {
                    setValueAtTime: vi.fn(),
                    exponentialRampToValueAtTime: vi.fn()
                },
                type: 'sine'
            }),
            createGain: () => ({
                connect: vi.fn(),
                gain: {
                    setValueAtTime: vi.fn(),
                    exponentialRampToValueAtTime: vi.fn(),
                    value: 1
                }
            }),
            destination: {}
        };
        this.masterGain = this.context.createGain();
    }

    playPop() {
        // Mock implementation
    }
}
