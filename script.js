class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Validate canvas
        if (!this.canvas || !this.ctx) {
            console.error('Canvas not found or context not supported');
            return;
        }
        
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        
        this.snake = [{x: 10, y: 10}];
        this.food = this.generateFood();
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.gameRunning = false;
        this.gamePaused = false;
        this.gameSpeed = 150;
        this.baseSpeed = 150;
        this.gameLoopId = null;
        this.lastDirection = {x: 0, y: 0};
        this.inputBuffer = [];
        this.maxInputBuffer = 3;
        
        this.setupEventListeners();
        this.updateHighScore();
        this.draw();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        
        // Add touch support for mobile
        this.canvas.addEventListener('touchstart', (e) => this.handleTouch(e));
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault());
        
        // Handle window resize
        window.addEventListener('resize', () => this.handleResize());
        
        // Prevent context menu on canvas
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    
    handleResize() {
        // Redraw the game when window is resized
        if (this.gameRunning && !this.gamePaused) {
            this.draw();
        }
    }
    
    handleTouch(e) {
        e.preventDefault();
        if (!this.gameRunning || this.gamePaused) return;
        
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        const deltaX = x - centerX;
        const deltaY = y - centerY;
        
        // Determine swipe direction
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            if (deltaX > 0 && this.lastDirection.x !== -1) {
                this.queueDirection(1, 0);
            } else if (deltaX < 0 && this.lastDirection.x !== 1) {
                this.queueDirection(-1, 0);
            }
        } else {
            if (deltaY > 0 && this.lastDirection.y !== -1) {
                this.queueDirection(0, 1);
            } else if (deltaY < 0 && this.lastDirection.y !== 0) {
                this.queueDirection(0, -1);
            }
        }
    }
    
    queueDirection(dx, dy) {
        // Prevent 180-degree turns
        if ((this.dx === 0 && this.dy === 0) || 
            (this.dx !== -dx || this.dy !== -dy)) {
            this.inputBuffer.push({x: dx, y: dy});
            
            // Keep only the last few inputs
            if (this.inputBuffer.length > this.maxInputBuffer) {
                this.inputBuffer.shift();
            }
        }
    }
    
    handleKeyPress(e) {
        if (!this.gameRunning || this.gamePaused) return;
        
        // Prevent default scrolling behavior for arrow keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
        
        switch (e.key) {
            case 'ArrowUp':
                this.queueDirection(0, -1);
                break;
            case 'ArrowDown':
                this.queueDirection(0, 1);
                break;
            case 'ArrowLeft':
                this.queueDirection(-1, 0);
                break;
            case 'ArrowRight':
                this.queueDirection(1, 0);
                break;
            case ' ':
                this.togglePause();
                break;
        }
    }
    
    generateFood() {
        const availableSpaces = [];
        
        // Find all available spaces
        for (let x = 0; x < this.tileCount; x++) {
            for (let y = 0; y < this.tileCount; y++) {
                if (!this.snake.some(segment => segment.x === x && segment.y === y)) {
                    availableSpaces.push({x, y});
                }
            }
        }
        
        // If no spaces available, game is won
        if (availableSpaces.length === 0) {
            this.gameWon();
            return null;
        }
        
        // Pick random available space
        const randomIndex = Math.floor(Math.random() * availableSpaces.length);
        return availableSpaces[randomIndex];
    }
    
    startGame() {
        if (this.gameRunning) return;
        
        this.resetGame();
        this.gameRunning = true;
        this.gamePaused = false;
        
        this.food = this.generateFood();
        if (!this.food) return; // Game won, don't start
        
        this.updateScore();
        this.updateButtonStates();
        this.gameLoop();
    }
    
    resetGame() {
        // Clear any existing game loop
        if (this.gameLoopId) {
            clearTimeout(this.gameLoopId);
            this.gameLoopId = null;
        }
        
        this.snake = [{x: 10, y: 10}];
        this.dx = 0;
        this.dy = 0;
        this.lastDirection = {x: 0, y: 0};
        this.score = 0;
        this.gameSpeed = this.baseSpeed;
        this.inputBuffer = [];
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        
        if (this.gamePaused) {
            // Clear the game loop when pausing
            if (this.gameLoopId) {
                clearTimeout(this.gameLoopId);
                this.gameLoopId = null;
            }
            // Redraw to show pause overlay
            this.draw();
        } else {
            // Resume the game loop
            this.gameLoop();
        }
        
        this.updateButtonStates();
    }
    
    // Method to force pause (useful for edge cases)
    forcePause() {
        if (this.gameRunning && !this.gamePaused) {
            this.togglePause();
        }
    }
    
    updateButtonStates() {
        const startBtn = document.getElementById('startBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        
        if (this.gameRunning) {
            startBtn.disabled = true;
            pauseBtn.disabled = false;
            pauseBtn.textContent = this.gamePaused ? 'Resume' : 'Pause';
        } else {
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            pauseBtn.textContent = 'Pause';
        }
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        this.update();
        this.draw();
        
        this.gameLoopId = setTimeout(() => this.gameLoop(), this.gameSpeed);
    }
    
    update() {
        // Safety check - ensure game is in valid state
        if (!this.gameRunning || this.gamePaused) return;
        
        // Process input buffer
        if (this.inputBuffer.length > 0) {
            const nextDirection = this.inputBuffer.shift();
            this.dx = nextDirection.x;
            this.dy = nextDirection.y;
            this.lastDirection = {x: this.dx, y: this.dy};
        }
        
        // Don't move if no direction set
        if (this.dx === 0 && this.dy === 0) return;
        
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        
        // Wall collision
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            this.gameOver();
            return;
        }
        
        // Self collision
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        // Food collision
        if (this.food && head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateScore();
            this.food = this.generateFood();
            
            // Increase speed gradually with limits
            this.gameSpeed = Math.max(50, this.baseSpeed - Math.floor(this.score / 50) * 10);
            
            if (!this.food) return; // Game won
        } else {
            this.snake.pop();
        }
        
        // Safety check - ensure snake doesn't exceed board size
        if (this.snake.length > this.tileCount * this.tileCount) {
            console.warn('Snake length exceeded board size, forcing game over');
            this.gameOver();
            return;
        }
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw snake
        this.snake.forEach((segment, index) => {
            if (index === 0) {
                // Head
                this.ctx.fillStyle = '#ff4444';
            } else {
                this.ctx.fillStyle = '#cc0000';
            }
            this.ctx.fillRect(segment.x * this.gridSize, segment.y * this.gridSize, this.gridSize - 2, this.gridSize - 2);
        });
        
        // Draw food
        if (this.food) {
            this.ctx.fillStyle = '#ff69b4';
            this.ctx.beginPath();
            this.ctx.arc(
                this.food.x * this.gridSize + this.gridSize / 2,
                this.food.y * this.gridSize + this.gridSize / 2,
                this.gridSize / 2 - 2,
                0,
                2 * Math.PI
            );
            this.ctx.fill();
        }
        
        // Draw grid lines (subtle)
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 0.5;
        for (let i = 0; i <= this.tileCount; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
        
        // Show pause indicator
        if (this.gamePaused && this.gameRunning) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        this.gamePaused = false;
        
        // Clear game loop
        if (this.gameLoopId) {
            clearTimeout(this.gameLoopId);
            this.gameLoopId = null;
        }
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.updateHighScore();
        }
        
        this.updateButtonStates();
        
        // Show game over message
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#FF5722';
        this.ctx.font = 'bold 30px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2 - 20);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        this.ctx.fillText('Click Start to play again', this.canvas.width / 2, this.canvas.height / 2 + 50);
    }
    
    gameWon() {
        this.gameRunning = false;
        this.gamePaused = false;
        
        // Clear game loop
        if (this.gameLoopId) {
            clearTimeout(this.gameLoopId);
            this.gameLoopId = null;
        }
        
        // Calculate perfect score (all tiles filled)
        const perfectScore = this.tileCount * this.tileCount * 10;
        this.score = perfectScore;
        this.updateScore();
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.updateHighScore();
        }
        
        this.updateButtonStates();
        
        // Show win message
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#4CAF50';
        this.ctx.font = 'bold 30px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('YOU WIN!', this.canvas.width / 2, this.canvas.height / 2 - 20);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px Arial';
        this.ctx.fillText(`Perfect Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        this.ctx.fillText('Snake filled the entire board!', this.canvas.width / 2, this.canvas.height / 2 + 50);
        this.ctx.fillText('Click Start to play again', this.canvas.width / 2, this.canvas.height / 2 + 80);
    }
    
    updateScore() {
        document.getElementById('score').textContent = this.score;
    }
    
    updateHighScore() {
        document.getElementById('highScore').textContent = this.highScore;
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});

