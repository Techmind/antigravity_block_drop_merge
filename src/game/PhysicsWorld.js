import Matter from 'matter-js';

export class PhysicsWorld {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.render = null;
        this.runner = null;
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.engine = Matter.Engine.create();
        this.engine.world.gravity.y = 2; // Increased gravity (default is 1)
        Matter.Events.on(this.engine, 'collisionStart', (event) => this.handleCollision(event));
        Matter.Events.on(this.engine, 'collisionActive', (event) => this.handleCollision(event));

        this.canvas = document.getElementById('world');
        this.ctx = this.canvas.getContext('2d');
        this.animationFrameId = null;
    }

    init() {
        // Set canvas size explicitly
        this.updateCanvasSize();

        // Create runner
        this.runner = Matter.Runner.create();

        // Create walls
        this.createWalls();

        // Start engine
        Matter.Runner.run(this.runner, this.engine);

        // Start custom render loop
        this.renderLoop();

        // Handle window resize
        window.addEventListener('resize', () => this.handleResize());
    }

    renderLoop() {
        this.animationFrameId = requestAnimationFrame(() => this.renderLoop());

        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Draw lanes
        this.drawLanes();

        // Draw bodies
        const bodies = Matter.Composite.allBodies(this.engine.world);
        for (const body of bodies) {
            this.drawBody(body);
        }
    }

    drawLanes() {
        const laneCount = 5;
        const laneWidth = this.width / laneCount;

        this.ctx.strokeStyle = '#444444';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([5, 5]);

        for (let i = 1; i < laneCount; i++) {
            const x = i * laneWidth;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }

        this.ctx.setLineDash([]);
    }

    drawBody(body) {
        if (!body.render.visible) return;

        const vertices = body.vertices;

        this.ctx.beginPath();
        this.ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            this.ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        this.ctx.lineTo(vertices[0].x, vertices[0].y);
        this.ctx.closePath();

        this.ctx.fillStyle = body.render.fillStyle;
        this.ctx.fill();
        this.ctx.strokeStyle = body.render.strokeStyle || '#ffffff';
        this.ctx.lineWidth = body.render.lineWidth || 1;
        this.ctx.stroke();

        // Draw text if available (for blocks)
        if (body.plugin && body.plugin.block) {
            const block = body.plugin.block;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(block.value, body.position.x, body.position.y);
        }
    }

    createWalls() {
        const wallOptions = {
            isStatic: true,
            render: {
                fillStyle: '#333333'
            }
        };

        const wallThickness = 20;
        const groundHeight = 50;

        // Bottom wall
        const ground = Matter.Bodies.rectangle(
            this.width / 2,
            this.height - groundHeight / 2,
            this.width,
            groundHeight,
            wallOptions
        );

        // Left wall
        const leftWall = Matter.Bodies.rectangle(
            -wallThickness / 2,
            this.height / 2,
            wallThickness,
            this.height,
            wallOptions
        );

        // Right wall
        const rightWall = Matter.Bodies.rectangle(
            this.width + wallThickness / 2,
            this.height / 2,
            wallThickness,
            this.height,
            wallOptions
        );

        Matter.World.add(this.engine.world, [ground, leftWall, rightWall]);
    }

    handleResize() {
        this.updateCanvasSize();

        // Re-position walls (simplified for now, ideally would update bodies)
        Matter.World.clear(this.engine.world);
        this.createWalls();
    }

    updateCanvasSize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        // Handle High DPI
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;

        // Scale context
        this.ctx.scale(dpr, dpr);

        // Set style width/height to match container
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;
    }

    addBody(body) {
        Matter.World.add(this.engine.world, body);
    }

    removeBody(body) {
        Matter.World.remove(this.engine.world, body);
    }

    handleCollision(event) {
        if (this.onCollision) {
            this.onCollision(event);
        }
    }

    clear() {
        Matter.World.clear(this.engine.world);
        this.createWalls();
    }
}
