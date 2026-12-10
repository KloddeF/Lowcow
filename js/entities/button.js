class Button {
  constructor({ x, y, linked = [] }) {
    this.x = x;
    this.y = y;
    // id автодверей и поршней, которые нажимает эта кнопка
    this.linkedIds = linked;
  }

  clone() { return new Button({ x: this.x, y: this.y, linked: [...this.linkedIds] }); }
  toJSON() { return { x: this.x, y: this.y, linked: this.linkedIds }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // напольная кнопка: нажимается, когда на ней стоит корова
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS.button : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const cx = this.x * C + C / 2;
    const cy = this.y * C + C / 2;

    ctx.beginPath();
    ctx.arc(cx, cy, C * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#b03a2e';
    ctx.fill();
    ctx.strokeStyle = '#6e1f18';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, C * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();
    ctx.stroke();
  }
}
