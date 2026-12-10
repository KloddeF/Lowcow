class AutoDoor {
  constructor({ id, x, y, orient = null }) {
    this.id = id;
    this.x = x;
    this.y = y;
    // явная ориентация (h/v) из данных уровня; иначе определяется по соседям
    this.orient = orient || null;
    // ориентация для отрисовки: задаётся в Game._assignAutoDoorSprites
    this.sprite = 'autoDoorV';
  }

  clone() {
    const d = new AutoDoor({ id: this.id, x: this.x, y: this.y, orient: this.orient });
    d.sprite = this.sprite;
    return d;
  }

  toJSON() { return { id: this.id, x: this.x, y: this.y, orient: this.orient }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  // дверь с электроприводом: закрыта, пока её не откроет кнопка;
  // открывается навсегда (удаляется с поля)
  render(ctx, C) {
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS[this.sprite] : null;
    if (asset && asset.loaded) {
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    const px = this.x * C;
    const py = this.y * C;
    const horizontal = this.sprite === 'autoDoorH';

    // полотно металлической двери
    ctx.fillStyle = '#8d99ae';
    ctx.strokeStyle = '#2f3640';
    ctx.lineWidth = 2;
    if (horizontal) {
      ctx.fillRect(px + 4, py + 6, C - 8, C - 12);
      ctx.strokeRect(px + 4, py + 6, C - 8, C - 12);
    } else {
      ctx.fillRect(px + 6, py + 4, C - 12, C - 8);
      ctx.strokeRect(px + 6, py + 4, C - 12, C - 8);
    }

    // полосы створки
    ctx.beginPath();
    if (horizontal) {
      for (let i = 1; i <= 2; i++) {
        const ly = py + 6 + (i * (C - 12)) / 3;
        ctx.moveTo(px + 6, ly);
        ctx.lineTo(px + C - 6, ly);
      }
    } else {
      for (let i = 1; i <= 2; i++) {
        const lx = px + 6 + (i * (C - 12)) / 3;
        ctx.moveTo(lx, py + 6);
        ctx.lineTo(lx, py + C - 6);
      }
    }
    ctx.stroke();
  }
}
