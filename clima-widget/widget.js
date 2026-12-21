// Clima: compara 6 fuentes, las mide contra una estación real y pinta el cielo del momento.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);   // a line on a grid of 20 x 20
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
// Las 6 fuentes que se comparan. id: el nombre del modelo en Open-Meteo.
const SOURCES = [["ecmwf_ifs025", "Europeo"], ["gfs_seamless", "EE. UU."], ["icon_seamless", "Alemán"], ["meteofrance_seamless", "Francés"], ["ukmo_seamless", "Británico"], ["gem_seamless", "Canadiense"]];
const MODELS = SOURCES.map(s => s[0]).join(","), DAYS_BACK = 5, HOUR = 3600000, MIN = 60000;
const INK = "#FFFFFF", SOFT = "#FFFFFFE0", TRACK = "#FFFFFF33", SUN = "#FFD98A", WET = "#A9DCFF";
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const SKIES = { amanecer: ["#3A4A8A", "#8E4F7E", "#B04C40"], dia: ["#1558B0", "#1F66B8", "#2A6FB8"], tarde: ["#23609F", "#5E6A86", "#98592F"], atardecer: ["#43296B", "#A23A60", "#BC4829"], noche: ["#070D24", "#131C42", "#1F2C60"],
  nublado: ["#46586D", "#506377", "#596C80"], nocheNublada: ["#141A2B", "#253048", "#36425C"], lluvia: ["#22344B", "#314860", "#3F5B77"], lluviaNoche: ["#0F1829", "#1A2840", "#283C58"], tormenta: ["#17172E", "#2D2949", "#443C66"], niebla: ["#4C5863", "#56626D", "#606C77"], nieve: ["#3A5478", "#456087", "#506C93"] };
const WORDS = { clear: "Despejado", partly: "Con nubes", cloud: "Nublado", fog: "Niebla", rain: "Lluvia", snow: "Nieve", storm: "Tormenta" };
const kindOf = c => (c == null ? null : c <= 1 ? "clear" : c === 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : "rain");
const isWet = k => k === "rain" || k === "snow" || k === "storm";
const uvWord = v => (v < 3 ? "bajo" : v < 6 ? "moderado" : v < 8 ? "alto" : v < 11 ? "muy alto" : "extremo");

// Promedio pesado, sin los datos que faltan.
const blend = (values, weights) => { let sum = 0, all = 0; values.forEach((v, i) => { if (v != null) { sum += v * weights[i]; all += weights[i]; } }); return all ? sum / all : null; };
// Voto pesado: primero si llueve o no, después qué cielo.
const vote = (kinds, weights) => { const n = {}; let wet = 0, all = 0; kinds.forEach((k, i) => { if (k) { n[k] = (n[k] ?? 0) + weights[i]; all += weights[i]; if (isWet(k)) wet += weights[i]; } });
  const best = Object.keys(n).filter(k => isWet(k) === (wet * 2 >= all)).sort((a, b) => n[b] - n[a]); return best[0] ?? "partly"; };
const get = async (name, url) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); if (r.status === 204) return []; return r.json(); };

// Lo que cada fuente dijo 24 h antes, contra lo que midió la estación más cercana.
const judge = (past, metars, here) => {
  const stations = {}, far = m => Math.hypot(m.lat - here.latitude, (m.lon - here.longitude) * Math.cos(here.latitude * Math.PI / 180));
  for (const m of metars) if (m.temp != null && m.obsTime) (stations[m.icaoId] ??= []).push(m);
  const near = Object.values(stations).filter(s => s.length >= 12).sort((a, b) => far(a[0]) - far(b[0]))[0];
  if (!near) return null;
  const seen = new Map();
  for (const m of near) { const h = Math.round(m.obsTime / 3600) * 3600; if (Math.abs(m.obsTime - h) <= 1500 && !seen.has(h)) seen.set(h, m); }
  const rank = SOURCES.map(([id], i) => {
    const col = v => past.hourly[v + "_previous_day1_" + id] ?? [], T = col("temperature_2m"), R = col("precipitation"), V = col("wind_speed_10m");
    let n = 0, temp = 0, hits = 0, rains = 0, wind = 0, winds = 0;
    past.hourly.time.forEach((t, k) => { const m = seen.get(t); if (!m || T[k] == null) return;
      n++; temp += Math.abs(T[k] - m.temp);
      if (R[k] != null) { rains++; if ((R[k] >= 0.2) === /RA|DZ|SN|TS(?!.*VC)/.test((m.wxString ?? "").replace(/VC\w+/g, ""))) hits++; }
      if (V[k] != null && m.wspd != null) { winds++; wind += Math.abs(V[k] - m.wspd * 1.852); } });
    if (n < 12) return null;
    const error = temp / n, rain = rains ? hits / rains : null;
    return { i, error, rain, score: error + (rain == null ? 0.3 : (1 - rain) * 2) + (winds ? wind / winds * 0.05 : 0.4) };
  }).filter(Boolean).sort((a, b) => a.score - b.score);
  if (!rank.length) return null;
  const last = near.reduce((a, b) => (b.obsTime > a.obsTime ? b : a)), wx = (last.wxString ?? "").replace(/VC\w+/g, "");
  return { rank, station: String(near[0].name ?? near[0].icaoId).split(",")[0], seen: far(near[0]) < 0.25 ? { at: last.obsTime * 1000, kind: /TS/.test(wx) ? "storm" : /SN/.test(wx) ? "snow" : /RA|DZ/.test(wx) ? "rain" : null } : null };
};

const VIEWS = ["horas", "tarde", "dias", "hoy"];   // lo que muestra la parte de abajo; cada toque pasa a la siguiente vista
const phaseOf = (w, t) => { const day = w.days.filter(d => d.rise - 12 * HOUR < t && d.rise).find(d => t < d.set + 35 * MIN) ?? null;
  return !day || t < day.rise - 30 * MIN ? "noche" : t < day.rise + 60 * MIN ? "amanecer" : t < day.set - 150 * MIN ? "dia" : t < day.set - 45 * MIN ? "tarde" : "atardecer"; };
const sunUp = (w, t) => w.days.some(d => t >= d.rise && t < d.set);

widget = {
  layout: 2,
  initialState: { w: null, place: "", judged: null, view: "horas", lost: false },
  refreshMinutes: 30,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.judged = null; ctx.state.place = ""; ctx.state.lost = true; return; }
    const lat = here.latitude.toFixed(2), lon = here.longitude.toFixed(2), at = "latitude=" + lat + "&longitude=" + lon + "&timeformat=unixtime&timezone=auto", b = (v, d) => (+v + d).toFixed(2);
    const [all, base, past, metars] = await Promise.all([
      get("models", "https://api.open-meteo.com/v1/forecast?" + at + "&hourly=temperature_2m,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=6&models=" + MODELS),
      get("sun", "https://api.open-meteo.com/v1/forecast?" + at + "&hourly=uv_index,apparent_temperature,wind_speed_10m&daily=uv_index_max,precipitation_probability_max,sunrise,sunset&forecast_days=6"),
      get("past", "https://previous-runs-api.open-meteo.com/v1/forecast?" + at + "&hourly=temperature_2m_previous_day1,precipitation_previous_day1,wind_speed_10m_previous_day1&past_days=" + DAYS_BACK + "&forecast_days=1&models=" + MODELS).catch(() => null),
      get("station", "https://aviationweather.gov/api/data/metar?bbox=" + [b(lat, -0.7), b(lon, -0.7), b(lat, 0.7), b(lon, 0.7)].join(",") + "&format=json&hours=" + DAYS_BACK * 24).catch(() => null)]);
    // Si hoy falla la comparación, vale la última del mismo lugar.
    const spot = Math.round(lat) + "," + Math.round(lon), old = ctx.state.judged?.spot === spot ? ctx.state.judged : null;
    const fresh = past?.hourly && Array.isArray(metars) ? judge(past, metars, here) : null, judged = fresh ? { ...fresh, spot } : old;
    // Peso de cada fuente: la que menos erra pesa más.
    const weights = SOURCES.map((_, i) => { const r = judged?.rank.find(r => r.i === i); return judged ? (r ? 1 / Math.max(0.4, r.score) ** 2 : 0.05) : 1; });
    const row = (part, name, k) => SOURCES.map(([id]) => all[part][name + "_" + id]?.[k] ?? null);
    const hours = all.hourly.time.map((t, k) => ({ at: t * 1000, temp: blend(row("hourly", "temperature_2m", k), weights), kind: vote(row("hourly", "weather_code", k).map(kindOf), weights), uv: base.hourly.uv_index?.[k] ?? 0, feels: base.hourly.apparent_temperature?.[k] ?? null, wind: base.hourly.wind_speed_10m?.[k] ?? null, each: row("hourly", "temperature_2m", k) }));
    if (!hours.some(h => h.temp != null)) throw new Error("no temperatures");
    const days = all.daily.time.map((t, k) => { const rains = row("daily", "precipitation_sum", k), a = t * 1000, light = hours.filter(h => h.at >= a + 8 * HOUR && h.at <= a + 20 * HOUR).map(h => h.kind), n = {};
      for (const x of light) n[x] = (n[x] ?? 0) + 1;
      const top = Object.keys(n).sort((x, y) => n[y] - n[x]), wet = blend(rains.map(r => (r == null ? null : r >= 1 ? 1 : 0)), weights) >= 0.5;
      return { at: a, hi: blend(row("daily", "temperature_2m_max", k), weights), lo: blend(row("daily", "temperature_2m_min", k), weights), kind: wet ? (light.includes("storm") ? "storm" : light.includes("snow") ? "snow" : "rain") : top.find(x => !isWet(x)) ?? "cloud",
        votes: rains.filter(r => r != null && r >= 1).length, of: rains.filter(r => r != null).length, uv: base.daily.uv_index_max?.[k] ?? null, rain: base.daily.precipitation_probability_max?.[k] ?? null, rise: base.daily.sunrise[k] * 1000, set: base.daily.sunset[k] * 1000 }; }).filter(d => d.hi != null && d.lo != null);
    ctx.state.w = { zone: all.timezone, hours: hours.filter(h => h.temp != null && h.at > ctx.now - 2 * HOUR).slice(0, 36), days };
    ctx.state.judged = judged; ctx.state.place = here.place?.city ?? here.place?.name ?? ""; ctx.state.lost = false;
  },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    swap(ctx) { ctx.state.view = VIEWS[(VIEWS.indexOf(ctx.state.view) + 1) % VIEWS.length]; },
  },
  leftOut: { small: ["refresh"], medium: ["refresh"], large: ["swap"], extraLarge: ["swap"] },
  // El cielo cambia cada hora, y también justo al amanecer y al atardecer.
  timeline(ctx) {
    const w = ctx.state.w, next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR, times = Array.from({ length: 8 }, (_, i) => next + i * HOUR);
    for (const d of w?.days ?? []) times.push(d.rise - 30 * MIN, d.rise + 60 * MIN, d.set - 150 * MIN, d.set - 45 * MIN, d.set + 35 * MIN);
    return [...new Set(times)].filter(t => t > ctx.now + MIN && t <= next + 7 * HOUR).sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, f = ctx.family, s = ctx.state, v = look(ctx), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const t = (x, font, weight = "regular", o = {}) => Text(String(x), { font, weight, color: INK, lineLimit: 1, ...o }), soft = (x, font = 13, o = {}) => t(x, font, "regular", { color: SOFT, ...o });
    const root = (sceneSize, x, y, ...kids) => ZStack({ ...FULL, fullBleed: true, padding: 0, tint: SUN, color: INK, containerBackground: { linear: SKIES[v.sky], from: "top", to: "bottom" } },
      scene(v, sceneSize, x, y), VStack({ align: "leading", spacing: 0, padding: 20, ...FULL }, kids));
    if (!s.w) return root(44, W - 62, 18, Spacer(), t(ctx.loadError || s.lost ? "Sin cielo todavía" : "Mirando el cielo", 15, "semibold", LEFT));
    const { w, hour, deg, temp } = v, zone = w.zone ?? ctx.timeZone, digits = { monospacedDigit: true };
    const clock = ms => { const h = +formatOf("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: zone }).format(new Date(ms)); return ctx.units.hours === 12 ? (h % 12 || 12) + (h < 12 ? "am" : "pm") : String(h).padStart(2, "0") + "h"; };
    const weekday = d => DIAS[partsOf(dayOf(d.at + 12 * HOUR, zone)).weekday];
    const glyph = (kind, day = true) => ZStack({ height: 21 }, skyGlyph(kind, 17, INK, SUN, WET, !day));
    const cells = (list, make) => HStack({ spacing: 0, maxWidth: "infinity" }, list.map((x, i) => [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 2 }, make(x))]));
    const ahead = w.hours.filter(h => h.at > ctx.now), later = n => ahead.filter((_, i) => i >= n + 2 && (i - n - 2) % 3 === 0).slice(0, n);   // later: sigue donde terminan las próximas horas, cada 3 h
    const hours = (n, list = ahead.slice(0, n)) => cells(list, h => [soft(clock(h.at), 13, { ...digits, fixedSize: true }), glyph(h.kind, sunUp(w, h.at)), t(deg(h.temp) + "°", 13, "semibold", { ...digits, fixedSize: true })]);
    const coming = w.days.filter(d => d.at > ctx.now), today = v.today;
    const days = n => cells(coming.slice(0, n), d => [soft(weekday(d), 13, { fixedSize: true }), glyph(d.kind), t(f === "small" ? deg(d.hi) + "°" : deg(d.hi) + "/" + deg(d.lo), 13, "semibold", { ...digits, fixedSize: true })]);
    const hero = font => t(temp, font, "light", { contentTransition: "numericText", accentable: true });
    const place = font => HStack({ spacing: 4, ...LEFT }, t(s.place || "Acá", font, "semibold", { minScale: 0.7 }), Icon("navigation-arrow", { rotation: 90, font: 17, style: "fill", color: INK, label: "Tu ubicación" }));
    const sign = font => skyGlyph(v.kind, font, INK, SUN, WET, !v.up), range = v.range;
    // La última vista: el detalle de hoy. Todo el widget toma el toque: lo pidió así.
    const some = (x, end) => (x == null ? "–" : Math.round(x) + end), feels = some(hour.feels, "°"), rain = some(today?.rain, "%");
    const pairs = [["Máx/Mín", today ? deg(today.hi) + "°/" + deg(today.lo) + "°" : "–"], ["Sensación", feels], ["Lluvia hoy", rain]];
    const sunset = today ? formatOf("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone }).format(new Date(today.set)) : "–";
    const detail = f === "small" ? VStack({ spacing: 2, maxWidth: "infinity" }, pairs.map(([a, b]) => HStack({ spacing: 0, maxWidth: "infinity" }, soft(a), Spacer({ minLength: 0 }), t(b, 13, "semibold", digits))))
      : cells([["Sensación", "thermometer", feels], ["Lluvia hoy", "drop", rain], ["Viento", "wind", some(hour.wind, " km/h")], ["Atardecer", "sun-horizon", sunset]], x => [soft(x[0], 13, { fixedSize: true }), ZStack({ height: 21 }, Icon(x[1], { font: 17, style: "fill", color: INK })), t(x[2], 13, "semibold", { ...digits, fixedSize: true })]);
    const LABEL = s.view === "horas" ? "Ver más tarde, cada 3 horas" : s.view === "tarde" ? "Ver los próximos días" : s.view === "dias" ? "Ver el detalle de hoy" : "Ver las próximas horas";
    const strip = n => ZStack({ height: 54, maxWidth: "infinity" }, s.view === "horas" ? hours(n[0]) : s.view === "tarde" ? hours(n[0], later(n[0])) : s.view === "dias" ? days(n[1]) : detail);
    const tap = (...kids) => Button({ action: "swap", ...FULL, label: LABEL }, VStack({ align: "leading", spacing: 0, ...FULL }, kids));
    if (f === "small") return root(0, 0, 0, tap(place(15), HStack({ spacing: 0, ...LEFT }, hero(34), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 0 }, sign(20), t("UV " + v.uv, 13, "medium"))), Spacer({ minLength: 0 }), strip([ctx.units.hours === 12 ? 3 : 4, 3])));
    if (f === "medium") return root(0, 0, 0, tap(HStack({ align: "top", spacing: 0, ...LEFT }, VStack({ align: "leading", spacing: 0 }, place(15), HStack({ spacing: 12, margin: { top: -2 } }, hero(34), sign(28))), Spacer({ minLength: 0 }), VStack({ align: "leading", spacing: 6, width: 124, frameAlign: "leading" }, t(WORDS[v.kind], 13, "semibold"), t("UV " + v.uv + " " + uvWord(v.uv), 13), soft(range))), Spacer({ minLength: 0 }), strip([7, 5])));

    const xl = f === "extraLarge", wide = f === "extraWide", again = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Actualizar", font: 17, color: SOFT, width: 32, height: 32, frameAlign: "topTrailing" }));
    const rainLine = today && today.votes ? "Lluvia: " + today.votes + " de " + today.of : "Sin lluvia hoy";
    const head = VStack({ align: "leading", spacing: 0, ...LEFT }, HStack({ align: "top", spacing: 0, ...LEFT }, place(15), wide ? null : again),
      ZStack({ height: f === "large" ? 41 : 58, margin: { top: wide ? 0 : -12 } }, hero(f === "large" ? 34 : 48)), t(WORDS[v.kind] + " · UV " + v.uv + " " + uvWord(v.uv), 15, "medium"), f === "large" ? null : soft(range + " · " + rainLine, 13, { minScale: 0.8, margin: { top: 8 } }));
    const title = t(v.rank.judged ? "Pronósticos que más aciertan" : "Qué dice cada pronóstico", 15, "semibold", LEFT), gap = Spacer({ minLength: 0 });
    const cell = r => HStack({ spacing: 4, maxWidth: "infinity" }, t(r.name, 13, r.first ? "semibold" : "regular"), Spacer({ minLength: 0 }), t(r.error, 13, r.first ? "semibold" : "regular", digits));
    const table = VStack({ align: "leading", spacing: 8, ...LEFT }, title, HStack({ spacing: 32, maxWidth: "infinity" }, [0, 3].map(a => VStack({ spacing: 5, maxWidth: "infinity" }, v.rank.rows.slice(a, a + 3).map(cell)))));
    const LX = wide ? 335 : W - 40, bar = LX - 86 - 48 - 64;
    const report = h => VStack({ align: "leading", spacing: 0, ...LEFT }, wide ? HStack({ align: "top", spacing: 0, ...LEFT }, title, again) : title, Spacer({ height: 4 }), v.rank.rows.map(r => HStack({ spacing: 0, height: h, maxWidth: "infinity" },
      t(r.name, 13, r.first ? "semibold" : "regular", { width: 86, frameAlign: "leading" }),
      ZStack({ align: "leading", width: bar, height: 6 }, Capsule({ fill: TRACK, width: bar, height: 6 }), r.share == null ? null : Capsule({ fill: r.first ? SUN : INK, width: Math.max(6, bar * r.share), height: 6 })),
      t(r.error, 13, "semibold", { ...digits, width: 48, frameAlign: "trailing" }), soft(r.rain, 13, { ...digits, width: 64, frameAlign: "trailing" }))),
      soft(v.rank.judged ? "Error de temperatura y aciertos de lluvia" : "No hay una estación cerca para comparar", 13, { margin: { top: 6 } }));
    if (wide) return root(56, 250, 26, HStack({ align: "top", spacing: 32, ...FULL }, VStack({ align: "leading", spacing: 0, ...FULL }, head, gap, hours(7), gap, days(5)), VStack({ align: "leading", spacing: 0, ...FULL }, report(33), gap, v.rank.judged ? soft("Contra lo que midió " + v.rank.station + " en " + DAYS_BACK + " días", 13, { minScale: 0.8 }) : null)));
    if (!xl) return root(56, W - 122, 26, head, gap, hours(7), gap, days(5), gap, table);
    // Extra grande: cada día con su rango en la escala de la semana.
    const low = Math.min(...coming.map(d => d.lo)), high = Math.max(...coming.map(d => d.hi)), span = W - 40 - 40 - 30 - 34 - 34 - 58, x = n => span * (n - low) / Math.max(1, high - low);
    const dayRow = d => HStack({ spacing: 0, height: 27, maxWidth: "infinity" }, t(weekday(d), 13, "semibold", { width: 40, frameAlign: "leading" }), ZStack({ width: 30 }, glyph(d.kind)), soft(deg(d.lo) + "°", 13, { ...digits, width: 34, frameAlign: "center" }),
      ZStack({ align: "leading", width: span, height: 6 }, Capsule({ fill: TRACK, width: span, height: 6 }), Capsule({ fill: SUN, width: Math.max(6, x(d.hi) - x(d.lo)), height: 6, offset: { x: x(d.lo) } })), t(deg(d.hi) + "°", 13, "semibold", { ...digits, width: 34, frameAlign: "center" }), soft(d.uv == null ? "" : "UV " + Math.round(d.uv), 13, { ...digits, width: 58, frameAlign: "trailing" }));
    return root(56, W - 122, 26, head, gap, hours(7), gap, VStack({ spacing: 0, ...LEFT }, coming.slice(0, 5).map(dayRow)), gap, report(21));
  },
  lockScreen: {
    circular: ctx => { const v = look(ctx); return v.w ? VStack({ spacing: 0 }, skyGlyph(v.kind, 17, INK, INK, INK, !v.up), t0(v.deg(v.hour.temp) + "°", 20)) : Icon("cloud-sun", { font: 28, label: "Clima" }); },
    rectangular: ctx => { const v = look(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, v.w ? [t0(v.temp + " " + WORDS[v.kind], 15), Text("UV " + v.uv + " " + uvWord(v.uv), { font: 15, lineLimit: 1 }), Text(v.range, { font: 15, lineLimit: 1, color: "secondary" })] : [t0("Clima", 15), Text("Mirando el cielo", { font: 15, lineLimit: 1 })]); },
    inline: ctx => { const v = look(ctx); return Text(v.w ? v.temp + " " + WORDS[v.kind] + ", UV " + v.uv : "Clima", { lineLimit: 1 }); },
  },
  extraWide: ctx => widget.render(ctx),
};
const t0 = (s, font) => Text(s, { font, weight: "semibold", lineLimit: 1, minScale: 0.6 });

// Lo que cambia con la hora: temperatura, cielo, UV y el orden de las fuentes.
function look(ctx) {
  const { w, judged } = ctx.state; if (!w) { const h = new Date(ctx.now).getHours(), up = h >= 7 && h < 19; return { w, up, kind: "clear", sky: up ? "dia" : "noche" }; }
  const comma = n => n.toFixed(1).replace(".", ","), deg = n => String(Math.round(n)).replace("-0", "0");
  const hour = w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0], after = w.hours[w.hours.indexOf(hour) + 1], part = Math.min(1, Math.max(0, (ctx.now - hour.at) / HOUR)), now = after ? hour.temp + (after.temp - hour.temp) * part : hour.temp;
  const seen = judged?.seen, kind = seen?.kind && Math.abs(ctx.now - seen.at) < 1.2 * HOUR ? seen.kind : hour.kind, up = sunUp(w, ctx.now);
  const sky = kind === "storm" ? "tormenta" : kind === "rain" ? (up ? "lluvia" : "lluviaNoche") : kind === "snow" ? (up ? "nieve" : "nocheNublada") : kind === "fog" ? (up ? "niebla" : "nocheNublada") : kind === "cloud" ? (up ? "nublado" : "nocheNublada") : phaseOf(w, ctx.now);
  const max = judged ? Math.max(...judged.rank.map(r => r.error)) : 1, left = SOURCES.map((_, i) => i).filter(i => !judged?.rank.some(r => r.i === i));
  const rows = [...(judged?.rank ?? []).map((r, n) => ({ name: SOURCES[r.i][1], first: n === 0, error: "±" + comma(r.error) + "°", share: r.error / Math.max(0.1, max), rain: r.rain == null ? "" : Math.round(r.rain * 100) + "%" })),
    ...left.map(i => ({ name: SOURCES[i][1], first: false, error: judged || hour.each[i] == null ? "–" : deg(hour.each[i]) + "°", share: null, rain: "" }))];
  const today = w.days.filter(d => d.at <= ctx.now).pop();
  return { w, hour: { ...hour, temp: now }, deg, temp: deg(now) + "°C", kind, up, sky, uv: Math.round(up ? hour.uv + ((after?.uv ?? hour.uv) - hour.uv) * part : 0), today, range: today ? "Máx " + deg(today.hi) + "° Mín " + deg(today.lo) + "°" : "", rank: { judged: !!judged, station: judged?.station, rows } };
}

// El dibujo de arriba a la derecha: d es su lado, (ox, oy) su esquina.
const MOON = [["M", 0.4, 0], ["C", 0.15, 0.08, 0, 0.3, 0, 0.52], ["C", 0, 0.8, 0.22, 1, 0.5, 1], ["C", 0.72, 1, 0.92, 0.86, 1, 0.62], ["C", 0.6, 0.76, 0.26, 0.42, 0.4, 0], ["Z"]];
function scene(v, d, ox, oy) {
  const put = (x, y) => ({ offset: { x: ox + x * d, y: oy + y * d } }), glyph = (k, x, y, size, paint) => draw(onGrid(SKY_GLYPHS[k]), d * size, d * size, { ...paint, ...put(x, y) });
  const warm = { amanecer: "#FFD0A0", tarde: "#FFC24D", atardecer: "#FF9A5A" }[v.sky] ?? "#FFD75E", low = v.sky === "atardecer" || v.sky === "amanecer" ? 0.1 : 0, day = v.up ? "#F4F8FC" : "#B4BFD4", night = v.sky === "noche";
  const ball = (r, fill, x, y) => Circle({ fill, width: d * r, height: d * r, ...put(0.5 - r / 2 + x, 0.5 - r / 2 + y) }), sun = (x, y) => [ball(1.25, warm + "24", x, y), ball(0.95, warm + "30", x, y), ball(0.64, warm, x, y)];
  const moon = draw(MOON, d * 0.7, d * 0.7, { fill: "#FFF0C9", ...put(0.15, 0.1) }), stars = [[-0.25, 0.02], [0.96, 0.14], [0.02, 0.9], [0.98, 0.84], [0.1, -0.14]].map(([x, y], i) => Circle({ fill: "#FFFFFFCC", width: i % 2 ? 2 : 3, height: i % 2 ? 2 : 3, ...put(x, y) }));
  const high = fill => glyph("high", 0, 0, 1, { fill }), marks = (k, color) => glyph(k, 0.03, 0.08, 1, line(color, d / 18));
  const kids = { clear: night ? [moon, stars] : sun(0, low), partly: [night ? moon : sun(0.06, -0.08), glyph("mid", -0.02, 0.28, 0.8, { fill: day })], cloud: [glyph("mid", -0.08, -0.12, 0.95, { fill: "#FFFFFF59" }), glyph("mid", 0.14, 0.12, 0.9, { fill: day })],
    fog: [high(day), marks("fog", INK)], rain: [high("#CAD6E2"), marks("rain", WET)], snow: [high(day), marks("snow", INK)], storm: [high("#A9A8C8"), glyph("storm", 0, 0, 1, { fill: SUN })] }[v.kind];
  return ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading", label: "Cielo" }, d ? kids : null);
}
