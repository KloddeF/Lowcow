class DynamicWall {
  // gridCols/gridRows — размеры поля уровня (для границ движения по умолчанию)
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
    return new DynamicWall({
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

  // true, если стена ещё может двигаться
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

    // потратили шаг
    if (this.steps !== null) this.steps -= 1;
  }

  render(ctx, C) {
    // спрайт пересчитывается в Game._assignDynamicWallSprites (стена двигается)
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS[this.sprite] : null;
    const img = (asset && asset.loaded) ? asset.img : null;

    if (img) {
      ctx.drawImage(img, this.x * C, this.y * C, C, C);
    } else {
      //потом убрать
      ctx.fillStyle = '#7a7a90';
      ctx.fillRect(this.x * C, this.y * C, C, C);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.font = `${Math.floor(C * 0.5)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      DIRECTIONS[this.dir].label,
      this.x * C + C / 2,
      this.y * C + C / 2 + 1
    );
  }
}