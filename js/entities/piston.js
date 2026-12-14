class Piston {
  constructor({ id, x, y, dir, activated = false }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.dir = dir;
    // выдвинут (activated) — непроходимая стенка; задвинут — можно пройти
    this.activated = activated;
  }

  clone() {
    return new Piston({ id: this.id, x: this.x, y: this.y, dir: this.dir, activated: this.activated });
  }

  toJSON() { return { id: this.id, x: this.x, y: this.y, dir: this.dir, activated: this.activated }; }
  isAt(x, y) { return this.x === x && this.y === y; }

  toggle() { this.activated = !this.activated; }

  render(ctx, C) {
    // спрайт поршня из оригинала: задвинут — полупрозрачный, выдвинут — целиком
    const dirCap = this.dir[0].toUpperCase() + this.dir.slice(1);
    const asset = (typeof ASSETS !== 'undefined') ? ASSETS['piston' + dirCap] : null;
    if (asset && asset.loaded) {
      ctx.save();
      ctx.globalAlpha = this.activated ? 1 : 0.55;
      ctx.drawImage(asset.img, this.x * C, this.y * C, C, C);
      ctx.restore();
      return;
    }

    const px = this.x * C;
    const py = this.y * C;

    // основание поршня
    ctx.fillStyle = '#57606f';
    ctx.fillRect(px + C * 0.3, py + C * 0.3, C * 0.4, C * 0.4);
    ctx.strokeStyle = '#2f3640';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + C * 0.3, py + C * 0.3, C * 0.4, C * 0.4);

    if (!this.activated) return;

    // шток и головка выдвинутого поршня
    const vec = DIRECTIONS[this.dir];
    const cx = px + C / 2;
    const cy = py + C / 2;
    const hx = cx + vec.dx * C * 0.38;
    const hy = cy + vec.dy * C * 0.38;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = '#2f3640';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, C * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#9aa0a8';
    ctx.fill();
    ctx.stroke();
  }
}
