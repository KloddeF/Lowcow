class Game {
    constructor(canvas, level) {
        this.canvas = canvas;
        // размеры поля этого уровня (могут отличаться от глобальных 14x20)
        this.cols = level.cols;
        this.rows = level.rows;

        const dpr = window.devicePixelRatio || 1;
        this.logicalW = this.cols * CONFIG.CELL;
        this.logicalH = this.rows * CONFIG.CELL;

        // временный размер до первого _layoutField();
        // затем resize() подгонит буфер под реальный экранный размер рамки
        canvas.width = this.logicalW * dpr;
        canvas.height = this.logicalH * dpr;

        this.ctx = canvas.getContext('2d');
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        this.level = level.clone();
        this.cow = this.level.cow.clone();
        this.cow.dir = this.level.startDir;
        this.cow.color = 'grey'; // основная корова — серая, как в оригинале
        // изначально корова смотрит вниз, при движении — по направлению шага
        this.cow.facing = this.cow.dir;
        this.cups = this.level.cups.map(c => ({ ...c }));
        this.walls = this.level.walls.map(w => w.clone());
        this._assignWallSprites();
        this.arrows = this.level.arrows.map(a => a.clone());
        this.placedArrows = [];
        this.arrowsAllowed = Level.normalizeArrowsAllowed(this.level.arrowsAllowed);

        // новые сущности
        this.pits = this.level.pits.map(p => p.clone());
        this.doors = this.level.doors.map(d => d.clone());
        this._assignDoorSprites();
        this.keys = this.level.keys.map(k => k.clone());
        this.slides = this.level.slides.map(s => s.clone());
        this.hayBales = this.level.hayBales.map(h => h.clone());
        this.buttons = this.level.buttons.map(b => b.clone());
        this.autoDoors = this.level.autoDoors.map(d => d.clone());
        this._assignAutoDoorSprites();
        this.pistons = this.level.pistons.map(p => p.clone());
        this.dynamicWalls = this.level.dynamicWalls.map(w => w.clone());
        this.negativeCows = this.level.negativeCows.map(n => n.clone());
        // украшения-блокеры: деревья, кусты, заблокированные клетки
        this.trees = this.level.trees.map(t => t.clone());
        this.bushes = this.level.bushes.map(b => b.clone());
        this.blockTiles = this.level.blockTiles.map(t => t.clone());

        // коровы: основная + дополнительные из данных уровня
        this.cows = [this.cow];
        for (const c of this.level.extraCows) {
            this.cows.push(new Cow({ x: c.x, y: c.y, dir: c.dir || 'right', color: 'brown' }));
        }

        // ключи, собранные каждой коровой («запомненные» ключи)
        this._keyCounts = new Map(this.cows.map(c => [c, 0]));

        this.collected = new Set();

        this.running = false;
        this.started = false;
        this.won = false;
        this.lost = false;
        this.loseReason = null;
        this.selectedDir = null;

        // анимация / плавное движение
        this._rafId = null;
        this._lastFrame = 0;
        this._accumulator = 0;
        this._alpha = 1;
        this._animTracks = [];
        this._ending = null;

        this._listeners = [];
        this._winListeners = [];
        this._loseListeners = [];

        this.render();
    }

    resize(cssW, cssH) {
        if (!cssW || !cssH) return;

        const dpr = window.devicePixelRatio || 1;
        const bw = Math.max(1, Math.round(cssW * dpr));
        const bh = Math.max(1, Math.round(cssH * dpr));

        if (this.canvas.width !== bw) this.canvas.width = bw;
        if (this.canvas.height !== bh) this.canvas.height = bh;

        // масштабируем логические координаты (40px на клетку)
        // ровно в пиксели буфера — 1:1 с экраном
        const sx = bw / this.logicalW;
        const sy = bh / this.logicalH;
        this.ctx.setTransform(sx, 0, 0, sy, 0, 0);

        this.render();
    }

    onChange(fn) { this._listeners.push(fn); return this; }
    onWin(fn) { this._winListeners.push(fn); return this; }
    onLose(fn) { this._loseListeners.push(fn); return this; }
    _emit() { for (const fn of this._listeners) fn(this); }
    _emitWin() { for (const fn of this._winListeners) fn(this); }
    _emitLose() { for (const fn of this._loseListeners) fn(this); }

    _placedArrowsCount(dir) {
        let n = 0;
        for (const a of this.placedArrows) {
            if (a.dir === dir) n++;
        }
        return n;
    }

    arrowsLeftFor(dir) {
        const allowed = (this.arrowsAllowed && this.arrowsAllowed[dir]) || 0;
        return Math.max(0, allowed - this._placedArrowsCount(dir));
    }

    get arrowsLeft() {
        let sum = 0;
        for (const dir of Object.keys(DIRECTIONS)) sum += this.arrowsLeftFor(dir);
        return sum;
    }

    get cupsTotal() { return this.cups.length; }
    get cupsCollected() { return this.collected.size; }
    get cowKeys() {
        let sum = 0;
        for (const v of this._keyCounts.values()) sum += v;
        return sum;
    }

    isWall(x, y) { return this.walls.some(w => w.isAt(x, y)); }
    arrowAt(x, y) { return this.arrows.find(a => a.isAt(x, y)) || null; }

    dynamicWallAt(x, y) { return this.dynamicWalls.find(w => w.isAt(x, y)) || null; }
    // засыпанная яма не опасна
    pitAt(x, y) { return this.pits.find(p => p.isAt(x, y) && !p.filled) || null; }
    keyAt(x, y) { return this.keys.find(k => k.isAt(x, y)) || null; }
    doorAt(x, y) { return this.doors.find(d => d.isAt(x, y)) || null; }
    negativeCowAt(x, y) { return this.negativeCows.find(n => n.isAt(x, y)) || null; }
    slideAt(x, y) { return this.slides.find(s => s.isAt(x, y)) || null; }
    hayBaleAt(x, y) { return this.hayBales.find(h => h.isAt(x, y)) || null; }
    buttonAt(x, y) { return this.buttons.find(b => b.isAt(x, y)) || null; }
    autoDoorAt(x, y) { return this.autoDoors.find(d => d.isAt(x, y)) || null; }
    pistonAt(x, y) { return this.pistons.find(p => p.isAt(x, y)) || null; }
    otherCowAt(x, y, self) { return this.cows.find(c => c !== self && c.isAt(x, y)) || null; }
    // дерево/куст/заблокированная клетка на позиции
    decorAt(x, y) {
        if (this.trees.some(t => t.isAt(x, y))) return 'tree';
        if (this.bushes.some(b => b.isAt(x, y))) return 'bush';
        if (this.blockTiles.some(t => t.isAt(x, y))) return 'block';
        return null;
    }

    // непроходимая клетка для коровы/стога: стены, украшения, автодвери,
    // выдвинутые поршни; горка проверяется отдельно — по направлению движения
    _isImpassable(x, y) {
        if (this.isWall(x, y)) return true;
        if (this.dynamicWallAt(x, y)) return true;
        if (this.decorAt(x, y)) return true;
        if (this.autoDoorAt(x, y)) return true;
        if (this.slideAt(x, y)) return true;
        const piston = this.pistonAt(x, y);
        if (piston && piston.activated) return true;
        return false;
    }

    cupIndexAt(x, y) { return this.cups.findIndex(c => c.x === x && c.y === y); }
    isCupAt(x, y) { return this.cupIndexAt(x, y) !== -1; }
    isCupCollected(i) { return this.collected.has(i); }

    canPlaceArrow(x, y, dir = this.selectedDir) {
        if (!dir || !DIRECTIONS[dir]) return false;
        if (this.running || this.won || this.lost) return false;
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return false;
        if (this.isWall(x, y)) return false;
        if (this.doorAt(x, y)) return false;
        if (this.autoDoorAt(x, y)) return false;
        if (this.slideAt(x, y)) return false;
        if (this.hayBaleAt(x, y)) return false;
        if (this.pistonAt(x, y)) return false;
        if (this.decorAt(x, y)) return false;
        if (this.arrowAt(x, y)) return false;
        if (this.cows.some(c => c.isAt(x, y))) return false;
        if (this.isCupAt(x, y)) return false;
        if (this.arrowsLeftFor(dir) <= 0) return false;
        return true;
    }

    setSelectedDir(dir) {
        if (this.selectedDir === dir) {
            this.selectedDir = null;
        } else {
            if (!DIRECTIONS[dir] || this.arrowsLeftFor(dir) <= 0) return;
            this.selectedDir = dir;
        }
        this._emit();
    }

    placeArrow(x, y, dir = this.selectedDir) {
        if (!dir || !this.canPlaceArrow(x, y, dir)) return false;

        this.arrows.push(new Arrow({ x, y, dir }));
        this.placedArrows.push({ x, y, dir });

        if (this.selectedDir === dir && this.arrowsLeftFor(dir) <= 0) {
            this.selectedDir = null;
        }

        this.render();
        this._emit();
        return true;
    }

    removeArrow(x, y) {
        if (this.running || this.won || this.lost) return false;
        const i = this.arrows.findIndex(a => a.isAt(x, y));
        if (i === -1) return false;
        this.arrows.splice(i, 1);
        this.placedArrows = this.placedArrows.filter(a => a.x !== x || a.y !== y);
        this.render(); this._emit();
        return true;
    }

    handleCellClick(x, y) {
        if (this.running || this.won || this.lost) return;
        if (this.arrowAt(x, y)) { this.removeArrow(x, y); return; }
        if (this.selectedDir) this.placeArrow(x, y, this.selectedDir);
    }

    start() {
        if (this.running || this.won || this.lost) return;
        this.started = true;
        this.running = true;
        this._ending = null;
        this._accumulator = 0;
        this._alpha = 1;
        this._animTracks = [];
        this._lastFrame = performance.now();
        for (const c of this.cows) c.blocked = false;

        if (this._rafId) cancelAnimationFrame(this._rafId);
        this._rafId = requestAnimationFrame((t) => this._loop(t));
        this._emit();
    }

    stop() {
        this.running = false;
        this._ending = null;
        this._animTracks = [];
        this._alpha = 1;
        if (this._rafId) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this.render();
        this._emit();
    }

    _haltLogic() {
        if (!this.running) return;
        this.running = false;
        this._emit();
    }

    _lose(reason) {
        if (this.lost || this.won) return;
        this.lost = true;
        this.loseReason = reason;
        this._ending = 'lose';
        this._haltLogic();
    }

    _captureMovables() {
        const map = new Map();
        const add = (e) => { if (e) map.set(e, { x: e.x, y: e.y }); };
        for (const c of this.cows) add(c);
        for (const w of this.dynamicWalls) add(w);
        for (const n of this.negativeCows) add(n);
        for (const h of this.hayBales) add(h);
        return map;
    }

    _buildTracks(before, after) {
        this._animTracks = [];
        for (const [entity, from] of before) {
            const to = after.get(entity);
            if (!to) continue;
            if (from.x !== to.x || from.y !== to.y) {
                this._animTracks.push({
                    entity,
                    fromX: from.x,
                    fromY: from.y,
                    toX: to.x,
                    toY: to.y,
                });
            }
        }
    }

    _loop(now) {
        const dt = Math.max(0, Math.min(100, now - this._lastFrame));
        this._lastFrame = now;

        if (this.running) {
            this._accumulator += dt;
            while (this._accumulator >= CONFIG.TICK_MS && this.running && !this._ending) {
                this._accumulator -= CONFIG.TICK_MS;
                this._step();
            }
            if (this._animTracks.length > 0) {
                this._alpha = Math.min(1, this._accumulator / CONFIG.TICK_MS);
            } else {
                this._alpha = 1;
            }
        } else {
            if (this._animTracks.length > 0 && this._alpha < 1) {
                this._alpha = Math.min(1, this._alpha + dt / CONFIG.TICK_MS);
            } else {
                this._alpha = 1;
            }
        }

        this.render();

        const animating = this._animTracks.length > 0 && this._alpha < 1;
        if (this.running || animating) {
            this._rafId = requestAnimationFrame((t) => this._loop(t));
        } else {
            this._rafId = null;
            if (this._ending) {
                const e = this._ending;
                this._ending = null;
                if (e === 'win') this._emitWin();
                else if (e === 'lose') this._emitLose();
            }
        }
    }

    _step() {
        if (this.lost || this.won) return;
        const before = this._captureMovables();
        this._stepLogic();
        const after = this._captureMovables();
        this._buildTracks(before, after);
    }

    _stepLogic() {
        if (this.lost || this.won) return;

        for (const w of this.dynamicWalls) w.move();
        for (const n of this.negativeCows) n.move();

        // все коровы ходят одновременно (как в оригинале)
        for (const cow of this.cows) this._stepCow(cow);
        if (this.lost || this.won) return;

        // когда все коровы упёрлись — ход возвращается игроку
        if (this.cows.every(c => c.blocked)) this._haltLogic();

        if (this.collected.size === this.cups.length) {
            this.won = true;
            this._ending = 'win';
            this._haltLogic();
        }
    }

    _stepCow(cow) {
        if (this.lost || this.won) return;

        // злая корова доехала до этой коровы - проигрыш
        if (this.negativeCowAt(cow.x, cow.y)) { this._lose('negativeCow'); return; }
        // корова в яме (в т.ч. если её туда затолкало поршнем другая ситуация)
        if (this.pitAt(cow.x, cow.y)) { this._lose('pit'); return; }

        // стрелка под коровой: повернуть; красная стрелка одноразовая
        const arrow = this.arrowAt(cow.x, cow.y);
        if (arrow) {
            cow.dir = arrow.dir;
            cow.facing = arrow.dir;
        }

        // горка под коровой ведёт её в свою сторону
        const slide = this.slideAt(cow.x, cow.y);
        if (slide) {
            cow.dir = slide.dir;
            cow.facing = slide.dir;
        }

        // кнопка под коровой нажимается
        const button = this.buttonAt(cow.x, cow.y);
        if (button) this._pressButton(button);
        if (this.lost || this.won) return; // поршень мог вытолкнуть корову в яму

        const vec = DIRECTIONS[cow.dir];
        const nx = cow.x + vec.dx;
        const ny = cow.y + vec.dy;

        // границы, стены, выдвинутые поршни, автодвери
        if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows ||
            this.isWall(nx, ny) || this.dynamicWallAt(nx, ny) ||
            this.autoDoorAt(nx, ny)) {
            cow.blocked = true;
            return;
        }

        // выдвинутый поршень — как стена
        const piston = this.pistonAt(nx, ny);
        if (piston && piston.activated) { cow.blocked = true; return; }

        // горка пропускает только при движении в её сторону
        const slideAhead = this.slideAt(nx, ny);
        if (slideAhead && slideAhead.dir !== cow.dir) { cow.blocked = true; return; }

        // дверь: без ключа корова упирается в неё, как в стену;
        // с ключом дверь открывается, пропадает и ключ тратится
        const door = this.doorAt(nx, ny);
        if (door) {
            if ((this._keyCounts.get(cow) || 0) === 0) { cow.blocked = true; return; }
            this.doors.splice(this.doors.indexOf(door), 1);
            this._keyCounts.set(cow, this._keyCounts.get(cow) - 1);
            this._emit();
        }

        // стог сена на пути: толкнуть его, если есть куда; иначе упереться
        const hayBale = this.hayBaleAt(nx, ny);
        if (hayBale && !this._pushHayBale(hayBale, vec)) { cow.blocked = true; return; }
        if (this.lost || this.won) return;

        // другая корова на пути: толкнуть её, если за ней свободно
        const cowAhead = this.otherCowAt(nx, ny, cow);
        if (cowAhead) {
            const ax = nx + vec.dx;
            const ay = ny + vec.dy;
            if (this._isImpassable(ax, ay) || this.hayBaleAt(ax, ay) ||
                this.otherCowAt(ax, ay, cowAhead)) {
                cow.blocked = true;
                return;
            }
            cowAhead.x = ax;
            cowAhead.y = ay;
            cowAhead.facing = cow.dir;
        }

        cow.x = nx;
        cow.y = ny;
        // спрайт смотрит туда, куда корова сделала шаг
        cow.facing = cow.dir;
        cow.blocked = false;

        // Удалить стрелку после того, как корова покинула её клетку
        if (arrow) {
            const arrowIndex = this.arrows.indexOf(arrow);
            if (arrowIndex !== -1) {
                this.arrows.splice(arrowIndex, 1);
                this._emit();
            }
        }

        if (this.pitAt(nx, ny)) { this._lose('pit'); return; }
        if (this.negativeCowAt(nx, ny)) { this._lose('negativeCow'); return; }

        // ключ подобран — корова его запомнила
        const key = this.keyAt(nx, ny);
        if (key) {
            this.keys.splice(this.keys.indexOf(key), 1);
            this._keyCounts.set(cow, (this._keyCounts.get(cow) || 0) + 1);
            this._emit();
        }

        // сбор кубка — только основной (серой) коровой, как в оригинале
        const cupIdx = this.cupIndexAt(nx, ny);
        if (cow === this.cow && cupIdx !== -1 && !this.isCupCollected(cupIdx)) {
            this.collected.add(cupIdx);
            this._emit();
        }
    }

    // толкнуть стог сена; стог, закаченный в яму, засыпает её
    _pushHayBale(hayBale, vec) {
        const bx = hayBale.x + vec.dx;
        const by = hayBale.y + vec.dy;
        if (bx < 0 || bx >= this.cols || by < 0 || by >= this.rows) return false;
        if (this._isImpassable(bx, by)) return false;
        if (this.hayBaleAt(bx, by)) return false;
        if (this.otherCowAt(bx, by, null)) return false;

        const pit = this.pitAt(bx, by);
        this.hayBales.splice(this.hayBales.indexOf(hayBale), 1);
        if (pit) {
            pit.fill();
        } else {
            hayBale.x = bx;
            hayBale.y = by;
            this.hayBales.push(hayBale);
        }
        this._emit();
        return true;
    }

    // кнопка нажата: связанные двери открываются навсегда,
    // поршни переключаются и выталкивают корову со своей клетки
    _pressButton(button) {
        let pressed = false;
        for (const door of [...this.autoDoors]) {
            if (button.linkedIds.includes(door.id)) {
                this.autoDoors.splice(this.autoDoors.indexOf(door), 1);
                pressed = true;
            }
        }
        const toggled = [];
        for (const piston of this.pistons) {
            if (button.linkedIds.includes(piston.id)) {
                piston.toggle();
                toggled.push(piston);
                pressed = true;
            }
        }
        if (pressed) this._emit();

        for (const piston of toggled) {
            const vec = DIRECTIONS[piston.dir];
            for (const cow of [...this.cows]) {
                if (!piston.isAt(cow.x, cow.y)) continue;
                const px = cow.x + vec.dx;
                const py = cow.y + vec.dy;
                if (px < 0 || px >= this.cols || py < 0 || py >= this.rows) continue;
                if (this._isImpassable(px, py) || this.hayBaleAt(px, py) ||
                    this.otherCowAt(px, py, cow)) continue;
                cow.x = px;
                cow.y = py;
                cow.facing = piston.dir;
                if (this.pitAt(px, py)) { this._lose('pit'); return; }
            }
        }
    }

    // Спрайт стены по её соседям: забор тянется вдоль горизонтальных
    // (fenceH) и вертикальных (fenceV) последовательностей; если оба
    // условия налезают на одну клетку (угол) или у последовательности
    // нет продолжения вообще (одиночная стена) — ставится колонна
    static spriteFor(cell, cells) {
        const has = (x, y) => cells.has(`${x},${y}`);
        const h = has(cell.x - 1, cell.y) || has(cell.x + 1, cell.y);
        const v = has(cell.x, cell.y - 1) || has(cell.x, cell.y + 1);
        if (h && v) return 'pillar';
        if (h) return 'fenceH';
        if (v) return 'fenceV';
        return 'pillar';
    }

    // статические стены раскладываются один раз при загрузке уровня
    _assignWallSprites() {
        this.wallCells = new Set(this.walls.map(w => `${w.x},${w.y}`));
        for (const w of this.walls) w.sprite = Game.spriteFor(w, this.wallCells);
    }

    // динамические стены двигаются — их раскладка пересчитывается каждый кадр
    _assignDynamicWallSprites() {
        const cells = new Set([
            ...this.wallCells,
            ...this.dynamicWalls.map(w => `${w.x},${w.y}`),
        ]);
        for (const w of this.dynamicWalls) w.sprite = Game.spriteFor(w, cells);
    }

    // ориентация двери: явная из данных уровня (h/v), иначе — по соседям-стенам
    _assignDoorSprites() {
        const has = (x, y) => this.wallCells.has(`${x},${y}`);
        for (const d of this.doors) {
            if (d.orient) { d.sprite = d.orient === 'h' ? 'lockDoorH' : 'lockDoorV'; continue; }
            const h = has(d.x - 1, d.y) || has(d.x + 1, d.y);
            d.sprite = h ? 'lockDoorH' : 'lockDoorV';
        }
    }

    // ориентация автодвери: явная из данных уровня, иначе по соседям-стенам
    _assignAutoDoorSprites() {
        const has = (x, y) => this.wallCells.has(`${x},${y}`);
        for (const d of this.autoDoors) {
            if (d.orient) { d.sprite = d.orient === 'h' ? 'autoDoorH' : 'autoDoorV'; continue; }
            const h = has(d.x - 1, d.y) || has(d.x + 1, d.y);
            d.sprite = h ? 'autoDoorH' : 'autoDoorV';
        }
    }

    render() {
        const ctx = this.ctx;
        const C = CONFIG.CELL;

        // шахматный фон: оттенки из PlayingField.svg оригинала, без сетки
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                ctx.fillStyle = (x + y) % 2 === 0 ? '#19A319' : '#007700';
                ctx.fillRect(x * C, y * C, C, C);
            }
        }

        // заблокированные клетки — нижний слой декора
        for (const t of this.blockTiles) t.render(ctx, C);

        // кубки
        for (let i = 0; i < this.cups.length; i++) {
            if (this.collected.has(i)) continue;
            const c = this.cups[i];
            const img = (typeof ASSETS !== 'undefined' && ASSETS.goblet && ASSETS.goblet.loaded)
                ? ASSETS.goblet.img
                : null;
            if (img) {
                ctx.drawImage(img, c.x * C + 2, c.y * C + 2, C - 4, C - 4);
            } else {
                ctx.beginPath();
                ctx.arc(c.x * C + C / 2, c.y * C + C / 2, C * 0.35, 0, Math.PI * 2);
                ctx.fillStyle = '#f2c94c';
                ctx.fill();
            }
        }

        // ключи
        for (const k of this.keys) k.render(ctx, C);

        // напольные покрытия: кнопки и горки
        for (const b of this.buttons) b.render(ctx, C);
        for (const s of this.slides) s.render(ctx, C);

        for (const p of this.pits) p.render(ctx, C);

        // карта активных анимаций для плавного движения
        const tracksMap = new Map();
        if (this._animTracks && this._alpha < 1) {
            for (const tr of this._animTracks) tracksMap.set(tr.entity, tr);
        }
        const drawMovable = (entity) => {
            const tr = tracksMap.get(entity);
            if (tr) {
                const offX = (tr.fromX - tr.toX) * (1 - this._alpha) * C;
                const offY = (tr.fromY - tr.toY) * (1 - this._alpha) * C;
                ctx.save();
                ctx.translate(offX, offY);
                entity.render(ctx, C);
                ctx.restore();
            } else {
                entity.render(ctx, C);
            }
        };

        this._assignDynamicWallSprites();
        for (const w of this.dynamicWalls) drawMovable(w);
        for (const n of this.negativeCows) drawMovable(n);
        for (const w of this.walls) w.render(ctx, C);
        for (const d of this.doors) d.render(ctx, C);
        for (const d of this.autoDoors) d.render(ctx, C);
        for (const p of this.pistons) p.render(ctx, C);
        for (const h of this.hayBales) drawMovable(h);
        for (const a of this.arrows) a.render(ctx, C);
        // деревья и кусты — поверх пола, но под коровами
        for (const b of this.bushes) b.render(ctx, C);
        for (const t of this.trees) t.render(ctx, C);

        for (const c of this.cows) drawMovable(c);
    }
}