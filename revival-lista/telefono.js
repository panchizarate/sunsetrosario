// Códigos de país. Primero los más probables para esta fiesta; después, todos en orden alfabético.
const CERCA = 'Argentina 54|Brasil 55|Uruguay 598|Chile 56|Paraguay 595|Bolivia 591|Perú 51|Estados Unidos 1|España 34|Italia 39';
const TODOS = 'Afganistán 93|Albania 355|Alemania 49|Andorra 376|Angola 244|Arabia Saudita 966|Argelia 213|Armenia 374|Aruba 297|Australia 61|Austria 43|Azerbaiyán 994|Bahréin 973|Bangladesh 880|Bélgica 32|Belice 501|Benín 229|Bielorrusia 375|Bosnia y Herzegovina 387|Botsuana 267|Brunéi 673|Bulgaria 359|Burkina Faso 226|Burundi 257|Bután 975|Cabo Verde 238|Camboya 855|Camerún 237|Canadá 1|Chad 235|China 86|Chipre 357|Colombia 57|Comoras 269|Congo 242|Corea del Sur 82|Costa de Marfil 225|Costa Rica 506|Croacia 385|Cuba 53|Curazao 599|Dinamarca 45|Ecuador 593|Egipto 20|El Salvador 503|Emiratos Árabes Unidos 971|Eritrea 291|Eslovaquia 421|Eslovenia 386|Estonia 372|Esuatini 268|Etiopía 251|Filipinas 63|Finlandia 358|Fiyi 679|Francia 33|Gabón 241|Gambia 220|Georgia 995|Ghana 233|Gibraltar 350|Grecia 30|Groenlandia 299|Guadalupe 590|Guatemala 502|Guayana Francesa 594|Guinea 224|Guinea-Bisáu 245|Guinea Ecuatorial 240|Guyana 592|Haití 509|Honduras 504|Hong Kong 852|Hungría 36|India 91|Indonesia 62|Irak 964|Irán 98|Irlanda 353|Islandia 354|Islas Feroe 298|Islas Malvinas 500|Israel 972|Japón 81|Jordania 962|Kazajistán 7|Kenia 254|Kirguistán 996|Kosovo 383|Kuwait 965|Laos 856|Lesoto 266|Letonia 371|Líbano 961|Liberia 231|Libia 218|Liechtenstein 423|Lituania 370|Luxemburgo 352|Macao 853|Macedonia del Norte 389|Madagascar 261|Malasia 60|Malaui 265|Maldivas 960|Malí 223|Malta 356|Marruecos 212|Martinica 596|Mauricio 230|Mauritania 222|México 52|Moldavia 373|Mónaco 377|Mongolia 976|Montenegro 382|Mozambique 258|Myanmar 95|Namibia 264|Nepal 977|Nicaragua 505|Níger 227|Nigeria 234|Noruega 47|Nueva Caledonia 687|Nueva Zelanda 64|Omán 968|Países Bajos 31|Pakistán 92|Palestina 970|Panamá 507|Papúa Nueva Guinea 675|Polinesia Francesa 689|Polonia 48|Portugal 351|Puerto Rico 1|Qatar 974|Reino Unido 44|República Checa 420|República Centroafricana 236|República Democrática del Congo 243|República Dominicana 1|Reunión 262|Ruanda 250|Rumania 40|Rusia 7|Samoa 685|San Marino 378|Santo Tomé y Príncipe 239|Senegal 221|Serbia 381|Seychelles 248|Sierra Leona 232|Singapur 65|Siria 963|Somalia 252|Sri Lanka 94|Sudáfrica 27|Sudán 249|Sudán del Sur 211|Suecia 46|Suiza 41|Surinam 597|Tailandia 66|Taiwán 886|Tanzania 255|Tayikistán 992|Timor Oriental 670|Togo 228|Tonga 676|Túnez 216|Turkmenistán 993|Turquía 90|Ucrania 380|Uganda 256|Uzbekistán 998|Vanuatu 678|Venezuela 58|Vietnam 84|Yemen 967|Yibuti 253|Zambia 260|Zimbabue 263';
const aPaises = (t) => t.split('|').map((x) => { const i = x.lastIndexOf(' '); return { nombre: x.slice(0, i), codigo: x.slice(i + 1) }; });
const PAISES = { cerca: aPaises(CERCA), todos: aPaises(TODOS) };
const CODIGOS = new Set(PAISES.cerca.concat(PAISES.todos).map((p) => p.codigo));
// Cifras máximas sin código de país, para notar cuándo lo escribieron igual.
const LARGO = { 1: 10, 34: 9, 39: 11, 51: 9, 52: 10, 54: 12, 55: 11, 56: 9, 57: 10, 591: 8, 595: 10, 598: 9 };
// En estos países el 0 inicial es parte del número.
const CON_CERO = ['39', '378', '225', '229', '241', '242'];

// Si escribieron "+55 11…" o "0055 11…" en el campo, separa el país del resto.
function separarPais(texto) {
  const t = texto.trim();
  if (!/^(\+|00)/.test(t)) return null;
  const d = t.replace(/\D/g, '').replace(/^00/, '');
  for (const n of [3, 2, 1]) if (CODIGOS.has(d.slice(0, n))) return { pais: d.slice(0, n), telefono: d.slice(n) };
  return null;
}

// Devuelve el número internacional completo (solo cifras), o null si no puede ser válido.
function internacional(pais, texto) {
  const s = separarPais(texto);
  if (s) { pais = s.pais; texto = s.telefono; }
  let d = texto.replace(/\D/g, '');
  if (LARGO[pais] && d.startsWith(pais) && d.length > LARGO[pais]) d = d.slice(pais.length);
  if (pais === '54') {
    if (d.startsWith('54') && d.length === 12) d = d.slice(2);
    d = d.replace(/^0/, '');
    if (d.length >= 11 && d[0] === '9') d = d.slice(1);
    if (d.length === 12) d = d.replace(/^(11|[23]\d{2}|[23]\d{3})15(\d{6,8})$/, '$1$2');
    return /^[1-9]\d{9}$/.test(d) ? '549' + d : null;
  }
  if (!CON_CERO.includes(pais)) d = d.replace(/^0+/, '');
  if (pais === '52' && d.length === 11) d = d.replace(/^1/, '');
  const total = pais + d;
  return d.length >= 6 && total.length >= 8 && total.length <= 15 ? total : null;
}
