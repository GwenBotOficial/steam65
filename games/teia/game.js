/* Teia no Ar: segure para subir pela teia, solte para descer. */
(() => {
  let y, vy, items, timer, up = false;
  const a = Arcade('teia', {
    reset() { y = 250; vy = 0; items = []; timer = 0; up = false; },
    tick(dt) {
      vy = Math.max(-240, Math.min(240, vy + (up ? -700 : 600) * dt));
      y += vy * dt;
      if ((timer -= dt) <= 0) {
        timer = Math.max(0.5, 0.95 - a.score / 1000);
        items.push({ x: 430, y: 30 + Math.random() * 440, star: Math.random() < 0.35 });
      }
      for (const o of items) {
        o.x -= (150 + a.score / 3) * dt;
        if (Math.hypot(o.x - 80, o.y - y) < 30) {
          if (!o.star) return a.end();
          o.x = -99; a.score += 10; TS.play('point');
        }
      }
      items = items.filter((o) => o.x > -30);
      if (y < 10 || y > 490) a.end();
    },
    draw(c) {
      c.clearRect(0, 0, 400, 500);
      c.strokeStyle = '#f7f5fb';
      c.beginPath(); c.moveTo(80, 0); c.lineTo(80, y); c.stroke();
      c.font = '30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('🕷️', 80, y);
      items.forEach((o) => c.fillText(o.star ? '⭐' : '🛸', o.x, o.y));
    },
  });
  const hold = (v) => { up = v; };
  const btn = document.querySelector('#up'), cv = document.querySelector('#game');
  [btn, cv].forEach((el) => el.addEventListener('pointerdown', () => hold(true)));
  ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, () => hold(false)));
  const key = (e, v) => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); hold(v); } };
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
})();
