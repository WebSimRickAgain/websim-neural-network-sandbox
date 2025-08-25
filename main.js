import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { NeuralNetwork } from './neural-network.js';
import { lerp, circlePolygonCollision } from './utils.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const healthBar = document.getElementById('health-bar');
const generationInfo = document.getElementById('generation-info');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// World dimensions
const worldWidth = 2000;
const worldHeight = 2000;

const player = new Player(worldWidth / 2, worldHeight / 2);
let enemies = [];
const initialEnemyCount = 10;
let particles = [];
let generation = 1;

// Generation management
let generationTimer = 0;
const generationDuration = 2000; // about 33 seconds at 60fps

const camera = {
    x: player.x,
    y: player.y,
    zoom: 1,
};

function setupJoystick() {
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouchDevice) {
        return;
    }

    const joystickZone = document.getElementById('joystick-zone');
    joystickZone.style.display = 'block';

    const joystickOptions = {
        zone: joystickZone,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'white',
        size: 100,
    };

    const manager = nipplejs.create(joystickOptions);

    manager.on('move', (evt, data) => {
        if (data.vector) {
            player.setJoystickInput(data.vector.x, data.vector.y, true);
        }
    });

    manager.on('end', () => {
        player.setJoystickInput(0, 0, false);
    });
}

function spawnEnemy(brain) {
    const angle = Math.random() * Math.PI * 2;
    // Spawn enemies somewhere in the world, but not too close to the player
    const spawnRadius = Math.max(canvas.width, canvas.height) * 0.7;
    const x = player.x + Math.cos(angle) * spawnRadius * (0.8 + Math.random() * 0.4);
    const y = player.y + Math.sin(angle) * spawnRadius * (0.8 + Math.random() * 0.4);

    const boundedX = Math.max(30, Math.min(x, worldWidth - 30));
    const boundedY = Math.max(30, Math.min(y, worldHeight - 30));
    
    const enemy = new Enemy(boundedX, boundedY, brain);
    enemies.push(enemy);
}

function initializeEnemies() {
    enemies = [];
    for (let i = 0; i < initialEnemyCount; i++) {
        spawnEnemy(new NeuralNetwork(3, 5, 3)); // 3 inputs, 5 hidden nodes, 3 outputs
    }
}

function evolveEnemies() {
    generation++;
    
    // Sort enemies by fitness, descending
    enemies.sort((a, b) => b.brain.fitness - a.brain.fitness);

    const newEnemies = [];
    const eliteCount = Math.max(1, Math.floor(initialEnemyCount * 0.2)); // Keep top 20%
    const survivors = enemies.slice(0, eliteCount);

    // Create the next generation
    for (let i = 0; i < initialEnemyCount; i++) {
        // Pick a random parent from the survivors
        const parent = survivors[i % eliteCount];
        const newBrain = NeuralNetwork.from(parent.brain);
        newBrain.mutate(0.1); // 10% mutation rate
        
        const angle = Math.random() * Math.PI * 2;
        const spawnRadius = Math.max(canvas.width, canvas.height) * 0.7;
        const x = player.x + Math.cos(angle) * spawnRadius * (0.8 + Math.random() * 0.4);
        const y = player.y + Math.sin(angle) * spawnRadius * (0.8 + Math.random() * 0.4);
    
        const boundedX = Math.max(30, Math.min(x, worldWidth - 30));
        const boundedY = Math.max(30, Math.min(y, worldHeight - 30));

        newEnemies.push(new Enemy(boundedX, boundedY, newBrain));
    }

    enemies = newEnemies;
    console.log(`Generation ${generation} created from ${survivors.length} survivors. Best fitness: ${survivors[0].brain.fitness.toFixed(2)}`);
}

function spawnBloodEffect(x, y) {
    const particleCount = 15;
    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            size: Math.random() * 3 + 1,
            life: 60, // frames
            color: 'firebrick'
        });
    }
}

function gameLoop() {
    // Update
    player.update(worldWidth, worldHeight);

    // Update generation timer
    generationTimer++;
    if (generationTimer >= generationDuration) {
        evolveEnemies();
        generationTimer = 0;
    }

    // Camera follows player smoothly
    camera.x = lerp(camera.x, player.x, 0.05);
    camera.y = lerp(camera.y, player.y, 0.05);

    enemies.forEach(enemy => {
        enemy.update(player, worldWidth, worldHeight);
        
        // Sword collision check with player
        const swordBox = enemy.getSwordCollisionBox();
        const playerCircle = { x: player.x, y: player.y, radius: player.radius };

        if (circlePolygonCollision(playerCircle, swordBox)) {
             player.takeDamage(0.5); // Damage per frame
             spawnBloodEffect(player.x, player.y);
             player.applyKnockback(enemy.x, enemy.y, 5);
             
             // Reward enemy for a successful hit
             if (!enemy.hitDuringSwing) {
                 enemy.brain.fitness += 10;
                 enemy.hitDuringSwing = true;
             }
        }
    });
    
    if (player.health <= 0) {
        console.log("Player defeated! Resetting game.");
        player.reset();
        generation = 1;
        initializeEnemies();
    }

    // Enemy to enemy collision
    for (let i = 0; i < enemies.length; i++) {
        for (let j = i + 1; j < enemies.length; j++) {
            const e1 = enemies[i];
            const e2 = enemies[j];
            const dist = Math.hypot(e1.x - e2.x, e1.y - e2.y);
            const min_dist = (e1.size / 2) + (e2.size / 2);
            if (dist < min_dist) {
                const angle = Math.atan2(e1.y - e2.y, e1.x - e2.x);
                const overlap = min_dist - dist;
                const pushX = Math.cos(angle) * overlap * 0.5;
                const pushY = Math.sin(angle) * overlap * 0.5;
                
                e1.x += pushX;
                e1.y += pushY;
                e2.x -= pushX;
                e2.y -= pushY;
            }
        }
    }

    // Update particles
    particles.forEach((p, index) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98; // friction
        p.vy *= 0.98;
        p.life--;
        if (p.life <= 0) {
            particles.splice(index, 1);
        }
    });

    // Draw
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    // Center camera on the screen
    ctx.translate(canvas.width / 2, canvas.height / 2);
    // Apply zoom
    ctx.scale(camera.zoom, camera.zoom);
    // Move world relative to camera
    ctx.translate(-camera.x, -camera.y);
    
    // Draw world border
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, worldWidth, worldHeight);

    player.draw(ctx);
    enemies.forEach(enemy => enemy.draw(ctx));

    // Draw particles
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.restore();
    
    // Update UI
    healthBar.style.width = `${(player.health / player.maxHealth) * 100}%`;
    const timeLeft = Math.ceil((generationDuration - generationTimer) / 60);
    generationInfo.textContent = `Generation: ${generation} | Time left: ${timeLeft}s`;

    requestAnimationFrame(gameLoop);
}

initializeEnemies();
setupJoystick();
gameLoop();

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});