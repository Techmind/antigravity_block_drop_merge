export class InputHandler {
    constructor(element, onMove, onRelease) {
        this.element = element;
        this.onMove = onMove;
        this.onRelease = onRelease;
        this.isDragging = false;

        this.bindEvents();
    }

    bindEvents() {
        // Mouse events
        this.element.addEventListener('mousedown', (e) => this.handleStart(e));
        window.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', (e) => this.handleEnd(e));

        // Touch events
        this.element.addEventListener('touchstart', (e) => this.handleStart(e));
        window.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        window.addEventListener('touchend', (e) => this.handleEnd(e));
    }

    handleStart(e) {
        // e.preventDefault(); // Allow clicks on buttons
        this.isDragging = true;
        const x = this.getX(e);
        const y = this.getY(e);
        if (this.onMove) this.onMove(x, y);
    }

    handleMouseMove(e) {
        // Always track mouse for hover effect
        // e.preventDefault(); // Optional: might interfere with other UI if global
        const x = this.getX(e);
        const y = this.getY(e);
        if (this.onMove) this.onMove(x, y);
    }

    handleTouchMove(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        const x = this.getX(e);
        const y = this.getY(e);
        if (this.onMove) this.onMove(x, y);
    }

    handleEnd(e) {
        if (!this.isDragging) return;
        this.isDragging = false;
        const x = this.getX(e);
        const y = this.getY(e);
        if (this.onRelease) this.onRelease(x, y);
    }

    getX(e) {
        const rect = this.element.getBoundingClientRect();
        let clientX;
        if (e.changedTouches && e.changedTouches.length > 0) {
            clientX = e.changedTouches[0].clientX;
        } else if (e.touches && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
        } else {
            clientX = e.clientX;
        }
        return clientX - rect.left;
    }

    getY(e) {
        const rect = this.element.getBoundingClientRect();
        let clientY;
        if (e.changedTouches && e.changedTouches.length > 0) {
            clientY = e.changedTouches[0].clientY;
        } else if (e.touches && e.touches.length > 0) {
            clientY = e.touches[0].clientY;
        } else {
            clientY = e.clientY;
        }
        return clientY - rect.top;
    }
}
