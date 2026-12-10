class Slide {
  constructor({ x, y, dir }) {
    this.x = x;
    this.y = y;
    this.dir = dir;
  }

  clone() { return new Slide({ x: this.x, y: this.y, dir: this.dir }); }
  toJSON() { return { x: this.x, y: this.y, dir: this.dir }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // горка: пропускает корову только при движении в её сторону,
  // дальше корова продолжает движение в направлении горки
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS['slide' + this.dir[0].toUpperCase() + this.dir.slice(1)] : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const px = this.x * C;
    const py = this.y * C;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(px + 2, py + 2, C - 4, C - 4);

    // шевроны по направлению горки
    ctx.save();
    ctx.translate(px + C / 2, py + C / 2);
    ctx.rotate({ up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI }[this.dir] || 0);
    ctx.strokeStyle = '#eef2ff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8 - 4, -6);
      ctx.lineTo(i * 8 + 4, 0);
      ctx.lineTo(i * 8 - 4, 6);
      ctx.stroke();
    }
    ctx.restore();
  }
}
