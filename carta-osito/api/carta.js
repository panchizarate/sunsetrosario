// Entrega los datos de la carta. El texto solo sale cuando el reloj del servidor pasó la hora de apertura.
// CARTA es una variable de entorno: {"nombre","abre","firma","texto"}. No está en el repo.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  let c;
  try { c = JSON.parse(process.env.CARTA); } catch { return res.status(500).json({ error: 'Falta configurar CARTA' }); }
  const ahora = Date.now(), abre = Date.parse(c.abre);
  const r = { nombre: c.nombre, abre: c.abre, firma: c.firma, ahora };
  if (Number.isFinite(abre) && ahora >= abre) r.texto = c.texto;
  res.status(200).json(r);
};
