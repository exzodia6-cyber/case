// Генератор каталога: собирает 15 кейсов, скачивает изображения скинов и берёт цены Skinport.
// Запуск: node scripts/build-catalog.mjs   (нужен интернет; результат уже закоммичен в src/data/catalog.json)
import fs from "fs";
import path from "path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, ".cache-data");
fs.mkdirSync(CACHE, { recursive: true });

async function cached(file, url, headers = {}) {
  const p = path.join(CACHE, file);
  if (!fs.existsSync(p)) {
    const r = await fetch(url, { headers });
    if (!r.ok) throw new Error(url + " -> " + r.status);
    fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
  }
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

const skins = await cached("skins.json", "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json");
const skinport = await cached("skinport.json", "https://api.skinport.com/v1/items?app_id=730&currency=EUR");
const cbr = await cached("cbr.json", "https://www.cbr-xml-daily.ru/daily_json.js");
const EUR_RUB = cbr.Valute.EUR.Value / cbr.Valute.EUR.Nominal;
const RATE_DATE = cbr.Date.slice(0, 10);

const byName = new Map();
for (const s of skins) if (!byName.has(s.name)) byName.set(s.name, s);
const priceBy = {};
for (const x of skinport) (priceBy[x.market_hash_name] ??= []).push(x);

const WEAR = {
  FN: ["Factory New", "Прямо с завода"],
  MW: ["Minimal Wear", "Немного поношенное"],
  FT: ["Field-Tested", "После полевых испытаний"],
  WW: ["Well-Worn", "Поношенное"],
  BS: ["Battle-Scarred", "Закалённое в боях"],
};
const RARITY = {
  "Consumer Grade": ["consumer", "Ширпотреб", "#b0c3d9"],
  "Industrial Grade": ["industrial", "Промышленное", "#5e98d9"],
  "Mil-Spec Grade": ["milspec", "Армейское", "#4b69ff"],
  Restricted: ["restricted", "Запрещённое", "#8847ff"],
  Classified: ["classified", "Засекреченное", "#d32ce6"],
  Covert: ["covert", "Тайное", "#eb4b4b"],
  Extraordinary: ["gold", "Особый предмет", "#ffd700"],
  Contraband: ["contraband", "Контрабанда", "#e4ae39"],
};
const SNIPERS = ["AWP", "SSG 08", "SCAR-20", "G3SG1"];
const SHOTGUNS = ["Nova", "XM1014", "Sawed-Off", "MAG-7"];
const MGS = ["M249", "Negev"];
function typeOf(s) {
  const w = s.weapon.name;
  if (s.category.name === "Knives") return "knife";
  if (s.category.name === "Gloves") return "gloves";
  if (s.category.name === "Pistols") return "pistol";
  if (s.category.name === "SMGs") return "smg";
  if (SNIPERS.includes(w)) return "sniper";
  if (SHOTGUNS.includes(w)) return "shotgun";
  if (MGS.includes(w)) return "mg";
  return "rifle";
}

// ---------- Описание кейсов ----------
// Формат предмета: "Оружие | Скин@Износ[@ST][@G]"; ST = StatTrak™, G = «золотой» предмет по специальной отметке.
const K = "★ ";
const CASES = [
  { slug: "first-step", name: "Первый шаг", tag: "Стартовый", tagline: "Самый доступный кейс: недорогие скины для знакомства с сайтом.", emblem: "I", c1: "#34d399", c2: "#0f766e", cover: "AK-47 | Redline",
    items: "M4A1-S | Nitro@FT;M4A4 | Magnesium@FT;AK-47 | Uncharted@FT;Glock-18 | Ironwork@FT;AWP | Pit Viper@FT;Glock-18 | Bunsen Burner@FT;AK-47 | Steel Delta@FT;AK-47 | Elite Build@FT;AWP | Phobos@FT;Glock-18 | Vogue@FT;M4A1-S | Black Lotus@FT;AK-47 | Ice Coaled@FT;AK-47 | Phantom Disruptor@FT;AK-47 | Redline@BS" },
  { slug: "pistol-rush", name: "Пистолетный раш", tag: "Пистолеты", tagline: "Только пистолеты: от Glock-18 до Desert Eagle и Five-SeveN.", emblem: "P", c1: "#fbbf24", c2: "#b45309", cover: "Desert Eagle | Printstream",
    items: "Glock-18 | Bunsen Burner@FT;Glock-18 | Vogue@FT;USP-S | Cortex@FT;Desert Eagle | Mecha Industries@FT;Tec-9 | Fuel Injector@FT;P250 | Asiimov@FT;Five-SeveN | Case Hardened@FT;Glock-18 | Water Elemental@FT;Desert Eagle | Printstream@FT@ST;USP-S | Kill Confirmed@FT;P2000 | Fire Elemental@FT;USP-S | Neo-Noir@FT;Five-SeveN | Hyper Beast@FT;Desert Eagle | Blaze@FN" },
  { slug: "rifle-storm", name: "Автоматный шторм", tag: "Автоматы и ПП", tagline: "Штурмовые винтовки и пистолеты-пулемёты на любой вкус.", emblem: "R", c1: "#f87171", c2: "#991b1b", cover: "AUG | Chameleon",
    items: "SG 553 | Cyrex@FT;MP7 | Nemesis@MW;AUG | Bengal Tiger@FT;UMP-45 | Primal Saber@FT;FAMAS | Djinn@FT;Galil AR | Eco@FT;MP9 | Hypnotic@MW;AK-47 | Redline@FT;AUG | Chameleon@FT;FAMAS | Roll Cage@BS;M4A1-S | Hyper Beast@BS;MAC-10 | Neon Rider@WW;P90 | Asiimov@BS;AK-47 | Vulcan@BS" },
  { slug: "sniper-focus", name: "Снайперский прицел", tag: "Снайперские", tagline: "AWP, SSG 08 и автоматические снайперки.", emblem: "S", c1: "#38bdf8", c2: "#1e3a8a", cover: "AWP | Neo-Noir",
    items: "AWP | Pit Viper@FT;AWP | Mortis@FT;AWP | Atheris@FT;SCAR-20 | Bloodsport@FT;AWP | Elite Build@FT;SSG 08 | Big Iron@FT;SSG 08 | Death's Head@FT;SCAR-20 | Cyrex@FT;AWP | Hyper Beast@FT;AWP | Redline@FT@ST;AWP | Wildfire@FT;AWP | Neo-Noir@FT;AWP | Containment Breach@FT;SSG 08 | Dragonfire@FT" },
  { slug: "ak-legends", name: "Легенды AK-47", tag: "AK-47", tagline: "Тематический кейс: самые узнаваемые скины на АК-47.", emblem: "AK", c1: "#fb923c", c2: "#9a3412", cover: "AK-47 | Fire Serpent",
    items: "AK-47 | Elite Build@FT;AK-47 | Slate@FT;AK-47 | Phantom Disruptor@FT;AK-47 | Point Disarray@FT;AK-47 | Redline@FT@ST;AK-47 | Head Shot@FT;AK-47 | Asiimov@FT;AK-47 | Neon Rider@FT;AK-47 | Neon Revolution@FT;AK-47 | Fuel Injector@FT;AK-47 | Case Hardened@FT;AK-47 | Jet Set@FT;AK-47 | Fire Serpent@FT;AK-47 | Gold Arabesque@FT" },
  { slug: "m4-arsenal", name: "Арсенал M4", tag: "M4A4 / M4A1-S", tagline: "Тематический кейс для поклонников M4A4 и M4A1-S.", emblem: "M4", c1: "#22d3ee", c2: "#155e75", cover: "M4A1-S | Printstream",
    items: "M4A1-S | Nitro@FT;M4A4 | Griffin@FT;M4A4 | Tooth Fairy@FT;M4A1-S | Black Lotus@FT;M4A1-S | Decimator@FT;M4A4 | Desolate Space@FT;M4A4 | Cyber Security@FT;M4A1-S | Atomic Alloy@FT;M4A4 | Neo-Noir@FT@ST;M4A4 | The Emperor@FT;M4A1-S | Golden Coil@FT;M4A1-S | Printstream@FT;M4A4 | Hellfire@FT;M4A4 | Buzz Kill@FT" },
  { slug: "awp-collection", name: "Коллекция AWP", tag: "AWP", tagline: "Тематический кейс с лучшими AWP, вплоть до Dragon Lore.", emblem: "AWP", c1: "#a78bfa", c2: "#4c1d95", cover: "AWP | Asiimov",
    items: "AWP | Atheris@MW;AWP | Pink DDPAT@FT;AWP | Elite Build@MW;AWP | Corticera@FT;AWP | Electric Hive@MW;AWP | Redline@MW;AWP | Man-o'-war@FT;AWP | Asiimov@FT;AWP | Hyper Beast@FN;AWP | Graphite@FN;AWP | Oni Taiji@FT;AWP | Lightning Strike@FN;AWP | Medusa@FT;AWP | Dragon Lore@BS@G" },
  { slug: "rare-finds", name: "Редкие находки", tag: "Редкие скины", tagline: "Коллекционные скины: Fire Serpent, Medusa, Hot Rod, Poseidon.", emblem: "R+", c1: "#facc15", c2: "#854d0e", cover: "AK-47 | Hydroponic",
    items: "AK-47 | Case Hardened@BS;SSG 08 | Dragonfire@FT;Five-SeveN | Hyper Beast@FT;AWP | Oni Taiji@FT;USP-S | Kill Confirmed@FN;AK-47 | Jet Set@FT;AWP | Lightning Strike@MW;Desert Eagle | Blaze@FN;AK-47 | Fire Serpent@BS;AK-47 | Hydroponic@BS;M4A4 | Poseidon@MW;AK-47 | Gold Arabesque@BS;AWP | Medusa@BS;M4A1-S | Hot Rod@FN" },
  { slug: "cold-steel", name: "Холодная сталь", tag: "Ножи", tagline: "Каждый предмет — нож. Золотая анимация гарантирована.", emblem: "★", c1: "#e5e7eb", c2: "#475569", cover: K + "Karambit | Fade",
    items: `${K}Navaja Knife | Safari Mesh@FT;${K}Kukri Knife | Boreal Forest@FT;${K}Survival Knife | Forest DDPAT@FT;${K}Shadow Daggers | Safari Mesh@FT;${K}Huntsman Knife | Boreal Forest@FT;${K}Bowie Knife | Safari Mesh@FT;${K}Gut Knife | Lore@FT;${K}Falchion Knife | Safari Mesh@FT;${K}Skeleton Knife | Safari Mesh@FT;${K}Bayonet | Safari Mesh@FT;${K}Flip Knife | Lore@FT;${K}Talon Knife | Safari Mesh@FT;${K}Karambit | Safari Mesh@FT;${K}Butterfly Knife | Safari Mesh@FT;${K}Karambit | Fade@FN` },
  { slug: "glove-club", name: "Перчаточный клуб", tag: "Перчатки", tagline: "Каждый предмет — перчатки. Золотая анимация гарантирована.", emblem: "G", c1: "#f472b6", c2: "#9d174d", cover: K + "Specialist Gloves | Crimson Kimono",
    items: `${K}Hand Wraps | Duct Tape@FT;${K}Hand Wraps | Desert Shamagh@FT;${K}Hand Wraps | Giraffe@FT;${K}Hand Wraps | Overprint@FT;${K}Hand Wraps | CAUTION!@FT;${K}Hand Wraps | Cobalt Skulls@FT;${K}Sport Gloves | Hedge Maze@FT;${K}Driver Gloves | King Snake@FT;${K}Driver Gloves | Crimson Weave@FT;${K}Moto Gloves | Spearmint@FT;${K}Bloodhound Gloves | Charred@FT;${K}Hydra Gloves | Case Hardened@FT;${K}Specialist Gloves | Crimson Kimono@FT;${K}Sport Gloves | Vice@FT` },
  { slug: "golden-luxury", name: "Золотой люкс", tag: "Дорогой · золото", tagline: "Самый дорогой кейс: ножи, перчатки, M4A4 | Howl и AWP | Dragon Lore.", emblem: "$", c1: "#fde047", c2: "#a16207", cover: K + "Karambit | Lore",
    items: `${K}Butterfly Knife | Safari Mesh@FT;${K}Karambit | Safari Mesh@FT;${K}Talon Knife | Fade@FN;${K}Skeleton Knife | Fade@FN;${K}Karambit | Lore@FT;${K}M9 Bayonet | Fade@FN;${K}Butterfly Knife | Slaughter@FT;${K}Sport Gloves | Vice@FT;${K}Specialist Gloves | Fade@FT;${K}Karambit | Fade@FN;AK-47 | Fire Serpent@FT;AWP | Medusa@FT;M4A4 | Howl@FT@G;AWP | Dragon Lore@FT@G` },
  { slug: "neon-city", name: "Неоновый город", tag: "Авторский", tagline: "Киберпанк: неон, голограммы и яркие скины.", emblem: "N", c1: "#e879f9", c2: "#4338ca", cover: "AK-47 | Neon Revolution",
    items: `Desert Eagle | Mecha Industries@FT;Glock-18 | Vogue@FT;M4A4 | Cyber Security@FT;AK-47 | Neon Rider@FT@ST;AWP | Hyper Beast@FT;M4A4 | Neo-Noir@FT;Glock-18 | Neo-Noir@FT;AWP | Neo-Noir@FT;M4A1-S | Player Two@FT;USP-S | Neo-Noir@FT;MAC-10 | Neon Rider@FT;AK-47 | Neon Revolution@FT;M4A1-S | Mecha Industries@FT;Five-SeveN | Hyper Beast@FT;${K}Hand Wraps | Overprint@FT` },
  { slug: "fire-and-ice", name: "Огонь и лёд", tag: "Авторский", tagline: "Пламя против холода: огненные и ледяные скины.", emblem: "F&I", c1: "#fb7185", c2: "#0e7490", cover: "AWP | Wildfire",
    items: `AK-47 | Ice Coaled@FT;AK-47 | Blue Laminate@FT;Sawed-Off | Wasteland Princess@FT;Glock-18 | Water Elemental@FT;AWP | Wildfire@FT;Desert Eagle | Cobalt Disruption@MW;P2000 | Fire Elemental@FT;M4A1-S | Chantico's Fire@FT;Galil AR | Chatterbox@WW;M4A4 | Hellfire@FT;SSG 08 | Dragonfire@FT;Desert Eagle | Blaze@FN;AK-47 | Fire Serpent@FT;${K}Flip Knife | Blue Steel@FT` },
  { slug: "bestiary", name: "Бестиарий", tag: "Авторский", tagline: "Звери и чудовища: тигры, змеи, медуза и грозный медведь.", emblem: "B", c1: "#a3e635", c2: "#3f6212", cover: "AWP | Medusa",
    items: `M4A4 | Griffin@FT;AUG | Bengal Tiger@FT;AWP | Pit Viper@FT;AWP | Atheris@FT;Five-SeveN | Monkey Business@FT;AK-47 | Aquamarine Revenge@FT;Dual Berettas | Cobra Strike@FT;P90 | Death by Kitty@FT;AWP | Man-o'-war@FT;SSG 08 | Blood in the Water@FT;AK-47 | Panthera onca@FT;AWP | Medusa@FT;${K}Ursus Knife | Slaughter@FT` },
  { slug: "night-patrol", name: "Ночной патруль", tag: "Авторский", tagline: "Тёмные расцветки: чёрный ламинат, ночные полосы и полуночный шторм.", emblem: "☾", c1: "#818cf8", c2: "#1e1b4b", cover: "AK-47 | Black Laminate",
    items: `Dual Berettas | Black Limba@FT;M4A1-S | Black Lotus@FT;M4A4 | Evil Daimyo@FT;AK-47 | Rat Rod@FT;Desert Eagle | Midnight Storm@FT;AK-47 | Black Laminate@FT;AK-47 | Inheritance@FT;AK-47 | Nightwish@FT;USP-S | Kill Confirmed@FT;P90 | Cold Blooded@MW;${K}Survival Knife | Night Stripe@FT;${K}Paracord Knife | Night Stripe@FT;${K}Skeleton Knife | Night Stripe@FT;${K}Talon Knife | Night Stripe@FT` },
];

const slugify = (s) => s.toLowerCase().replace(/★/g, "star").replace(/™/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const items = new Map(); // key -> item
const warnings = [];
function resolveItem(spec) {
  const [skinName, wearCode, ...flags] = spec.split("@");
  const st = flags.includes("ST");
  const gold = flags.includes("G");
  const key = slugify(`${skinName}-${wearCode}${st ? "-st" : ""}`);
  if (items.has(key)) return items.get(key);
  const s = byName.get(skinName);
  if (!s) { warnings.push("НЕТ СКИНА: " + skinName); return null; }
  const [wearEn, wearRu] = WEAR[wearCode];
  const hash = `${skinName.startsWith("★") ? "★ " : ""}${st ? "StatTrak™ " : ""}${skinName.replace(/^★ /, "")} (${wearEn})`;
  const list = priceBy[hash];
  if (!list) { warnings.push("НЕТ ЦЕНЫ: " + hash); return null; }
  if (list.length > 1) { warnings.push("НЕОДНОЗНАЧНАЯ ЦЕНА (фазы): " + hash); return null; }
  const p = list[0];
  const live = p.quantity > 0 && p.min_price;
  const eur = live ? p.min_price : p.suggested_price;
  if (!eur) { warnings.push("ПУСТАЯ ЦЕНА: " + hash); return null; }
  const rar = RARITY[s.rarity.name];
  const type = typeOf(s);
  const isGold = gold || type === "knife" || type === "gloves";
  const it = {
    key,
    weapon: s.weapon.name,
    skin: s.pattern.name,
    fullName: skinName.replace(/^★ /, "★ ") + "",
    hashName: hash,
    wear: wearRu,
    wearEn,
    statTrak: st,
    type,
    rarity: rar[0],
    rarityName: rar[1],
    color: isGold ? "#ffd700" : rar[2],
    gold: isGold,
    image: `/img/skins/${slugify(skinName)}.png`,
    imageSrc: s.image,
    priceEur: eur,
    priceRub: Math.max(1, Math.round(eur * EUR_RUB)),
    priceKind: live ? "market" : "estimate",
    priceQty: p.quantity,
    marketUrl: p.item_page,
  };
  items.set(key, it);
  return it;
}

// ---------- Вероятности и цены кейсов ----------
const K_EXP = 1.0; // вес предмета ∝ 1 / цена^K_EXP (одинаковый вклад каждого предмета в среднюю стоимость)
const TARGET_RTP = 0.93;
function niceCeil(v) {
  const step = v < 100 ? 5 : v < 1000 ? 10 : v < 10000 ? 50 : v < 100000 ? 100 : 500;
  return Math.ceil(v / step) * step;
}
function bpsFromWeights(w) {
  const total = w.reduce((a, b) => a + b, 0);
  const raw = w.map((x) => (x / total) * 10000);
  const out = raw.map((x) => Math.max(1, Math.floor(x)));
  let diff = 10000 - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  let i = 0;
  while (diff !== 0) {
    const idx = order[i % order.length];
    if (diff > 0) { out[idx]++; diff--; } else if (out[idx] > 1) { out[idx]--; diff++; }
    i++;
  }
  return out;
}

const outCases = [];
for (const c of CASES) {
  const list = c.items.split(";").map(resolveItem).filter(Boolean);
  const weights = list.map((it) => 1 / Math.pow(it.priceRub, K_EXP));
  const bps = bpsFromWeights(weights);
  const ev = list.reduce((a, it, i) => a + (it.priceRub * bps[i]) / 10000, 0);
  const price = Math.max(30, niceCeil(ev / TARGET_RTP));
  const coverItem = [...items.values()].find((it) => it.fullName === c.cover);
  const sorted = list.map((it, i) => ({ key: it.key, bps: bps[i], price: it.priceRub })).sort((a, b) => a.price - b.price);
  outCases.push({
    slug: c.slug, name: c.name, tag: c.tag, tagline: c.tagline, emblem: c.emblem, c1: c.c1, c2: c.c2,
    cover: coverItem ? coverItem.key : sorted[sorted.length - 1].key,
    price, rtp: Math.round((ev / price) * 10000) / 100,
    items: sorted.map(({ key, bps }) => ({ key, bps })),
  });
  if (!coverItem) warnings.push("НЕТ ОБЛОЖКИ: " + c.cover);
}

// ---------- Изображения ----------
const imgDir = path.join(ROOT, "public/img/skins");
fs.mkdirSync(imgDir, { recursive: true });
const need = [...items.values()];
const uniq = new Map();
for (const it of need) uniq.set(it.image, it.imageSrc);
let done = 0, failed = [];
const queue = [...uniq.entries()];
async function worker() {
  while (queue.length) {
    const [rel, url] = queue.shift();
    const file = path.join(ROOT, "public", rel);
    if (fs.existsSync(file) && fs.statSync(file).size > 2000) { done++; continue; }
    let ok = false;
    for (let a = 0; a < 3 && !ok; a++) {
      try {
        const r = await fetch(url);
        const buf = Buffer.from(await r.arrayBuffer());
        if (r.ok && /image/.test(r.headers.get("content-type") || "") && buf.length > 2000) { fs.writeFileSync(file, buf); ok = true; }
      } catch {}
    }
    ok ? done++ : failed.push(rel);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
for (const it of need) delete it.imageSrc;

const meta = {
  generatedAt: new Date().toISOString(),
  pricesSource: "Skinport public API /v1/items (min_price при quantity>0, иначе suggested_price — оценка)",
  eurRub: Math.round(EUR_RUB * 10000) / 10000,
  rateSource: "Банк России (cbr-xml-daily.ru)",
  rateDate: RATE_DATE,
  targetRtp: TARGET_RTP,
  weightRule: "вес предмета ∝ 1 / цена",
};
fs.mkdirSync(path.join(ROOT, "src/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/data/catalog.json"), JSON.stringify({ meta, items: [...items.values()], cases: outCases }, null, 1));

console.log("предметов:", items.size, "изображений:", uniq.size, "скачано/есть:", done, "ошибки:", failed);
console.log("курс EUR/RUB", EUR_RUB, RATE_DATE);
for (const c of outCases) console.log(c.slug.padEnd(16), String(c.price).padStart(7), "₽  RTP", c.rtp, " предметов:", c.items.length, " сумма bps:", c.items.reduce((a, b) => a + b.bps, 0));
console.log("WARNINGS:\n" + warnings.join("\n"));
