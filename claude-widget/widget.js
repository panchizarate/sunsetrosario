// Tres accesos a Claude bajo un saludo: charla, Code y artifacts.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const INK = "#FFFFFF", GROUND = "#0E0F12", RIM = "#FFFFFF70", CORAL = "#D97757";
const DOORS = {
  chat: { url: "https://claude.ai/new", word: "Charlar", more: "Preguntar", icon: "chat-circle", main: true },
  code: { url: "https://claude.ai/code", word: "Code", more: "Programar", icon: "code" },
  made: { url: "https://claude.ai/artifacts", word: "Artifacts", more: "Lo creado", icon: "shapes" },
};
// El destello de Claude, en milésimas de su lado.
const BURST = "196,665 393,555 396,545 393,540 46,525 23,520 0,491 3,476 23,463 396,491 399,484 389,476 184,339 99,279 83,259 77,217 104,187 150,192 386,371 392,367 392,364 329,251 242,104 231,48 262,6 279,0 321,6 338,21 406,173 489,336 503,381 510,381 538,73 554,35 585,15 609,26 629,55 614,151 576,352 585,352 595,342 705,202 770,130 793,112 836,112 868,159 854,208 720,382 687,439 690,443 698,443 817,417 958,393 993,409 996,425 983,459 660,534 662,536 726,542 821,544 947,553 980,575 1000,601 996,622 946,647 663,580 656,580 656,584 889,801 895,825 881,844 867,842 775,773 660,674 654,674 654,682 770,855 775,900 768,915 743,924 715,919 658,839 599,748 552,667 546,671 518,973 505,988 474,1000 449,981 435,950 478,744 497,637 491,638 340,842 269,919 251,926 221,911 224,883 400,654 439,608 439,602 172,773 125,779 105,760 108,729 117,719".split(" ").map((p, i) => [i ? "L" : "M", ...p.split(",").map(v => v / 1000)]).concat([["Z"]]);
const burst = size => Path({ d: BURST, width: size, height: size, fill: CORAL, label: "Claude" });

const hello = (s, font, lineLimit = 1) => Text(s, { font, weight: "regular", design: "serif", color: INK, lineLimit, minScale: 0.8, ...LEFT });
const ink = d => (d.main ? GROUND : INK), skin = (d, r) => (d.main ? { background: INK, cornerRadius: r } : { cornerRadius: r, border: { color: RIM, width: 1.5 } });
const sign = (d, font, o = {}) => Icon(d.icon, { font, color: ink(d), ...o });
const round = (d, size) => Link(d.url, ZStack({ width: size, height: size, ...skin(d, size / 2) }, sign(d, 17, { label: d.word })));
const tile = (d, w, h) => Link(d.url, VStack({ spacing: 4, width: w, height: h, ...skin(d, "concentric") }, sign(d, 17), Text(d.word, { font: 13, weight: "medium", color: ink(d), lineLimit: 1 })));
const row = (d, w, h) => Link(d.url, HStack({ spacing: 12, width: w, height: h, padding: { horizontal: 20 }, ...skin(d, h / 2) }, sign(d, 17), Text(d.word, { font: 17, weight: "medium", color: ink(d), lineLimit: 1, ...LEFT }), Text(d.more, { font: 13, color: ink(d), opacity: 0.7, lineLimit: 1 }), Icon("caret-right", { font: 17, color: ink(d), opacity: 0.6 })));

widget = {
  layout: 2,
  initialState: {},
  render(ctx) {
    const f = ctx.family, w = ctx.width - 32, h = ctx.height - 32, doors = Object.values(DOORS), gap = 8;
    const root = kid => ZStack({ ...FULL, fullBleed: true, padding: 16, tint: CORAL, color: INK, containerBackground: { linear: [GROUND, GROUND] } }, kid);
    const words = kid => ZStack({ ...LEFT, padding: { horizontal: 4, top: 2 } }, kid);
    if (f === "small") return root(VStack({ align: "leading", spacing: 0, ...FULL }, words(ZStack({ align: "topTrailing", ...LEFT }, hello("Hola,\ncharlemos", 28, 2), ZStack({ padding: { top: 4 } }, burst(26)))), Spacer({ minLength: 0 }), HStack({ spacing: 0, maxWidth: "infinity" }, round(DOORS.chat, 36), Spacer({ minLength: 0 }), round(DOORS.code, 36), Spacer({ minLength: 0 }), round(DOORS.made, 36))));
    if (f === "medium") return root(VStack({ align: "leading", spacing: 0, ...FULL }, words(HStack({ spacing: 0, ...LEFT }, hello("Hola, charlemos", 28), burst(34))), Spacer({ minLength: 0 }), HStack({ spacing: gap }, doors.map(d => tile(d, (w - 2 * gap) / 3, 66)))));
    const wide = f === "extraWide", xl = f === "extraLarge", side = wide ? (w - 32) / 2 : w;
    const greet = VStack({ align: "leading", spacing: 0, ...LEFT }, burst(wide || xl ? 96 : 40), Spacer({ height: xl ? 28 : wide ? 32 : 12 }), hello("Hola,\ncharlemos", 48, 2)), rows = VStack({ spacing: gap }, doors.map(d => row(d, side, wide ? (h - 2 * gap) / 3 : xl ? 64 : 44)));
    if (wide) return root(HStack({ spacing: 32 }, ZStack({ width: side, height: h, frameAlign: "leading", padding: { leading: 4 } }, greet), rows));
    return root(VStack({ align: "leading", spacing: 0, ...FULL }, words(greet), Spacer({ minLength: 0 }), rows));
  },
  extraWide: ctx => widget.render(ctx),
};
