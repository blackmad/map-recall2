// Archetype and room theme for a shop interior (lane shop-interiors-20261211), ported verbatim from the Shopfronts
// gallery (public/canal-drive/shopfronts.html), which now calls these through the buildings bundle.
import { brandRoom } from './brandRooms.js';

/** Gold-tile pier recipe (Simon Meijssen). */
export type TiledPiers = { glaze: string; relief: string; inset: string };
/** A room's atmosphere: wall/wainscot/floor colours, light, frame, awning stripes and blade sign. */
export type RoomTheme = {
  wall: number;
  wainscot: number;
  floor: number;
  floorStyle: string;
  light: number;
  intensity: number;
  frame: number;
  awning?: readonly string[];
  awningSolid?: boolean;
  valanceInk?: string;
  valanceTag?: string;
  tiledPiers?: TiledPiers;
  blade?: { hex: number; glyph: string };
};

/** Resolve the exact 3D interior archetype from chain id first, then template — zero mismatched or cloned interiors! */
export function archetypeFor(tpl: string, id = ''): string {
  const k = String(id || '').toLowerCase();
  // Lane shop-interiors-20261211 (ride notes 8318be3f, 34fc9d56, ee4d4a77, 2011111c): appliance and lamp shops, offices
  // (an estate agent is not a pharmacy), and an explicit queer bar draws a bright modern bar room.
  if (/^(coolblue|mediamarkt|media-markt)$/.test(k) || tpl === 'appliance') return 'appliance';
  if (tpl === 'lighting') return 'lighting';
  // Pass 3 Lane K: daycare / kinderopvang chains (49443449), art cafes (c264913e), piano stores (d3235533), Japanese restaurants (992744af)
  if (tpl === 'daycare' || /^(partou|compananny|kindergarden|smallsteps|korein|woest-zuid|blos-kinderopvang|hero-kindercentra|hestia-kinderopvang|impuls-kinderopvang|kinderopvang|kinderdagverblijf)\b/.test(k)) return 'daycare';
  if (/\b(artsy-avenue|art-?cafe|atelier-?cafe|kunst-?cafe)\b/.test(k)) return 'coffeeBar';
  if (['famServices', 'estateAgent', 'office', 'travelAgency', 'copyShop'].includes(tpl)) return 'office';
  if (tpl === 'queerBar') return 'queerBar';
  if (tpl === 'locksmith') return 'locksmith';
  if (tpl === 'vape') return 'vape';
  if (tpl === 'casino') return 'casino';
  // Lane shopdata-20261217: bag shops take the luggage room (Freitag, Nortvi); yoga, carpet and kids' clothing their own.
  if (tpl === 'bags') return 'luggage';
  if (tpl === 'shoeShop') return 'shoes';
  if (tpl === 'yoga' || tpl === 'carpet' || tpl === 'kidsClothes') return tpl;
  if (tpl === 'musicStore' || /\b(piano|vleugel|clavis|cristofori|keymusic)\b/.test(k)) return 'musicStore';
  if (tpl === 'coffeeBar') return 'coffeeBar';
  if (['eatery', 'restaurant', 'takeaway', 'famHoreca'].includes(tpl) && /\b(sushi|ramen|izakaya|yakitori|matcha|manoto|akitsu|tokyo|kyoto|osaka|udon|soba|bento)\b/.test(k)) return 'japanese';
  if (/^(bagels-and-beans)/.test(k)) return 'bagels';
  if (/^(wakuli)/.test(k)) return 'wakuli';
  if (/^(sla)$/.test(k) || tpl === 'sla') return 'saladBar';
  if (/^(ekoplaza|odin)/.test(k)) return 'organic';
  if (/^(jamin)/.test(k)) return 'candy';
  if (/^(rataplan|used-products)/.test(k) || tpl === 'secondHand') return 'thrift';
  if (/^(praxis|gamma|karwei|toolstation|bouwmaat|pontmeyer|technische-unie)/.test(k)) return 'hardware';
  if (/^(intertoys|pipoos)/.test(k)) return 'toys';
  if (/^(pets-place|maxi-zoo)/.test(k)) return 'petshop';
  if (/^(beter-bed|keuken|kvik|sanistunter)/.test(k)) return 'bedroom';
  if (/^(zeeman)$/.test(k)) return 'zeeman';
  if (/^(vomar)$/.test(k)) return 'vomar';
  if (/^(lidl)$/.test(k)) return 'lidl';
  if (/^(action)$/.test(k) || tpl === 'action') return 'action';
  if (/^(primera)$/.test(k)) return 'primera';
  if (/^(cigo)$/.test(k)) return 'cigo';
  if (/^(bruna)$/.test(k) || tpl === 'bruna') return 'bruna';
  if (/^(ijscuypje)$/.test(k)) return 'ijscuypje';
  if (/^(benu)$/.test(k)) return 'benu';
  if (/^(new-york-pizza)$/.test(k)) return 'nyp';
  if (/^(domino-s)$/.test(k)) return 'dominos';
  if (/^(de-pizzabakkers)$/.test(k)) return 'pizzabakkers';
  if (/^(papa-john-s|pizza-beppe)/.test(k)) return 'pizzeria';
  if (/^(dunkin)/.test(k)) return 'donuts';
  if (/^(hunkem|victoria-s-secret|livera|marlies-dekkers|intimissimi|sapph|superbra|lingerie|corset)/.test(k) || tpl === 'lingerie') return 'lingerie';
  // Owner 2026-12-18: Mister B and ROB are leather and fetish-gear outfitters (recipes-leather.ts), not the erotic room.
  // David 2026-12-19: Gays & Gadgets and Underground Fetish (Spuistraat 44) take the same friendly leather room.
  if (/^(mister-b|rob)(-amsterdam)?$|^(gays-(and-)?gadgets|underground-fetish)$/.test(k)) return 'leather';
  if (/^(condomerie|christine-le-duc|beate-uhse|erotic|sexshop|sex-shop)/.test(k) || tpl === 'erotic') return 'erotic';
  if (/^(lucardi|pandora|siebel|swarovski)/.test(k)) return 'jeweller';
  if (/^(decathlon|jd-sports|bever)/.test(k)) return 'sports';
  if (/^(samsonite)/.test(k)) return 'luggage';
  if (/^(kruidvat)$/.test(k) || tpl === 'kruidvat') return 'kruidvat';
  if (/^(etos)$/.test(k) || tpl === 'etos') return 'etos';
  if (/^(stach)$/.test(k) || tpl === 'stach') return 'stach';
  if (/^(hema)$/.test(k) || tpl === 'hema') return 'hema';
  if (/^(mcdonalds)$/.test(k) || tpl === 'mcdonalds') return 'mcdonalds';
  if (/^(cafecito)$/.test(k)) return 'cafecito';
  if (/^(holland-and-barrett)$/.test(k)) return 'hb';
  if (/^(subway)$/.test(k)) return 'subway';
  if (/^(service-apotheek)$/.test(k)) return 'serviceApotheek';
  if (/^(bbrood)$/.test(k)) return 'bbrood';
  if (/^(spar-city)$/.test(k)) return 'spar';
  if (/^(blokker)$/.test(k)) return 'blokker';
  if (/^(aldi)$/.test(k)) return 'aldi';
  if (/^(starbucks)$/.test(k)) return 'starbucks';
  if (/^(joe-and-the-juice)$/.test(k)) return 'joeJuice';
  if (/^(the-breakfast-club)$/.test(k)) return 'breakfastClub';
  if (/^(loetje)$/.test(k)) return 'loetje';
  if (/^(salsa-shop)$/.test(k)) return 'salsaShop';
  if (/^(simon-meijssen)$/.test(k)) return 'simonMeijssen';
  if (/^(grapedistrict)$/.test(k)) return 'grapedistrict';
  if (/^(vanharen)$/.test(k)) return 'vanharen';
  if (/^(leen-bakker)$/.test(k)) return 'leenBakker';
  if (/^(jysk)$/.test(k)) return 'jysk';
  if (/^(kpn)$/.test(k)) return 'kpn';
  if (/^(odido)$/.test(k)) return 'odido';
  if (/^(rituals)$/.test(k)) return 'rituals';
  if (/^(episode)$/.test(k)) return 'episode';
  if (/^(anne-and-max)$/.test(k)) return 'anneMax';
  if (/^(burger-king)$/.test(k)) return 'burgerKing';
  if (/^kinki(-kappers)?$/.test(k)) return 'kinki';
  if (/^(kwantum)$/.test(k)) return 'kwantum';
  if (/^(zuivelhoeve)$/.test(k)) return 'zuivelhoeve';
  if (/^(henri-willig)$/.test(k)) return 'henriWillig';
  if (/^(wok-to-walk)$/.test(k)) return 'wokToWalk';
  if (/^(simon-levelt)$/.test(k)) return 'simonLevelt';
  if (/^vlaamsch-broodhu[iy]s$/.test(k)) return 'vlaamschBrood';
  if (/^(amsterdam-cheese-company)$/.test(k)) return 'amsterdamCheese';
  if (/^(kfc|taco-mundo|halal-fried|johnny-s-burger|kwalitaria|smullers|eazie|julia-s)/.test(k)) return 'fastCasual';
  if (/^(vitaminstore|normal|trekpleister|da)$/.test(k)) return 'drugstore';
  if (/^(spar-express|shell-select|cafe-bonjour)/.test(k)) return 'minimarket';
  // Known brands sell what their kind says, not what their template's family draws (brandRooms.ts, `?brandRooms=0`).
  const brand = brandRoom(k); if (brand) return brand;
  if (['pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican'].includes(tpl)) return tpl;
  if (['pizza'].includes(tpl)) return 'pizzeria';
  if (tpl === 'toko') return 'toko';
  if (['eatery', 'restaurant', 'famHoreca'].includes(tpl)) return 'bistro';
  // Asian supermarkets by name (note 171d2e91, Hong Kong, Kinkerstraat; Amsterdam's others): the toko room
  // (only grocery/market rows, never sit-down restaurants like New King or Oriental City).
  if (['supermarket', 'minimarket', 'famFood', 'deli', 'organic', 'variety', 'famGoods', ''].includes(tpl)
    && /^(amazing-oriental|hong-kong|oriental|asia|asian|toko|wah-nam-hong|dun-yong|tjin|kam-yin|sun-ming|lucky-mart|eko-asia|asian-food)/.test(k)) return 'toko';
  if (tpl === 'minimarket') return 'minimarket';
  if (['famFood'].includes(tpl)) return 'deli';
  if (tpl === 'snackbar') return 'snackbar';
  if (['chemist', 'drugstore', 'etos', 'kruidvat'].includes(tpl)) return 'drugstore';
  if (['fastFood', 'takeaway', 'mcdonalds'].includes(tpl)) return 'fastCasual';
  if (['sportsShop'].includes(tpl)) return 'sports';
  return tpl;
}

/** Per-archetype room atmosphere with generative seeded variations (variant 0..3) so generic city stores never look identical! */
export function roomThemeFor(arch: string, v = 0): RoomTheme {
  const vi = ((v | 0) % 4 + 4) % 4;
  if (arch === 'office') {
    const ofs = [
      { wall: 0xeeeeea, wainscot: 0xd8d8d2, floor: 0x8c8478, floorStyle: 'wood', light: 0xf8faff, intensity: 2.9, frame: 0x2c3a4e },
      { wall: 0xf2ede4, wainscot: 0x2c3a4e, floor: 0x8a6c4e, floorStyle: 'herringbone', light: 0xf6f9ff, intensity: 2.9, frame: 0x243042 },
      { wall: 0xe8ece8, wainscot: 0x4e5c56, floor: 0x7c7870, floorStyle: 'wood', light: 0xf4faf8, intensity: 2.9, frame: 0x2a3632 },
      { wall: 0xeae8e4, wainscot: 0x424448, floor: 0x9c8264, floorStyle: 'wood', light: 0xf8faff, intensity: 2.9, frame: 0x222428 },
    ];
    return ofs[vi];
  }
  if (arch === 'daycare') return { wall: 0xfaf5ea, wainscot: 0xdce8dc, floor: 0xc8a878, floorStyle: 'wood', light: 0xfff6e0, intensity: 3.2, frame: 0xe8e4da };
  if (arch === 'garage') {
    const gs = [
      { wall: 0xdce0e4, wainscot: 0x2c3036, floor: 0x62666c, floorStyle: 'tile', light: 0xf0f6ff, intensity: 2.9, frame: 0x282c32 },
      { wall: 0xe6e4de, wainscot: 0x1e4c8a, floor: 0x6c7074, floorStyle: 'tile', light: 0xf4f8ff, intensity: 2.9, frame: 0x1e4c8a },
      { wall: 0xe6e8ea, wainscot: 0xb82424, floor: 0x5a5e64, floorStyle: 'tile', light: 0xf2f6fc, intensity: 2.9, frame: 0x22262c },
      { wall: 0xe4dfd4, wainscot: 0x344a3c, floor: 0x6a6c68, floorStyle: 'tile', light: 0xf6f6ec, intensity: 2.8, frame: 0x2a302c },
    ];
    return gs[vi];
  }
  if (arch === 'practice') {
    const ps = [
      { wall: 0xedf4f2, wainscot: 0x1f6e6a, floor: 0xa88c68, floorStyle: 'wood', light: 0xf4fcfa, intensity: 2.8, frame: 0x1f6e6a, blade: { hex: 0x1f6e6a, glyph: 'cross' } },
      { wall: 0xf4f2ec, wainscot: 0x4a6c82, floor: 0xb49670, floorStyle: 'wood', light: 0xf8faf6, intensity: 2.8, frame: 0x365264, blade: { hex: 0x365264, glyph: 'cross' } },
      { wall: 0xe8efe8, wainscot: 0x5c7a64, floor: 0xc2a882, floorStyle: 'wood', light: 0xf4fff6, intensity: 2.8, frame: 0x3a5442, blade: { hex: 0x3a5442, glyph: 'cross' } },
      { wall: 0xf2ece2, wainscot: 0x8c705c, floor: 0x9e805e, floorStyle: 'wood', light: 0xfff8ec, intensity: 2.8, frame: 0x4e4238, blade: { hex: 0x4e4238, glyph: 'cross' } },
    ];
    return ps[vi];
  }
  if (arch === 'estateAgent') return { wall: 0xf4f3ef, wainscot: 0x1f2f52, floor: 0x9c805e, floorStyle: 'herringbone', light: 0xf8faff, intensity: 3.0, frame: 0x1f2f52 };
  if (arch === 'travelAgency') return { wall: 0xf0f4f8, wainscot: 0x1f5fa8, floor: 0xb69c78, floorStyle: 'wood', light: 0xfff8ec, intensity: 3.0, frame: 0x1f5fa8, awning: ['#1f5fa8', '#f6f4ee'] };
  if (arch === 'copyShop') return { wall: 0xf4f4f2, wainscot: 0xc8202a, floor: 0xb8bcc0, floorStyle: 'tile', light: 0xf8fcff, intensity: 3.0, frame: 0x24262a };
  if (arch === 'coffeeBar') return { wall: 0xf4efe6, wainscot: 0xdccbb2, floor: 0xba9c78, floorStyle: 'wood', light: 0xfff4dc, intensity: 3.1, frame: 0x2c2824, awning: ['#d8cbb8', '#f6f2ea'], blade: { hex: 0x2c2824, glyph: 'coffee' } };
  if (arch === 'locksmith') return { wall: 0xeae6dc, wainscot: 0x26282c, floor: 0x74767a, floorStyle: 'tile', light: 0xfff4d4, intensity: 2.9, frame: 0xf2c419, blade: { hex: 0xf2c419, glyph: 'key' } };
  if (arch === 'snackbar') return { wall: 0xf4efe4, wainscot: 0x1e2024, floor: 0x6c6862, floorStyle: 'checker', light: 0xffe8b0, intensity: 3.0, frame: 0x1e2024, awning: ['#1e2024', '#f2d16b'], blade: { hex: 0x1e2024, glyph: 'patat' } };
  if (arch === 'lighting') return { wall: 0x4a4540, wainscot: 0x2c2926, floor: 0x6a5a48, floorStyle: 'wood', light: 0xffe0a8, intensity: 3.2, frame: 0x26231f };
  if (arch === 'appliance') return { wall: 0xf0f2f4, wainscot: 0xd8dcdf, floor: 0xb4b8bc, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x1d5fb4 };
  if (arch === 'yoga') return { wall: 0xf4efe6, wainscot: 0, floor: 0xc8a47a, floorStyle: 'wood', light: 0xfff1d8, intensity: 2.7, frame: 0xd8cfc0 };
  if (arch === 'carpet') return { wall: 0xe8dccb, wainscot: 0x5a2a22, floor: 0x7a5a40, floorStyle: 'wood', light: 0xfff0d0, intensity: 2.8, frame: 0x2a1e1a };
  if (arch === 'kidsClothes') return { wall: 0xfaf4ea, wainscot: 0xf0b8a8, floor: 0xd8c4a4, floorStyle: 'wood', light: 0xfff6e4, intensity: 3.0, frame: 0xe6dccb };
  if (arch === 'casino') return { wall: 0x3a1c22, wainscot: 0x1c1012, floor: 0x6a1e24, floorStyle: 'tile', light: 0xffd68a, intensity: 3.2, frame: 0x121014 };
  if (arch === 'vape') return { wall: 0x2c3240, wainscot: 0x1a1e28, floor: 0x3a404c, floorStyle: 'tile', light: 0x80e8ff, intensity: 3.1, frame: 0x181c24 };
  if (arch === 'musicStore') return { wall: 0xf2eadc, wainscot: 0x5c3c24, floor: 0x7c5838, floorStyle: 'wood', light: 0xffe8b4, intensity: 3.0, frame: 0x241c16, blade: { hex: 0x241c16, glyph: 'music' } };
  if (arch === 'queerBar') return { wall: 0xecdcd4, wainscot: 0x8c3c58, floor: 0x7c5c44, floorStyle: 'wood', light: 0xffd898, intensity: 3.2, frame: 0x2c2034, blade: { hex: 0xc83878, glyph: 'bar' } };
  if (arch === 'bistro') {
    const bs = [
      { wall: 0xebd9c4, wainscot: 0x425c4c, floor: 0x7c5a3e, floorStyle: 'wood', light: 0xffd288, intensity: 2.9, frame: 0x24343c, awning: ['#2c4252', '#f4ece0'], blade: { hex: 0x24343c, glyph: 'bistro' } },
      { wall: 0xf2e6d4, wainscot: 0x7c3828, floor: 0x6e4e34, floorStyle: 'wood', light: 0xffce80, intensity: 2.9, frame: 0x2a2420, awning: ['#8c3224', '#f6eee2'], blade: { hex: 0x7c3828, glyph: 'bistro' } },
      { wall: 0xe6e0cc, wainscot: 0x2c4838, floor: 0x8a6a4c, floorStyle: 'wood', light: 0xffd890, intensity: 2.9, frame: 0x1e3628, awning: ['#245238', '#f4ecd8'], blade: { hex: 0x1e3628, glyph: 'bistro' } },
      { wall: 0xe8d8c8, wainscot: 0x363e52, floor: 0x644a34, floorStyle: 'wood', light: 0xffd088, intensity: 2.9, frame: 0x202634, awning: ['#c88824', '#f6efe4'], blade: { hex: 0x202634, glyph: 'bistro' } },
    ];
    return bs[vi];
  }
  if (arch === 'japanese') {
    const js = [
      { wall: 0xefe6d6, wainscot: 0xb8946c, floor: 0x8a6e50, floorStyle: 'wood', light: 0xffe8c0, intensity: 2.9, frame: 0x262422 },
      { wall: 0xe8e0d0, wainscot: 0x3a322a, floor: 0x765c44, floorStyle: 'wood', light: 0xffe4b4, intensity: 2.8, frame: 0x22201e },
      { wall: 0xf2ece0, wainscot: 0xc8a87e, floor: 0x9c8060, floorStyle: 'wood', light: 0xffecd0, intensity: 2.9, frame: 0x2e2a26 },
      { wall: 0xe4dfd4, wainscot: 0x2a3444, floor: 0x6e5a46, floorStyle: 'wood', light: 0xffe2b0, intensity: 2.8, frame: 0x1f242c },
    ];
    return js[vi];
  }
  if (arch === 'asian') {
    const as = [
      { wall: 0xe8d2bc, wainscot: 0x5c221c, floor: 0x6c4c34, floorStyle: 'wood', light: 0xffca78, intensity: 2.9, frame: 0x2a1c1a, awning: ['#8c241e', '#f4e6cc'] },
      { wall: 0xecdac6, wainscot: 0x382820, floor: 0x74563c, floorStyle: 'wood', light: 0xffd284, intensity: 2.9, frame: 0x26201c, awning: ['#5c1e1a', '#f2e4cc'] },
      { wall: 0xe6d4be, wainscot: 0x6e2820, floor: 0x624632, floorStyle: 'tile', light: 0xffcc7c, intensity: 2.9, frame: 0x2c1e1c, awning: ['#7c201c', '#f4d88c'] },
      { wall: 0xeae0ce, wainscot: 0x2c3c34, floor: 0x7a5c40, floorStyle: 'wood', light: 0xffd68c, intensity: 2.9, frame: 0x242824, awning: ['#344a3c', '#f4ece0'] },
    ];
    return as[vi];
  }
  if (arch === 'indian') {
    const ins = [
      { wall: 0xe8caa2, wainscot: 0x5e1e26, floor: 0x6a4830, floorStyle: 'wood', light: 0xffc66e, intensity: 2.9, frame: 0x341c20, awning: ['#6e2028', '#f2dfb8'] },
      { wall: 0xeed4ac, wainscot: 0x7c3620, floor: 0x725036, floorStyle: 'wood', light: 0xffcc78, intensity: 2.9, frame: 0x38201c, awning: ['#8c3c22', '#f6e8cc'] },
      { wall: 0xe2c8a8, wainscot: 0x284640, floor: 0x644a36, floorStyle: 'wood', light: 0xffce80, intensity: 2.9, frame: 0x1f3430, awning: ['#2a4c44', '#f4e6cc'] },
      { wall: 0xebd0aa, wainscot: 0x4c1e34, floor: 0x6c4c34, floorStyle: 'wood', light: 0xffc872, intensity: 2.9, frame: 0x2e1824, awning: ['#5c203a', '#f2e2c4'] },
    ];
    return ins[vi];
  }
  if (arch === 'steakhouse') {
    const sts = [
      { wall: 0x583c2c, wainscot: 0x281c16, floor: 0x483224, floorStyle: 'wood', light: 0xffbc64, intensity: 2.8, frame: 0x1c1a18, awning: ['#24201e', '#d8b074'] },
      { wall: 0x4e322a, wainscot: 0x241816, floor: 0x422c20, floorStyle: 'wood', light: 0xffc06c, intensity: 2.8, frame: 0x1e1a18, awning: ['#541e1c', '#f0e2c8'] },
      { wall: 0x544438, wainscot: 0x2a2420, floor: 0x4c3a2c, floorStyle: 'wood', light: 0xffc472, intensity: 2.8, frame: 0x201e1c, awning: ['#2c2824', '#e8d8be'] },
      { wall: 0x4a382e, wainscot: 0x221a16, floor: 0x3e2c22, floorStyle: 'wood', light: 0xffbe68, intensity: 2.8, frame: 0x1a1816, awning: ['#3c241c', '#ecdcc2'] },
    ];
    return sts[vi];
  }
  if (arch === 'mexican') {
    const mxs = [
      { wall: 0xf0d8bc, wainscot: 0xb4482a, floor: 0x8a6446, floorStyle: 'tile', light: 0xffd688, intensity: 3.0, frame: 0x244a50, awning: ['#b84828', '#f6eee0'] },
      { wall: 0xece0cc, wainscot: 0x265c66, floor: 0x826044, floorStyle: 'tile', light: 0xffdc94, intensity: 3.0, frame: 0x204248, awning: ['#265c68', '#f6f0e2'] },
      { wall: 0xf4dec4, wainscot: 0xc46e28, floor: 0x8e6a4a, floorStyle: 'tile', light: 0xffd88c, intensity: 3.0, frame: 0x382820, awning: ['#c86c28', '#f8f0e2'] },
      { wall: 0xeae0d0, wainscot: 0x32644e, floor: 0x7e5e42, floorStyle: 'tile', light: 0xffda90, intensity: 3.0, frame: 0x244436, awning: ['#32684e', '#f4ece0'] },
    ];
    return mxs[vi];
  }
  if (['cafe', 'coffeeBar', 'pancake'].includes(arch)) {
    const cs = [
      { wall: 0x6b4e38, wainscot: 0x3b2618, floor: 0x523926, floorStyle: 'wood', light: 0xffc87a, intensity: 2.9, frame: 0x22201e, awning: ['#243a2e', '#f2e8d4'], blade: { hex: 0x22201e, glyph: 'koffie' } },
      { wall: 0xf0e8dc, wainscot: 0xa68460, floor: 0xb69874, floorStyle: 'wood', light: 0xffecc4, intensity: 2.9, frame: 0x382c24, awning: ['#c86838', '#f6f0e4'], blade: { hex: 0x382c24, glyph: 'koffie' } },
      { wall: 0xdcccb8, wainscot: 0x425848, floor: 0x785c42, floorStyle: 'wood', light: 0xffd894, intensity: 2.9, frame: 0x1f3628, awning: ['#2c5840', '#f4ece0'], blade: { hex: 0x1f3628, glyph: 'koffie' } },
      { wall: 0x4a4e58, wainscot: 0x262a34, floor: 0x5c4430, floorStyle: 'wood', light: 0xffce84, intensity: 2.9, frame: 0x1e222c, awning: ['#283a54', '#f2eadc'], blade: { hex: 0x1e222c, glyph: 'koffie' } },
    ];
    return cs[vi];
  }
  if (arch === 'lingerie') {
    const ls = [
      { wall: 0xebd8d8, wainscot: 0x2c1c26, floor: 0x6c4c3c, floorStyle: 'wood', light: 0xffe2d6, intensity: 2.9, frame: 0x1c181a, blade: { hex: 0x2c1c26, glyph: 'mode' } },
      { wall: 0x38242e, wainscot: 0x1e141a, floor: 0x4e362c, floorStyle: 'wood', light: 0xffd4c4, intensity: 2.9, frame: 0x181416, blade: { hex: 0x1e141a, glyph: 'mode' } },
      { wall: 0xf0e4dc, wainscot: 0x8e5c6c, floor: 0x826248, floorStyle: 'wood', light: 0xffe8d0, intensity: 2.9, frame: 0x281e22, awning: ['#8e5c6c', '#f6eee8'], blade: { hex: 0x8e5c6c, glyph: 'mode' } },
      { wall: 0x4a202c, wainscot: 0x241218, floor: 0x5c4034, floorStyle: 'wood', light: 0xffdcb8, intensity: 2.9, frame: 0x1a1416, blade: { hex: 0x4a202c, glyph: 'mode' } },
    ];
    return ls[vi];
  }
  if (arch === 'leather') {
    // Bright white tile and light (owner 2026-12-18: "they should be friendlier").
    const ls = [
      { wall: 0xf0f0ec, wainscot: 0x1a1a1c, floor: 0x3a3a3c, floorStyle: 'tile', light: 0xfff4e4, intensity: 3.0, frame: 0x101012, blade: { hex: 0x101012, glyph: 'mode' } },
      { wall: 0xeeeeea, wainscot: 0x1f3fa8, floor: 0x343436, floorStyle: 'tile', light: 0xfff0dc, intensity: 3.0, frame: 0x101012, blade: { hex: 0x101012, glyph: 'mode' } },
      { wall: 0xf2f2f0, wainscot: 0x141414, floor: 0x2c2c2e, floorStyle: 'tile', light: 0xfff6ea, intensity: 3.0, frame: 0x101012, blade: { hex: 0x101012, glyph: 'mode' } },
      { wall: 0xecece8, wainscot: 0x8c1418, floor: 0x403c3a, floorStyle: 'tile', light: 0xfff0e0, intensity: 3.0, frame: 0x101012, blade: { hex: 0x101012, glyph: 'mode' } },
    ];
    return ls[vi];
  }
  if (arch === 'erotic') {
    const es = [
      { wall: 0x261420, wainscot: 0x140c12, floor: 0x2a2428, floorStyle: 'tile', light: 0xff78b8, intensity: 2.8, frame: 0x141214 },
      { wall: 0x32121a, wainscot: 0x160a0e, floor: 0x382224, floorStyle: 'wood', light: 0xff6898, intensity: 2.8, frame: 0x141214 },
      { wall: 0x201630, wainscot: 0x120c1c, floor: 0x26222c, floorStyle: 'tile', light: 0xe878ff, intensity: 2.8, frame: 0x141214 },
      { wall: 0x221c1e, wainscot: 0x141012, floor: 0x342826, floorStyle: 'wood', light: 0xffa8b8, intensity: 2.8, frame: 0x141214 },
    ];
    return es[vi];
  }
  if (['clothes', 'boutique', 'shoes'].includes(arch)) {
    const bs = [
      { wall: 0xeae2d6, wainscot: 0xd0c4b2, floor: 0x9c8264, floorStyle: 'wood', light: 0xffe8c4, intensity: 2.8, frame: 0x242426, blade: { hex: 0x242426, glyph: 'mode' } },
      { wall: 0xf2f0ec, wainscot: 0xd8d6d0, floor: 0x6c6862, floorStyle: 'tile', light: 0xf6f8fc, intensity: 2.8, frame: 0x1c1c1e, blade: { hex: 0x1c1c1e, glyph: 'mode' } },
      { wall: 0xeadcd4, wainscot: 0xc8a498, floor: 0x8e7258, floorStyle: 'wood', light: 0xffe4cc, intensity: 2.8, frame: 0x262e3c, awning: ['#28364a', '#f4efe6'], blade: { hex: 0x262e3c, glyph: 'mode' } },
      { wall: 0xdfe6dc, wainscot: 0x9cb098, floor: 0x9a7e5c, floorStyle: 'wood', light: 0xfff0d4, intensity: 2.8, frame: 0x22362a, awning: ['#2e4e3c', '#f4f0e4'], blade: { hex: 0x22362a, glyph: 'mode' } },
    ];
    return bs[vi];
  }
  // Lane generic-refine-20261218: the trade-less goods front is no furniture shop (no WONEN blade, no showroom tones).
  if (arch === 'famGoods') {
    const gs = [
      { wall: 0xf2efe8, wainscot: 0xd8d2c6, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff0d4, intensity: 2.9, frame: 0x2a2826 },
      { wall: 0xeae4d8, wainscot: 0x5e6e64, floor: 0x7c6248, floorStyle: 'wood', light: 0xffe8c4, intensity: 2.9, frame: 0x26302a },
      { wall: 0xf0ece4, wainscot: 0x2e2c2a, floor: 0x8a8278, floorStyle: 'tile', light: 0xf6f6f2, intensity: 2.9, frame: 0x1e1e20 },
      { wall: 0xe8e4dc, wainscot: 0x8a6c58, floor: 0xa08868, floorStyle: 'herringbone', light: 0xffecc8, intensity: 2.9, frame: 0x32261e },
    ];
    return gs[vi];
  }
  if (['furnishing', 'homeShop', 'variety'].includes(arch)) {
    const fs = [
      { wall: 0xeee6da, wainscot: 0xd8ccb8, floor: 0x9c7e5e, floorStyle: 'wood', light: 0xffe4b0, intensity: 2.9, frame: 0x262422, awning: ['#3c4a42', '#f4ede2'], blade: { hex: 0x262422, glyph: 'wonen' } },
      { wall: 0xe6dcd0, wainscot: 0xb88c6c, floor: 0x7c5a3e, floorStyle: 'wood', light: 0xffd898, intensity: 2.9, frame: 0x32261e, awning: ['#9c4a2e', '#f6eee2'], blade: { hex: 0x32261e, glyph: 'wonen' } },
      { wall: 0xe8ecf0, wainscot: 0x8ca0b4, floor: 0xb09878, floorStyle: 'wood', light: 0xf4f8ff, intensity: 2.9, frame: 0x222c38, awning: ['#284868', '#f4f2ec'], blade: { hex: 0x222c38, glyph: 'wonen' } },
      { wall: 0xe8e4dc, wainscot: 0x484644, floor: 0x8a745c, floorStyle: 'wood', light: 0xffe8c0, intensity: 2.9, frame: 0x1e1e20, blade: { hex: 0x1e1e20, glyph: 'wonen' } },
    ];
    return fs[vi];
  }
  if (arch === 'hairdresser') {
    const hs = [
      { wall: 0xe6dfd4, wainscot: 0x6e5c4c, floor: 0x8c7258, floorStyle: 'wood', light: 0xffecc8, intensity: 3.0, frame: 0x222020, blade: { hex: 0xc82428, glyph: 'barber' } },
      { wall: 0xeee6da, wainscot: 0xc4b098, floor: 0x8e7256, floorStyle: 'wood', light: 0xffecc8, intensity: 3.0, frame: 0x362a22, blade: { hex: 0xc82428, glyph: 'barber' } },
      { wall: 0xdce4dc, wainscot: 0x4c6854, floor: 0x6e6458, floorStyle: 'tile', light: 0xf4f8f0, intensity: 3.0, frame: 0x22362a, blade: { hex: 0xc82428, glyph: 'barber' } },
      { wall: 0xdadce0, wainscot: 0x3a3c42, floor: 0x6a6c70, floorStyle: 'tile', light: 0xf0f4fc, intensity: 3.0, frame: 0x1a1c20, blade: { hex: 0xc82428, glyph: 'barber' } },
    ];
    return hs[vi];
  }
  if (arch === 'beautySalon') {
    const bs = [
      { wall: 0xf4e8e4, wainscot: 0xdcbcb4, floor: 0xb69c84, floorStyle: 'wood', light: 0xfff0dc, intensity: 2.9, frame: 0x4c3a36, awning: ['#b87478', '#faf2ee'], blade: { hex: 0x4c3a36, glyph: 'spa' } },
      { wall: 0xe6eee8, wainscot: 0xa4bcac, floor: 0x9a8468, floorStyle: 'wood', light: 0xf8fff6, intensity: 2.9, frame: 0x2c483c, awning: ['#58846c', '#f4f8f2'], blade: { hex: 0x2c483c, glyph: 'spa' } },
      { wall: 0xf4efe6, wainscot: 0xd6c8b4, floor: 0xa68e74, floorStyle: 'wood', light: 0xfff4e0, intensity: 2.9, frame: 0x3a322a, awning: ['#b89854', '#f8f4ec'], blade: { hex: 0x3a322a, glyph: 'spa' } },
      { wall: 0xeee4dc, wainscot: 0xc48e78, floor: 0x8a6c54, floorStyle: 'wood', light: 0xffe8cc, intensity: 2.9, frame: 0x422c24, awning: ['#a85844', '#f6eee6'], blade: { hex: 0x422c24, glyph: 'spa' } },
    ];
    return bs[vi];
  }
  if (arch === 'tattoo') {
    return { wall: 0x2c2428, wainscot: 0x181416, floor: 0x363234, floorStyle: 'wood', light: 0xffb4a8, intensity: 2.9, frame: 0x181618, blade: { hex: 0x181618, glyph: 'tattoo' } };
  }
  if (arch === 'greengrocer') {
    const gs = [
      { wall: 0xe8e2ce, wainscot: 0x6e5438, floor: 0x7c7468, floorStyle: 'tile', light: 0xfff4dc, intensity: 2.9, frame: 0x1f482c, awning: ['#2c6e3c', '#f6efe0'] },
      { wall: 0xf0e4d2, wainscot: 0x885c38, floor: 0x827262, floorStyle: 'tile', light: 0xfff0d0, intensity: 2.9, frame: 0x4a2c1c, awning: ['#b84828', '#f6eee0'] },
      { wall: 0xe6e8e0, wainscot: 0x3a5440, floor: 0x7a7870, floorStyle: 'tile', light: 0xf8fff0, intensity: 2.9, frame: 0x1e3828, awning: ['#244868', '#f4f0e4'] },
      { wall: 0xeee4cc, wainscot: 0x745834, floor: 0x7c6e5e, floorStyle: 'tile', light: 0xfff2d4, intensity: 2.9, frame: 0x2c3e26, awning: ['#c88820', '#f6f0de'] },
    ];
    return gs[vi];
  }
  if (arch === 'florist') {
    const fl = [
      { wall: 0xdce4d6, wainscot: 0x5c7252, floor: 0x7a766e, floorStyle: 'tile', light: 0xfff6e2, intensity: 2.9, frame: 0x1f3d2b, awning: ['#2e6440', '#f6f2e8'] },
      { wall: 0xf0e4e2, wainscot: 0x9c6c70, floor: 0x8c7868, floorStyle: 'wood', light: 0xfff0dc, intensity: 2.9, frame: 0x3a282a, awning: ['#a84c60', '#f8f0ee'] },
      { wall: 0xe8e4d8, wainscot: 0x3c5244, floor: 0x787268, floorStyle: 'tile', light: 0xfff4dc, intensity: 2.9, frame: 0x22382c, awning: ['#3c6e58', '#f4f0e6'] },
      { wall: 0xece8dc, wainscot: 0x7a684e, floor: 0x8a745c, floorStyle: 'wood', light: 0xfff2d8, intensity: 2.9, frame: 0x2c3428, awning: ['#c88834', '#f8f2e4'] },
    ];
    return fl[vi];
  }
  if (['books', 'bestseller'].includes(arch)) {
    const bks = [
      { wall: 0xf2ede2, wainscot: 0x264236, floor: 0x9c7e5c, floorStyle: 'wood', light: 0xfff0d0, intensity: 3.0, frame: 0x1e382e, awning: ['#1f3e32', '#f4ede0'], blade: { hex: 0x1e382e, glyph: 'boeken' } },
      { wall: 0xf4f2ec, wainscot: 0x2c4058, floor: 0x9e8262, floorStyle: 'herringbone', light: 0xfff4da, intensity: 3.0, frame: 0x24364c, awning: ['#263c56', '#f4f0e6'], blade: { hex: 0x24364c, glyph: 'boeken' } },
      { wall: 0xf2eae0, wainscot: 0x62242c, floor: 0x8e7052, floorStyle: 'wood', light: 0xffecd0, intensity: 3.0, frame: 0x4c1e24, awning: ['#68222a', '#f4ece2'], blade: { hex: 0x4c1e24, glyph: 'boeken' } },
      { wall: 0xf4f3ee, wainscot: 0x363a3e, floor: 0xa88e6c, floorStyle: 'wood', light: 0xfff6e2, intensity: 3.0, frame: 0x282c30, awning: ['#30363c', '#f4f2ea'], blade: { hex: 0x282c30, glyph: 'boeken' } },
    ];
    return bks[vi];
  }
  if (arch === 'souvenir') {
    return { wall: 0xeee8dc, wainscot: 0x1e5ca8, floor: 0x8a7258, floorStyle: 'wood', light: 0xfff6e4, intensity: 3.0, frame: 0xc82428, awning: ['#1e5ca8', '#ffffff'] };
  }
  if (arch === 'tobacco' || arch === 'smartshop') {
    return { wall: 0xe6dfd2, wainscot: 0x4a3220, floor: 0x644c38, floorStyle: 'wood', light: 0xffe4b8, intensity: 2.8, frame: 0x2a1e16, awning: ['#2c3e58', '#f0e8d8'] };
  }
  if (['bakery', 'turkishBakery'].includes(arch)) {
    const bkr = [
      { wall: 0xe6d4b6, wainscot: 0x7c5230, floor: 0x825a3c, floorStyle: 'wood', light: 0xffd484, intensity: 2.9, frame: 0x243a2a, awning: ['#8c3c24', '#f4ead6'], blade: { hex: 0x243a2a, glyph: 'brood' } },
      { wall: 0xf2eadc, wainscot: 0x486250, floor: 0x9a7856, floorStyle: 'wood', light: 0xffe4a8, intensity: 2.9, frame: 0x22382c, awning: ['#2e5840', '#f6f0e2'], blade: { hex: 0x22382c, glyph: 'brood' } },
      { wall: 0xeadcc8, wainscot: 0x364458, floor: 0x76583e, floorStyle: 'wood', light: 0xffdc98, intensity: 2.9, frame: 0x1e2c40, awning: ['#243a58', '#f4ece0'], blade: { hex: 0x1e2c40, glyph: 'brood' } },
      { wall: 0xefe2cc, wainscot: 0x9c6830, floor: 0x8a6440, floorStyle: 'wood', light: 0xffd890, intensity: 2.9, frame: 0x3a2618, awning: ['#b87824', '#f6eee0'], blade: { hex: 0x3a2618, glyph: 'brood' } },
    ];
    return bkr[vi];
  }
  if (arch === 'bagels') return { wall: 0xdcc8ae, wainscot: 0x6e4a2c, floor: 0x6c4c30, floorStyle: 'wood', light: 0xffd088, intensity: 2.9, frame: 0x3b2c22, awning: ['#2f4a36', '#f2eadc'] };
  if (arch === 'wakuli') return { wall: 0xf4efe6, wainscot: 0xdcc8a4, floor: 0xc8b290, floorStyle: 'wood', light: 0xfff4dc, intensity: 3.0, frame: 0x22262c, awning: ['#f4d218', '#ffffff'] };
  if (arch === 'saladBar') return { wall: 0xf4f6f2, wainscot: 0xa4bc9e, floor: 0xd2c4aa, floorStyle: 'wood', light: 0xf8fff4, intensity: 3.0, frame: 0x2c4834, blade: { hex: 0x3a6e44, glyph: 'sla' } };
  if (arch === 'organic') return { wall: 0xeee6d6, wainscot: 0x7c5a38, floor: 0x826242, floorStyle: 'wood', light: 0xffecc0, intensity: 2.9, frame: 0x22462e, awning: ['#2a5e3a', '#f4efe2'], blade: { hex: 0x3a7c3c, glyph: 'eko' } };
  if (arch === 'candy') return { wall: 0xf8dce6, wainscot: 0xe88cb0, floor: 0xeae2d8, floorStyle: 'tile', light: 0xfff4e0, intensity: 3.1, frame: 0xd83278, awning: ['#e84a8a', '#ffffff'] };
  if (arch === 'thrift') return { wall: 0xeee6d6, wainscot: 0x6c8c4c, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff0cc, intensity: 2.9, frame: 0x2e5830, awning: ['#548c3c', '#f4a824'], blade: { hex: 0x2e5830, glyph: 'vintage' } };
  if (arch === 'minimarket') {
    const ms = [
      { wall: 0xf2eee4, wainscot: 0x2e6440, floor: 0xb6b2aa, floorStyle: 'tile', light: 0xfff8e6, intensity: 3.0, frame: 0x1e3828, awning: ['#2e6e3e', '#f4c828'] },
      { wall: 0xf4f0e8, wainscot: 0xb82824, floor: 0xc2beb6, floorStyle: 'tile', light: 0xfff6e2, intensity: 3.0, frame: 0x8c201c, awning: ['#c82824', '#f6f2e8'] },
      { wall: 0xf0f4f8, wainscot: 0x1e4c8c, floor: 0xbac0c8, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x1a3c70, awning: ['#1e4c8c', '#ffffff'] },
      { wall: 0xf0ece2, wainscot: 0x363c42, floor: 0xb2aea6, floorStyle: 'tile', light: 0xfff6e0, intensity: 3.0, frame: 0x262a2e, awning: ['#2c3036', '#f2b824'] },
    ];
    return ms[vi];
  }
  if (arch === 'coffeeshop') {
    const cs = [
      { wall: 0x263c30, wainscot: 0x1a2820, floor: 0x463222, floorStyle: 'wood', light: 0xffb860, intensity: 2.8, frame: 0x1a2c22, awning: ['#1e4c2e', '#d8a434'] },
      { wall: 0x3c2026, wainscot: 0x241216, floor: 0x483224, floorStyle: 'wood', light: 0xffb868, intensity: 2.8, frame: 0x281418, awning: ['#5c1c24', '#e8b848'] },
      { wall: 0x222c3c, wainscot: 0x161c28, floor: 0x423024, floorStyle: 'wood', light: 0xffc06c, intensity: 2.8, frame: 0x1a2230, awning: ['#20324c', '#e2b248'] },
      { wall: 0x3a2e22, wainscot: 0x223828, floor: 0x4c3624, floorStyle: 'wood', light: 0xffbe64, intensity: 2.8, frame: 0x1c2c20, awning: ['#224830', '#e8d8b8'] },
    ];
    return cs[vi];
  }
  if (arch === 'brownBar') {
    const bb = [
      { wall: 0x4c301e, wainscot: 0x26160c, floor: 0x382416, floorStyle: 'wood', light: 0xffb45c, intensity: 2.9, frame: 0x1b3626, awning: ['#5c1c20', '#e8d8bc'], blade: { hex: 0xc8962e, glyph: 'beer' } },
      { wall: 0x3a2a24, wainscot: 0x1c1412, floor: 0x4a382c, floorStyle: 'wood', light: 0xffc874, intensity: 3.0, frame: 0x281e1a, awning: ['#1e3828', '#e8dec8'], blade: { hex: 0xc8962e, glyph: 'beer' } },
      { wall: 0x2e3630, wainscot: 0x1a221c, floor: 0x463424, floorStyle: 'wood', light: 0xffbc64, intensity: 2.9, frame: 0x3a2418, awning: ['#243448', '#f2e8d4'], blade: { hex: 0xc8962e, glyph: 'beer' } },
      { wall: 0x583c28, wainscot: 0x2c1a10, floor: 0x4e3624, floorStyle: 'tile', light: 0xffd080, intensity: 3.0, frame: 0x1e2024, awning: ['#6e2226', '#f4ece0'], blade: { hex: 0xc8962e, glyph: 'beer' } },
    ];
    return bb[vi];
  }
  if (arch === 'pizzeria') {
    const pz = [
      { wall: 0xd4b088, wainscot: 0x743620, floor: 0x7c5038, floorStyle: 'tile', light: 0xffbe68, intensity: 2.9, frame: 0x222832, awning: ['#b82824', '#f4efe6'], blade: { hex: 0xb82824, glyph: 'pizza' } },
      { wall: 0xf2eadc, wainscot: 0x244c34, floor: 0x6e5440, floorStyle: 'tile', light: 0xffcc78, intensity: 2.9, frame: 0x1e3828, awning: ['#245238', '#f6f0e4'], blade: { hex: 0x244c34, glyph: 'pizza' } },
      { wall: 0xe6d6be, wainscot: 0x8c2824, floor: 0x7c5a42, floorStyle: 'checker', light: 0xffc670, intensity: 2.9, frame: 0x2c201c, awning: ['#9c2420', '#f4ece0'], blade: { hex: 0x8c2824, glyph: 'pizza' } },
      { wall: 0xe8dfd0, wainscot: 0x36383e, floor: 0x6c523c, floorStyle: 'wood', light: 0xffc874, intensity: 2.9, frame: 0x26282e, awning: ['#2c3038', '#f4ead8'], blade: { hex: 0x2c3038, glyph: 'pizza' } },
    ];
    return pz[vi];
  }
  if (arch === 'toko') return { wall: 0xf0dec0, wainscot: 0x8c281c, floor: 0x866242, floorStyle: 'tile', light: 0xffd080, intensity: 3.0, frame: 0x6e1c14, awning: ['#b8241c', '#f4c430'] };
  if (arch === 'doner') {
    const ds = [
      { wall: 0xefe2cc, wainscot: 0x9e3e26, floor: 0x948674, floorStyle: 'tile', light: 0xffe2a8, intensity: 2.9, frame: 0x282422, awning: ['#b83220', '#f6e8cc'] },
      { wall: 0xf4eee6, wainscot: 0xb82820, floor: 0x8c8882, floorStyle: 'tile', light: 0xffe6b4, intensity: 2.9, frame: 0x222428, awning: ['#c82820', '#ffffff'] },
      { wall: 0xf0e6d4, wainscot: 0x1e5c68, floor: 0x908474, floorStyle: 'tile', light: 0xffe4ae, intensity: 2.9, frame: 0x1c3e46, awning: ['#1e5c68', '#f6eee0'] },
      { wall: 0xebe0ce, wainscot: 0x2c2e32, floor: 0x82786e, floorStyle: 'tile', light: 0xffdfa2, intensity: 2.9, frame: 0x202226, awning: ['#2c2e32', '#e8a830'] },
    ];
    return ds[vi];
  }
  if (['liquor', 'wineShop'].includes(arch)) {
    const ws = [
      { wall: 0xf2ede4, wainscot: 0x26382e, floor: 0x8e7458, floorStyle: 'herringbone', light: 0xfff0d4, intensity: 3.0, frame: 0x1f302a, awning: ['#243a2e', '#f4eee2'], blade: { hex: 0x1f302a, glyph: 'wijn' } },
      { wall: 0xf4f0ea, wainscot: 0x4e2028, floor: 0x947c60, floorStyle: 'wood', light: 0xfff0d6, intensity: 3.0, frame: 0x282428, awning: ['#5c2028', '#f4eee4'], blade: { hex: 0x4e2028, glyph: 'wijn' } },
      { wall: 0xf0f1ee, wainscot: 0x2a3644, floor: 0x8a8278, floorStyle: 'tile', light: 0xf6f8fc, intensity: 3.0, frame: 0x24303e, awning: ['#283648', '#f2f0ea'], blade: { hex: 0x24303e, glyph: 'wijn' } },
      { wall: 0xf3efe6, wainscot: 0x343638, floor: 0x9c8466, floorStyle: 'herringbone', light: 0xfff2da, intensity: 3.0, frame: 0x26282a, awning: ['#32363a', '#f4f0e8'], blade: { hex: 0x26282a, glyph: 'wijn' } },
    ];
    return ws[vi];
  }
  if (['cheese'].includes(arch)) return { wall: 0xe6d2a4, wainscot: 0x6b4728, floor: 0x7c5438, floorStyle: 'tile', light: 0xffd274, intensity: 3.0, frame: 0x1e3828, awning: ['#c89420', '#f8f0d8'] };
  if (['gelato'].includes(arch)) return { wall: 0xf6ece0, wainscot: 0x9ec4c8, floor: 0xd6cfc2, floorStyle: 'tile', light: 0xfff2d8, intensity: 2.9, frame: 0xe4dcd0, awning: ['#e85a8c', '#ffffff'], blade: { hex: 0xe85a8c, glyph: 'cone' } };
  if (['donuts'].includes(arch)) return { wall: 0xf6ece0, wainscot: 0xf2b8c8, floor: 0xd6cfc2, floorStyle: 'tile', light: 0xfff2d8, intensity: 2.9, frame: 0xe4dcd0, awning: ['#e85a8c', '#ffffff'], blade: { hex: 0xe86420, glyph: 'dd' } };
  if (['nuts'].includes(arch)) return { wall: 0xeadac0, wainscot: 0x5c3c22, floor: 0x6c4c30, floorStyle: 'wood', light: 0xffd890, intensity: 2.9, frame: 0x3a2618, awning: ['#7a4822', '#f4ead8'] };
  if (['cosmetics'].includes(arch)) return { wall: 0x1e1b1a, wainscot: 0x141211, floor: 0x2c2826, floorStyle: 'tile', light: 0xffcf88, intensity: 2.6, frame: 0x18181a };
  if (['optician', 'opticien'].includes(arch)) return { wall: 0xece6dc, wainscot: 0xd0c6b6, floor: 0xb69c78, floorStyle: 'wood', light: 0xfff6e4, intensity: 2.9, frame: 0x24282c };
  if (arch === 'jeweller') {
    const jw = [
      { wall: 0x262c38, wainscot: 0x181c26, floor: 0x4c443c, floorStyle: 'wood', light: 0xffe8b8, intensity: 3.0, frame: 0x1a1e26 },
      { wall: 0xeee6da, wainscot: 0x3c2c22, floor: 0x765a40, floorStyle: 'herringbone', light: 0xfff0c8, intensity: 3.0, frame: 0x2c221a },
      { wall: 0x1e342c, wainscot: 0x12221c, floor: 0x524438, floorStyle: 'wood', light: 0xffe6b0, intensity: 3.0, frame: 0x182822 },
      { wall: 0x341c24, wainscot: 0x201016, floor: 0x4e3c34, floorStyle: 'wood', light: 0xffe4b0, intensity: 3.0, frame: 0x221418 },
    ];
    return jw[vi];
  }
  if (['luggage'].includes(arch)) return { wall: 0xe8e4dc, wainscot: 0x2c3038, floor: 0x6e6a64, floorStyle: 'tile', light: 0xfff4e4, intensity: 2.9, frame: 0x1e2228 };
  if (arch === 'secondHand') return { wall: 0xe8dfd2, wainscot: 0xc8beae, floor: 0x9c8264, floorStyle: 'wood', light: 0xffe8c4, intensity: 2.7, frame: 0x242426 };
  if (['sports'].includes(arch)) return { wall: 0xeef2f6, wainscot: 0x0082c3, floor: 0x7c828a, floorStyle: 'tile', light: 0xf4faff, intensity: 2.9, frame: 0x006298 };
  if (arch === 'smartshop') return { wall: 0x6e4e34, wainscot: 0x442d1c, floor: 0x5a402a, floorStyle: 'wood', light: 0xffd28c, intensity: 2.7, frame: 0x223628 };
  if (arch === 'sla') return { wall: 0xcfd6c6, wainscot: 0x6c543c, floor: 0x7c766c, floorStyle: 'tile', light: 0xfff4dc, intensity: 2.8, frame: 0x1f3d2b, awning: ['#2f6840', '#f4efe2'] };
  if (['hardware'].includes(arch)) return { wall: 0xdcdad4, wainscot: 0x4a4c50, floor: 0x8e8c86, floorStyle: 'tile', light: 0xf4f8ff, intensity: 2.7, frame: 0x2e3238, blade: { hex: 0xf4c818, glyph: 'verf' } };
  if (arch === 'chocolatier') return { wall: 0x5c3a28, wainscot: 0x2e1810, floor: 0x7c5a3e, floorStyle: 'checker', light: 0xffd284, intensity: 3.1, frame: 0x3a241a, awning: ['#3c2216', '#f2e4cc'], blade: { hex: 0x3a2218, glyph: 'choco' } };
  if (arch === 'deli') {
    const dl = [
      { wall: 0xf4eee0, wainscot: 0x364a38, floor: 0x8c6c4a, floorStyle: 'herringbone', light: 0xffecd0, intensity: 3.0, frame: 0x26382b, awning: ['#2e4636', '#f4ede0'], blade: { hex: 0x2b3d32, glyph: 'deli' } },
      { wall: 0xf5efe2, wainscot: 0x344656, floor: 0x886a4c, floorStyle: 'herringbone', light: 0xfff0d6, intensity: 3.0, frame: 0x263644, awning: ['#2c4054', '#f5efe2'], blade: { hex: 0x263644, glyph: 'deli' } },
      { wall: 0xf4e8d8, wainscot: 0x6c4230, floor: 0x7e5e42, floorStyle: 'tile', light: 0xffe8c6, intensity: 3.0, frame: 0x3c2c24, awning: ['#7c3828', '#f6eee2'], blade: { hex: 0x5c2e22, glyph: 'deli' } },
      { wall: 0xf6f4ee, wainscot: 0x424a44, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff4e0, intensity: 3.0, frame: 0x2b302c, awning: ['#38403a', '#f6f2ea'], blade: { hex: 0x2b302c, glyph: 'deli' } },
    ];
    return dl[vi];
  }
  if (arch === 'recordShop') return { wall: 0x423438, wainscot: 0x241c20, floor: 0x6c4c34, floorStyle: 'wood', light: 0xffc878, intensity: 3.0, frame: 0x34282e, blade: { hex: 0x8c2824, glyph: 'vinyl' } };
  if (arch === 'toyShop' || arch === 'toys') return { wall: 0xf6eed8, wainscot: 0xc8382c, floor: 0xc8b496, floorStyle: 'wood', light: 0xfff4d8, intensity: 3.0, frame: 0x1e58a8, awning: ['#c8382c', '#fff4d8'], blade: { hex: 0xc8382c, glyph: 'toys' } };
  if (arch === 'petShop' || arch === 'petshop') return { wall: 0xebf2ee, wainscot: 0x264844, floor: 0xb8a286, floorStyle: 'wood', light: 0xf4fcff, intensity: 2.9, frame: 0x264844, blade: { hex: 0x264844, glyph: 'dier' } };
  if (arch === 'stationery') return { wall: 0xf2ece0, wainscot: 0x223048, floor: 0x9c7c58, floorStyle: 'herringbone', light: 0xffecc4, intensity: 2.9, frame: 0x283854, blade: { hex: 0x223048, glyph: 'papier' } };
  if (arch === 'tailor') return { wall: 0xe6dfd2, wainscot: 0x242e3c, floor: 0x6e523a, floorStyle: 'herringbone', light: 0xffe4b0, intensity: 3.0, frame: 0x2b3648, blade: { hex: 0x243044, glyph: 'maat' } };
  if (arch === 'fitness') {
    const ft = [
      { wall: 0xe6e8ec, wainscot: 0x26282e, floor: 0x34363a, floorStyle: 'tile', light: 0xf4f8ff, intensity: 3.0, frame: 0x2c3038, blade: { hex: 0xc82828, glyph: 'gym' } },
      { wall: 0xdce2ea, wainscot: 0x1e385c, floor: 0x32363c, floorStyle: 'tile', light: 0xf2f6ff, intensity: 3.0, frame: 0x1e2838, blade: { hex: 0x1e4c9a, glyph: 'gym' } },
      { wall: 0xf0ebe2, wainscot: 0x8a745c, floor: 0xa68c6a, floorStyle: 'wood', light: 0xfff4e0, intensity: 2.9, frame: 0x3a322a, blade: { hex: 0x3a322a, glyph: 'gym' } },
      { wall: 0xe4e6ea, wainscot: 0x2c2e34, floor: 0x3a3c42, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x24262c, blade: { hex: 0xe86418, glyph: 'gym' } },
    ];
    return ft[vi];
  }
  if (arch === 'hotel') {
    const ht = [
      { wall: 0xeae0d0, wainscot: 0x423022, floor: 0x7c583a, floorStyle: 'herringbone', light: 0xffdc94, intensity: 3.2, frame: 0x342820, blade: { hex: 0x2a241e, glyph: 'hotel' } },
      { wall: 0xe4e8e0, wainscot: 0x203c32, floor: 0x6c5238, floorStyle: 'herringbone', light: 0xffe0a0, intensity: 3.1, frame: 0x1c3028, blade: { hex: 0x203c32, glyph: 'hotel' } },
      { wall: 0xe8e4dc, wainscot: 0x222c40, floor: 0x785c40, floorStyle: 'wood', light: 0xffe2a8, intensity: 3.1, frame: 0x1e2638, blade: { hex: 0x222c40, glyph: 'hotel' } },
      { wall: 0xede2d4, wainscot: 0x521e24, floor: 0x624630, floorStyle: 'herringbone', light: 0xffd890, intensity: 3.1, frame: 0x3a181c, blade: { hex: 0x521e24, glyph: 'hotel' } },
    ];
    return ht[vi];
  }
  if (arch === 'cocktailBar') return { wall: 0x523c54, wainscot: 0x2c2034, floor: 0x4c3a3e, floorStyle: 'checker', light: 0xffc888, intensity: 3.2, frame: 0x2e263c, blade: { hex: 0x8c2458, glyph: 'bar' } };
  if (arch === 'dentalClinic') {
    const dc = [
      { wall: 0xeef5f4, wainscot: 0xc4dcd8, floor: 0xc8d0d2, floorStyle: 'tile', light: 0xf4fcff, intensity: 2.6, frame: 0x2a585c, blade: { hex: 0x2a585c, glyph: 'cross' } },
      { wall: 0xf2f4f6, wainscot: 0x486e88, floor: 0xc4c8cc, floorStyle: 'tile', light: 0xf6faff, intensity: 2.7, frame: 0x2c4a60, blade: { hex: 0x2c4a60, glyph: 'cross' } },
      { wall: 0xf0f6f2, wainscot: 0x74a494, floor: 0xb49c7c, floorStyle: 'wood', light: 0xf8fffc, intensity: 2.7, frame: 0x2c5648, blade: { hex: 0x2c5648, glyph: 'cross' } },
      { wall: 0xf4f6f8, wainscot: 0x4a5258, floor: 0xd0d4d8, floorStyle: 'tile', light: 0xf8fcff, intensity: 2.7, frame: 0x282e34, blade: { hex: 0x282e34, glyph: 'cross' } },
    ];
    return dc[vi];
  }
  if (arch === 'veterinary') return { wall: 0xedf4f0, wainscot: 0x2c4e42, floor: 0xc4ccc8, floorStyle: 'tile', light: 0xf4fcff, intensity: 2.7, frame: 0x2c4e42, blade: { hex: 0x2c4e42, glyph: 'cross' } };
  if (arch === 'frites') return { wall: 0xf6efe0, wainscot: 0xd62428, floor: 0x4a4642, floorStyle: 'checker', light: 0xffe8a8, intensity: 3.0, frame: 0x2c2a2c, awning: ['#d62428', '#f6c818'], blade: { hex: 0xd62428, glyph: 'patat' } };
  if (arch === 'waffle') return { wall: 0xf8eae6, wainscot: 0xd85880, floor: 0x9c7c58, floorStyle: 'herringbone', light: 0xffe0b0, intensity: 3.0, frame: 0x462834, awning: ['#e85888', '#fff4e8'], blade: { hex: 0xe85888, glyph: 'wafel' } };
  if (['bedroom'].includes(arch)) return { wall: 0xebe4da, wainscot: 0x9c8c78, floor: 0x8a6c4e, floorStyle: 'wood', light: 0xffe8c4, intensity: 2.9, frame: 0x1a3868 };
  if (['drugstore'].includes(arch)) return { wall: 0xf2f0ec, wainscot: 0xdcd8d2, floor: 0xd0cec8, floorStyle: 'tile', light: 0xf8fcff, intensity: 2.8, frame: 0x222428 };
  if (['fastCasual'].includes(arch)) return { wall: 0xf2eee6, wainscot: 0xc82428, floor: 0x9c9892, floorStyle: 'tile', light: 0xfff6e4, intensity: 2.9, frame: 0x1e1e20 };
  if (['apotheek', 'famHealth'].includes(arch)) return { wall: 0xecf2f0, wainscot: 0xd0ded8, floor: 0xc2c8cc, floorStyle: 'tile', light: 0xf4faff, intensity: 2.8, frame: 0x204838, blade: { hex: 0x20a858, glyph: 'cross' } };
  if (['butcher'].includes(arch)) {
    const bt = [
      { wall: 0xf4f6f4, wainscot: 0xdce4e0, floor: 0xbac2c4, floorStyle: 'tile', light: 0xfffaf0, intensity: 3.0, frame: 0x24352d, awning: ['#7c2026', '#f4f0e8'], blade: { hex: 0x7c2026, glyph: 'slager' } },
      { wall: 0xf5f2ea, wainscot: 0x2e4a3c, floor: 0xc4c0b8, floorStyle: 'tile', light: 0xfff8ec, intensity: 3.0, frame: 0x243b2f, awning: ['#264234', '#f4f0e6'], blade: { hex: 0x243b2f, glyph: 'slager' } },
      { wall: 0xf2f5f7, wainscot: 0x243c58, floor: 0xc0c6cc, floorStyle: 'tile', light: 0xf6fbff, intensity: 3.0, frame: 0x1e324a, awning: ['#203854', '#f4f6f8'], blade: { hex: 0x1e324a, glyph: 'slager' } },
      { wall: 0xf4f4f2, wainscot: 0x363a3e, floor: 0x9aa0a4, floorStyle: 'tile', light: 0xfffaf2, intensity: 3.0, frame: 0x282b2e, awning: ['#34383c', '#f4f2ec'], blade: { hex: 0x282b2e, glyph: 'slager' } },
    ];
    return bt[vi];
  }
  if (['fishmonger'].includes(arch)) return { wall: 0xebf2f6, wainscot: 0x1e5282, floor: 0xbac6d0, floorStyle: 'tile', light: 0xf4fbff, intensity: 2.9, frame: 0x1a385c, awning: ['#1e5890', '#ffffff'], blade: { hex: 0x1e5890, glyph: 'vis' } };
  if (['laundry'].includes(arch)) return { wall: 0xeef4f8, wainscot: 0x3a78a8, floor: 0xc4ccd2, floorStyle: 'tile', light: 0xf4faff, intensity: 2.9, frame: 0x264868, blade: { hex: 0x2878b8, glyph: 'was' } };
  if (arch === 'gallery') {
    const gl = [
      { wall: 0xeae8e4, wainscot: 0xd4d2cc, floor: 0xb8b2a6, floorStyle: 'tile', light: 0xf6f8fc, intensity: 2.8, frame: 0x22262c, blade: { hex: 0x1c1e20, glyph: 'kunst' } },
      { wall: 0xf4f2ec, wainscot: 0xe2ded6, floor: 0xa68c6a, floorStyle: 'herringbone', light: 0xfff8ee, intensity: 2.9, frame: 0x262422, blade: { hex: 0x262422, glyph: 'kunst' } },
      { wall: 0xdce0e4, wainscot: 0x484c52, floor: 0x888c90, floorStyle: 'tile', light: 0xf4f8fc, intensity: 2.8, frame: 0x1e2024, blade: { hex: 0x1e2024, glyph: 'kunst' } },
      { wall: 0xe8e4d8, wainscot: 0x3c4a3e, floor: 0xb2a896, floorStyle: 'tile', light: 0xfff6e6, intensity: 2.8, frame: 0x242c24, blade: { hex: 0x242c24, glyph: 'kunst' } },
    ];
    return gl[vi];
  }
  if (['telecom', 'phone', 'electronics', 'exchange', 'moneyTransfer', 'famServices'].includes(arch)) return { wall: 0xeae8e4, wainscot: 0xd4d2cc, floor: 0xb8b2a6, floorStyle: 'tile', light: 0xf6f8fc, intensity: 2.7, frame: 0x22262c };
  if (['redLight'].includes(arch)) return { wall: 0x280c12, wainscot: 0x1a060a, floor: 0x2a1418, floorStyle: 'wood', light: 0xff2a4a, intensity: 3.4, frame: 0x261216 };
  if (['vacant'].includes(arch)) return { wall: 0xc8ba9e, wainscot: 0xa8987c, floor: 0x8c8274, floorStyle: 'wood', light: 0xf2ece0, intensity: 2.2, frame: 0x484440 };
  if (arch === 'bike') {
    const bk = [
      { wall: 0xdfd8cc, wainscot: 0x323438, floor: 0x6e6a64, floorStyle: 'tile', light: 0xfff2d8, intensity: 2.9, frame: 0x1e1e20, awning: ['#1e2226', '#e8e4dc'], blade: { hex: 0x202428, glyph: 'bike' } },
      { wall: 0xe6e4da, wainscot: 0x1f4232, floor: 0x6a645c, floorStyle: 'tile', light: 0xfff0d0, intensity: 2.9, frame: 0x1b3628, awning: ['#1f4232', '#f2ece0'], blade: { hex: 0x1f4232, glyph: 'bike' } },
      { wall: 0xe4dcd0, wainscot: 0x223850, floor: 0x62666c, floorStyle: 'tile', light: 0xf4f8ff, intensity: 2.9, frame: 0x1e2c3e, awning: ['#223850', '#f4f0e8'], blade: { hex: 0x223850, glyph: 'bike' } },
      { wall: 0xebe2d2, wainscot: 0x5c3c24, floor: 0x7c6248, floorStyle: 'wood', light: 0xffecc4, intensity: 2.9, frame: 0x38281c, awning: ['#8c3824', '#f4ece0'], blade: { hex: 0x38281c, glyph: 'bike' } },
    ];
    return bk[vi];
  }
  if (arch === 'duck') return { wall: 0xd8eef6, wainscot: 0xf6c915, floor: 0x9c7c58, floorStyle: 'wood', light: 0xfff4d4, intensity: 2.9, frame: 0x1e2228, awning: ['#f6c915', '#ffffff'] };
  if (arch === 'kruidvat') return { wall: 0xf4ece0, wainscot: 0xd61f26, floor: 0xd8cec0, floorStyle: 'tile', light: 0xffe8c0, intensity: 3.1, frame: 0x2a2c30, blade: { hex: 0xd61f26, glyph: 'kv' } };
  if (arch === 'etos') return { wall: 0xf4eee6, wainscot: 0x262628, floor: 0xd0c8be, floorStyle: 'tile', light: 0xffe4b4, intensity: 3.0, frame: 0x1e1e20, blade: { hex: 0x1e1e20, glyph: 'etos' } };
  if (arch === 'stach') return { wall: 0xf4f4f0, wainscot: 0x9ec8b0, floor: 0xc2b298, floorStyle: 'wood', light: 0xfff8e8, intensity: 3.0, frame: 0xf2f0ec, blade: { hex: 0x1a1a1c, glyph: 'stach' } };
  if (arch === 'hema') return { wall: 0xf6f4f0, wainscot: 0xd8d2c8, floor: 0xb89a74, floorStyle: 'wood', light: 0xfff6e4, intensity: 3.0, frame: 0x222428, blade: { hex: 0xe01e26, glyph: 'hema' } };
  if (arch === 'mcdonalds') return { wall: 0x3a342e, wainscot: 0x221e1a, floor: 0x5c544c, floorStyle: 'tile', light: 0xffd888, intensity: 3.0, frame: 0x24201c, blade: { hex: 0x1a482c, glyph: 'mcd' } };
  if (arch === 'ah') return { wall: 0xf6f8fa, wainscot: 0xdce4ec, floor: 0xd2cec6, floorStyle: 'tile', light: 0xf8fcff, intensity: 3.2, frame: 0x1e2c3c, blade: { hex: 0x1c2026, glyph: 'ah' } };
  if (arch === 'jumbo') return { wall: 0xf2eee4, wainscot: 0x262628, floor: 0xc2beb6, floorStyle: 'tile', light: 0xfff6dc, intensity: 2.9, frame: 0x222224, blade: { hex: 0xf4c818, glyph: 'jumbo' } };
  if (arch === 'dirk') return { wall: 0xf4f0e8, wainscot: 0xd62026, floor: 0xc8c2b8, floorStyle: 'tile', light: 0xfff4de, intensity: 2.9, frame: 0x26282c, blade: { hex: 0xd62026, glyph: 'dirk' } };
  // Lane retail-bays-e: a modern Gall & Gall (Haarlemmerdijk, Utrechtsestraat): pale walls, black racks, grey tile.
  if (arch === 'gallgall') return { wall: 0xe6e2dc, wainscot: 0x1e1e20, floor: 0x8c877f, floorStyle: 'tile', light: 0xffe8c4, intensity: 2.9, frame: 0x1e1e20, awning: ['#3a3c40', '#34363a'], blade: { hex: 0x1e1e20, glyph: 'gall' } };
  if (arch === 'febo') return { wall: 0xf4ece0, wainscot: 0xd8bc90, floor: 0xc8b490, floorStyle: 'tile', light: 0xffe4a8, intensity: 3.1, frame: 0x1c1c1e, blade: { hex: 0xf2f2f2, glyph: 'febo' } };
  // Batch 2 photo-calibrated Amsterdam chains:
  if (arch === 'zeeman') return { wall: 0xf6f4ee, wainscot: 0x164ca8, floor: 0xc8c4bc, floorStyle: 'tile', light: 0xfff8e4, intensity: 3.0, frame: 0xf0c218, blade: { hex: 0xf0c218, glyph: 'zeeman' } };
  if (arch === 'vomar') return { wall: 0xf4eee6, wainscot: 0xe84828, floor: 0xc8c0b6, floorStyle: 'tile', light: 0xfff4dc, intensity: 3.0, frame: 0xe84828, blade: { hex: 0xe84828, glyph: 'vomar' } };
  if (arch === 'lidl') return { wall: 0xf2f4f8, wainscot: 0x0050aa, floor: 0xc4c8ce, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x0050aa, blade: { hex: 0x0050aa, glyph: 'lidl' } };
  if (arch === 'action') return { wall: 0xf4f6fa, wainscot: 0x163e8c, floor: 0xc8ccd0, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0xf2f4f6, blade: { hex: 0x163e8c, glyph: 'action' } };
  if (arch === 'primera') return { wall: 0xf4f2ee, wainscot: 0x00529c, floor: 0xc4beb6, floorStyle: 'tile', light: 0xfff6e2, intensity: 3.0, frame: 0x00529c, blade: { hex: 0x00529c, glyph: 'primera' } };
  if (arch === 'cigo') return { wall: 0xeae4da, wainscot: 0x363a42, floor: 0x7a746c, floorStyle: 'tile', light: 0xffe8c0, intensity: 2.9, frame: 0x2c3036, blade: { hex: 0x242830, glyph: 'cigo' } };
  if (arch === 'bruna') return { wall: 0xf6f4f0, wainscot: 0xd62026, floor: 0xc4b094, floorStyle: 'wood', light: 0xfff6e4, intensity: 3.0, frame: 0x262628, blade: { hex: 0xd62026, glyph: 'bruna' } };
  if (arch === 'ijscuypje') return { wall: 0xf6efe6, wainscot: 0x9ec4d0, floor: 0xd6cfc2, floorStyle: 'tile', light: 0xfff4dc, intensity: 3.0, frame: 0xf2ece2, awning: ['#1c4ea0', '#ffffff'], blade: { hex: 0x1c4ea0, glyph: 'cone' } };
  if (arch === 'benu') return { wall: 0xf2f6f2, wainscot: 0x6ab438, floor: 0xc8d0cc, floorStyle: 'tile', light: 0xf6fff6, intensity: 3.0, frame: 0xf0f2f0, blade: { hex: 0x5cb832, glyph: 'cross' } };
  // New York Pizza (panorama recording_2025-06-30_05-16-46_01310, and the game's own front): a navy board over
  // plain timber-framed glass, no striped awning.
  if (arch === 'nyp') return { wall: 0xf2ece0, wainscot: 0x1e5c38, floor: 0x7c6854, floorStyle: 'tile', light: 0xffe4a4, intensity: 3.0, frame: 0x8a6a3c, blade: { hex: 0x1c2533, glyph: 'nyp' } };
  if (arch === 'dominos') return { wall: 0xf2f4f6, wainscot: 0x006491, floor: 0x8c9096, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x1e2226, blade: { hex: 0x006491, glyph: 'domino' } };
  if (arch === 'pizzabakkers') return { wall: 0xf0e8dc, wainscot: 0x4a4642, floor: 0x7c5c42, floorStyle: 'wood', light: 0xffd890, intensity: 2.9, frame: 0xf2f0ea, awning: ['#464a4e', '#404448'], blade: { hex: 0x3a3e42, glyph: 'pizza' } };
  // Batch 3 photo-calibrated Amsterdam chains:
  if (arch === 'cafecito') return { wall: 0xf6f4ee, wainscot: 0xd8d6c4, floor: 0xc8b498, floorStyle: 'wood', light: 0xfff8ec, intensity: 3.0, frame: 0x3a342e, blade: { hex: 0x3a342e, glyph: 'cafecito' } };
  if (arch === 'hb') return { wall: 0xf2f4ee, wainscot: 0x1d5e3a, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff6e2, intensity: 3.0, frame: 0x244230, blade: { hex: 0x1d5e3a, glyph: 'hb' } };
  if (arch === 'subway') return { wall: 0xf2f0ea, wainscot: 0x1e5c30, floor: 0x8c8a84, floorStyle: 'tile', light: 0xfff4d8, intensity: 2.9, frame: 0x222426, blade: { hex: 0x008c15, glyph: 'sub' } };
  if (arch === 'serviceApotheek') return { wall: 0xf2f6fa, wainscot: 0x16529c, floor: 0xc8ced4, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0xf2f4f6, blade: { hex: 0x16529c, glyph: 'cross' } };
  if (arch === 'bbrood') return { wall: 0xf0e2cc, wainscot: 0x7c5230, floor: 0x8a6440, floorStyle: 'wood', light: 0xffe098, intensity: 3.0, frame: 0x243a2a, awning: ['#8c3c24', '#f4ead6'], blade: { hex: 0x243a2a, glyph: 'brood' } };
  if (arch === 'spar') return { wall: 0xf4f4ee, wainscot: 0x007a3d, floor: 0xc4c0b8, floorStyle: 'tile', light: 0xfff6e2, intensity: 3.0, frame: 0x007a3d, blade: { hex: 0x007a3d, glyph: 'spar' } };
  if (arch === 'blokker') return { wall: 0xf6f4f0, wainscot: 0xf06418, floor: 0xc8c4bc, floorStyle: 'tile', light: 0xfff6e4, intensity: 3.0, frame: 0x242628, blade: { hex: 0xf06418, glyph: 'blokker' } };
  if (arch === 'aldi') return { wall: 0xf2f4f8, wainscot: 0x003c7e, floor: 0xc4c8ce, floorStyle: 'tile', light: 0xf6faff, intensity: 3.0, frame: 0x003c7e, blade: { hex: 0x003c7e, glyph: 'aldi' } };
  // Batch 4 photo-calibrated Amsterdam chains:
  if (arch === 'starbucks') return { wall: 0x5c4632, wainscot: 0x1e3828, floor: 0x5c422c, floorStyle: 'wood', light: 0xffd68a, intensity: 3.0, frame: 0x1e3828, blade: { hex: 0x00704a, glyph: 'sbux' } };
  if (arch === 'joeJuice') return { wall: 0x383432, wainscot: 0x22201e, floor: 0x4c3c2e, floorStyle: 'wood', light: 0xffc888, intensity: 2.9, frame: 0x22201e, blade: { hex: 0xf4a8be, glyph: 'joe' } };
  if (arch === 'breakfastClub') return { wall: 0xf2ece0, wainscot: 0x3c444c, floor: 0x8a6c4e, floorStyle: 'wood', light: 0xffe4a8, intensity: 3.0, frame: 0xf0eee8, awning: ['#3c4044', '#363a3e'], blade: { hex: 0x36383c, glyph: 'bc' } };
  if (arch === 'loetje') return { wall: 0x5c3e2c, wainscot: 0x2c1c14, floor: 0x4c3424, floorStyle: 'wood', light: 0xffce80, intensity: 2.9, frame: 0x242220, awning: ['#3a3836', '#343230'], blade: { hex: 0x242220, glyph: 'loetje' } };
  if (arch === 'salsaShop') return { wall: 0x2a2426, wainscot: 0xe04838, floor: 0x524844, floorStyle: 'tile', light: 0xffd290, intensity: 3.0, frame: 0xe04838, blade: { hex: 0xe04838, glyph: 'salsa' } };
  // Simon Meijssen (panorama recording_2025-07-30_08-35-53_00865): amber glazed-tile pilasters with relief panels and
  // green tile insets, solid brown awnings lettered in gold; the chain data (chain-overrides.json) carries the same
  // frame and awning, this is the fallback when the buildings bundle predates lookupRetailChainLook.
  if (arch === 'simonMeijssen') return { wall: 0xf0e4cc, wainscot: 0x1f3828, floor: 0x7c5c3e, floorStyle: 'wood', light: 0xffdc90, intensity: 3.0, frame: 0xb5792c, awning: ['#6b4636', '#6b4636'], awningSolid: true, valanceInk: '#d2ab55', valanceTag: 'BROODBAKKER SINDS 1910', tiledPiers: { glaze: '#b5792c', relief: '#8a5a22', inset: '#1f4b31' }, blade: { hex: 0x1f3828, glyph: 'sm' } };
  if (arch === 'grapedistrict') return { wall: 0xf4f4f0, wainscot: 0x46525a, floor: 0xb6aca0, floorStyle: 'wood', light: 0xfff6e4, intensity: 3.1, frame: 0x46525a, awning: ['#46525a', '#46525a'], blade: { hex: 0x46525a, glyph: 'grape' } };
  if (arch === 'vanharen') return { wall: 0xf6f4f0, wainscot: 0xf06418, floor: 0xc8c0b4, floorStyle: 'tile', light: 0xfff8e4, intensity: 3.0, frame: 0x242628, blade: { hex: 0xf06418, glyph: 'vh' } };
  if (arch === 'leenBakker') return { wall: 0xf2eee8, wainscot: 0xd81878, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff4dc, intensity: 3.0, frame: 0x262428, blade: { hex: 0xd81878, glyph: 'lb' } };
  if (arch === 'jysk') return { wall: 0xf0f4f8, wainscot: 0x003878, floor: 0xb09878, floorStyle: 'wood', light: 0xf6faff, intensity: 3.0, frame: 0x003878, blade: { hex: 0x003878, glyph: 'jysk' } };
  if (arch === 'kpn') return { wall: 0xf0f4f2, wainscot: 0x00b140, floor: 0xb8bec2, floorStyle: 'tile', light: 0xf4fff8, intensity: 3.0, frame: 0x586068, blade: { hex: 0x00b140, glyph: 'kpn' } };
  if (arch === 'odido') return { wall: 0xf4f0f6, wainscot: 0xe82c8a, floor: 0xb8b2be, floorStyle: 'tile', light: 0xfff4fc, intensity: 3.0, frame: 0x1e1c26, blade: { hex: 0xe82c8a, glyph: 'odido' } };
  // Batch 5 photo-calibrated Amsterdam chains:
  if (arch === 'rituals') return { wall: 0x1e1b1a, wainscot: 0x141211, floor: 0x2c2826, floorStyle: 'tile', light: 0xffd288, intensity: 2.9, frame: 0x1a1918, blade: { hex: 0x1a1918, glyph: 'rituals' } };
  if (arch === 'episode') return { wall: 0xeae0cc, wainscot: 0x6e4a2c, floor: 0x826040, floorStyle: 'wood', light: 0xffe4a8, intensity: 2.9, frame: 0x8a5e34, awning: ['#7c2028', '#741c24'], blade: { hex: 0x1c1c1e, glyph: 'episode' } };
  if (arch === 'anneMax') return { wall: 0xf4efe4, wainscot: 0x8a7458, floor: 0x9c7c58, floorStyle: 'wood', light: 0xffecbc, intensity: 3.0, frame: 0x2c2e30, awning: ['#ece6d6', '#e6e0ce'], blade: { hex: 0x2c2e30, glyph: 'am' } };
  if (arch === 'burgerKing') return { wall: 0xf4ebe0, wainscot: 0xd62300, floor: 0x7c746c, floorStyle: 'tile', light: 0xffe4a8, intensity: 3.0, frame: 0x2c2420, blade: { hex: 0xd62300, glyph: 'bk' } };
  if (arch === 'kinki') return { wall: 0xf4eef2, wainscot: 0xe02878, floor: 0x423e42, floorStyle: 'tile', light: 0xffe8f4, intensity: 3.0, frame: 0xf2f0ee, blade: { hex: 0xe02878, glyph: 'kinki' } };
  if (arch === 'kwantum') return { wall: 0xf4f0ea, wainscot: 0xe86418, floor: 0x9c8264, floorStyle: 'wood', light: 0xfff4dc, intensity: 3.0, frame: 0x5c2032, blade: { hex: 0xe86418, glyph: 'kwantum' } };
  if (arch === 'zuivelhoeve') return { wall: 0xeae0cc, wainscot: 0x5c3c22, floor: 0x7c5838, floorStyle: 'wood', light: 0xffd888, intensity: 3.0, frame: 0x222224, awning: ['#222224', '#1c1c1e'], blade: { hex: 0x222224, glyph: 'zh' } };
  if (arch === 'henriWillig') return { wall: 0xe6d2a4, wainscot: 0x5c3c22, floor: 0x7c5438, floorStyle: 'tile', light: 0xffd478, intensity: 3.0, frame: 0x1a241e, blade: { hex: 0x1a241e, glyph: 'hw' } };
  if (arch === 'amsterdamCheese') return { wall: 0xf0e4c8, wainscot: 0x1e3828, floor: 0x7c5c3e, floorStyle: 'tile', light: 0xffdc88, intensity: 3.0, frame: 0x1e3828, awning: ['#c89420', '#f8f0d8'], blade: { hex: 0x1c1c1e, glyph: 'acc' } };
  if (arch === 'wokToWalk') return { wall: 0x2c2428, wainscot: 0xe82c78, floor: 0x5c5458, floorStyle: 'tile', light: 0xffd8a0, intensity: 3.0, frame: 0x1e1c20, blade: { hex: 0xe82c78, glyph: 'wok' } };
  if (arch === 'simonLevelt') return { wall: 0xeae0cc, wainscot: 0x3a2418, floor: 0x644832, floorStyle: 'wood', light: 0xffd68a, intensity: 3.0, frame: 0x3a2418, awning: ['#3a2418', '#f2e8d4'], blade: { hex: 0x3a2418, glyph: 'sl' } };
  if (arch === 'vlaamschBrood') return { wall: 0xf0e4d2, wainscot: 0x6e1e26, floor: 0x826042, floorStyle: 'wood', light: 0xffe098, intensity: 3.0, frame: 0x6e1e26, awning: ['#6e1e26', '#f4ece0'], blade: { hex: 0x6e1e26, glyph: 'vb' } };
  return { wall: 0xe6e4de, wainscot: 0xc8c6be, floor: 0xc8c4bc, floorStyle: 'tile', light: 0xf4f8ff, intensity: 2.7, frame: 0x22262c };
}
