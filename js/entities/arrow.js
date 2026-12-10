class Arrow {
  constructor({ x, y, dir, oneTime = false }) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    // одноразовая (красная) стрелка исчезает после того, как её использовали
    this.oneTime = oneTime;
  }

  clone() {
    return new Arrow({ x: this.x, y: this.y, dir: this.dir, oneTime: this.oneTime });
  }

  toJSON() {
    return { x: this.x, y: this.y, dir: this.dir, oneTime: this.oneTime };
  }

  isAt(x, y) {
    return this.x === x && this.y === y;
  }

  render(ctx, C) {
    // оригинальные спрайты стрелок: красные одноразовые, синие постоянные
    const color = this.oneTime ? 'Red' : 'Blue';
    const dirCap = this.dir[0].toUpperCase() + this.dir.slice(1);
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS['arrow' + color + dirCap] : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    ctx.fillStyle = this.oneTime ? 'rgba(214, 48, 49, 0.45)' : 'rgba(127, 90, 240, 0.35)';
    ctx.fillRect(this.x * C, this.y * C, C, C);

    ctx.fillStyle = this.oneTime ? '#ffd7d3' : '#ffffff';
    ctx.font = `${Math.floor(C * 0.7)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      DIRECTIONS[this.dir].label,
      this.x * C + C / 2,
      this.y * C + C / 2 + 1
    );
  }
}