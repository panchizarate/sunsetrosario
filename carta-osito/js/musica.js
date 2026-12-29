// Cajita de música con el "Feliz cumpleaños", sintetizada en el momento.
window.crearMusica = function () {
  let ctx, sal, timer, on = true;
  const G4 = 67, NOTAS = [[G4, .75], [G4, .25], [69, 1], [G4, 1], [72, 1], [71, 2], [G4, .75], [G4, .25], [69, 1], [G4, 1], [74, 1], [72, 2], [G4, .75], [G4, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1.5], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]];
  const BAJO = [[1, 48], [4, 43], [7, 43], [10, 48], [13, 48], [16, 41], [19, 48], [21, 43], [22, 48]];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function nota(m, t, v, dur) { for (const [k, a, d] of [[1, 1, 1], [3.01, .22, .35], [6.2, .07, .12]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur * d); o.connect(g).connect(sal); o.start(t); o.stop(t + dur * d + .05); } }
  function vuelta() {
    const n = .56, t0 = ctx.currentTime + .15; let b = 0;
    NOTAS.forEach(([m, d]) => { nota(m + 12, t0 + b * n + Math.random() * .012, .13, 1.9); b += d; });
    BAJO.forEach(([c, m]) => [0, 7, 12].forEach((i, j) => nota(m + 12 + i, t0 + (c + j) * n, .045, 2)));
    timer = setTimeout(vuelta, (b + 3) * n * 1000);
  }
  return {
    tocar() { try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); sal = ctx.createGain(); sal.gain.value = on ? .75 : 0; const e = ctx.createDelay(1), f = ctx.createGain(); e.delayTime.value = .23; f.gain.value = .26; sal.connect(ctx.destination); sal.connect(e); e.connect(f); f.connect(e); f.connect(ctx.destination); } ctx.resume(); if (!timer) vuelta(); } catch (e) { /* sin audio la carta funciona igual */ } },
    alternar() { on = !on; if (ctx) sal.gain.linearRampToValueAtTime(on ? .75 : 0, ctx.currentTime + .2); return on; },
    oculta(si) { if (ctx) si ? ctx.suspend() : ctx.resume(); }
  };
};
