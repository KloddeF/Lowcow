class Key {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
  }

  clone() {
    return new Key({ x: this.x, y: this.y });
  }

  toJSON() {
    return { x: this.x, y: this.y };
  }

  isAt(x, y) {
    return this.x === x && this.y === y;
  }

  render(ctx, C) {
    const asset = ASSETS.key;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
    }
  }
}
