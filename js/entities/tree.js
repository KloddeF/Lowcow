class Tree {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() { return new Tree({ x: this.x, y: this.y }); }
  toJSON() { return { x: this.x, y: this.y }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // дерево: непроходимое украшение поля (как в оригинале)
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS.tree : null;
    if (asset && asset.loaded) {
      // спрайт дерева выше клетки — рисуем с выравниванием по низу
      const w = C;
      const h = C * 1.3;
      ctx.drawImage(asset.img, this.x * C, this.y * C + C - h, w, h);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const cx = this.x * C + C / 2;
    const cy = this.y * C + C / 2;

    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(cx - C * 0.08, cy - C * 0.02, C * 0.16, C * 0.4);
    ctx.strokeStyle = '#5c3a1a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - C * 0.08, cy - C * 0.02, C * 0.16, C * 0.4);

    const layers = [
      { r: C * 0.44, dy: -C * 0.16, color: '#1e7d32' },
      { r: C * 0.35, dy: -C * 0.3, color: '#2e9e44' },
      { r: C * 0.25, dy: -C * 0.42, color: '#43b85c' },
    ];
    for (const l of layers) {
      ctx.beginPath();
      ctx.arc(cx, cy + l.dy, l.r, 0, Math.PI * 2);
      ctx.fillStyle = l.color;
      ctx.fill();
      ctx.stroke();
    }
  }
}
