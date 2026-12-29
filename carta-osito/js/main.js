(async () => {
  const $ = i => document.getElementById(i);
  // Con js/carta.js la página anda sola; publicada, los datos salen de /api/carta y el texto recién a la hora.
  const pedir = async () => { const r = await fetch('api/carta', { cache: 'no-store' }); if (!r.ok) throw new Error('api ' + r.status); return r.json(); };
  const remota = !window.CARTA; let C = window.CARTA, desfase = 0;
  if (remota) { const p = await window.PEDIDO; if (p) { C = p.datos; desfase = C.ahora - p.llego; } }
  const alzarTelon = () => document.documentElement.classList.add('lista-escena');
  for (let i = 0; !C; i++) { try { C = await pedir(); desfase = C.ahora - Date.now(); } catch (e) { $('bajada').textContent = 'Buscando al osito…'; $('cuenta').style.visibility = 'hidden'; alzarTelon(); await new Promise(f => setTimeout(f, Math.min(8000, 800 * 2 ** i))); } }
  const ahora = () => Date.now() + desfase;
  const espera = ms => new Promise(f => setTimeout(f, ms)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const texto = () => remota ? C.texto : new TextDecoder().decode(Uint8Array.from(atob(C.sobre), (c, i) => c.charCodeAt(0) ^ C.clave.charCodeAt(i % C.clave.length)));

  // Modos de prueba: #ensayo muestra la carta ya habilitada; #cuenta simula los últimos 10 segundos.
  const ensayo = !remota && location.hash === '#ensayo', cuentaCorta = !remota && location.hash === '#cuenta';
  const ABRE = ensayo ? 0 : cuentaCorta ? Date.now() + 10500 : Date.parse(C.abre);
  if (!remota) addEventListener('hashchange', () => location.reload());

  let modo = 'espera', escena = null; const musica = crearMusica();
  const pon = m => { modo = m; document.body.dataset.modo = m; };
  document.title = 'Una carta para ' + C.nombre; $('nombre-firma').textContent = C.firma;
  $('titulo').textContent = `Falta poquito, ${C.nombre}`;
  $('bajada').textContent = 'El osito todavía está escribiendo tu carta. Se abre el 1 de enero a las 00:00.';

  try { escena = crearEscena($('escena'), C.nombre); escena.iniciar(); } catch (e) { console.warn('Sin escena 3D:', e); $('escena').hidden = $('abrazo').hidden = true; }

  // --- Cuenta regresiva ---
  const dos = n => String(n).padStart(2, '0'); let reloj;
  function tic() {
    const q = Math.max(0, Math.ceil((ABRE - ahora()) / 1000));
    for (const [id, v] of [['d', String(q / 86400 | 0)], ['h', dos((q / 3600 | 0) % 24)], ['m', dos((q / 60 | 0) % 60)], ['s', dos(q % 60)]]) { const e = $(id); if (e.textContent !== v) { e.textContent = v; e.classList.remove('cambia'); void e.offsetWidth; e.classList.add('cambia'); } }
    if (q <= 0) return remota && !C.texto ? buscar() : lista();
    reloj = setTimeout(tic, 1000 - (ahora() % 1000) + 5);
  }
  // Llegó la hora: se le pide el texto al servidor, insistiendo si la conexión falla.
  let buscando = false;
  async function buscar() {
    if (buscando) return; buscando = true;
    for (let i = 0; !C.texto; i++) { try { const n = await pedir(); if (n.texto) { C = n; break; } } catch (e) { /* reintenta */ } if (i > 2) $('bajada').textContent = 'El osito está buscando señal para darte la carta…'; await espera(i < 5 ? 600 : 2500); }
    buscando = false; lista();
  }
  function lista() {
    if (modo !== 'espera') return;
    pon('lista'); $('titulo').textContent = `${C.nombre}, llegó tu carta`; $('bajada').textContent = 'El osito la terminó justo a tiempo.';
    $('cuenta').hidden = true; $('abrir').hidden = false;
    if (escena) { escena.modo('lista'); escena.fuegos = quieto ? 0 : 1.3; }
  }
  document.addEventListener('visibilitychange', () => { musica.oculta(document.hidden); if (!document.hidden && modo === 'espera') { clearTimeout(reloj); tic(); } });

  // --- La carta ---
  function armar() {
    const caja = $('texto'); caja.textContent = '';
    texto().split(/\n+/).forEach(l => { const p = document.createElement('p'); l.trim().split(/\s+/).forEach((w, i) => { if (i) p.append(' '); const s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.append(s); }); caja.append(p); });
  }
  // Las palabras de amor sueltan corazones cuando se escriben.
  const AMOR = /^(amo|feliz|besos?|besitos|abrazos?|corazón|hermosos|mejor|quiero)\b/i;
  function suelta(w) {
    if (!w.animate) return; const h = $('hoja'), x = w.offsetLeft + w.offsetWidth / 2, y = w.offsetTop;
    for (let i = 0; i < 4; i++) {
      const s = document.querySelector('#firma .corazon').cloneNode(true); s.setAttribute('class', 'volador'); s.setAttribute('aria-hidden', 'true'); s.style.left = x + 'px'; s.style.top = y + 'px'; h.append(s);
      const dx = (i - 1.5) * 24 + Math.random() * 14, e = .4 + Math.random() * .45;
      s.animate([{ transform: 'translate(-50%,0) scale(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .6}px),-34px) scale(${e * 1.15})`, opacity: 1, offset: .35 }, { transform: `translate(calc(-50% + ${dx}px),${-80 - Math.random() * 40}px) scale(${e}) rotate(${dx}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 600, delay: i * 90, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => s.remove();
    }
  }
  let apuro = false, manual = false;
  async function escribir() {
    const pal = [...document.querySelectorAll('.w')], lap = $('lapiz'), hoja = $('hoja'); apuro = quieto; manual = false; lap.classList.add('si');
    for (const w of pal) {
      if (apuro) break;
      const n = w.textContent.length, dur = Math.min(420, 55 + n * 30); w.style.setProperty('--t', dur + 'ms'); w.classList.add('ya');
      const x = w.offsetLeft, y = w.offsetTop + w.offsetHeight * .8; lap.style.transitionDuration = '.05s,.4s'; lap.style.transform = `translate(${x}px,${y}px)`;
      await espera(20); lap.style.transitionDuration = dur + 'ms,.4s'; lap.style.transform = `translate(${x + w.offsetWidth}px,${y - 4 + Math.random() * 6}px) rotate(${Math.random() * 8 - 4}deg)`;
      if (AMOR.test(w.textContent)) suelta(w);
      if (!manual) { const b = w.getBoundingClientRect().bottom, lim = innerHeight * .74; if (b > lim) scrollBy({ top: b - innerHeight * .6, behavior: 'smooth' }); }
      await espera(dur + (/[.…]$/.test(w.textContent) ? 420 : /,$/.test(w.textContent) ? 190 : 25));
    }
    pal.forEach(w => { w.style.setProperty('--t', '.5s'); w.classList.add('ya'); });
    lap.classList.remove('si'); await espera(apuro ? 200 : 500); hoja.classList.add('firmada'); alScroll();
    if (!manual && !apuro) $('firma').scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (escena) escena.corazones(14);
  }
  for (const ev of ['wheel', 'touchmove']) addEventListener(ev, () => { manual = true; }, { passive: true });
  $('hoja').addEventListener('click', () => { apuro = true; });

  async function abrir() {
    if (modo !== 'lista') return; pon('abriendo'); musica.tocar(); $('sonido').hidden = false; $('globo').classList.remove('si'); $('abrir').disabled = true;
    if (escena && !quieto) await escena.abrirSobre();
    armar(); $('portada').hidden = true; $('lectura').hidden = false; scrollTo(0, 0); pon('carta');
    if (escena) { escena.modo('carta'); escena.reiniciar(); escena.fuegos = quieto ? 0 : .28; }
    $('hoja').focus({ preventScroll: true }); await espera(quieto ? 0 : 1300); escribir();
  }
  $('abrir').addEventListener('click', abrir);

  // Al llegar al final de la hoja, el osito deja el lápiz y abre los brazos.
  function alScroll() {
    if (!escena || $('lectura').hidden) return; const c = $('hoja').getBoundingClientRect(), f = $('final').getBoundingClientRect(), firmada = $('hoja').classList.contains('firmada');
    if (modo === 'carta' || modo === 'final') { const m = firmada && f.top < innerHeight * (innerWidth < 900 ? .5 : .75) ? 'final' : 'carta'; if (m !== modo) { pon(m); escena.modo(m); escena.fuegos = quieto ? 0 : m === 'final' ? 1.1 : .28; } }
    if (modo === 'carta' && !firmada && f.top < innerHeight * .8) apuro = true; // se adelantó: se completa la carta
    escena.pausa = innerWidth < 660 && c.top <= 0 && c.bottom >= innerHeight;
  }
  addEventListener('scroll', alScroll, { passive: true });
  $('abrazo').addEventListener('click', async () => {
    if (!escena) return; if (modo === 'carta') { pon('final'); escena.modo('final'); } if (modo !== 'final') return;
    pon('abrazo'); $('final').scrollIntoView({ block: 'end', behavior: 'smooth' }); await escena.abrazar(); pon('final'); alScroll();
  });
  $('releer').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  $('sonido').addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', musica.alternar()));

  // --- Tocar al osito ---
  const FR = { espera: ['¡Epa, no espíes!', 'Todavía no terminé.', 'Falta poquito, paciencia.', 'Shhh, estoy concentrado.'], lista: ['¡Es para vos!', 'Dale, abrila.'], carta: ['La escribí yo solito.', 'Seguí leyendo.'], final: ['¡Vení para acá!', 'Un abrazo de los fuertes.'] };
  let nf = 0, tg;
  $('escena').addEventListener('click', e => {
    if (!escena || !FR[modo] || !escena.toca(e.clientX, e.clientY)) return;
    escena.reaccion(modo === 'espera' ? 'espia' : 'saludo'); const g = $('globo'), l = FR[modo]; g.textContent = l[nf++ % l.length];
    const [x, y] = escena.cabeza(); g.style.left = Math.min(x, innerWidth - g.offsetWidth - 12) + 'px'; g.style.top = Math.max(12, y - g.offsetHeight) + 'px'; g.classList.add('si');
    if (g.animate && !quieto) g.animate([{ transform: 'scale(.4) rotate(-8deg)' }, { transform: 'scale(1.06) rotate(2deg)', offset: .6 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    clearTimeout(tg); tg = setTimeout(() => g.classList.remove('si'), 2000);
  });
  addEventListener('pointermove', e => escena && escena.puntero(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
  let alto = 0, ancho = 0; addEventListener('resize', () => { if (innerWidth === ancho && Math.abs(innerHeight - alto) < 130) return; ancho = innerWidth; alto = innerHeight; escena && escena.medir(); alScroll(); });
  window.__carta = { escena, texto };
  $('cuenta').style.visibility = ''; if (modo === 'espera') tic();
  // Se muestra recién con la letra cargada y el osito ya dibujado.
  await Promise.race([Promise.all(['700 40px Shantell', '500 17px Shantell'].map(f => document.fonts.load(f, 'á'))).catch(() => 0), espera(2500)]);
  requestAnimationFrame(() => requestAnimationFrame(alzarTelon));
})();
