// Convierte carta.txt en js/carta.js. Uso: node cerrar-carta.mjs "Nombre" "2027-01-01T00:00:00-03:00" "Firma"
// El texto queda codificado para que no se lea de un vistazo en el código. No es un cifrado real.
import { readFileSync, writeFileSync } from 'node:fs';
const [nombre = 'vos', abre = '2027-01-01T00:00:00-03:00', firma = 'Oso'] = process.argv.slice(2);
if (Number.isNaN(Date.parse(abre))) throw new Error('Fecha inválida: ' + abre);
const clave = 'osito';
const bytes = Buffer.from(readFileSync(new URL('./carta.txt', import.meta.url), 'utf8').trim(), 'utf8');
const sobre = Buffer.from(bytes.map((b, i) => b ^ clave.charCodeAt(i % clave.length))).toString('base64');
writeFileSync(new URL('./js/carta.js', import.meta.url),
  'window.CARTA = ' + JSON.stringify({ nombre, abre, firma, clave, sobre }, null, 1) + ';\n');
console.log(`Lista: ${bytes.length} bytes, abre ${new Date(abre).toString()}`);
