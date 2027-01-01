const MAX = 10;
const GUARDADO = 'revival-anotado';
let cantidad = 1;

function leer() { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } }
function guardar(d) { try { localStorage.setItem(GUARDADO, JSON.stringify(d)); } catch { /* modo privado */ } }

function ponerCantidad(n) {
  cantidad = Math.min(MAX, Math.max(1, n));
  $('cantidad').textContent = cantidad;
  $('menos').disabled = cantidad === 1;
  $('mas').disabled = cantidad === MAX;
  const caja = $('acomp');
  while (caja.querySelectorAll('input').length > cantidad - 1) caja.lastElementChild.remove();
  while (caja.querySelectorAll('input').length < cantidad - 1) {
    const i = document.createElement('input');
    const k = caja.querySelectorAll('input').length + 1;
    i.maxLength = 80; i.autocomplete = 'off'; i.autocapitalize = 'words';
    i.placeholder = 'Nombre y apellido';
    i.setAttribute('aria-label', 'Nombre del acompañante ' + k);
    caja.append(i);
  }
  caja.hidden = cantidad === 1;
}

function marcar(campo, mal) {
  $('e-' + campo).hidden = !mal;
  if (mal) $(campo).setAttribute('aria-invalid', 'true'); else $(campo).removeAttribute('aria-invalid');
}
function fallar(texto) { $('falla').textContent = texto; $('falla').hidden = !texto; }
function ver(que) { for (const id of ['form', 'listo', 'cerrada']) $(id).hidden = id !== que; }

function mostrarListo(d) {
  $('t-listo').textContent = 'Listo, ' + d.nombre.split(' ')[0] + '. Ya estás en la lista.';
  $('r-cant').textContent = d.cantidad === 1 ? '1 persona' : d.cantidad + ' personas';
  $('wsp').href = 'https://wa.me/?text=' + encodeURIComponent(
    'Me anoté para REVIVAL, el sunset del miércoles 6 de enero en KOTA, Pinamar. ¿Venís? Anotate acá: ' + location.origin);
  ver('listo');
}

$('menos').onclick = () => ponerCantidad(cantidad - 1);
$('mas').onclick = () => ponerCantidad(cantidad + 1);
for (const c of ['nombre', 'telefono']) $(c).oninput = () => marcar(c, false);

$('form').onsubmit = async (e) => {
  e.preventDefault();
  fallar('');
  const d = {
    nombre: $('nombre').value.trim().replace(/\s+/g, ' '),
    telefono: $('telefono').value.trim(),
    cantidad,
    acompanantes: [...$('acomp').querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean),
  };
  marcar('nombre', d.nombre.length < 2);
  marcar('telefono', d.telefono.replace(/\D/g, '').length < 8);
  const malo = document.querySelector('[aria-invalid=true]');
  if (malo) return malo.focus();

  const b = $('enviar');
  b.disabled = true; b.textContent = 'Anotando…';
  try {
    const r = await rpc('revival_anotar', {
      p_nombre: d.nombre, p_telefono: d.telefono, p_cantidad: d.cantidad,
      p_acompanantes: d.acompanantes, p_web: $('web').value,
    });
    if (r.ok) { guardar(d); mostrarListo(d); $('listo').focus({ preventScroll: true }); $('listo').scrollIntoView({ block: 'center' }); }
    else if (r.error === 'nombre' || r.error === 'telefono') { marcar(r.error, true); $(r.error).focus(); }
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
  if (d) {
    $('nombre').value = d.nombre; $('telefono').value = d.telefono;
    ponerCantidad(d.cantidad);
    $('acomp').querySelectorAll('input').forEach((i, n) => { i.value = d.acompanantes[n] || ''; });
  }
  ver('form'); $('nombre').focus();
};

ponerCantidad(1);
const previo = leer();
if (previo) mostrarListo(previo);
else rpc('revival_estado').then((abierta) => { if (abierta === false) ver('cerrada'); }).catch(() => {});
