// Tres accesos a Claude, en grafito con un solo acento azul: charla, Code y proyectos.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const INK = "#FFFFFF";
const DOORS = {
  chat: { url: "https://claude.ai/new", word: "Charlar", more: "Preguntá algo", icon: "chat-circle-dots", main: true },
  code: { url: "https://claude.ai/code", word: "Code", more: "Programar", icon: "terminal-window" },
  work: { url: "https://claude.ai/projects", word: "Proyectos", more: "Lo tuyo", icon: "folder-open" },
};

const word = (s, font, weight = "semibold", o = {}) => Text(s, { font, weight, color: INK, lineLimit: 1, ...o });
const paint = d => (d.main ? "#3A5A9C" : "#2B303A");
const sign = (d, font, o = {}) => Icon(d.icon, { font, color: INK, ...o });

// Tres formas de la misma puerta: redonda, cápsula y tarjeta.
const round = (d, size) => Link(d.url, ZStack({ width: size, height: size, background: paint(d), clip: "circle" }, sign(d, 28, { label: d.word })));
const pill = (d, w, h, font = 20) => Link(d.url, HStack({ spacing: 8, width: w, height: h, background: paint(d), clip: "capsule" }, sign(d, 28), word(d.word, font)));
const card = (d, w, h, font = 20) => Link(d.url, VStack({ align: "leading", spacing: 0, width: w, height: h, padding: 16, background: paint(d), cornerRadius: "concentric" },
  sign(d, h > 160 ? 48 : 34), Spacer({ minLength: 0 }), word(d.word, font), word(d.more, 15, "regular", { color: "#FFFFFFD9", margin: { top: 6 }, maxWidth: "infinity", frameAlign: "leading" })));

widget = {
  layout: 2,
  initialState: {},
  render(ctx) {
    const f = ctx.family, w = ctx.width - 32, h = ctx.height - 32, gap = 8, half = (w - gap) / 2, { chat, code, work } = DOORS;
    const root = kid => ZStack({ ...FULL, fullBleed: true, padding: 16, tint: "#8FB0F0", color: INK, containerBackground: { linear: ["#1B1E25", "#121419"], from: "top", to: "bottom" } }, kid);
    if (f === "small") return root(VStack({ spacing: gap }, pill(chat, w, h - gap - half, 17), HStack({ spacing: gap }, round(code, half), round(work, half))));
    if (f === "medium") return root(HStack({ spacing: gap }, card(chat, 158, h), VStack({ spacing: gap }, pill(code, w - 158 - gap, (h - gap) / 2, 17), pill(work, w - 158 - gap, (h - gap) / 2, 17))));
    if (f === "extraWide") return root(HStack({ spacing: gap }, card(chat, half, h, 34), VStack({ spacing: gap }, card(code, half, (h - gap) / 2), card(work, half, (h - gap) / 2))));
    const top = Math.round(h * 0.46);
    return root(VStack({ spacing: gap }, card(chat, w, top, 34), HStack({ spacing: gap }, card(code, half, h - gap - top), card(work, half, h - gap - top))));
  },
  extraWide: ctx => widget.render(ctx),
};
