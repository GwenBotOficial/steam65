/* Piano 65: toque a tecla quando a nota chegar na linha. */
(() => {
  const TUNE = [262, 330, 392, 440, 392, 330, 294, 349, 440, 523, 440, 349];
  const KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
  let notes, timer, count, misses;
  const a = Arcade('piano', {
    reset() { notes = []; timer = 0; count = 0; misses = 0; },
    tick(dt) {
      if ((timer -= dt) <= 0) {
        timer = Math.max(0.35, 0.75 - count * 0.006);
        notes.push({ lane: Math.floor(Math.random() * 4), y: -40, f: TUNE[count++ % TUNE.length] });
      }
      notes.forEach((n) => { n.y += (190 + Math.min(count, 100) * 1.5) * dt; });
      if (notes.length && notes[0].y > 465) { notes.shift(); miss(); }
    },
    draw(c) {
      c.clearRect(0, 0, 320, 480);
      c.fillStyle = '#37314f';
      for (let i = 1; i < 4; i++) c.fillRect(i * 80, 0, 2, 480);
      c.fillStyle = '#3ee6e0'; c.fillRect(0, 418, 320, 4);
      notes.forEach((n) => { c.fillStyle = '#ff3e9d'; c.fillRect(n.lane * 80 + 6, n.y - 20, 68, 40); });
      c.fillStyle = '#f7f5fb'; c.font = 'bold 24px sans-serif'; c.textAlign = 'center';
      ['D', 'F', 'J', 'K'].forEach((k, i) => c.fillText(k, i * 80 + 40, 462));
      c.fillText(`Erros: ${misses}/5`, 160, 24);
    },
  });
  function miss() { TS.play('error'); if (++misses >= 5) a.end(); }
  function hit(lane) {
    if (a.state !== 'running') return;
    const i = notes.findIndex((n) => n.lane === lane && Math.abs(n.y - 420) < 45);
    if (i < 0) return miss();
    TS.tone(notes[i].f);
    notes.splice(i, 1);
    a.score += 10;
  }
  const cv = document.querySelector('#game');
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect();
    hit(Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4)));
  });
  window.addEventListener('keydown', (e) => { const i = KEYS.indexOf(e.code); if (i >= 0 && !e.repeat) hit(i); });
})();
