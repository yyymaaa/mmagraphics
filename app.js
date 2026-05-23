const canvas = document.getElementById('graphicsCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');

canvas.width = 800;
canvas.height = 600;

// ---------------------------------------------------------
// STAGE 1: APPLICATION STAGE
// Game rules, scoring states, brick maps, and winning/losing conditions.
// ---------------------------------------------------------

let score = 0;
let gameOver = false;
let gameWon = false; // Track the win state

// Object 1: Paddle Definition
const paddle = {
    x: canvas.width / 2 - 60,
    y: canvas.height - 40,
    width: 120,
    height: 15
};

// Track mouse movement to move the paddle instantly
canvas.addEventListener('mousemove', (e) => {
    if (gameOver || gameWon) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    paddle.x = mouseX - paddle.width / 2;
    
    // Keep paddle locked inside walls
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x > canvas.width - paddle.width) paddle.x = canvas.width - paddle.width;
});

// Object 2: Bouncing Ball Definition
const ball = {
    x: canvas.width / 2,
    y: canvas.height - 100,
    radius: 8,
    dx: 4, 
    dy: -4  
};

// Object 3: The Brick Grid Matrix
const brickRows = 4;
const brickCols = 8;
const brickWidth = 80;
const brickHeight = 25;
const brickPadding = 12;
const offsetTop = 80; // Pushed down slightly to make room for text instructions
const offsetLeft = 45;

const bricks = [];
for (let c = 0; c < brickCols; c++) {
    bricks[c] = [];
    for (let r = 0; r < brickRows; r++) {
        bricks[c][r] = { x: 0, y: 0, active: true };
    }
}

function updateGameLogic() {
    if (gameOver || gameWon) return;

    // Move ball coordinates using velocity increments
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Bounce off left or right walls
    if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
        ball.dx = -ball.dx;
    }
    // Bounce off top ceiling
    if (ball.y - ball.radius < 0) {
        ball.dy = -ball.dy;
    }

    // Bounce off user paddle
    if (ball.y + ball.radius > paddle.y && 
        ball.x > paddle.x && 
        ball.x < paddle.x + paddle.width) {
        ball.dy = -Math.abs(ball.dy); // Force upward bounce
    }

    // Brick collision grid scanning matrix & win checking
    let activeBricksLeft = false;

    for (let c = 0; c < brickCols; c++) {
        for (let r = 0; r < brickRows; r++) {
            const b = bricks[c][r];
            if (b.active) {
                activeBricksLeft = true; // We found at least one brick still standing

                if (ball.x > b.x && ball.x < b.x + brickWidth && 
                    ball.y > b.y && ball.y < b.y + brickHeight) {
                    ball.dy = -ball.dy;
                    b.active = false; // Break brick
                    score += 20;
                    scoreDisplay.innerText = score;
                }
            }
        }
    }

    // IF NO BRICKS ARE ACTIVE: STOP GAME AND TRIGGER WIN
    if (!activeBricksLeft) {
        gameWon = true;
    }

    // Fall out of bounds bottom check
    if (ball.y > canvas.height) {
        gameOver = true;
    }
}

// ---------------------------------------------------------
// STAGE 2: GEOMETRY STAGE
// Arranging shapes in global space, sizing grids, and text positioning.
// ---------------------------------------------------------
function computeGeometryPipeline() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Compute Brick Grid Placement
    for (let c = 0; c < brickCols; c++) {
        for (let r = 0; r < brickRows; r++) {
            if (bricks[c][r].active) {
                const brickX = c * (brickWidth + brickPadding) + offsetLeft;
                const brickY = r * (brickHeight + brickPadding) + offsetTop;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;
                
                rasterizeRectangle(brickX, brickY, brickWidth, brickHeight, '#00ffcc');
            }
        }
    }

    // 2. Map Paddle position coordinates
    rasterizeRectangle(paddle.x, paddle.y, paddle.width, paddle.height, '#ff0055');

    // 3. Map Ball position coordinates
    rasterizeCircle(ball.x, ball.y, ball.radius, '#ffff00');

    // 4. Map Dynamic Text Instruction Overlay
    // Stays visible during play, disappears on Game Over / Win screens
    if (!gameOver && !gameWon) {
        rasterizeText("MOVE MOUSE LEFT & RIGHT TO DESTROY THE BLOCKS", canvas.width / 2, 40, '14px monospace', '#888');
    }

    // End-of-Game Screen State geometry overlays
    if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        rasterizeText('GAME OVER', canvas.width / 2, canvas.height / 2, 'bold 40px monospace', '#ff0055');
    }

    if (gameWon) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        rasterizeText('VICTORY! ALL BLOCKS CLEARED', canvas.width / 2, canvas.height / 2, 'bold 40px monospace', '#00ffcc');
    }
}

// ---------------------------------------------------------
// STAGE 3: RASTERIZATION STAGE
// Painting shapes and characters directly into the pixel frame buffer.
// ---------------------------------------------------------
function rasterizeRectangle(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function rasterizeCircle(x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.closePath();
}

function rasterizeText(text, x, y, fontSettings, color) {
    ctx.fillStyle = color;
    ctx.font = fontSettings;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y);
}

// Central Engine Orchestrator Loop
function loop() {
    updateGameLogic();
    computeGeometryPipeline();
    requestAnimationFrame(loop);
}

loop();