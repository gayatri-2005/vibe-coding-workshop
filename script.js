// Get the canvas and its 2D rendering context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas dimensions to fill the window
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// --- Game Configuration ---

// Define the horizontal positions for the three lanes
const lanes = [canvas.width / 2 - 100, canvas.width / 2, canvas.width / 2 + 100];
// Track the player's current lane (0: left, 1: middle, 2: right)
let currentLane = 1;

// --- Game State Variables ---

// Initial speed of the game
let gameSpeed = 5;
// Player's score
let score = 0;

// --- Player Class ---

class Player {
    constructor() {
        // Initial position and dimensions
        this.x = lanes[currentLane];
        this.y = canvas.height - 100;
        this.width = 50;
        this.height = 50;
        // Player color
        this.color = '#00ff00';
        // Velocity for movement
        this.velocityX = 0;
        this.velocityY = 0;
        // Gravity effect
        this.gravity = 0.5;
        // Jumping state
        this.isJumping = false;
    }

    draw() {
        // Draw a motion trail behind the player
        ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
        for (let i = 0; i < 5; i++) {
            ctx.fillRect(this.x - this.velocityX * i * 2, this.y - this.velocityY * i * 2, this.width, this.height);
        }

        // Draw the player with a neon glow
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 20;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        // Reset shadow blur to avoid affecting other elements
        ctx.shadowBlur = 0;
    }

    update() {
        // Update position based on velocity
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Apply gravity to vertical movement
        if (this.y + this.height < canvas.height) {
            this.velocityY += this.gravity;
        } else {
            // Stop falling when on the ground
            this.velocityY = 0;
            this.isJumping = false;
            this.y = canvas.height - this.height;
        }

        // Snap player to the current lane's horizontal position
        this.x = lanes[currentLane];

        // Handle jumping
        if (keys.space && !this.isJumping) {
            this.velocityY = -15;
            this.isJumping = true;
        }
    }
}

// Create the player instance
const player = new Player();

// --- Ground Class ---

class Ground {
    constructor() {
        // Ground color
        this.color = '#333';
        this.height = 50; // This was missing
    }

    draw() {
        // Draw the ground as a trapezoid
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        ctx.lineTo(canvas.width, canvas.height);
        ctx.lineTo(vanishingPoint.x + (canvas.width / 2) * 0.5, vanishingPoint.y);
        ctx.lineTo(vanishingPoint.x - (canvas.width / 2) * 0.5, vanishingPoint.y);
        ctx.closePath();
        ctx.fill();

        // Draw lane lines that converge at the vanishing point
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        for (let i = 0; i < lanes.length; i++) {
            const laneX = lanes[i];
            const proj = project(laneX, canvas.height, 0);
            ctx.beginPath();
            ctx.moveTo(laneX, canvas.height);
            ctx.lineTo(vanishingPoint.x, vanishingPoint.y);
            ctx.stroke();
        }
    }
}

// Create the ground instance
const ground = new Ground();

// --- Particle Class ---

const particles = [];
class Particle {
    constructor() {
        // Random initial position, size, speed, and color
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 2 - 1;
        this.speedY = Math.random() * 2 - 1;
        this.color = `hsl(${Math.random() * 360}, 100%, 50%)`;
    }

    draw() {
        // Draw a circular particle
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }

    update() {
        // Move the particle
        this.x += this.speedX;
        this.y += this.speedY;
        // Shrink the particle over time
        if (this.size > 0.2) this.size -= 0.1;
    }
}

// --- Particle Initialization ---

function initParticles() {
    // Create an initial set of particles
    for (let i = 0; i < 100; i++) {
        particles.push(new Particle());
    }
}

initParticles();

// --- 3D Projection ---

const vanishingPoint = { x: canvas.width / 2, y: canvas.height / 2 };
const fieldOfView = 500;

function project(x, y, z) {
    const scale = fieldOfView / (fieldOfView + z);
    const projX = (x - vanishingPoint.x) * scale + vanishingPoint.x;
    const projY = (y - vanishingPoint.y) * scale + vanishingPoint.y;
    return { x: projX, y: projY, scale: scale };
}

// --- Obstacle Class ---

const obstacles = [];
class Obstacle {
    constructor(lane) {
        // Dimensions and initial position
        this.width = 100;
        this.height = 100;
        this.x = lanes[lane] - this.width / 2;
        this.y = canvas.height - this.height;
        this.z = fieldOfView;
        this.lane = lane;
        this.color = '#ff0000';
    }

    draw() {
        // Project the 3D coordinates to 2D
        const proj = project(this.x, this.y, this.z);
        const width = this.width * proj.scale;
        const height = this.height * proj.scale;
        const x = proj.x - width / 2;
        const y = proj.y - height;

        // Draw the obstacle
        ctx.fillStyle = this.color;
        ctx.fillRect(x, y, width, height);
    }

    update() {
        // Move the obstacle towards the player
        this.z -= gameSpeed;
    }
}

// --- Obstacle Spawning ---

function spawnObstacle() {
    // Randomly select a lane for the new obstacle
    const lane = Math.floor(Math.random() * lanes.length);
    obstacles.push(new Obstacle(lane));
}

// Spawn obstacles at regular intervals
setInterval(spawnObstacle, 2000);

// --- Background Building Class ---

const background = [];
class Building {
    constructor(x, y, width, height, color, speed) {
        // Properties for each building
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.speed = speed;
    }

    draw() {
        // Draw a building
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        // Move the building for a parallax effect
        this.x -= this.speed * (gameSpeed / 5);
        // Reset position when off-screen
        if (this.x + this.width < 0) {
            this.x = canvas.width;
        }
    }
}

// --- Background Initialization ---

function initBackground() {
    // Create a set of buildings for the background
    for (let i = 0; i < 10; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * (canvas.height - 200);
        const width = Math.random() * 50 + 20;
        const height = canvas.height - y - ground.height;
        const color = `hsl(${Math.random() * 360}, 100%, 50%)`;
        const speed = Math.random() * 2 + 1;
        background.push(new Building(x, y, width, height, color, speed));
    }
}

initBackground();

// --- Input Handling ---

// Keyboard input state
const keys = {
    left: false,
    right: false,
    space: false
};

// Event listeners for keyboard controls
window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') {
        if (currentLane > 0) currentLane--;
    }
    if (e.code === 'ArrowRight') {
        if (currentLane < lanes.length - 1) currentLane++;
    }
    if (e.code === 'Space') keys.space = true;
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') keys.space = false;
});

// --- Swipe Controls ---

let touchStartX = 0;
let touchEndX = 0;

// Event listeners for touch input
window.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
});

window.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
});

// Determine swipe direction
function handleSwipe() {
    if (touchEndX < touchStartX) {
        if (currentLane > 0) currentLane--;
    }
    if (touchEndX > touchStartX) {
        if (currentLane < lanes.length - 1) currentLane++;
    }
}

// --- Game Loop ---

let animationFrameId;
function gameLoop() {
    // Request the next frame
    animationFrameId = requestAnimationFrame(gameLoop);

    // Create a color-shifting background effect
    const hue = 200 + (gameSpeed * 10) % 160;
    ctx.fillStyle = `hsl(${hue}, 100%, 5%)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Update score and increase difficulty
    score++;
    if (score % 100 === 0) {
        gameSpeed += 0.1;
    }

    // Update and draw all game elements
    background.forEach(building => {
        building.update();
        building.draw();
    });

    particles.forEach((particle, index) => {
        if (particle.size <= 0.2) {
            // Replace faded particles with new ones
            particles.splice(index, 1);
            particles.push(new Particle());
        }
        particle.update();
        particle.draw();
    });

    ground.draw();

    obstacles.forEach((obstacle, index) => {
        obstacle.update();
        obstacle.draw();

        // Remove obstacles that have passed the player
        if (obstacle.z < -fieldOfView) {
            obstacles.splice(index, 1);
        }

        // Collision detection
        if (obstacle.lane === currentLane && obstacle.z < player.height && obstacle.z > -obstacle.height) {
            const proj = project(obstacle.x, obstacle.y, obstacle.z);
            const obstacleHeight = obstacle.height * proj.scale;
            const obstacleY = proj.y - obstacleHeight;

            if (player.y < obstacleY + obstacleHeight && player.y + player.height > obstacleY) {
                // End the game on collision
                cancelAnimationFrame(animationFrameId);
                document.getElementById('finalScore').textContent = score;
                document.getElementById('gameOverScreen').style.display = 'block';
            }
        }
    });

    player.update();
    player.draw();

    // Draw the current score on the screen
    ctx.fillStyle = '#fff';
    ctx.font = '30px Orbitron';
    ctx.fillText(`Score: ${score}`, 20, 40);
}

// --- Game Start and Retry Logic ---

// Event listener for the start button
document.getElementById('startButton').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameCanvas').style.display = 'block';
    document.getElementById('backgroundMusic').play();
    gameLoop();
});

// Event listener for the retry button
document.getElementById('retryButton').addEventListener('click', () => {
    // Reset all game variables to their initial states
    score = 0;
    gameSpeed = 5;
    obstacles.length = 0;
    currentLane = 1;

    // Hide the game over screen
    document.getElementById('gameOverScreen').style.display = 'none';

    // Restart the game loop
    gameLoop();
});
