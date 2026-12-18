class Level {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    // размеры поля уровня: по умолчанию 14x20, можно задать свои
    // (например cols: 10, rows: 10) — от 4 до 40 клеток
    this.cols = Level.clampSize(data.cols, CONFIG.COLS);
    this.rows = Level.clampSize(data.rows, CONFIG.ROWS);
    this.cow = new Cow(data.cow);
    this.cups = data.cups.map(c => ({ ...c }));
    this.startDir = data.startDir || 'right';
    this.arrowsAllowed = Level.normalizeArrowsAllowed(data.arrowsAllowed);
    // false — уровень сам задаёт границы (как в оригинале), без рамки
    this.borderWalls = data.borderWalls !== false;

    // выход за пределы сетки всё равно блокируется проверкой границ
    this.walls = Level.borderWalls(data.walls || [], this.borderWalls, this.cols, this.rows);
    this.arrows = (data.arrows || []).map(a => new Arrow(a));

    this.pits = (data.pits || []).map(p => new Pit(p));
    this.doors = (data.doors || []).map(d => new Door(d));
    this.keys = (data.keys || []).map(k => new Key(k));
    this.slides = (data.slides || []).map(s => new Slide(s));
    this.hayBales = (data.hayBales || []).map(h => new HayBale(h));
    this.buttons = (data.buttons || []).map(b => new Button(b));
    this.autoDoors = (data.autoDoors || []).map(d => new AutoDoor(d));
    this.pistons = (data.pistons || []).map(p => new Piston(p));
    this.dynamicWalls = (data.dynamicWalls || []).map(w => new DynamicWall(w, this.cols, this.rows));
    this.negativeCows = (data.negativeCows || []).map(n => new NegativeCow(n, this.cols, this.rows));
    // украшения-блокеры: деревья, кусты, заблокированные клетки
    this.trees = (data.trees || []).map(t => new Tree(t));
    this.bushes = (data.bushes || []).map(b => new Bush(b));
    this.blockTiles = (data.blockTiles || []).map(t => new BlockTile(t));

    // дополнительные коровы (уровни с несколькими коровами)
    this.extraCows = (data.cows || []).map(c => ({ ...c }));
  }

  clone() {
    return new Level({
      id: this.id,
      name: this.name,
      cols: this.cols,
      rows: this.rows,
      borderWalls: this.borderWalls,
      cow: this.cow.toJSON(),
      cups: this.cups.map(c => ({ ...c })),
      startDir: this.startDir,
      walls: this.walls.map(w => w.toJSON()),
      arrows: this.arrows.map(a => a.toJSON()),
      arrowsAllowed: this.arrowsAllowed,
      pits: this.pits.map(p => p.toJSON()),
      doors: this.doors.map(d => d.toJSON()),
      keys: this.keys.map(k => k.toJSON()),
      slides: this.slides.map(s => s.toJSON()),
      hayBales: this.hayBales.map(h => h.toJSON()),
      buttons: this.buttons.map(b => b.toJSON()),
      autoDoors: this.autoDoors.map(d => d.toJSON()),
      pistons: this.pistons.map(p => p.toJSON()),
      dynamicWalls: this.dynamicWalls.map(w => w.toJSON()),
      negativeCows: this.negativeCows.map(n => n.toJSON()),
      trees: this.trees.map(t => t.toJSON()),
      bushes: this.bushes.map(b => b.toJSON()),
      blockTiles: this.blockTiles.map(t => t.toJSON()),
      cows: this.extraCows.map(c => ({ ...c })),
    });
  }

  get cupsTotal() { return this.cups.length; }

  // размер поля уровня: целое число от 4 до 40, иначе значение по умолчанию
  static clampSize(v, def) {
    const n = Number.isInteger(v) ? v : def;
    return Math.min(40, Math.max(4, n));
  }

  static borderWalls(extraWalls = [], addBorder = true, cols = CONFIG.COLS, rows = CONFIG.ROWS) {
    const walls = [];
    const seen = new Set();

    const push = (x, y) => {
      const key = `${x},${y}`;
      if (seen.has(key)) return;
      seen.add(key);
      walls.push(new Wall({ x, y }));
    };

    if (addBorder) {
      for (let x = 0; x < cols; x++) {
        push(x, 0);
        push(x, rows - 1);
      }
      for (let y = 1; y < rows - 1; y++) {
        push(0, y);
        push(cols - 1, y);
      }
    }
    for (const w of extraWalls) push(w.x, w.y);

    return walls;
  }

  static normalizeArrowsAllowed(value) {
    const dirs = ['up', 'right', 'down', 'left'];
    const out = { up: 0, right: 0, down: 0, left: 0 };

    if (value && typeof value === 'object') {
      for (const d of dirs) {
        const n = Number(value[d]);
        out[d] = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
      }
      return out;
    }

    // Старый числовой формат: число N теперь означает лимит N
    // на КАЖДОЕ из четырёх направлений.
    const n = Number(value);
    const legacy = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    for (const d of dirs) out[d] = legacy;
    return out;
  }
}