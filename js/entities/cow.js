class Cow {
  // facing не задан явно — корова смотрит туда, куда движется
  constructor({ x, y, dir = 'right', facing = null, color = 'brown' }) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    // куда смотрит спрайт (только отображение, на движение не влияет)
    this.facing = facing ?? dir;
    // цвет: grey — основная (игрок), brown — дополнительные
    this.color = color;
  }

  clone() {
    return new Cow({ x: this.x, y: this.y, dir: this.dir, facing: this.facing, color: this.color });
  }

  toJSON() {
    return { x: this.x, y: this.y, dir: this.dir, facing: this.facing, color: this.color };
  }

  isAt(x, y) {
    return this.x === x && this.y === y;
  }

  // базовая картинка смотрит вниз, поэтому угол поворота считается от «down»
  static angleFor(facing) {
    const angles = { down: 0, left: 90, up: 180, right: -90 };
    return (angles[facing] ?? 0) * Math.PI / 180;
  }

  render(ctx, C) {
    // серая корова — игрок (как в оригинале), коричневые — дополнительные
    const key = this.color === 'grey' ? 'cowGrey' : 'cow';
    const img = (typeof ASSETS !== 'undefined' && ASSETS[key] && ASSETS[key].loaded)
      ? ASSETS[key].img
      : null;

    if (img) {
      const cx = this.x * C + C / 2;
      const cy = this.y * C + C / 2;
      const size = C - 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Cow.angleFor(this.facing));
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
      return;
    }

    // запасной вариант, пока спрайт не загрузился
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(this.x * C + 3, this.y * C + 3, C - 6, C - 6);
  }
}
