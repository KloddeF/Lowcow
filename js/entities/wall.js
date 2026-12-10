class Wall {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() {
    return new Wall({ x: this.x, y: this.y });
  }

  toJSON() {
    return { x: this.x, y: this.y };
  }

  isAt(x, y) {
    return this.x === x && this.y === y;
  }

  render(ctx, C) {
    // спрайт задаётся в Game._assignWallSprites: fenceH / fenceV / pillar
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS[this.sprite] : null;
    const img = (asset && asset.loaded) ? asset.img : null;

    if (img) {
      ctx.drawImage(img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    ctx.fillStyle = '#555568';
    ctx.fillRect(this.x * C, this.y * C, C, C);
  }
}