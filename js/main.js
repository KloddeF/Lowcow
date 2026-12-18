// Колонны экрана выбора: уровни 1-6 — «Новые уровни», 7-16 — «Старые и добрые».
// Нумерация и прохождение в каждой колонне независимые.
const NEW_LEVELS_COUNT = 6;
const PROGRESS_KEY = 'cow_progress';

const RATING_KEY = 'cow_rating';
const RATING_MAX_ROWS = 10;

function formatRatingTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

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
        this.levelNameEl = document.getElementById('level-name');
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

        // рейтинг
        this.ratingMode = false;
        this.ratingName = '';
        this.ratingElapsed = 0;
        this.ratingRunning = false;
        this._ratingLastStart = 0;
        this._pendingRatingName = '';

        this.ratingTimerChip = document.getElementById('rating-timer-chip');
        this.ratingTimerEl = document.getElementById('rating-timer');
        this._timerInterval = null;

        this.btnRating = document.getElementById('btn-rating');
        this.btnPlayerName = document.getElementById('btn-player-name');

        this.ratingModal = document.getElementById('rating-modal');
        this.ratingTableBody = document.getElementById('rating-table-body');
        this.ratingMessage = document.getElementById('rating-message');
        this.btnRatingClose = document.getElementById('btn-rating-close');

        this.nameModal = document.getElementById('name-modal');
        this.playerNameInput = document.getElementById('player-name-input');
        this.btnNameNext = document.getElementById('btn-name-next');
        this.btnNameCancel = document.getElementById('btn-name-cancel');

        this.resetConfirmModal = document.getElementById('reset-confirm-modal');
        this.resetConfirmText = document.getElementById('reset-confirm-text');
        this.btnRatingStart = document.getElementById('btn-rating-start');
        this.btnResetCancel = document.getElementById('btn-reset-cancel');

        this._buildLevelsList();
        this._bind();

        // ссылка на UI для отладки в консоли
        window.ui = this;

        this.showSplash();
        this._startSplashTimer();

        // первичный расчёт размера поля (может быть 0, если экран скрыт — это ок)
        requestAnimationFrame(() => this._layoutField());
    }

    restartLevelKeepingArrows() {
        const arrows = this.game
            ? this.game.placedArrows.map(a => ({ ...a }))
            : [];

        this.loadLevel(this.levelIndex);

        for (const arrow of arrows) {
            this.game.placeArrow(arrow.x, arrow.y, arrow.dir);
        }
    }

    // ─────────── рейтинг: таймер ───────────
    _startRatingTimer() {
        if (!this.ratingMode || this.ratingRunning) return;
        this._ratingLastStart = Date.now();
        this.ratingRunning = true;
        this._startTimerDisplay();
    }

    _pauseRatingTimer() {
        if (!this.ratingRunning) return;
        this.ratingElapsed += Date.now() - this._ratingLastStart;
        this.ratingRunning = false;
    }

    _resumeRatingTimer() {
        if (!this.ratingMode || this.ratingRunning) return;
        this._ratingLastStart = Date.now();
        this.ratingRunning = true;
    }

    _startTimerDisplay() {
        if (this.ratingTimerChip) this.ratingTimerChip.classList.remove('hidden');
        this._updateTimerDisplay();
        if (this._timerInterval) clearInterval(this._timerInterval);
        this._timerInterval = setInterval(() => this._updateTimerDisplay(), 250);
    }

    _stopTimerDisplay() {
        if (this._timerInterval) {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
        if (this.ratingTimerChip) this.ratingTimerChip.classList.add('hidden');
    }

    _updateTimerDisplay() {
        if (!this.ratingMode || !this.ratingTimerEl) return;
        this.ratingTimerEl.textContent = formatRatingTime(this._getRatingTime());
    }

    _getRatingTime() {
        return this.ratingElapsed + (this.ratingRunning ? Date.now() - this._ratingLastStart : 0);
    }

    // ─────────── рейтинг: хранилище ───────────
    _getRating() {
        try {
            const data = JSON.parse(localStorage.getItem(RATING_KEY));
            if (!Array.isArray(data)) return [];
            return data
                .filter(e => e && typeof e.name === 'string' && Number.isFinite(e.timeMs))
                .map(e => ({ name: e.name, timeMs: e.timeMs, date: e.date || 0 }));
        } catch (e) {
            return [];
        }
    }

    _saveRatingEntry(name, timeMs) {
        const list = this._getRating();
        list.push({ name, timeMs, date: Date.now() });
        list.sort((a, b) => a.timeMs - b.timeMs || a.date - b.date);
        localStorage.setItem(RATING_KEY, JSON.stringify(list.slice(0, 50)));
    }

    // ─────────── рейтинг: отображение ───────────
    showRatingModal(message = '') {
        if (this.ratingMessage) {
            if (message) {
                this.ratingMessage.textContent = message;
                this.ratingMessage.classList.remove('hidden');
            } else {
                this.ratingMessage.textContent = '';
                this.ratingMessage.classList.add('hidden');
            }
        }
        this._renderRatingTable();
        this.ratingModal.classList.remove('hidden');
    }

    hideRatingModal() {
        this.ratingModal.classList.add('hidden');
    }

    _renderRatingTable() {
        const body = this.ratingTableBody;
        if (!body) return;
        body.innerHTML = '';

        const list = this._getRating().slice(0, RATING_MAX_ROWS);
        if (list.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 3;
            td.textContent = 'Пока нет результатов';
            td.className = 'rating-empty';
            tr.appendChild(td);
            body.appendChild(tr);
            return;
        }

        list.forEach((entry, i) => {
            const tr = document.createElement('tr');

            const tdPlace = document.createElement('td');
            tdPlace.textContent = String(i + 1);

            const tdName = document.createElement('td');
            tdName.textContent = entry.name;

            const tdTime = document.createElement('td');
            tdTime.textContent = formatRatingTime(entry.timeMs);

            tr.append(tdPlace, tdName, tdTime);
            body.appendChild(tr);
        });
    }

    // ─────────── рейтинг: ввод имени и старт ───────────
    openNameModal() {
        if (this.ratingMode) return;
        this.playerNameInput.value = '';
        this.nameModal.classList.remove('hidden');
        setTimeout(() => this.playerNameInput.focus(), 0);
    }

    hideNameModal() {
        this.nameModal.classList.add('hidden');
    }

    openResetConfirmModal() {
        const name = this.playerNameInput.value.trim();
        if (!name) {
            this.playerNameInput.focus();
            return;
        }
        this._pendingRatingName = name;
        this.resetConfirmText.textContent =
            `Все уровни будут сброшены, и вы начнёте прохождение с уровня 1 под именем «${name}». ` +
            `Рейтинг считается только по новым уровням (левая колонна). Продолжить?`;
        this.hideNameModal();
        this.resetConfirmModal.classList.remove('hidden');
    }

    hideResetConfirmModal() {
        this.resetConfirmModal.classList.add('hidden');
    }

    startRatingMode(name) {
        const trimmed = String(name || '').trim();
        if (!trimmed) return;

        this.hideResetConfirmModal();
        this.hideNameModal();
        this.hideWinModal();
        this.hideLoseModal();
        this.hideRatingModal();

        this.ratingMode = true;
        this.ratingName = trimmed;
        this.ratingElapsed = 0;
        this.ratingRunning = false;
        this._ratingLastStart = 0;

        // сброс прогресса: все уровни снова закрыты
        localStorage.setItem(PROGRESS_KEY, JSON.stringify([]));

        this._applyRatingModeUi();
        this.showGame(0);
        this._startRatingTimer();
    }

    _applyRatingModeUi() {
        this.btnLevels.disabled = this.ratingMode;
        this.btnRestartAll.disabled = this.ratingMode;
    }

    _finishRating() {
        this._pauseRatingTimer();
        const timeMs = this.ratingElapsed;
        const name = this.ratingName;
        this._saveRatingEntry(name, timeMs);

        this._stopTimerDisplay();

        this.ratingMode = false;
        this.ratingName = '';
        this.ratingElapsed = 0;
        this.ratingRunning = false;
        this._ratingLastStart = 0;

        this.hideWinModal();
        this._applyRatingModeUi();
        this.showLevels();
        this.showRatingModal(
            `Поздравляем, ${name}! Вы прошли все новые уровни за ${formatRatingTime(timeMs)}. ` +
            `Результат добавлен в таблицу.`
        );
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
        this.game.resize(w, h);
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
        this._stopTimerDisplay();
        this._hideAllScreens();
        this.hideRatingModal();
        this.hideNameModal();
        this.hideResetConfirmModal();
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
        this._stopTimerDisplay();
        this._hideAllScreens();
        this.hideRatingModal();
        this.hideNameModal();
        this.hideResetConfirmModal();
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
        this.levelNameEl.textContent = this.levels[idx].name;
        this.refresh(this.game);
        // канвас сменил размер под новый уровень — пересчитать рамку поля
        requestAnimationFrame(() => this._layoutField());
    }

    refresh(game) {
        this.cupsCollectedEl.textContent = game.cupsCollected;
        this.cupsTotalEl.textContent = game.cupsTotal;
        this.keysCountEl.textContent = game.cowKeys;
        this.btnGo.disabled = game.started || game.running || game.won || game.lost;

        for (const b of this.arrowBtns) {
            const dir = b.dataset.dir;
            const left = game.arrowsLeftFor(dir);

            b.classList.toggle('active', dir === game.selectedDir);
            b.classList.toggle('exhausted', left <= 0);
            b.disabled = left <= 0 || game.running || game.won || game.lost;
            b.dataset.left = left;
        }

        this.btnLevels.disabled = this.ratingMode;
        this.btnRestartAll.disabled = this.ratingMode;
    }

    // ─────────── модалка победы ───────────
    showWinModal(game) {
        // уровень пройден — открыть следующий в этой колонне
        this._markDone(this.levelIndex + 1);

        if (this.ratingMode) {
            this._pauseRatingTimer();
            this._updateTimerDisplay();

            if (this.levelIndex >= NEW_LEVELS_COUNT - 1) {
                this._finishRating();
                return;
            }

            const levelName = this.levels[this.levelIndex].name;
            this.winTitle.textContent = 'Уровень пройден!';
            this.winText.textContent =
                `${levelName} — все кубки собраны. Нажмите «Перейти», чтобы продолжить рейтинг.`;
            this.winImg.src = 'images/goblet.svg';

            this.btnNext.style.display = '';
            this.btnCancelWin.style.display = 'none';   // скрываем «Отмену»
            this.winModal.classList.remove('hidden');
            return;
        }

        this.btnCancelWin.style.display = ''
        this.btnCancelWin.disabled = false;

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
        this.btnCancelWin.style.display = '';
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

        // экран выбора: рейтинг и ввод имени
        this.btnRating.addEventListener('click', () => this.showRatingModal());
        this.btnPlayerName.addEventListener('click', () => this.openNameModal());

        this.btnRatingClose.addEventListener('click', () => this.hideRatingModal());

        this.btnNameNext.addEventListener('click', () => this.openResetConfirmModal());
        this.btnNameCancel.addEventListener('click', () => this.hideNameModal());
        this.playerNameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.openResetConfirmModal();
        });

        this.btnRatingStart.addEventListener('click', () => {
            const name = this._pendingRatingName || this.playerNameInput.value;
            this.startRatingMode(name);
        });
        this.btnResetCancel.addEventListener('click', () => {
            this.hideResetConfirmModal();
        });

        // панель игры
        this.btnGo.addEventListener('click', () => this.game.start());
        this.btnRestart.addEventListener('click', () => {
            this.restartLevelKeepingArrows();
        });
        this.btnLevels.addEventListener('click', () => {
            if (this.ratingMode) return;
            this.showLevels();
        });
        // красная кнопка: начать всё с самого начала
        this.btnRestartAll.addEventListener('click', () => {
            if (this.ratingMode) return;
            this.showSplash();
        });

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
            const resumeRating = this.ratingMode;
            const next = this.levelIndex + 1;
            if (next < this.levels.length) this.loadLevel(next);
            else this.showLevels();
            if (resumeRating && this.ratingMode) this._resumeRatingTimer();
        });

        this.btnCancelWin.addEventListener('click', () => {
            if (this.ratingMode) return;
            this.hideWinModal();
        });

        // модалка проигрыша
        this.btnRestartLose.addEventListener('click', () => {
            this.hideLoseModal();
            this.restartLevelKeepingArrows();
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