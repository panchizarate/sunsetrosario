# Carta del osito

Una página que muestra una carta: el osito la escribe en la playa, hay una cuenta regresiva y a la hora
indicada entrega el sobre. HTML, CSS y JavaScript sin compilación; la escena usa three.js (incluido en `js/`).

El texto **no está en el repo** (`carta.txt` y `js/carta.js` están en `.gitignore`). Para armar la página:

1. Escribir la carta en `carta.txt`, un párrafo por línea.
2. `node cerrar-carta.mjs "Nombre" "2027-01-01T00:00:00-03:00" "Firma"` genera `js/carta.js`.
3. `python3 -m http.server 8000` y abrir `http://localhost:8000`.

Pruebas: `#ensayo` muestra la carta habilitada y `#cuenta` simula los últimos 10 segundos.

Así, suelta, la fecha se controla con el reloj del teléfono y el texto va codificado, no cifrado.

## Publicada en Vercel

Sin `js/carta.js`, la página usa `api/carta.js`, que lee la variable de entorno `CARTA`
(`{"nombre","abre","firma","texto"}`) y entrega el texto recién cuando el reloj del servidor pasa la hora.
En ese modo `#ensayo` y `#cuenta` no hacen nada.
