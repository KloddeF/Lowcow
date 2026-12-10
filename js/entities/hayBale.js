class HayBale {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() { return new HayBale({ x: this.x, y: this.y }); }
  toJSON() { return { x: this.x, y: this.y }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // стог сена: корова толкает его перед собой, если за ним свободно;
  // закатив стог в яму, можно её засыпать и перейти
  render(ctx, C) {
    if (typeof ASSETS !== 'undefined' && ASSETS.hayBale && ASSETS.hayBale.loaded) {
      ctx.drawImage(ASSETS.hayBale.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const cx = this.x * C + C / 2;
    const cy = this.y * C + C / 2;
    const r = C * 0.38;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#d9a441';
    ctx.fill();
    ctx.strokeStyle = '#8a6420';
    ctx.lineWidth = 2;
    ctx.stroke();

    // «нити» стога
    ctx.beginPath();
    for (const a of [0.2, 0.9, 1.6, 2.3, 3.0, 3.7, 4.4, 5.1, 5.8]) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
}
