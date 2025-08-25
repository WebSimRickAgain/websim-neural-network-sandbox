export class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.maxSpeed = 4;
        this.acceleration = 0.5;
        this.friction = 0.9;
        this.vx = 0;
        this.vy = 0;
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.keys = {
            w: false, a: false, s: false, d: false,
            ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false
        };
        this.joystick = { x: 0, y: 0, active: false };

        window.addEventListener('keydown', (e) => this.keys[e.key] = true);
        window.addEventListener('keyup', (e) => this.keys[e.key] = false);
    }

    setJoystickInput(x, y, active) {
        this.joystick.x = x;
        this.joystick.y = y;
        this.joystick.active = active;
    }

    update(worldWidth, worldHeight) {
        let ax = 0;
        let ay = 0;
        
        // Keyboard input
        if (this.keys.w || this.keys.ArrowUp) ay -= 1;
        if (this.keys.s || this.keys.ArrowDown) ay += 1;
        if (this.keys.a || this.keys.ArrowLeft) ax -= 1;
        if (this.keys.d || this.keys.ArrowRight) ax += 1;
        
        // Joystick input
        if (this.joystick.active) {
            ax += this.joystick.x;
            ay += this.joystick.y;
        }
        
        const mag = Math.hypot(ax, ay);
        if(mag > 0){
           ax = (ax / mag) * this.acceleration;
           ay = (ay / mag) * this.acceleration;
        }

        this.vx += ax;
        this.vy += ay;
        
        this.vx *= this.friction;
        this.vy *= this.friction;

        const speed = Math.hypot(this.vx, this.vy);
        if (speed > this.maxSpeed) {
            this.vx = (this.vx / speed) * this.maxSpeed;
            this.vy = (this.vy / speed) * this.maxSpeed;
        }

        this.x += this.vx;
        this.y += this.vy;

        // World boundary collision
        this.x = Math.max(this.radius, Math.min(this.x, worldWidth - this.radius));
        this.y = Math.max(this.radius, Math.min(this.y, worldHeight - this.radius));
    }
    
    takeDamage(amount) {
        this.health -= amount;
        if (this.health < 0) this.health = 0;
    }

    applyKnockback(fromX, fromY, strength) {
        const angle = Math.atan2(this.y - fromY, this.x - fromX);
        this.vx += Math.cos(angle) * strength;
        this.vy += Math.sin(angle) * strength;
    }

    reset() {
        this.x = 400;
        this.y = 400;
        this.health = this.maxHealth;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'deepskyblue';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}