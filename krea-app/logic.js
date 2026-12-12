/* Reine Spielregeln, ohne DOM */
const TIERS = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythical"];
const ODDS_LOW = [80, 15, 4, 0.85, 0.14, 0.01];
const ODDS_HIGH = [55, 27, 12, 4.5, 1.4, 0.1];
const ITEMS = [
  [["mc", "Bruchstein", "🪨"], ["rdr", "Dosenbohnen", "🥫"], ["gta", "eCola", "🥤"], ["mc", "Erde", "🟫"], ["mc", "Sand", "🏜️"], ["mc", "Kies", "🪨"], ["mc", "Stock", "🥢"], ["mc", "Eichenholz", "🪵"], ["mc", "Weizensamen", "🌱"], ["mc", "Verrottetes Fleisch", "🥩"], ["mc", "Knochen", "🦴"], ["mc", "Faden", "🧵"], ["mc", "Feder", "🪶"], ["mc", "Fackel", "🔥"], ["mc", "Kohle", "⚫"], ["rdr", "Maiskonserve", "🌽"], ["rdr", "Hartkekse", "🍪"], ["rdr", "Trockenfleisch", "🥓"], ["rdr", "Karotte", "🥕"], ["rdr", "Apfel", "🍎"], ["rdr", "Schafgarbe", "🌿"], ["rdr", "Kaffeebohnen", "☕"], ["rdr", "Zigaretten", "🚬"], ["rdr", "Lagerfeuer", "🔥"], ["rdr", "Patronen", "🔫"], ["rdr", "Haferkuchen", "🌾"], ["rdr", "Pferdebürste", "🧹"], ["gta", "Hotdog", "🌭"], ["gta", "Burger", "🍔"], ["gta", "Sprunk", "🧃"], ["gta", "Handy", "📱"], ["gta", "Sonnenbrille", "🕶️"], ["gta", "Fahrrad", "🚲"], ["gta", "Golfschläger", "🏌️"], ["gta", "Tennisschläger", "🎾"], ["gta", "Baseballschläger", "🏏"], ["gta", "Skimaske", "🎭"], ["gta", "Taxi", "🚕"], ["gta", "Müllwagen", "🚛"]],
  [["mc", "Eisenbarren", "⛓️"], ["rdr", "Zigarettenbildchen", "🎴"], ["gta", "Fallschirm", "🪂"], ["mc", "Brot", "🍞"], ["mc", "Lederstiefel", "🥾"], ["mc", "Pfeil und Bogen", "🏹"], ["mc", "Angel", "🎣"], ["mc", "Kompass", "🧭"], ["mc", "Uhr", "🕰️"], ["mc", "TNT", "🧨"], ["mc", "Redstone", "🔴"], ["mc", "Lapislazuli", "🔵"], ["rdr", "Lasso", "➰"], ["rdr", "Wurfmesser", "🔪"], ["rdr", "Fernglas", "🔭"], ["rdr", "Angelrute", "🎣"], ["rdr", "Tomahawk", "🪓"], ["rdr", "Schlangenöl", "🧪"], ["rdr", "Taschenuhr", "⌚"], ["rdr", "Kopfgeldposter", "📜"], ["rdr", "Adlerfeder", "🪶"], ["gta", "Haftbombe", "💣"], ["gta", "Tauchflasche", "🤿"], ["gta", "Jetski", "🌊"], ["gta", "Quad", "🛞"], ["gta", "Motorrad", "🏍️"], ["gta", "Abschleppwagen", "🛻"], ["gta", "Bargeldkoffer", "💼"], ["gta", "Börsentipp", "📈"], ["gta", "Friseurbesuch", "💈"]],
  [["mc", "Diamant", "💎"], ["rdr", "Alter Piratenrum", "🍾"], ["gta", "Raumschiffteil", "🛸"], ["mc", "Smaragd", "🟩"], ["mc", "Enderperle", "🟢"], ["mc", "Lohenrute", "🥖"], ["mc", "Sattel", "🪑"], ["mc", "Namensschild", "🏷️"], ["mc", "Goldener Apfel", "🍎"], ["mc", "Schallplatte", "💿"], ["rdr", "Schatzkarte", "🗺️"], ["rdr", "Perfektes Hirschfell", "🦌"], ["rdr", "Goldring", "💍"], ["rdr", "Dynamit", "🧨"], ["rdr", "Revolver mit Gravur", "🔫"], ["rdr", "Traumfänger", "🕸️"], ["rdr", "Legendärer Fisch", "🐟"], ["gta", "Sportwagen", "🏎️"], ["gta", "Scharfschützengewehr", "🎯"], ["gta", "Briefschnipsel", "✉️"], ["gta", "Trevors Pickup", "🚙"], ["gta", "Franklins Villa", "🏡"], ["gta", "Gepanzerter Geldtransporter", "🚚"], ["gta", "Atomfass", "☢️"]],
  [["mc", "Netheritbarren", "⬛"], ["rdr", "Goldbarren", "🪙"], ["gta", "Vangelico-Juwelen", "💍"], ["mc", "Totem der Unsterblichkeit", "🗿"], ["mc", "Dreizack", "🔱"], ["mc", "Netherstern", "🌟"], ["mc", "Leuchtfeuer", "🗼"], ["rdr", "Legendäres Bisonfell", "🦬"], ["rdr", "Legendäres Wapitigeweih", "🫎"], ["rdr", "Tresor voller Dollar", "💰"], ["rdr", "Arthurs Tagebuch", "📔"], ["gta", "Merryweather-Kiste", "📦"], ["gta", "Vinewood-Schriftzug", "🔠"], ["gta", "Los Santos Customs Lackierung", "🎨"], ["gta", "Kinosaal in Michaels Haus", "🎬"]],
  [["mc", "Elytra", "🪽"], ["rdr", "Legendäres Bärenfell", "🐻"], ["gta", "Michaels Yacht", "🛥️"], ["mc", "Verzauberter goldener Apfel", "🍏"], ["mc", "Streitkolben", "🔨"], ["rdr", "Arthurs Hut", "🤠"], ["rdr", "Legendärer Alligator", "🐊"], ["gta", "Trevors Flugzeug", "✈️"], ["gta", "Lesters Masterplan", "🗂️"]],
  [["mc", "Drachenei", "🥚"], ["rdr", "Weißer Araber", "🐎"], ["gta", "Goldener Chopper", "🚁"]],
];
const GAMES = { mc: "Minecraft", rdr: "Red Dead 2", gta: "GTA V" };
const TWINS = [["ID", "MC"], ["TD", "RO"]];

function norm(s) {
  return s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
}
function variants(name) {
  const l = name.toLowerCase();
  return [...new Set([norm(l), norm(l.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue"))])];
}
/* Damerau-Levenshtein: vertauschte Nachbarn zählen als ein Fehler */
function dist(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) d[i] = [i];
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
/* liefert das gemeinte Land, "ambiguous" oder null */
function matchCountry(input, countries) {
  const g = norm(input);
  if (!g) return null;
  let best = 99, hits = [];
  for (const c of countries) {
    let cd = 99;
    for (const a of c.a) for (const v of variants(a)) {
      const tol = v.length <= 4 ? 0 : v.length <= 8 ? 1 : 2;
      const d = dist(g, v);
      if (d <= tol && d < cd) cd = d;
    }
    if (cd < best) { best = cd; hits = [c]; }
    else if (cd === best && cd < 99) hits.push(c);
  }
  if (!hits.length) return null;
  return hits.length === 1 ? hits[0] : "ambiguous";
}
function geo(from, to) {
  const r = Math.PI / 180, [la1, lo1] = from, [la2, lo2] = to;
  const h = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2;
  const km = Math.round(12742 * Math.asin(Math.sqrt(h)) / 10) * 10;
  const y = Math.sin((lo2 - lo1) * r) * Math.cos(la2 * r);
  const x = Math.cos(la1 * r) * Math.sin(la2 * r) - Math.sin(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r);
  const i = Math.round(((Math.atan2(y, x) / r + 360) % 360) / 45) % 8;
  return { km, arrow: "↑↗→↘↓↙←↖"[i] };
}
function estimatePoints(guess, q) {
  const [, answer, , span] = q;
  if (span) {
    const d = Math.abs(guess - answer);
    return Math.round(20 * Math.max(0, 1 - Math.max(0, d - Math.min(2, span / 20)) / span));
  }
  if (!(guess > 0)) return 0;
  const e = Math.abs(Math.log(guess / answer));
  return Math.round(20 * Math.min(1, Math.max(0, 1 - (e - 0.05) / (Math.log(3) - 0.05))));
}
/* "8.849", "8849", "13,8", "1,5 mio" */
function parseNumber(s) {
  let t = s.trim().toLowerCase().replace(/\s/g, ""), mult = 1;
  const m = t.match(/(tsd|tausend|mio|millionen|million|mrd|milliarden|milliarde)\.?$/);
  if (m) { mult = /^t/.test(m[1]) ? 1e3 : /^mio|^million/.test(m[1]) ? 1e6 : 1e9; t = t.slice(0, m.index); }
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) * mult : NaN;
}
function streakPoints(streak) { return Math.round(25 * Math.min(streak, 30) / 30); }
function oddsFor(luck) {
  const t = Math.max(0, Math.min(100, luck)) / 100;
  return ODDS_LOW.map((v, i) => v + (ODDS_HIGH[i] - v) * t);
}
function rollTier(luck, pity, rnd) {
  const odds = oddsFor(luck);
  let x = rnd * 100, tier = 0;
  for (let i = 0; i < odds.length; i++) { if (x < odds[i]) { tier = i; break; } x -= odds[i]; tier = i; }
  if (tier < 2 && pity >= 14) tier = 2;
  return tier;
}
function dayKey(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function addDays(key, n) {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
if (typeof module !== "undefined") module.exports = { matchCountry, estimatePoints, parseNumber, oddsFor, rollTier, streakPoints, geo, ITEMS, ODDS_LOW, ODDS_HIGH, addDays };
