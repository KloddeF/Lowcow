class NegativeCow {
  // gridCols/gridRows — размеры поля уровня (для границ патруля по умолчанию)
  constructor({ x, y, dir = 'down', min = null, max = null, steps = null },
              gridCols = CONFIG.COLS, gridRows = CONFIG.ROWS) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.min = min;
    this.max = max;
    this.steps = steps;
    this.gridCols = gridCols;
    this.gridRows = gridRows;
  }

  clone() {
    return new NegativeCow({
      x: this.x, y: this.y, dir: this.dir,
      min: this.min, max: this.max, steps: this.steps,
    }, this.gridCols, this.gridRows);
  }

  toJSON() {
    return {
      x: this.x, y: this.y, dir: this.dir,
      min: this.min, max: this.max, steps: this.steps,
    };
  }

  isAt(x, y) { return this.x === x && this.y === y; }

  canMove() {
    if (this.steps !== null && this.steps <= 0) return false;
    return true;
  }

  move() {
    if (!this.canMove()) return;

    const v = DIRECTIONS[this.dir];
    const nx = this.x + v.dx;
    const ny = this.y + v.dy;

    const lo = this.min ?? 1;
    const hi = this.max ?? (this.dir === 'up' || this.dir === 'down'
      ? this.gridRows - 2
      : this.gridCols - 2);

    const pos = (v.dx !== 0) ? nx : ny;
    if (pos < lo || pos > hi) return;

    this.x = nx;
    this.y = ny;

    if (this.steps !== null) this.steps -= 1;
  }

  render(ctx, C) {
    const img = (typeof ASSETS !== 'undefined' && ASSETS.cowNegative && ASSETS.cowNegative.loaded)
      ? ASSETS.cowNegative.img
      : null;

    if (img) {
      const cx = this.x * C + C / 2;
      const cy = this.y * C + C / 2;
      const size = C - 4;

      ctx.save();
      ctx.translate(cx, cy);
      
      // Поворачиваем картинку в зависимости от направления движения
      // (используем статический метод из класса Cow, так как базовая картинка тоже смотрит вниз)
      ctx.rotate(Cow.angleFor(this.dir));
      
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
      return;
    }

    // Запасной вариант (красный квадрат), пока спрайт не загрузился
    ctx.fillStyle = '#b33a3a';
    ctx.fillRect(this.x * C + 3, this.y * C + 3, C - 6, C - 6);
  }
}