// Recherche hôtels : filtres, tri et message client. Sans React, pour rester simple à relire et à vérifier.

/** Pension « famille » d'une offre MyGo (les libellés varient d'un hôtel à l'autre). */
export function boardKind(offer) {
  const s = `${offer.board_code} ${offer.board_name}`.toLowerCase();
  if (/all|tout compris|\bai\b/.test(s)) return 'ai';
  if (/\bpc\b|compl/.test(s)) return 'pc';
  if (/\bdp\b|demi/.test(s)) return 'dp';
  if (/lpd|petit/.test(s)) return 'lpd';
  if (/\bls\b|simple|seul/.test(s)) return 'ls';
  return 'other';
}

export const BOARDS = [
  ['', 'Toutes pensions'],
  ['ls', 'Logement seul'],
  ['lpd', 'Petit-déjeuner'],
  ['dp', 'Demi-pension'],
  ['pc', 'Pension complète'],
  ['ai', 'All inclusive'],
];

export const SORTS = [
  ['price', 'Prix ↑'],
  ['price-desc', 'Prix ↓'],
  ['discount', 'Remise'],
  ['stars', 'Étoiles'],
  ['margin', 'Marge'],
];

export const EMPTY_FILTERS = {
  q: '', minStars: 0, board: '', maxPrice: '', promo: false, freeChild: false,
  refundable: false, instant: false, recommended: false,
};

/** « 1er enfant -6 ans gratuit », comme sur le site. */
export function freeChildLabel(list) {
  if (!list?.length) return null;
  if (list.every((c) => c.age === list[0].age)) {
    return list.length === 1 ? `1er enfant -${list[0].age} ans gratuit` : `${list.length} enfants -${list[0].age} ans gratuits`;
  }
  return `${list.map((c, i) => `${c.order === 1 ? '1er' : `${c.order}e`}${i === 0 ? ' enfant' : ''} -${c.age} ans`).join(', ')} gratuits`;
}

/** Remise de l'offre : taux MyGo de l'hôtel, sinon l'écart entre prix barré et prix. */
export const discountOf = (hotel, offer) =>
  hotel.promo?.rate ?? (offer?.client_base_price ? Math.round((1 - offer.client_price / offer.client_base_price) * 100) : 0);

/** Marge agence (TND) : prix client moins coût fournisseur. */
export const marginOf = (offer) => Math.round(offer.client_price - offer.supplier_price);

/**
 * Applique les filtres : chaque hôtel garde ses offres compatibles (pension, remboursable, confirmation immédiate),
 * la moins chère devient son « best ». Un hôtel sans offre compatible disparaît.
 */
export function filterHotels(items, f, sort) {
  const q = f.q.trim().toLowerCase();
  const max = Number(String(f.maxPrice).replace(',', '.')) || 0;
  const list = [];
  for (const h of items) {
    if (q && !`${h.name} ${h.city}`.toLowerCase().includes(q)) continue;
    if (f.minStars && h.stars < f.minStars) continue;
    if (f.promo && !h.promo && !h.offers.some((o) => o.client_base_price)) continue;
    if (f.freeChild && !h.free_child.length) continue;
    if (f.recommended && !h.recommended) continue;
    const offers = h.offers
      .filter((o) => (!f.board || boardKind(o) === f.board)
        && (!f.refundable || !o.not_refundable)
        && (!f.instant || !o.on_request)
        && (!max || o.client_price <= max))
      .sort((a, b) => a.client_price - b.client_price);
    if (!offers.length) continue;
    list.push({ ...h, offers, best: offers[0] });
  }
  const by = {
    price: (a, b) => a.best.client_price - b.best.client_price,
    'price-desc': (a, b) => b.best.client_price - a.best.client_price,
    discount: (a, b) => discountOf(b, b.best) - discountOf(a, a.best),
    stars: (a, b) => b.stars - a.stars || a.best.client_price - b.best.client_price,
    margin: (a, b) => marginOf(b.best) - marginOf(a.best),
  }[sort] ?? (() => 0);
  return list.sort(by);
}

const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** Voyageurs d'une recherche : « 2 adultes, 1 enfant (5 ans) · 1 chambre ». */
export function travellersLabel(rooms) {
  const adults = rooms.reduce((s, r) => s + r.adults, 0);
  const ages = rooms.flatMap((r) => r.childrenAges);
  return [
    plural(adults, 'adulte'),
    ages.length ? `${plural(ages.length, 'enfant')} (${ages.map((a) => `${a} ans`).join(', ')})` : null,
  ].filter(Boolean).join(', ') + ` · ${plural(rooms.length, 'chambre')}`;
}

const day = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const tnd = (n) => `${Math.round(n).toLocaleString('fr-FR')} TND`;

/** Lien vers la fiche de l'hôtel sur le site public, dates et voyageurs remplis. */
export function siteLink(siteUrl, hotel, search) {
  const p = new URLSearchParams({ checkIn: search.checkIn, checkOut: search.checkOut, name: hotel.name });
  // Même format que le site (encodeRooms) : « 2-5.8_2 » = 2 adultes + enfants de 5 et 8 ans, puis 2 adultes
  p.set('guests', search.rooms.map((r) => (r.childrenAges.length ? `${r.adults}-${r.childrenAges.join('.')}` : `${r.adults}`)).join('_'));
  return `${siteUrl}/hotels/${hotel.id}?${p}`;
}

/** Message prêt à envoyer au client (WhatsApp, e-mail). */
export function quoteText(hotel, offer, search, nights, link) {
  const stars = hotel.stars > 0 ? ` ${'★'.repeat(Math.min(hotel.stars, 5))}` : '';
  const free = freeChildLabel(hotel.free_child);
  return [
    `🏨 ${hotel.name}${stars} — ${hotel.city}`,
    `📅 ${day(search.checkIn)} → ${day(search.checkOut)} (${plural(nights, 'nuit')}) · ${travellersLabel(search.rooms)}`,
    `🛏️ ${offer.room_name}${offer.board_name ? ` · ${offer.board_name}` : ''}`,
    `💰 ${tnd(offer.client_price)}${offer.client_base_price ? ` au lieu de ${tnd(offer.client_base_price)}` : ''} pour tout le séjour`,
    free && `👶 ${free}`,
    offer.not_refundable ? '⚠️ Tarif non remboursable' : null,
    offer.on_request ? '⏳ Sous réserve de confirmation par l\'hôtel' : null,
    link && `👉 ${link}`,
  ].filter(Boolean).join('\n');
}
