class BlockTile {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() { return new BlockTile({ x: this.x, y: this.y }); }
  toJSON() { return { x: this.x, y: this.y }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // заблокированная клетка: плотный утоптанный грунт (как в оригинале)
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS.blockTile : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const px = this.x * C;
    const py = this.y * C;

    ctx.fillStyle = '#a97c50';
    ctx.fillRect(px + 2, py + 2, C - 4, C - 4);
    ctx.strokeStyle = '#7c5a36';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, C - 4, C - 4);

    // борозды
    ctx.beginPath();
    for (let i = 1; i <= 3; i++) {
      const ly = py + 2 + (i * (C - 4)) / 4;
      ctx.moveTo(px + 5, ly);
      ctx.lineTo(px + C - 5, ly);
    }
    ctx.strokeStyle = '#8a6540';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // камешки
    ctx.fillStyle = '#c49a6c';
    for (const s of [
      { dx: 0.3, dy: 0.3, r: 0.06 },
      { dx: 0.7, dy: 0.55, r: 0.05 },
      { dx: 0.45, dy: 0.75, r: 0.045 },
    ]) {
      ctx.beginPath();
      ctx.arc(px + C * s.dx, py + C * s.dy, C * s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
