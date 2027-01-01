const MAX = 10;
const GUARDADO = 'revival-anotado';
const BORRADOR = 'revival-borrador';

// Hay navegadores que no dejan guardar nada (modo privado, cookies bloqueadas): la página anda igual.
const memoria = {};
function leer(k) { try { return JSON.parse(localStorage.getItem(k)) || memoria[k]; } catch (e) { return memoria[k]; } }
function guardar(k, v) { memoria[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* queda en memoria */ } }
function olvidar(k) { delete memoria[k]; try { localStorage.removeItem(k); } catch (e) { /* nada */ } }
function vaciar(nodo) { while (nodo.firstChild) nodo.removeChild(nodo.firstChild); }

function nuevaFicha() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}
let ficha = nuevaFicha();

const filas = () => Array.from($('personas').children);
const en = (f, c) => f.querySelector('.' + c);
const datosDelForm = () => filas().map((f) => ({
  nombre: en(f, 'i-nombre').value.trim().replace(/\s+/g, ' '),
  pais: en(f, 'i-pais').value,
  telefono: en(f, 'i-telefono').value.trim(),
}));
const guardarBorrador = () => guardar(BORRADOR, { ficha, personas: datosDelForm() });

function ponerPais(f, codigo) {
  en(f, 'i-pais').value = CODIGOS.has(codigo) ? codigo : '54';
  en(f, 'codigo').textContent = '+' + en(f, 'i-pais').value;
  en(f, 'i-telefono').placeholder = en(f, 'i-pais').value === '54' ? '341 555 1234' : '';
}

// La primera persona lleva WhatsApp obligatorio; en las demás es opcional.
function sumar(datos = {}) {
  const f = $('persona').content.firstElementChild.cloneNode(true);
  for (const [titulo, lista] of [['Más usados', PAISES.cerca], ['Todos los países', PAISES.todos]]) {
    const g = document.createElement('optgroup'); g.label = titulo;
    for (const p of lista) g.appendChild(new Option(p.nombre + ' (+' + p.codigo + ')', p.codigo));
    en(f, 'i-pais').appendChild(g);
  }
  $('personas').appendChild(f);
  en(f, 'i-nombre').value = datos.nombre || '';
  en(f, 'i-telefono').value = datos.telefono || '';
  const anterior = filas()[filas().length - 2];
  ponerPais(f, datos.pais || (anterior ? en(anterior, 'i-pais').value : '54'));

  en(f, 'i-nombre').oninput = () => { marcar(f, 'nombre', ''); guardarBorrador(); };
  en(f, 'i-telefono').oninput = () => { marcar(f, 'telefono', ''); guardarBorrador(); };
  en(f, 'i-telefono').onchange = () => {
    const s = separarPais(en(f, 'i-telefono').value);
    if (s) { ponerPais(f, s.pais); en(f, 'i-telefono').value = s.telefono; guardarBorrador(); }
  };
  en(f, 'i-pais').onchange = () => { ponerPais(f, en(f, 'i-pais').value); marcar(f, 'telefono', ''); guardarBorrador(); };
  en(f, 'quitar').onclick = () => { f.remove(); numerar(); guardarBorrador(); $('sumar').focus(); };
  numerar();
  return f;
}

function numerar() {
  filas().forEach((f, n) => {
    f.querySelector('legend').textContent = n ? 'Persona ' + (n + 1) : 'Tus datos';
    f.querySelector('.quien b').textContent = 'Persona ' + (n + 1);
    en(f, 'quitar').setAttribute('aria-label', 'Quitar a la persona ' + (n + 1));
    for (const c of ['nombre', 'telefono']) {
      const i = en(f, 'i-' + c), id = c + n;
      i.id = id; i.setAttribute('autocomplete', n ? 'off' : (c === 'nombre' ? 'name' : 'tel'));
      i.setAttribute('aria-describedby', 'e-' + id);
      en(f, 'e-' + c).id = 'e-' + id;
      en(f, 'l-' + c).htmlFor = id;
    }
    en(f, 'opcional').hidden = n === 0;
  });
  $('sumar').hidden = filas().length >= MAX;
  $('tope').hidden = filas().length < MAX;
}

function marcar(f, campo, error) {
  en(f, 'e-' + campo).textContent = error;
  en(f, 'e-' + campo).hidden = !error;
  const i = en(f, 'i-' + campo);
  if (error) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
}
const ERROR_NOMBRE = 'Escribí nombre y apellido.';
function errorTelefono(f) {
  if (!en(f, 'i-telefono').value.trim()) return 'Escribí tu número de WhatsApp.';
  return en(f, 'i-pais').value === '54'
    ? 'Revisá el número: va con código de área, por ejemplo 341 555 1234. Si no es de Argentina, cambiá el +54.'
    : 'Revisá el número: parece que le faltan o le sobran cifras.';
}
function fallar(texto) { $('falla').textContent = texto; $('falla').hidden = !texto; }
function ver(que) { for (const id of ['form', 'listo', 'cerrada']) $(id).hidden = id !== que; }

function mostrarListo(personas) {
  $('t-anotados').textContent = personas.length === 1 ? 'Anotamos a 1 persona:' : 'Anotamos a ' + personas.length + ' personas:';
  vaciar($('anotados'));
  personas.forEach((p) => {
    const li = document.createElement('li'); li.textContent = p.nombre;
    const numero = p.telefono && internacional(p.pais || '54', p.telefono);
    if (numero) { const s = document.createElement('small'); s.textContent = '+' + numero; li.appendChild(s); }
    $('anotados').appendChild(li);
  });
  $('wsp').href = 'https://wa.me/?text=' + encodeURIComponent(
    'Me anoté para REVIVAL, el sunset del miércoles 6 de enero en KOTA, Pinamar. La entrada es gratis. Anotate acá: ' + location.origin);
  ver('listo');
}

function llenar(personas) { vaciar($('personas')); personas.forEach((p) => sumar(p)); }

$('sumar').onclick = () => { const f = sumar(); guardarBorrador(); en(f, 'i-nombre').focus(); };

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('enviar');
  if (b.disabled) return;
  fallar('');
  const personas = datosDelForm();
  let malo = null;
  const envio = personas.map((p, n) => {
    const f = filas()[n];
    const numero = p.telefono ? internacional(p.pais, p.telefono) : '';
    const malNombre = !/^\S+ \S/.test(p.nombre), malTelefono = numero === null || (n === 0 && !numero);
    marcar(f, 'nombre', malNombre ? ERROR_NOMBRE : '');
    marcar(f, 'telefono', malTelefono ? errorTelefono(f) : '');
    if (!malo && (malNombre || malTelefono)) malo = en(f, malNombre ? 'i-nombre' : 'i-telefono');
    return { nombre: p.nombre, telefono: numero ? '+' + numero : '' };
  });
  if (malo) { malo.focus(); return; }

  b.disabled = true; b.textContent = 'Anotando…';
  try {
    const r = await rpc('revival_registrar', { p_ficha: ficha, p_personas: envio, p_web: $('web').value });
    if (r.ok) {
      guardar(GUARDADO, { ficha, personas }); olvidar(BORRADOR);
      mostrarListo(personas);
      $('listo').focus(); $('listo').scrollIntoView();
    } else if (r.error === 'nombre' || r.error === 'telefono') {
      const f = filas()[r.persona];
      marcar(f, r.error, r.error === 'nombre' ? ERROR_NOMBRE : errorTelefono(f));
      en(f, 'i-' + r.error).focus();
    } else if (r.error === 'cerrada') ver('cerrada');
    else if (r.error === 'espera') fallar('Hubo muchos registros desde esta conexión. Probá con tus datos móviles o en un rato.');
    else fallar('No pudimos anotarte. Revisá los datos y probá de nuevo.');
  } catch (err) {
    fallar('No pudimos anotarte. Fijate si tenés señal y tocá de nuevo. Lo que escribiste no se borra.');
  }
  b.disabled = false; b.textContent = 'Anotarme';
};

$('cambiar').onclick = () => {
  const d = leer(GUARDADO);
  if (d && d.personas) { ficha = d.ficha || ficha; llenar(d.personas); }
  ver('form'); en(filas()[0], 'i-nombre').focus();
};
// Para anotar a alguien más desde el mismo celular, sin tocar el registro anterior.
$('otro').onclick = () => {
  ficha = nuevaFicha(); llenar([{}]); ver('form'); en(filas()[0], 'i-nombre').focus();
};

const previo = leer(GUARDADO), borrador = leer(BORRADOR);
if (borrador && borrador.personas && borrador.personas.length) { ficha = borrador.ficha || ficha; llenar(borrador.personas); } else llenar([{}]);
const hayBorrador = borrador && borrador.personas && borrador.personas.some((p) => p.nombre || p.telefono);
if (previo && previo.personas && previo.personas.length && !hayBorrador) mostrarListo(previo.personas);
else rpc('revival_estado').then((abierta) => { if (abierta === false) ver('cerrada'); }).catch(() => {});
