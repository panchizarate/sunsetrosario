// Clave publicable: está hecha para ir en el navegador. Con ella solo se puede llamar a las funciones revival_*.
const BASE = 'https://nqnnbiidbyvwwhsoesrk.supabase.co/rest/v1/rpc/';
// Camino de repuesto por el mismo dominio de la página, para redes que bloquean el otro.
const REPUESTO = '/rpc/';
const CLAVE_PUBLICA = 'sb_publishable_V70MXG-dNFbI3kTyA0casw_LosmyaQm';

// Con mala señal reintenta solo. Repetir un envío no duplica: el registro se identifica por el WhatsApp.
async function rpc(funcion, datos = {}, intentos = 3) {
  for (let n = 1; ; n++) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), 10000);
    try {
      const r = await fetch((n % 2 ? BASE : REPUESTO) + funcion, {
        method: 'POST',
        headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
        signal: corte.signal,
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (n >= intentos) throw e;
      await new Promise((ok) => setTimeout(ok, n * 800));
    } finally {
      clearTimeout(reloj);
    }
  }
}
const $ = (id) => document.getElementById(id);
