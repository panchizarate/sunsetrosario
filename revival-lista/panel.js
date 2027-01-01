const LLAVE = 'revival-panel';
let clave = '', anotados = [], abierta = true;
try { clave = localStorage.getItem(LLAVE) || ''; } catch { /* modo privado */ }

const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
const fecha = (f) => new Date(f).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' });
const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function crear(tag, texto, clase) {
  const e = document.createElement(tag);
  if (texto != null) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

// Misma persona en dos registros: por ejemplo, la anotó un amigo y después se anotó sola.
function buscarRepetidos() {
  const vistos = new Map(), rep = new Set();
  for (const a of anotados) for (const p of [a, ...a.grupo]) {
    for (const k of ['n' + simple(p.nombre), p.telefono && 't' + p.telefono]) {
      if (!k) continue;
      if (vistos.has(k)) { rep.add(p); rep.add(vistos.get(k)); } else vistos.set(k, p);
    }
  }
  return rep;
}

function pintar() {
  const total = anotados.reduce((s, a) => s + a.cantidad, 0);
  $('total').textContent = total;
  $('total-t').textContent = total === 1 ? 'persona' : 'personas';
  $('registros').textContent = plural(anotados.length, 'registro', 'registros') + '.';
  const q = simple($('buscar').value.trim()), num = q.replace(/\D/g, '');
  const filas = anotados.filter((a) => !q || simple([a, ...a.grupo].map((p) => p.nombre).join(' ')).includes(q)
    || (num && [a, ...a.grupo].some((p) => p.telefono && p.telefono.includes(num))));
  const repetidos = buscarRepetidos();
  $('lista').replaceChildren(...filas.map((a) => {
    const li = crear('li');
    const datos = crear('div');
    for (const p of [a, ...a.grupo]) {
      const d = crear('div', null, 'quien');
      d.append(crear('strong', p.nombre));
      if (p.telefono) {
        const wa = crear('a', '+' + p.telefono);
        wa.href = 'https://wa.me/' + p.telefono; wa.target = '_blank'; wa.rel = 'noopener';
        d.append(wa);
      }
      if (repetidos.has(p)) d.append(crear('small', 'Puede estar repetido', 'aviso'));
      datos.append(d);
    }
    const sinNombre = a.cantidad - 1 - a.grupo.length;
    if (sinNombre > 0) datos.append(crear('small', 'y ' + sinNombre + ' más sin nombre'));
    datos.append(crear('small', 'Se anotó el ' + fecha(a.creado)));
    const b = crear('button', 'Borrar', 'texto');
    b.type = 'button'; b.setAttribute('aria-label', 'Borrar a ' + a.nombre);
    b.onclick = () => borrar(a);
    li.append(crear('span', a.cantidad, 'n'), datos, b);
    return li;
  }));
  $('lista').hidden = !filas.length;
  $('vacio').hidden = !!filas.length;
  $('vacio').textContent = anotados.length ? 'Nadie coincide con esa búsqueda.' : 'Todavía no se anotó nadie. Compartí el link y los vas a ver acá.';
  $('estado').textContent = abierta ? 'La lista está abierta.' : 'La lista está cerrada: nadie más se puede anotar.';
  $('abrir').textContent = abierta ? 'Cerrar la lista' : 'Volver a abrirla';
}

function pedirClave(msj) {
  $('panel').hidden = true; $('entrar').hidden = false;
  $('e-clave').textContent = msj || ''; $('e-clave').hidden = !msj;
  $('clave').focus();
}

async function cargar() {
  try {
    const r = await rpc('revival_panel', { p_clave: clave });
    if (!r.ok) {
      try { localStorage.removeItem(LLAVE); } catch { /* nada */ }
      return pedirClave('Esa clave no es correcta.');
    }
    try { localStorage.setItem(LLAVE, clave); } catch { /* nada */ }
    anotados = r.anotados; abierta = r.abierta;
    $('entrar').hidden = true; $('panel').hidden = false; $('aviso').hidden = true;
    $('hora').textContent = 'Actualizado a las ' + new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' }) + '.';
    pintar();
  } catch {
    if ($('panel').hidden) pedirClave('No pudimos cargar la lista. Fijate si tenés señal y probá de nuevo.');
    else avisar('No se pudo actualizar. Lo que ves puede estar viejo.');
  }
}
function avisar(t) { $('aviso').textContent = t; $('aviso').hidden = false; }

async function accion(f, datos) {
  try { if (!(await rpc(f, { p_clave: clave, ...datos }, 1))) throw 0; await cargar(); }
  catch { avisar('No se pudo guardar el cambio. Probá de nuevo.'); }
}
function borrar(a) {
  if (confirm('¿Borrar a ' + a.nombre + ' (' + plural(a.cantidad, 'persona', 'personas') + ')? No se puede deshacer.')) accion('revival_borrar', { p_id: a.id });
}

$('entrar').onsubmit = (e) => { e.preventDefault(); clave = $('clave').value.trim(); if (clave) cargar(); };
$('buscar').oninput = pintar;
$('abrir').onclick = () => { if (!abierta || confirm('¿Cerrar la lista? Nadie más se va a poder anotar hasta que la abras de nuevo.')) accion('revival_abrir', { p_abierta: !abierta }); };
$('salir').onclick = () => { try { localStorage.removeItem(LLAVE); } catch { /* nada */ } clave = ''; anotados = []; $('clave').value = ''; $('lista').replaceChildren(); pedirClave(); };
$('bajar').onclick = () => {
  // El apóstrofo evita que Excel ejecute como fórmula algo escrito por un invitado.
  const celda = (v) => { let t = String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const filas = [['Nombre y apellido', 'WhatsApp', 'Anotado por', 'Fecha']];
  for (const a of anotados) for (const p of [a, ...a.grupo]) filas.push([p.nombre, p.telefono ? 'wa.me/' + p.telefono : '', p === a ? '' : a.nombre, fecha(a.creado)]);
  const url = URL.createObjectURL(new Blob(['\ufeff' + filas.map((f) => f.map(celda).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const l = crear('a'); l.href = url; l.download = 'lista-revival.csv'; l.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

if (clave) cargar(); else pedirClave();
setInterval(() => { if (!$('panel').hidden && !document.hidden) cargar(); }, 30000);
