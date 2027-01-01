// Clave publicable: está hecha para ir en el navegador. Con ella solo se puede llamar a las funciones revival_*.
const BASE = 'https://nqnnbiidbyvwwhsoesrk.supabase.co/rest/v1/rpc/';
const CLAVE_PUBLICA = 'sb_publishable_V70MXG-dNFbI3kTyA0casw_LosmyaQm';

async function rpc(funcion, datos = {}) {
  const r = await fetch(BASE + funcion, {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const $ = (id) => document.getElementById(id);
