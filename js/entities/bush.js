class Bush {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() { return new Bush({ x: this.x, y: this.y }); }
  toJSON() { return { x: this.x, y: this.y }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // куст: маленькое непроходимое украшение поля (как в оригинале)
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS.bush : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const cx = this.x * C + C / 2;
    const cy = this.y * C + C / 2 + C * 0.1;

    // крона из трёх кругов
    const blobs = [
      { dx: -C * 0.18, dy: 0, r: C * 0.2 },
      { dx: C * 0.18, dy: 0, r: C * 0.2 },
      { dx: 0, dy: -C * 0.13, r: C * 0.24 },
    ];
    for (const b of blobs) {
      ctx.beginPath();
      ctx.arc(cx + b.dx, cy + b.dy, b.r, 0, Math.PI * 2);
      ctx.fillStyle = '#3fa34d';
      ctx.fill();
      ctx.strokeStyle = '#256b31';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // ягоды
    ctx.fillStyle = '#d64545';
    for (const b of [
      { dx: -C * 0.12, dy: -C * 0.06 },
      { dx: C * 0.1, dy: -C * 0.02 },
      { dx: 0, dy: C * 0.1 },
    ]) {
      ctx.beginPath();
      ctx.arc(cx + b.dx, cy + b.dy, C * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
