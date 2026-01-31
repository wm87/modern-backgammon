// ========== SPIELKONSTANTEN ==========
const GameState = {
    PLAYER1: 1,  // Weiß - bewegt sich von 1 nach 24
    PLAYER2: 2   // Schwarz - bewegt sich von 24 nach 1
};

// ========== 3D WÜRFEL KLASSE ==========
class Dice3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.element = null;
        this.value = 0;
        this.isRolling = false;
        this.create();
    }

    create() {
        this.element = document.createElement('div');
        this.element.className = 'dice-3d';

        const faces = [1, 2, 3, 4, 5, 6];
        faces.forEach(faceNum => {
            const face = document.createElement('div');
            face.className = `face face-${faceNum}`;

            const faceGrid = document.createElement('div');
            faceGrid.className = 'face-grid';

            this.createDots(faceGrid, faceNum);

            face.appendChild(faceGrid);
            this.element.appendChild(face);
        });

        this.container.appendChild(this.element);
        this.setValue(0);

        this.element.addEventListener('click', () => {
            if (!this.isRolling && game && game.canRoll && !game.gameOver) {
                game.rollDice();
            }
        });

        this.element.addEventListener('mouseenter', () => {
            if (!this.isRolling && game && game.canRoll && !game.gameOver) {
                this.element.style.transform = 'scale(1.05)';
            }
        });

        this.element.addEventListener('mouseleave', () => {
            if (!this.isRolling) {
                this.element.style.transform = '';
            }
        });
    }

    createDots(container, value) {
        container.innerHTML = '';

        const dotPositions = {
            1: [[1, 1]],
            2: [[0, 0], [2, 2]],
            3: [[0, 0], [1, 1], [2, 2]],
            4: [[0, 0], [0, 2], [2, 0], [2, 2]],
            5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
            6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]]
        };

        const positions = dotPositions[value] || [];

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const dot = document.createElement('div');
                dot.className = 'dot';

                const shouldShowDot = positions.some(pos => pos[0] === row && pos[1] === col);
                dot.style.opacity = shouldShowDot ? '1' : '0';

                container.appendChild(dot);
            }
        }
    }

    setValue(value) {
        this.value = value;

        if (value > 0) {
            const rotations = {
                1: 'rotateX(0deg) rotateY(0deg)',
                2: 'rotateY(-90deg)',
                3: 'rotateX(-90deg)',
                4: 'rotateX(90deg)',
                5: 'rotateY(90deg)',
                6: 'rotateY(180deg)'
            };

            this.element.style.transform = rotations[value];

            const faces = this.element.querySelectorAll('.face-grid');
            faces.forEach((faceGrid, index) => {
                this.createDots(faceGrid, index + 1);
            });
        } else {
            this.element.style.transform = 'rotateX(0deg) rotateY(0deg)';
        }
    }

    roll() {
        return new Promise(resolve => {
            this.isRolling = true;
            this.element.classList.add('rolling');

            const randomInterval = setInterval(() => {
                const randomValue = Math.floor(Math.random() * 6) + 1;
                const rotations = {
                    1: 'rotateX(0deg) rotateY(0deg)',
                    2: 'rotateY(-90deg)',
                    3: 'rotateX(-90deg)',
                    4: 'rotateX(90deg)',
                    5: 'rotateY(90deg)',
                    6: 'rotateY(180deg)'
                };
                this.element.style.transform = rotations[randomValue];
            }, 100);

            setTimeout(() => {
                clearInterval(randomInterval);
                this.element.classList.remove('rolling');
                this.isRolling = false;
                resolve();
            }, 1000);
        });
    }
}

class BackgammonGame {
    constructor() {
        this.currentPlayer = GameState.PLAYER1;
        this.dice = [0, 0];
        this.diceUsed = [false, false];
        this.canRoll = true;
        this.selectedChecker = null;
        this.points = new Array(24).fill().map(() => []);
        this.bar = { [GameState.PLAYER1]: 0, [GameState.PLAYER2]: 0 };
        this.off = { [GameState.PLAYER1]: 0, [GameState.PLAYER2]: 0 };
        this.gameOver = false;
        this.movesHistory = [];
        this.possibleMoves = [];

        this.dice3D = [null, null];

        this.lastUpdateTime = 0;
        this.updateThrottle = 100;

        this.stats = {
            totalMoves: 0,
            totalRolls: 0,
            totalDoubles: 0,
            player1Hits: 0,
            player2Hits: 0,
            diceValues: [],
            gameStartTime: Date.now(),
            lastMoveTime: Date.now()
        };

        this.initGame();
    }

    initGame() {
        for (let i = 0; i < 24; i++) {
            this.points[i] = [];
        }

        // Initiales Setup der Steine
        this.points[0] = Array(2).fill(GameState.PLAYER1);
        this.points[11] = Array(5).fill(GameState.PLAYER1);
        this.points[16] = Array(3).fill(GameState.PLAYER1);
        this.points[18] = Array(5).fill(GameState.PLAYER1);

        this.points[23] = Array(2).fill(GameState.PLAYER2);
        this.points[12] = Array(5).fill(GameState.PLAYER2);
        this.points[7] = Array(3).fill(GameState.PLAYER2);
        this.points[5] = Array(5).fill(GameState.PLAYER2);

        this.bar = { [GameState.PLAYER1]: 0, [GameState.PLAYER2]: 0 };
        this.off = { [GameState.PLAYER1]: 0, [GameState.PLAYER2]: 0 };
        this.currentPlayer = GameState.PLAYER1;
        this.dice = [0, 0];
        this.diceUsed = [false, false];
        this.canRoll = true;
        this.selectedChecker = null;
        this.gameOver = false;
        this.movesHistory = [
            "Spiel gestartet. Spieler 1 (Weiß) beginnt.",
            "Regel: Maximal 5 Steine pro Punkt erlaubt!",
            "Achtung: Exakte Augenzahl zum Auswürfeln nötig!"
        ];
        this.possibleMoves = [];

        this.stats = {
            totalMoves: 0,
            totalRolls: 0,
            totalDoubles: 0,
            player1Hits: 0,
            player2Hits: 0,
            diceValues: [],
            gameStartTime: Date.now(),
            lastMoveTime: Date.now()
        };

        this.init3DDice();
        this.throttledUpdateUI();
        this.updateStats();
        this.clearDiceDisplay();
    }

    init3DDice() {
        const diceLeft = document.getElementById('dice-left-3d');
        const diceRight = document.getElementById('dice-right-3d');
        diceLeft.innerHTML = '';
        diceRight.innerHTML = '';

        this.dice3D[0] = new Dice3D('dice-left-3d');
        this.dice3D[1] = new Dice3D('dice-right-3d');
    }

    async rollDice() {
        if (!this.canRoll || this.gameOver) return;

        const rollButton = document.getElementById('roll-button');
        rollButton.disabled = true;
        rollButton.innerHTML = '<i class="fas fa-dice"></i> Würfeln <div class="loading"></div>';

        const die1 = Math.floor(Math.random() * 6) + 1;
        const die2 = Math.floor(Math.random() * 6) + 1;

        await Promise.all([
            this.dice3D[0].roll(),
            this.dice3D[1].roll()
        ]);

        this.dice3D[0].setValue(die1);
        this.dice3D[1].setValue(die2);

        this.dice = [die1, die2];
        this.diceUsed = [false, false];

        this.stats.totalRolls++;
        this.stats.diceValues.push(die1, die2);

        if (die1 === die2) {
            this.stats.totalDoubles++;
            this.dice = [die1, die1, die1, die1];
            this.diceUsed = [false, false, false, false];
            this.addToHistory(`Spieler ${this.currentPlayer} (${this.currentPlayer === 1 ? 'Weiß' : 'Schwarz'}) würfelt Pasch ${die1}!`);
        } else {
            this.addToHistory(`Spieler ${this.currentPlayer} (${this.currentPlayer === 1 ? 'Weiß' : 'Schwarz'}) würfelt ${die1} und ${die2}.`);
        }

        this.canRoll = false;
        this.selectedChecker = null;

        this.calculatePossibleMoves();

        if (this.possibleMoves.length === 0) {
            this.addToHistory(`Spieler ${this.currentPlayer} kann nicht ziehen. Zug beendet.`);
            setTimeout(() => this.endTurn(), 500);
        }

        rollButton.disabled = false;
        rollButton.innerHTML = '<i class="fas fa-dice"></i> Würfeln';
        this.throttledUpdateUI();
        this.updateStats();
    }

    clearDiceDisplay() {
        if (this.dice3D[0]) this.dice3D[0].setValue(0);
        if (this.dice3D[1]) this.dice3D[1].setValue(0);
    }

    calculatePossibleMoves() {
        this.possibleMoves = [];
        const player = this.currentPlayer;
        const availableDice = this.getAvailableDice();

        if (availableDice.length === 0) return;

        if (this.bar[player] > 0) {
            for (const die of availableDice) {
                const targetIndex = this.getBarTargetIndex(die, player);
                if (targetIndex !== -1 && this.isValidMoveFromBar(targetIndex, player)) {
                    this.possibleMoves.push({
                        from: 'bar',
                        to: targetIndex,
                        die: die
                    });
                }
            }
            return;
        }

        const allInHome = this.allCheckersInHome(player);

        if (allInHome) {
            this.calculateExactBearOffMoves(player, availableDice);
        } else {
            this.calculateNormalMoves(player, availableDice);
        }
    }

    calculateExactBearOffMoves(player, availableDice) {
        for (const die of availableDice) {
            const exactPoint = this.findExactBearOffPoint(die, player);
            if (exactPoint !== -1) {
                this.possibleMoves.push({
                    from: exactPoint,
                    to: 'off',
                    die: die
                });
            }

            this.calculateHomeMoves(player, [die]);
        }
    }

    findExactBearOffPoint(die, player) {
        if (player === GameState.PLAYER1) {
            const pointIndex = 24 - die;
            if (pointIndex >= 18 && pointIndex <= 23 && this.isPlayerPoint(pointIndex, player)) {
                return pointIndex;
            }
        } else {
            const pointIndex = die - 1;
            if (pointIndex >= 0 && pointIndex <= 5 && this.isPlayerPoint(pointIndex, player)) {
                return pointIndex;
            }
        }
        return -1;
    }

    getAvailableDice() {
        const available = [];
        for (let i = 0; i < this.dice.length; i++) {
            if (!this.diceUsed[i]) {
                available.push(this.dice[i]);
            }
        }
        return available;
    }

    calculateNormalMoves(player, availableDice) {
        for (let i = 0; i < 24; i++) {
            if (this.isPlayerPoint(i, player)) {
                for (const die of availableDice) {
                    let targetIndex;
                    if (player === GameState.PLAYER1) {
                        targetIndex = i + die;
                    } else {
                        targetIndex = i - die;
                    }

                    if (targetIndex >= 0 && targetIndex < 24 && this.isValidMove(i, targetIndex, player)) {
                        this.possibleMoves.push({
                            from: i,
                            to: targetIndex,
                            die: die
                        });
                    }
                }
            }
        }
    }

    calculateHomeMoves(player, availableDice) {
        const homeIndices = this.getHomeIndices(player);

        for (const fromIndex of homeIndices) {
            if (this.isPlayerPoint(fromIndex, player)) {
                for (const die of availableDice) {
                    let toIndex;

                    if (player === GameState.PLAYER1) {
                        toIndex = fromIndex + die;
                    } else {
                        toIndex = fromIndex - die;
                    }

                    if (homeIndices.includes(toIndex)) {
                        if (this.isValidMoveInHome(fromIndex, toIndex, player)) {
                            this.possibleMoves.push({
                                from: fromIndex,
                                to: toIndex,
                                die: die
                            });
                        }
                    }
                }
            }
        }
    }

    allCheckersInHome(player) {
        const homeIndices = this.getHomeIndices(player);
        let checkersOutsideHome = 0;

        for (let i = 0; i < 24; i++) {
            if (this.isPlayerPoint(i, player) && !homeIndices.includes(i)) {
                checkersOutsideHome += this.points[i].length;
            }
        }

        checkersOutsideHome += this.bar[player];

        return checkersOutsideHome === 0;
    }

    getHomeIndices(player) {
        if (player === GameState.PLAYER1) {
            return [18, 19, 20, 21, 22, 23];
        } else {
            return [0, 1, 2, 3, 4, 5];
        }
    }

    isValidMove(fromIndex, toIndex, player) {
        if (player === GameState.PLAYER1 && toIndex <= fromIndex) return false;
        if (player === GameState.PLAYER2 && toIndex >= fromIndex) return false;

        const targetPoint = this.points[toIndex];

        if (targetPoint.length >= 2 && targetPoint[0] !== player) return false;

        let newCount = targetPoint.length;
        if (targetPoint.length === 0 || targetPoint[0] === player) {
            newCount += 1;
        } else if (targetPoint.length === 1 && targetPoint[0] !== player) {
            newCount = 1;
        }

        if (newCount > 5) return false;

        return true;
    }

    isValidMoveInHome(fromIndex, toIndex, player) {
        if (player === GameState.PLAYER1) {
            if (toIndex <= fromIndex) return false;
        } else {
            if (toIndex >= fromIndex) return false;
        }

        return this.isValidMove(fromIndex, toIndex, player);
    }

    isValidMoveFromBar(toIndex, player) {
        const targetPoint = this.points[toIndex];

        if (targetPoint.length >= 2 && targetPoint[0] !== player) {
            return false;
        }

        let newCount = targetPoint.length;
        if (targetPoint.length === 0 || targetPoint[0] === player) {
            newCount += 1;
        } else if (targetPoint.length === 1 && targetPoint[0] !== player) {
            newCount = 1;
        }

        if (newCount > 5) return false;

        return true;
    }

    isPlayerPoint(index, player) {
        if (index < 0 || index > 23) return false;
        const point = this.points[index];
        return point.length > 0 && point[0] === player;
    }

    getBarTargetIndex(die, player) {
        if (player === GameState.PLAYER1) {
            return die - 1;
        } else {
            return 24 - die;
        }
    }

    executeMove(move) {
        const { from, to, die } = move;
        const player = this.currentPlayer;

        const dieIndex = this.dice.findIndex((d, i) => d === die && !this.diceUsed[i]);
        if (dieIndex !== -1) {
            this.diceUsed[dieIndex] = true;
        }

        if (from === 'bar') {
            this.executeBarMove(to, player);
        } else if (to === 'off') {
            this.executeBearOff(from, player);
        } else {
            this.executeNormalMove(from, to, player);
        }

        this.stats.totalMoves++;
        this.stats.lastMoveTime = Date.now();

        this.checkGameEnd();

        if (!this.gameOver) {
            this.calculatePossibleMoves();

            const allDiceUsed = this.diceUsed.every(used => used);
            const noMovesLeft = this.possibleMoves.length === 0;

            if (allDiceUsed || noMovesLeft) {
                setTimeout(() => this.endTurn(), 300);
            }
        }

        this.selectedChecker = null;
        this.throttledUpdateUI();
        this.updateStats();
    }

    executeBarMove(toIndex, player) {
        const targetPoint = this.points[toIndex];

        if (targetPoint.length === 1 && targetPoint[0] !== player) {
            const opponent = targetPoint[0];
            this.bar[opponent]++;
            this.points[toIndex] = [];

            if (player === GameState.PLAYER1) {
                this.stats.player1Hits++;
            } else {
                this.stats.player2Hits++;
            }

            this.addToHistory(`Spieler ${player} (${player === 1 ? 'Weiß' : 'Schwarz'}) schlägt gegnerischen Stein von der Bar auf Punkt ${toIndex + 1}!`);
        }

        this.bar[player]--;
        this.points[toIndex].push(player);
        this.addToHistory(`Spieler ${player} (${player === 1 ? 'Weiß' : 'Schwarz'}) von Bar auf Punkt ${toIndex + 1}.`);
    }

    executeBearOff(fromIndex, player) {
        const checkerIndex = this.points[fromIndex].indexOf(player);
        if (checkerIndex !== -1) {
            this.points[fromIndex].splice(checkerIndex, 1);
            this.off[player]++;
            this.addToHistory(`Spieler ${player} (${player === 1 ? 'Weiß' : 'Schwarz'}) würfelt Stein von Punkt ${fromIndex + 1} aus!`);
        }
    }

    executeNormalMove(fromIndex, toIndex, player) {
        const targetPoint = this.points[toIndex];

        if (targetPoint.length === 1 && targetPoint[0] !== player) {
            const opponent = targetPoint[0];
            this.bar[opponent]++;
            this.points[toIndex] = [];

            if (player === GameState.PLAYER1) {
                this.stats.player1Hits++;
            } else {
                this.stats.player2Hits++;
            }

            this.addToHistory(`Spieler ${player} (${player === 1 ? 'Weiß' : 'Schwarz'}) schlägt Stein auf Punkt ${toIndex + 1}!`);
        }

        const checkerIndex = this.points[fromIndex].indexOf(player);
        if (checkerIndex !== -1) {
            this.points[fromIndex].splice(checkerIndex, 1);
        }
        this.points[toIndex].push(player);
        this.addToHistory(`Spieler ${player} (${player === 1 ? 'Weiß' : 'Schwarz'}): Punkt ${fromIndex + 1} → ${toIndex + 1}`);
    }

    endTurn() {
        this.currentPlayer = this.currentPlayer === GameState.PLAYER1 ? GameState.PLAYER2 : GameState.PLAYER1;
        this.canRoll = true;
        this.selectedChecker = null;
        this.dice = [0, 0];
        this.diceUsed = [false, false];
        this.possibleMoves = [];

        this.clearDiceDisplay();

        const playerName = this.currentPlayer === GameState.PLAYER1 ? "Weiß" : "Schwarz";
        this.addToHistory(`Spieler ${this.currentPlayer} (${playerName}) ist am Zug.`);
        this.throttledUpdateUI();
    }

    checkGameEnd() {
        if (this.off[GameState.PLAYER1] === 15) {
            this.gameOver = true;
            this.addToHistory("🎉 Spieler 1 (Weiß) hat gewonnen! 🎉");
            document.getElementById('game-status').classList.add('pulse');
            this.throttledUpdateUI();
        } else if (this.off[GameState.PLAYER2] === 15) {
            this.gameOver = true;
            this.addToHistory("🎉 Spieler 2 (Schwarz) hat gewonnen! 🎉");
            document.getElementById('game-status').classList.add('pulse');
            this.throttledUpdateUI();
        }
    }

    // ========== UI UPDATES ==========
    throttledUpdateUI() {
        const now = Date.now();
        if (now - this.lastUpdateTime < this.updateThrottle) {
            return;
        }
        this.lastUpdateTime = now;
        requestAnimationFrame(() => {
            this.updateBoard();
            this.updateStatus();
            this.updatePlayerInfo();
            this.updateBarDisplay();
            this.updateOffBoardDisplay();
            this.showPossibleMoves();
        });
    }

    updateBoard() {
        const topLeftFragment = document.createDocumentFragment();
        const bottomLeftFragment = document.createDocumentFragment();
        const topRightFragment = document.createDocumentFragment();
        const bottomRightFragment = document.createDocumentFragment();

        for (let pointNumber = 1; pointNumber <= 24; pointNumber++) {
            const index = pointNumber - 1;
            const pointData = this.points[index];

            const pointElement = document.createElement('div');
            pointElement.className = 'point';
            pointElement.dataset.index = index;
            pointElement.dataset.point = pointNumber;

            let fragment;
            if (pointNumber >= 13 && pointNumber <= 18) {
                fragment = topLeftFragment;
                pointElement.classList.add('top');
            } else if (pointNumber >= 19 && pointNumber <= 24) {
                fragment = topRightFragment;
                pointElement.classList.add('top');
            } else if (pointNumber >= 7 && pointNumber <= 12) {
                fragment = bottomLeftFragment;
                pointElement.classList.add('bottom');
            } else if (pointNumber >= 1 && pointNumber <= 6) {
                fragment = bottomRightFragment;
                pointElement.classList.add('bottom');
            }

            const isLight = (pointNumber % 2 === 1);
            pointElement.classList.add(isLight ? 'light' : 'dark');

            const triangle = document.createElement('div');
            triangle.className = 'point-triangle';
            pointElement.appendChild(triangle);

            const numberElement = document.createElement('div');
            numberElement.className = 'point-number';
            numberElement.textContent = pointNumber;
            pointElement.appendChild(numberElement);

            if (pointData.length > 0) {
                const player = pointData[0];
                const count = pointData.length;

                const stackContainer = document.createElement('div');
                stackContainer.className = 'checkers-stack';

                const maxVisible = 5;
                const visibleCount = Math.min(count, maxVisible);

                for (let j = 0; j < visibleCount; j++) {
                    const checker = document.createElement('div');
                    checker.className = `checker-on-board player${player}`;
                    checker.dataset.index = index;

                    if (count > maxVisible && j === maxVisible - 1) {
                        checker.textContent = count;
                        checker.style.fontSize = '0.8rem';
                        checker.style.backgroundColor = player === GameState.PLAYER1 ? '#d0d0d0' : '#333333';
                        break;
                    }

                    if (this.selectedChecker === index) {
                        checker.classList.add('selected');
                    }

                    checker.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.handleCheckerClick(index);
                    }, { passive: true });

                    stackContainer.appendChild(checker);
                }

                pointElement.appendChild(stackContainer);
            }

            pointElement.addEventListener('click', () => this.handlePointClick(index), { passive: true });
            fragment.appendChild(pointElement);
        }

        document.getElementById('top-left-points').innerHTML = '';
        document.getElementById('top-left-points').appendChild(topLeftFragment);

        document.getElementById('bottom-left-points').innerHTML = '';
        document.getElementById('bottom-left-points').appendChild(bottomLeftFragment);

        document.getElementById('top-right-points').innerHTML = '';
        document.getElementById('top-right-points').appendChild(topRightFragment);

        document.getElementById('bottom-right-points').innerHTML = '';
        document.getElementById('bottom-right-points').appendChild(bottomRightFragment);
    }

    updateBarDisplay() {
        const barArea = document.getElementById('bar-area');
        barArea.innerHTML = '';

        if (this.bar[GameState.PLAYER1] > 0) {
            const barContainer = document.createElement('div');
            barContainer.className = 'bar-checkers';

            for (let i = 0; i < this.bar[GameState.PLAYER1]; i++) {
                const checker = document.createElement('div');
                checker.className = 'bar-checker player1';
                checker.addEventListener('click', () => this.handleBarClick(GameState.PLAYER1), { passive: true });
                barContainer.appendChild(checker);
            }
            barArea.appendChild(barContainer);
        }

        if (this.bar[GameState.PLAYER2] > 0) {
            const barContainer = document.createElement('div');
            barContainer.className = 'bar-checkers';
            barContainer.style.justifyContent = 'flex-end';
            barContainer.style.paddingTop = '0';
            barContainer.style.paddingBottom = '20px';

            for (let i = 0; i < this.bar[GameState.PLAYER2]; i++) {
                const checker = document.createElement('div');
                checker.className = 'bar-checker player2';
                checker.addEventListener('click', () => this.handleBarClick(GameState.PLAYER2), { passive: true });
                barContainer.appendChild(checker);
            }
            barArea.appendChild(barContainer);
        }
    }

    updateOffBoardDisplay() {
        const player1OffCheckers = document.getElementById('player1-off-checkers');
        const player2OffCheckers = document.getElementById('player2-off-checkers');

        player1OffCheckers.innerHTML = '';
        player2OffCheckers.innerHTML = '';

        const fragment1 = document.createDocumentFragment();
        const fragment2 = document.createDocumentFragment();

        for (let i = 0; i < this.off[GameState.PLAYER1]; i++) {
            const checker = document.createElement('div');
            checker.className = 'checker-off-board player1';
            fragment1.appendChild(checker);
        }

        for (let i = 0; i < this.off[GameState.PLAYER2]; i++) {
            const checker = document.createElement('div');
            checker.className = 'checker-off-board player2';
            fragment2.appendChild(checker);
        }

        player1OffCheckers.appendChild(fragment1);
        player2OffCheckers.appendChild(fragment2);
    }

    showPossibleMoves() {
        document.querySelectorAll('.move-hint').forEach(el => el.remove());

        if (this.selectedChecker !== null && !this.canRoll) {
            let moves = [];

            if (this.selectedChecker === 'bar') {
                moves = this.possibleMoves.filter(move => move.from === 'bar');
            } else {
                moves = this.possibleMoves.filter(move => move.from === this.selectedChecker);
            }

            const fragment = document.createDocumentFragment();
            moves.forEach(move => {
                const hint = document.createElement('div');
                hint.className = 'move-hint';
                hint.textContent = move.die;

                if (move.to === 'off') {
                    const offArea = this.currentPlayer === GameState.PLAYER1 ?
                        document.querySelector('.right-off-board') :
                        document.querySelector('.left-off-board');
                    const rect = offArea.getBoundingClientRect();
                    const boardRect = document.querySelector('.board-container').getBoundingClientRect();

                    hint.style.left = `${rect.left + rect.width / 2 - boardRect.left}px`;
                    hint.style.top = `${rect.top + rect.height / 2 - boardRect.top}px`;
                    hint.style.transform = 'translate(-50%, -50%)';
                    hint.textContent = 'Aus';
                    hint.style.backgroundColor = 'rgba(0, 255, 0, 0.7)';
                    hint.style.borderColor = '#00cc00';
                } else {
                    this.positionHint(hint, move.to);
                }

                hint.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.executeMove(move);
                }, { passive: true });
                hint.style.pointerEvents = 'auto';
                hint.style.cursor = 'pointer';

                fragment.appendChild(hint);
            });

            document.querySelector('.board-container').appendChild(fragment);
        }
    }

    positionHint(hint, targetIndex) {
        const pointNumber = targetIndex + 1;
        let selector;

        if (pointNumber >= 13 && pointNumber <= 18) {
            selector = `#top-left-points .point[data-point="${pointNumber}"]`;
        } else if (pointNumber >= 19 && pointNumber <= 24) {
            selector = `#top-right-points .point[data-point="${pointNumber}"]`;
        } else if (pointNumber >= 7 && pointNumber <= 12) {
            selector = `#bottom-left-points .point[data-point="${pointNumber}"]`;
        } else if (pointNumber >= 1 && pointNumber <= 6) {
            selector = `#bottom-right-points .point[data-point="${pointNumber}"]`;
        }

        const pointElement = document.querySelector(selector);
        if (pointElement) {
            const rect = pointElement.getBoundingClientRect();
            const boardRect = document.querySelector('.board-container').getBoundingClientRect();

            const isTop = pointElement.classList.contains('top');
            const offsetX = rect.left + rect.width / 2 - boardRect.left;
            const offsetY = isTop ?
                rect.top + rect.height * 0.25 - boardRect.top :
                rect.top + rect.height * 0.75 - boardRect.top;

            hint.style.left = `${offsetX}px`;
            hint.style.top = `${offsetY}px`;
            hint.style.transform = 'translate(-50%, -50%)';
        }
    }

    updateStatus() {
        const statusElement = document.getElementById('game-status');

        if (this.gameOver) {
            const winner = this.off[GameState.PLAYER1] === 15 ? 1 : 2;
            const winnerColor = winner === 1 ? "Weiß" : "Schwarz";
            statusElement.innerHTML = `🎉 Spieler ${winner} (${winnerColor}) hat gewonnen! 🎉`;
            return;
        }

        const playerColor = this.currentPlayer === 1 ? "Weiß" : "Schwarz";
        const allInHome = this.allCheckersInHome(this.currentPlayer);

        if (this.canRoll) {
            if (allInHome) {
                statusElement.innerHTML = `Spieler ${this.currentPlayer} (${playerColor}) - Alle Steine im Heimfeld! Nur exakte Augenzahlen zum Auswürfeln!`;
            } else {
                statusElement.innerHTML = `Spieler ${this.currentPlayer} (${playerColor}) - Würfeln!`;
            }
        } else {
            const diceText = this.dice.length === 4 ?
                `Pasch ${this.dice[0]}` :
                `${this.dice[0]} & ${this.dice[1]}`;

            const usedDice = this.diceUsed.filter(used => used).length;
            const remainingDice = this.dice.length - usedDice;

            let statusText = `Spieler ${this.currentPlayer} (${playerColor}) - ${diceText}`;

            if (allInHome) {
                statusText += ' - Auswürfeln möglich (nur exakte Augenzahlen!)';
            }

            if (remainingDice > 0) {
                statusText += ` - ${remainingDice} Zug${remainingDice > 1 ? 'e' : ''} übrig`;
            }

            statusElement.innerHTML = statusText;
        }
    }

    updatePlayerInfo() {
        const player1OnBoard = this.points.flat().filter(p => p === GameState.PLAYER1).length;
        const player2OnBoard = this.points.flat().filter(p => p === GameState.PLAYER2).length;

        document.getElementById('player1-board').textContent = player1OnBoard;
        document.getElementById('player1-bar').textContent = this.bar[GameState.PLAYER1];
        document.getElementById('player1-off').textContent = this.off[GameState.PLAYER1];

        document.getElementById('player2-board').textContent = player2OnBoard;
        document.getElementById('player2-bar').textContent = this.bar[GameState.PLAYER2];
        document.getElementById('player2-off').textContent = this.off[GameState.PLAYER2];

        const player1Card = document.getElementById('player1-info');
        const player2Card = document.getElementById('player2-info');

        player1Card.classList.toggle('active', this.currentPlayer === GameState.PLAYER1);
        player2Card.classList.toggle('active', this.currentPlayer === GameState.PLAYER2);

        document.getElementById('player1-status').textContent = this.currentPlayer === GameState.PLAYER1 ? 'Am Zug' : 'Wartet';
        document.getElementById('player2-status').textContent = this.currentPlayer === GameState.PLAYER2 ? 'Am Zug' : 'Wartet';
    }

    updateStats() {
        const now = Date.now();
        const diff = Math.floor((now - this.stats.gameStartTime) / 1000);
        const minutes = Math.floor(diff / 60);
        const seconds = diff % 60;

        document.getElementById('total-moves').textContent = this.stats.totalMoves;
        document.getElementById('total-rolls').textContent = this.stats.totalRolls;
        document.getElementById('total-doubles').textContent = this.stats.totalDoubles;
        document.getElementById('player1-hits').textContent = this.stats.player1Hits;
        document.getElementById('player2-hits').textContent = this.stats.player2Hits;
        document.getElementById('game-duration').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        const minutesPlayed = Math.max(diff / 60, 0.1);
        const movesPerMinute = (this.stats.totalMoves / minutesPlayed).toFixed(1);
        document.getElementById('moves-per-minute').textContent = movesPerMinute;

        if (this.stats.diceValues.length > 0) {
            const sum = this.stats.diceValues.reduce((a, b) => a + b, 0);
            const average = (sum / this.stats.diceValues.length).toFixed(1);
            document.getElementById('average-dice').textContent = average;
        } else {
            document.getElementById('average-dice').textContent = "0.0";
        }
    }

    // ========== EVENT HANDLER ==========
    handleCheckerClick(pointIndex) {
        if (this.canRoll || this.gameOver) return;
        if (!this.isPlayerPoint(pointIndex, this.currentPlayer)) return;

        if (this.selectedChecker === pointIndex) {
            this.selectedChecker = null;
        } else {
            this.selectedChecker = pointIndex;
        }
        this.throttledUpdateUI();
    }

    handleBarClick(player) {
        if (this.canRoll || this.gameOver || this.currentPlayer !== player) return;
        if (this.bar[player] === 0) return;

        if (this.selectedChecker === 'bar') {
            this.selectedChecker = null;
        } else {
            this.selectedChecker = 'bar';
        }
        this.throttledUpdateUI();
    }

    handlePointClick(pointIndex) {
        if (this.canRoll || this.gameOver) return;

        if (this.selectedChecker !== null) {
            const move = this.possibleMoves.find(m => {
                if (this.selectedChecker === 'bar') {
                    return m.from === 'bar' && m.to === pointIndex;
                } else {
                    return m.from === this.selectedChecker && m.to === pointIndex;
                }
            });

            if (move) {
                this.executeMove(move);
                return;
            }
        }

        this.handleCheckerClick(pointIndex);
    }

    addToHistory(message) {
        this.movesHistory.push(message);
        const historyElement = document.getElementById('game-history');
        const entry = document.createElement('div');
        entry.className = 'history-entry';
        entry.textContent = message;
        historyElement.appendChild(entry);

        requestAnimationFrame(() => {
            historyElement.scrollTop = historyElement.scrollHeight;
        });
    }
}

// ========== SPIEL INITIALISIEREN ==========
let game;

function initGame() {
    game = new BackgammonGame();

    document.getElementById('roll-button').addEventListener('click', () => game.rollDice(), { passive: true });
    document.getElementById('new-game-button').addEventListener('click', () => {
        game = new BackgammonGame();
    }, { passive: true });

    // Akkordeon Event Listener
    document.getElementById('history-toggle').addEventListener('click', () => {
        const content = document.getElementById('history-content');
        const icon = document.querySelector('#history-toggle i');
        content.classList.toggle('show');
        icon.classList.toggle('fa-chevron-down');
        icon.classList.toggle('fa-chevron-up');
    }, { passive: true });

    document.getElementById('stats-toggle').addEventListener('click', () => {
        const content = document.getElementById('stats-content');
        const icon = document.querySelector('#stats-toggle i');
        content.classList.toggle('show');
        icon.classList.toggle('fa-chevron-down');
        icon.classList.toggle('fa-chevron-up');
    }, { passive: true });

    document.getElementById('rules-toggle').addEventListener('click', () => {
        const content = document.getElementById('rules-content');
        const icon = document.querySelector('#rules-toggle i');
        content.classList.toggle('show');
        icon.classList.toggle('fa-chevron-down');
        icon.classList.toggle('fa-chevron-up');
    }, { passive: true });

    // Footer Links
    document.getElementById('open-history').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('history-toggle').click();
    }, { passive: true });

    document.getElementById('open-stats').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('stats-toggle').click();
    }, { passive: true });

    document.getElementById('open-rules').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('rules-toggle').click();
    }, { passive: true });

    // Tastatur-Steuerung
    document.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            const rollButton = document.getElementById('roll-button');
            if (!rollButton.disabled) {
                game.rollDice();
            }
        } else if (e.key === 'n' || e.key === 'N') {
            e.preventDefault();
            game = new BackgammonGame();
        }
    }, { passive: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    initGame();
}