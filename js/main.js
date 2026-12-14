// Колонны экрана выбора: уровни 1-6 — «Новые уровни», 7-16 — «Старые и добрые».
// Нумерация и прохождение в каждой колонне независимые.
const NEW_LEVELS_COUNT = 6;
const PROGRESS_KEY = 'cow_progress';

class UI {
    constructor(canvas, levels) {
        this.canvas = canvas;
        this.levels = levels;
        this.levelIndex = 0;
        this.game = null;

        // экраны
        this.screenSplash = document.getElementById('screen-splash');
        this.screenLevels = document.getElementById('screen-levels');
        this.screenGame = document.getElementById('screen-game');

        // игровая раскладка: поле 80% + панель 20%, как в оригинале
        this.gameContainer = document.getElementById('game-container');
        this.fieldFrame = document.getElementById('field-frame');

        // красная кнопка «Начать игру заново» — в самое начало
        this.btnRestartAll = document.getElementById('btn-restart-all');
        this.levelNumEl = document.getElementById('level-num');
        this.winImg = document.getElementById('win-img');
        this.loseImg = document.getElementById('lose-img');

        // заставка
        this.btnStartGame = document.getElementById('btn-start-game');
        this.splashOverlay = document.getElementById('splash-image-overlay');

        // экран выбора
        this.levelsListEl = document.getElementById('levels-list');
        this.btnLevelsBack = document.getElementById('btn-levels-back');

        // игровая панель
        this.btnGo = document.getElementById('btn-go');
        this.btnRestart = document.getElementById('btn-restart');
        this.btnLevels = document.getElementById('btn-levels');
        this.arrowsLeftEl = document.getElementById('arrows-left');
        this.cupsCollectedEl = document.getElementById('cups-collected');
        this.cupsTotalEl = document.getElementById('cups-total');
        this.keysCountEl = document.getElementById('keys-count');
        this.arrowBtns = Array.from(document.querySelectorAll('.arrow-btn'));

        // модалка победы
        this.winModal = document.getElementById('win-modal');
        this.winTitle = document.getElementById('win-title');
        this.winText = document.getElementById('win-text');
        this.btnNext = document.getElementById('btn-next-level');
        this.btnCancelWin = document.getElementById('btn-cancel-win');

        // модалка проигрыша
        this.loseModal = document.getElementById('lose-modal');
        this.loseTitle = document.getElementById('lose-title');
        this.loseText = document.getElementById('lose-text');
        this.btnRestartLose = document.getElementById('btn-restart-lose');
        this.btnCancelLose = document.getElementById('btn-cancel-lose');

        this._buildLevelsList();
        this._bind();

        // ссылка на UI для отладки в консоли
        window.ui = this;

        this.showSplash();
        this._startSplashTimer();

        // первичный расчёт размера поля (может быть 0, если экран скрыт — это ок)
        requestAnimationFrame(() => this._layoutField());
    }

    // ─────────── размер рамки поля под контейнер ───────────
    _layoutField() {
        if (!this.game || !this.gameContainer || !this.fieldFrame) return;

        const box = this.gameContainer.getBoundingClientRect();
        const availW = Math.max(0, box.width - 16);
        const availH = Math.max(0, box.height - 16);
        if (availW <= 0 || availH <= 0) return;

        const ratio = this.game.cols / this.game.rows;
        let w = availW;
        let h = w / ratio;
        if (h > availH) {
            h = availH;
            w = h * ratio;
        }

        this.fieldFrame.style.width = w + 'px';
        this.fieldFrame.style.height = h + 'px';
    }

    // ─────────── экраны ───────────
    _hideAllScreens() {
        this.screenSplash.classList.add('hidden');
        this.screenLevels.classList.add('hidden');
        this.screenGame.classList.add('hidden');
    }

    showSplash() {
        if (this.game) this.game.stop();
        this.hideWinModal();
        this.hideLoseModal();
        this._hideAllScreens();
        this.screenSplash.classList.remove('hidden');
    }

    _startSplashTimer() {
        if (!this.splashOverlay) return;
        setTimeout(() => {
            this.splashOverlay.classList.add('fade-out');
            setTimeout(() => {
                this.splashOverlay.classList.add('hidden');
            }, 400);
        }, 2000);
    }

    showLevels() {
        if (this.game) this.game.stop();
        this.hideWinModal();
        this.hideLoseModal();
        this._buildLevelsList();
        this._hideAllScreens();
        this.screenLevels.classList.remove('hidden');
    }

    showGame(idx) {
        this._hideAllScreens();
        this.screenGame.classList.remove('hidden');
        this.loadLevel(idx);
        requestAnimationFrame(() => this._layoutField());
    }

    // ─────────── список уровней: две независимые колонны ───────────
    _getProgress() {
        try {
            const ids = JSON.parse(localStorage.getItem(PROGRESS_KEY));
            return Array.isArray(ids) ? ids : [];
        } catch (e) {
            return [];
        }
    }

    _markDone(id) {
        const ids = this._getProgress();
        if (!ids.includes(id)) {
            ids.push(id);
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(ids));
        }
    }

    // уровень открыт, если пройдены все предыдущие в его колонне
    _isUnlocked(idx) {
        const inFirst = idx < NEW_LEVELS_COUNT;
        const colStart = inFirst ? 0 : NEW_LEVELS_COUNT;
        const colEnd = inFirst ? NEW_LEVELS_COUNT : this.levels.length;
        const done = this._getProgress();
        for (let k = colStart; k < idx; k++) {
            if (!done.includes(k + 1)) return false;
        }
        return true;
    }

    _buildLevelsList() {
        this.levelsListEl.innerHTML = '';
        const groups = [
            { title: 'Новые уровни', start: 0, end: NEW_LEVELS_COUNT },
            { title: 'Старые и добрые', start: NEW_LEVELS_COUNT, end: this.levels.length },
        ];
        const done = this._getProgress();

        for (const g of groups) {
            const col = document.createElement('div');
            col.className = 'levels-column';

            const h = document.createElement('h3');
            h.className = 'levels-column-title';
            h.textContent = g.title;
            col.appendChild(h);

            for (let i = g.start; i < g.end; i++) {
                const lvl = this.levels[i];
                const numInCol = i - g.start + 1;
                const unlocked = this._isUnlocked(i);
                const isDone = done.includes(i + 1);

                const btn = document.createElement('button');
                btn.className = 'choose-level-link'
                    + (unlocked ? '' : ' locked')
                    + (isDone ? ' done' : '');
                const short = lvl.name.replace(/^Уровень\s*\d*\s*-\s*/, '');
                btn.textContent = (isDone ? '\u2714 ' : unlocked ? '' : '\u{1F512} ')
                    + `${numInCol}. ${short}`;
                btn.title = unlocked ? lvl.name : 'Сначала пройдите предыдущие уровни колонны';
                if (unlocked) {
                    btn.addEventListener('click', () => this.showGame(i));
                } else {
                    btn.disabled = true;
                }
                col.appendChild(btn);
            }
            this.levelsListEl.appendChild(col);
        }
    }

    // ─────────── игра ───────────
    loadLevel(idx) {
        // защита от открытия закрытого уровня (например, через «Перейти»)
        if (!this._isUnlocked(idx)) {
            this.showLevels();
            return;
        }
        if (this.game) this.game.stop();
        this.hideWinModal();
        this.hideLoseModal();
        this.levelIndex = idx;
        const level = new Level(this.levels[idx]);
        this.game = new Game(this.canvas, level);
        this.game.onChange(g => this.refresh(g));
        this.game.onWin(g => this.showWinModal(g));
        this.game.onLose(g => this.showLoseModal(g));
        this.levelNumEl.textContent = idx + 1;
        this.refresh(this.game);
        // канвас сменил размер под новый уровень — пересчитать рамку поля
        requestAnimationFrame(() => this._layoutField());
    }

    refresh(game) {
        this.arrowsLeftEl.textContent = game.arrowsLeft;
        this.cupsCollectedEl.textContent = game.cupsCollected;
        this.cupsTotalEl.textContent = game.cupsTotal;
        this.keysCountEl.textContent = game.cowKeys;
        this.btnGo.disabled = game.started || game.running || game.won || game.lost;

        for (const b of this.arrowBtns) {
            b.classList.toggle('active', b.dataset.dir === game.selectedDir);
        }
    }

    // ─────────── модалка победы ───────────
    showWinModal(game) {
        // уровень пройден — открыть следующий в этой колонне
        this._markDone(this.levelIndex + 1);

        const atColumnEnd = this.levelIndex === NEW_LEVELS_COUNT - 1
            || this.levelIndex === this.levels.length - 1;
        const hasNext = !atColumnEnd;
        const levelName = this.levels[this.levelIndex].name;

        this.winTitle.textContent = `Уровень пройден!`;
        this.winText.textContent = hasNext
            ? `${levelName} — все кубки собраны. Хотите перейти к следующему уровню?`
            : (this.levelIndex === this.levels.length - 1
                ? `${levelName} — все кубки собраны. Это последний уровень.`
                : `${levelName} — все кубки собраны. Вся колонна пройдена!`);
        this.winImg.src = 'images/goblet.svg';

        this.btnNext.style.display = hasNext ? '' : 'none';
        this.winModal.classList.remove('hidden');
    }

    hideWinModal() {
        this.winModal.classList.add('hidden');
    }

    // ─────────── модалка проигрыша ───────────
    showLoseModal(game) {
        const reasons = {
            pit: 'Корова упала в яму!',
            negativeCow: 'Корова столкнулась со злой коровой!',
        };
        this.loseTitle.textContent = 'Корова попала в беду!';
        this.loseText.textContent = reasons[game.loseReason] || 'Попробуйте ещё раз.';
        this.loseImg.src = game.loseReason === 'negativeCow'
            ? 'images/cow_negative_down.svg'
            : 'images/pit.svg';
        this.loseModal.classList.remove('hidden');
    }

    hideLoseModal() {
        this.loseModal.classList.add('hidden');
    }

    // ─────────── обработчики ───────────
    _bind() {
        // заставка
        this.btnStartGame.addEventListener('click', () => this.showLevels());

        // экран выбора
        this.btnLevelsBack.addEventListener('click', () => this.showSplash());

        // панель игры
        this.btnGo.addEventListener('click', () => this.game.start());
        this.btnRestart.addEventListener('click', () => this.loadLevel(this.levelIndex));
        this.btnLevels.addEventListener('click', () => this.showLevels());
        // красная кнопка: начать всё с самого начала
        this.btnRestartAll.addEventListener('click', () => this.showSplash());

        for (const btn of this.arrowBtns) {
            btn.addEventListener('click', () => {
                if (!this.game || this.game.running || this.game.won || this.game.lost) return;
                this.game.setSelectedDir(btn.dataset.dir);
            });
        }

        this.canvas.addEventListener('click', (e) => {
            if (!this.game || this.game.running || this.game.won || this.game.lost) return;
            const rect = this.canvas.getBoundingClientRect();
            const cellW = rect.width / this.game.cols;
            const cellH = rect.height / this.game.rows;
            const x = Math.floor((e.clientX - rect.left) / cellW);
            const y = Math.floor((e.clientY - rect.top) / cellH);
            this.game.handleCellClick(x, y);
        });

        // модалка победы
        this.btnNext.addEventListener('click', () => {
            const next = this.levelIndex + 1;
            if (next < this.levels.length) this.loadLevel(next);
            else this.showLevels();
        });

        this.btnCancelWin.addEventListener('click', () => this.hideWinModal());

        // модалка проигрыша
        this.btnRestartLose.addEventListener('click', () => {
            this.hideLoseModal();
            this.loadLevel(this.levelIndex);
        });

        this.btnCancelLose.addEventListener('click', () => this.hideLoseModal());

        // пересчёт размера поля при ресайзе
        window.addEventListener('resize', () => this._layoutField());

        // перерисовать текущий кадр, когда спрайты догрузятся
        document.addEventListener('assets-loaded', () => {
            if (this.game && !this.screenGame.classList.contains('hidden')) {
                this.game.render();
                this._layoutField();
            }
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    new UI(canvas, LEVELS);
});