/* Controle comum: começar, pausar, reiniciar, placar e loop. */
function Arcade(id, game) {
  const $ = (s) => document.querySelector(s);
  const api = { score: 0, state: 'idle', ctx: $('#game').getContext('2d') };
  let frame = 0, last = 0;
  const stats = () => {
    const s = TS.getStats(id);
    $('#score').textContent = api.score;
    $('#best').textContent = s.best === null ? '-' : s.best;
    $('#plays').textContent = s.plays;
  };
  const overlay = (title, text, label) => {
    $('#overlay-title').textContent = title;
    $('#overlay-text').textContent = text;
    $('#overlay-button').textContent = label;
    $('#overlay').hidden = false;
  };
  const loop = (now) => {
    game.tick(Math.min(0.05, (now - last) / 1000));
    last = now;
    game.draw(api.ctx);
    $('#score').textContent = api.score;
    if (api.state === 'running') frame = requestAnimationFrame(loop);
  };
  const reset = () => { api.score = 0; game.reset(); stats(); game.draw(api.ctx); };
  api.start = () => {
    if (api.state === 'running') return;
    if (api.state !== 'paused') reset();
    api.state = 'running';
    $('#overlay').hidden = true;
    last = performance.now();
    frame = requestAnimationFrame(loop);
    TS.play('start');
  };
  api.pause = () => {
    if (api.state !== 'running') return;
    api.state = 'paused';
    cancelAnimationFrame(frame);
    overlay('Pausado', 'Respire. A partida espera por você.', 'Continuar');
  };
  api.end = () => {
    api.state = 'over';
    cancelAnimationFrame(frame);
    const r = TS.finishMatch(id, api.score);
    stats();
    TS.play('lose');
    overlay('Fim de jogo', `${r.isRecord ? 'Novo recorde! ' : ''}Você fez ${api.score} pontos.`, 'Jogar de novo');
  };
  $('#overlay-button').addEventListener('click', api.start);
  $('#pause').addEventListener('click', api.pause);
  $('#restart').addEventListener('click', () => { cancelAnimationFrame(frame); api.state = 'idle'; api.start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.pause(); });
  window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
  TS.mountSoundControls($('#sound-controls'));
  setTimeout(reset);
  return api;
}
