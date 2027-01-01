const MAX = 10;
const GUARDADO = 'revival-anotado';

function leer() { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } }
function guardar(d) { try { localStorage.setItem(GUARDADO, JSON.stringify(d)); } catch { /* modo privado */ } }
const BORRADOR = 'revival-borrador';
const filas = () => [...$('personas').children];

const datosDelForm = () => filas().map((f) => ({
  nombre: f.querySelector('.i-nombre').value.trim().replace(/\s+/g, ' '),
  telefono: f.querySelector('.i-telefono').value.trim(),
}));
// Si va a buscar un número a WhatsApp y el celular recarga la página, no pierde lo escrito.
function guardarBorrador() { try { sessionStorage.setItem(BORRADOR, JSON.stringify(datosDelForm())); } catch { /* modo privado */ } }
function leerBorrador() { try { return JSON.parse(sessionStorage.getItem(BORRADOR)); } catch { return null; } }
function borrarBorrador() { try { sessionStorage.removeItem(BORRADOR); } catch { /* modo privado */ } }

// La primera persona lleva WhatsApp obligatorio; en las demás es opcional.
function sumar(datos = {}) {
  const f = $('persona').content.firstElementChild.cloneNode(true);
  $('personas').append(f);
  for (const c of ['nombre', 'telefono']) {
    const i = f.querySelector('.i-' + c);
    i.value = datos[c] || '';
    i.oninput = () => { marcar(f, c, false); guardarBorrador(); };
  }
  f.querySelector('.quitar').onclick = () => { f.remove(); numerar(); guardarBorrador(); $('sumar').focus(); };
  numerar();
  return f;
}

function numerar() {
  filas().forEach((f, n) => {
    f.querySelector('legend').textContent = n ? 'Persona ' + (n + 1) : 'Tus datos';
    f.querySelector('.quien b').textContent = 'Persona ' + (n + 1);
    f.querySelector('.quitar').setAttribute('aria-label', 'Quitar a la persona ' + (n + 1));
    for (const c of ['nombre', 'telefono']) {
      const i = f.querySelector('.i-' + c), id = c + n;
      i.id = id; i.autocomplete = n ? 'off' : (c === 'nombre' ? 'name' : 'tel');
      i.setAttribute('aria-describedby', 'e-' + id);
      f.querySelector('.e-' + c).id = 'e-' + id;
      i.closest('.campo').querySelector('label').htmlFor = id;
    }
    const l = f.querySelector('.i-telefono').closest('.campo').querySelector('label');
    l.textContent = 'Número de WhatsApp';
    if (n) { const o = document.createElement('span'); o.className = 'opcional'; o.textContent = ' (opcional)'; l.append(o); }
  });
  $('sumar').hidden = filas().length >= MAX;
}

function marcar(f, campo, mal) {
  f.querySelector('.e-' + campo).hidden = !mal;
  const i = f.querySelector('.i-' + campo);
  if (mal) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
}
function fallar(texto) { $('falla').textContent = texto; $('falla').hidden = !texto; }
function ver(que) { for (const id of ['form', 'listo', 'cerrada']) $(id).hidden = id !== que; }

function mostrarListo(personas) {
  $('t-anotados').textContent = personas.length === 1 ? 'Anotamos a 1 persona:' : 'Anotamos a ' + personas.length + ' personas:';
  $('anotados').replaceChildren(...personas.map((p) => {
    const li = document.createElement('li'); li.textContent = p.nombre; return li;
  }));
  $('wsp').href = 'https://wa.me/?text=' + encodeURIComponent(
    'Me anoté para REVIVAL, el sunset del miércoles 6 de enero en KOTA, Pinamar. La entrada es gratis. Anotate acá: ' + location.origin);
  ver('listo');
}

$('sumar').onclick = () => sumar().querySelector('.i-nombre').focus();

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('enviar');
  if (b.disabled) return;
  fallar('');
  const personas = datosDelForm();
  filas().forEach((f, n) => {
    const { nombre, telefono } = personas[n];
    marcar(f, 'nombre', !/^\S+ \S/.test(nombre));
    marcar(f, 'telefono', (n === 0 || telefono !== '') && telefono.replace(/\D/g, '').length < 8);
  });
  const malo = document.querySelector('[aria-invalid=true]');
  if (malo) return malo.focus();

  b.disabled = true; b.textContent = 'Anotando…';
  try {
    const r = await rpc('revival_anotar_grupo', {
      p_nombre: personas[0].nombre, p_telefono: personas[0].telefono,
      p_grupo: personas.slice(1), p_web: $('web').value,
    });
    if (r.ok) { guardar({ personas }); borrarBorrador(); mostrarListo(personas); $('listo').focus({ preventScroll: true }); $('listo').scrollIntoView({ block: 'center' }); }
    else if (r.error === 'nombre' || r.error === 'telefono') { const f = filas()[r.persona]; marcar(f, r.error, true); f.querySelector('.i-' + r.error).focus(); }
    else if (r.error === 'cerrada') ver('cerrada');
    else if (r.error === 'espera') fallar('Hubo muchos registros desde esta conexión. Probá con tus datos móviles o en un rato.');
    else fallar('No pudimos anotarte. Revisá los datos y probá de nuevo.');
  } catch {
    fallar('No pudimos anotarte. Fijate si tenés señal y tocá de nuevo.');
  }
  b.disabled = false; b.textContent = 'Anotarme';
};

$('cambiar').onclick = () => {
  const d = leer();
  if (d && d.personas) { $('personas').replaceChildren(); d.personas.forEach((p) => sumar(p)); }
  ver('form'); filas()[0].querySelector('.i-nombre').focus();
};

const previo = leer(), borrador = leerBorrador();
(borrador && borrador.length ? borrador : [{}]).forEach((p) => sumar(p));
if (previo && previo.personas) mostrarListo(previo.personas);
else rpc('revival_estado').then((abierta) => { if (abierta === false) ver('cerrada'); }).catch(() => {});
