import Matter from 'matter-js';

export class Block {
    constructor(x, y, value, laneWidth = 60) {
        this.value = value;
        this.width = laneWidth * 0.95; // 95% of lane width to fit nicely
        this.height = this.width; // Square shape

        this.colors = {
            2: '#00FFFF',   // Cyan
            4: '#800080',   // Purple
            8: '#FFA500',   // Orange
            16: '#008000',  // Green
            32: '#FFC0CB',  // Pink
            64: '#FF0000',  // Red
            128: '#FFFF00', // Yellow
            256: '#0000FF', // Blue
            512: '#A52A2A', // Brown
            1024: '#808080',// Grey
            2048: '#000000' // Black
        };

        this.body = this.createBody(x, y);
    }

    createBody(x, y) {
        return Matter.Bodies.rectangle(x, y, this.width, this.height, {
            chamfer: { radius: 5 }, // Rounded corners
            restitution: 0, // No bounciness
            friction: 0.5,
            inertia: Infinity, // Lock rotation
            frictionAir: 0.05, // Air resistance to slow down falling slightly
            label: 'block',
            plugin: {
                block: this // Reference back to this instance
            },
            render: {
                fillStyle: this.getColor(),
                strokeStyle: '#ffffff',
                lineWidth: 2,
                text: {
                    content: this.value.toString(),
                    color: '#ffffff',
                    size: 24,
                    family: 'Arial'
                }
            }
        });
    }

    getColor() {
        return this.colors[this.value] || '#333333';
    }

    upgrade() {
        this.value *= 2;
        this.body.render.fillStyle = this.getColor();
        // Note: Matter.js render doesn't support text natively in the simple renderer.
        // We might need a custom render loop or use a sprite.
        // For now, we rely on color changes.
    }
}
