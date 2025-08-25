import { NeuralNetwork } from "./neural-network.js";
import { lerp } from "./utils.js";

let nextId = 0;
let highestGeneration = 1;

export class Enemy {
    constructor(x, y, brain) {
        this.id = nextId++;
        this.x = x;
        this.y = y;
        this.size = 30;
        this.speed = 1.5;
        this.isAlive = true;
        this.health = 100;
        this.maxHealth = 100;
        
        if (brain instanceof NeuralNetwork) {
            this.brain = brain;
            this.generation = brain.generation;
            if(this.generation > highestGeneration) {
                highestGeneration = this.generation;
                console.log(`New highest generation: ${highestGeneration}`);
            }
        } else {
            this.brain = new NeuralNetwork(3, 5, 3);
            this.generation = 1;
        }
        this.brain.fitness = 0;
        
        this.attackCooldown = 0;
        this.isAttacking = false;
        this.attackDuration = 0;
        this.swordAngle = 0;
        this.targetSwordAngle = 0;
        this.handAngle = 0;

        // Properties for learning
        this.previousDistance = Infinity;
        this.hitDuringSwing = false;

        // Sword properties for collision
        this.swordLength = 40;
        this.swordWidth = 6;
    }

    update(player, worldWidth, worldHeight) {
        if (!this.isAlive) return;

        // Provide inputs to the neural network
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.hypot(dx, dy);
        
        // Normalize inputs using a fixed "sight range" for the endless world
        const sightRange = 800; // The enemy's effective sight range
        const inputs = [
            Math.max(-1, Math.min(1, dx / sightRange)),
            Math.max(-1, Math.min(1, dy / sightRange)),
            Math.max(-1, Math.min(1, distance / sightRange))
        ];

        // Get outputs from the network
        const outputs = this.brain.predict(inputs);
        const moveX = outputs[0]; // -1 to 1
        const moveY = outputs[1]; // -1 to 1
        const attackDecision = outputs[2]; // 0 to 1

        // Move based on outputs
        const mag = Math.hypot(moveX, moveY);
        if (mag > 0) {
            this.x += (moveX / mag) * this.speed;
            this.y += (moveY / mag) * this.speed;
        }
        
        // Reward or punish based on movement relative to player
        const newDistance = Math.hypot(player.x - this.x, player.y - this.y);
        if (newDistance < distance) {
            this.brain.fitness += 0.1; // Reward for getting closer
        } else {
            this.brain.fitness -= 0.15; // Punish for moving away
        }

        // World boundary collision
        const halfSize = this.size / 2;
        this.x = Math.max(halfSize, Math.min(this.x, worldWidth - halfSize));
        this.y = Math.max(halfSize, Math.min(this.y, worldHeight - halfSize));

        // Update hand/sword direction
        this.handAngle = Math.atan2(dy, dx);

        // Attack logic
        if (this.attackCooldown > 0) this.attackCooldown--;
        if (this.isAttacking) {
            this.attackDuration--;
            if (this.attackDuration <= 0) {
                this.isAttacking = false;
                // Punish if the swing completed without hitting the player
                if (!this.hitDuringSwing) {
                    this.brain.fitness -= 5;
                }
            }
        }

        if (attackDecision > 0.7 && this.attackCooldown === 0 && !this.isAttacking) {
            this.isAttacking = true;
            this.attackDuration = 30; // frames
            this.attackCooldown = 90; // frames
            this.targetSwordAngle = this.handAngle + Math.PI / 2;
            this.hitDuringSwing = false; // Reset for this new attack
        }
        
        // Animate sword swing
        const swingSpeed = 0.2;
        if(this.isAttacking) {
             this.swordAngle = lerp(this.swordAngle, this.targetSwordAngle, swingSpeed);
        } else {
             this.swordAngle = lerp(this.swordAngle, this.handAngle, swingSpeed);
        }
    }

    getSwordCollisionBox() {
        const handDist = this.size * 0.8;
        const handX = this.x + Math.cos(this.handAngle) * handDist;
        const handY = this.y + Math.sin(this.handAngle) * handDist;

        // The sword's corners relative to its center (pivot point on hand)
        const corners = [
            { x: 0, y: -this.swordWidth / 2 },
            { x: this.swordLength, y: -this.swordWidth / 2 },
            { x: this.swordLength, y: this.swordWidth / 2 },
            { x: 0, y: this.swordWidth / 2 },
        ];

        // Rotate and translate corners to world space
        const cosAngle = Math.cos(this.swordAngle);
        const sinAngle = Math.sin(this.swordAngle);

        const worldCorners = corners.map(corner => ({
            x: handX + corner.x * cosAngle - corner.y * sinAngle,
            y: handY + corner.x * sinAngle + corner.y * cosAngle,
        }));
        
        return worldCorners;
    }

    draw(ctx) {
        const angle = this.handAngle;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(angle + Math.PI / 2); // Orient triangle to face player

        // Body (Triangle)
        ctx.beginPath();
        ctx.moveTo(0, -this.size);
        ctx.lineTo(-this.size / 2, this.size / 2);
        ctx.lineTo(this.size / 2, this.size / 2);
        ctx.closePath();
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Face
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(-this.size * 0.15, -this.size * 0.2, 2, 0, Math.PI * 2); // Left eye
        ctx.arc(this.size * 0.15, -this.size * 0.2, 2, 0, Math.PI * 2);  // Right eye
        ctx.fill();

        ctx.restore();

        // Hands and Sword (drawn relative to body)
        const handDist = this.size * 0.8;
        const handRadius = 6;
        
        const handX = this.x + Math.cos(this.handAngle) * handDist;
        const handY = this.y + Math.sin(this.handAngle) * handDist;

        // Draw Hand
        ctx.beginPath();
        ctx.arc(handX, handY, handRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw Sword
        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(this.swordAngle);
        ctx.beginPath();
        ctx.rect(0, -this.swordWidth / 2, this.swordLength, this.swordWidth);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}