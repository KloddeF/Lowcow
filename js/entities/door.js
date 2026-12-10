class Door {
  constructor({ x, y, orient = null }) {
    this.x = x;
    this.y = y;
    // явная ориентация (h/v) из данных уровня; иначе определяется по соседям
    this.orient = orient || null;
  }

  clone() {
    return new Door({ x: this.x, y: this.y, orient: this.orient });
  }

  toJSON() {
    return { x: this.x, y: this.y, orient: this.orient };
  }

  isAt(x, y) {
    return this.x === x && this.y === y;
  }

  // закрытая дверь: корова без ключа упирается в неё, как в стену.
  // Спрайт задаётся в Game._assignDoorSprites: lockDoorH / lockDoorV
  render(ctx, C) {
    const asset = ASSETS[this.sprite || 'lockDoorV'];
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
    }
  }
}
