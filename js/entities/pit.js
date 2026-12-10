class Pit {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
    // яму можно засыпать стогом сена — тогда она становится проходимой
    this.filled = false;
  }

  clone() {
    const p = new Pit({ x: this.x, y: this.y });
    p.filled = this.filled;
    return p;
  }

  toJSON() { return { x: this.x, y: this.y }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  fill() { this.filled = true; }

  render(ctx, C) {
    // открытая яма — PitNonActivated, засыпанная стогом — HayBaleInPit
    const asset = this.filled ? ASSETS.hayBaleInPit : ASSETS.pit;
    if (typeof ASSETS !== 'undefined' && asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(this.x * C, this.y * C, C, C);

    // засыпанная стогом яма
    if (this.filled) {
      const cx = this.x * C + C / 2;
      const cy = this.y * C + C / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, C * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = '#d9a441';
      ctx.fill();
      ctx.strokeStyle = '#8a6420';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}