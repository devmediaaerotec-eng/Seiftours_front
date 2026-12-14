import { useMemo, useState } from 'react';
import {
  Baby, BadgePercent, BedDouble, Building2, CalendarDays, Check, ChevronDown, Copy, ExternalLink, Hotel, Hourglass,
  MapPin, Minus, Plus, RotateCcw, Search, Star, ThumbsUp, TrendingUp, Users, X,
} from 'lucide-react';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import Segmented from '@/components/ui/Segmented';
import Spinner from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import StatCards from '@/features/fleet/shared/StatCards';
import { cn } from '@/lib/cn';
import { errText } from '@/lib/errors';
import { addDays, todayYmd } from '@/lib/format';
import {
  BOARDS, EMPTY_FILTERS, SORTS, discountOf, filterHotels, freeChildLabel, marginOf, quoteText, siteLink, travellersLabel,
} from './model';
import { useHotelCatalog, useHotelSearch } from './resource';

// Le serveur donne l'adresse du site (PUBLIC_SITE_URL) ; sinon celle du site en ligne
const DEFAULT_SITE = 'https://seiftours-public-front.vercel.app';
const PAGE = 30;
const tnd = (n) => `${Math.round(n).toLocaleString('fr-FR')} TND`;

/* ------------------------------------------------------------------ */
/*  Formulaire : destination, dates, chambres                          */
/* ------------------------------------------------------------------ */
function RoomsEditor({ rooms, onChange }) {
  const set = (i, room) => onChange(rooms.map((r, j) => (j === i ? room : r)));
  return (
    <div className="space-y-2">
      {rooms.map((r, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200/70">
          <span className="w-20 font-medium text-slate-700">Chambre {i + 1}</span>
          <label className="flex items-center gap-1.5 text-slate-600">
            <Users className="size-4 text-slate-400" />
            <select className="h-8 w-16 py-0" value={r.adults} onChange={(e) => set(i, { ...r, adults: Number(e.target.value) })}
                    aria-label={`Adultes, chambre ${i + 1}`}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            adulte{r.adults > 1 ? 's' : ''}
          </label>
          {r.childrenAges.map((age, k) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full bg-white py-0.5 pl-2 pr-1 ring-1 ring-slate-200">
              <Baby className="size-3.5 text-slate-400" />
              <select className="h-7 w-16 border-0 py-0 pl-1 shadow-none ring-0" value={age} aria-label={`Âge de l'enfant ${k + 1}`}
                      onChange={(e) => set(i, { ...r, childrenAges: r.childrenAges.map((a, x) => (x === k ? Number(e.target.value) : a)) })}>
                {Array.from({ length: 18 }, (_, a) => <option key={a} value={a}>{a} ans</option>)}
              </select>
              <button type="button" className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => set(i, { ...r, childrenAges: r.childrenAges.filter((_, x) => x !== k) })} aria-label="Retirer l'enfant">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {r.childrenAges.length < 4 && (
            <button type="button" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700"
                    onClick={() => set(i, { ...r, childrenAges: [...r.childrenAges, 6] })}>
              <Plus className="size-3.5" /> Enfant
            </button>
          )}
          {rooms.length > 1 && (
            <button type="button" className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    onClick={() => onChange(rooms.filter((_, j) => j !== i))} aria-label={`Retirer la chambre ${i + 1}`}>
              <Minus className="size-4" />
            </button>
          )}
        </div>
      ))}
      {rooms.length < 5 && (
        <button type="button" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700"
                onClick={() => onChange([...rooms, { adults: 2, childrenAges: [] }])}>
          <Plus className="size-3.5" /> Ajouter une chambre
        </button>
      )}
    </div>
  );
}

function SearchForm({ catalog, loading, onSearch }) {
  const today = todayYmd();
  const [cityId, setCityId] = useState('');
  const [checkIn, setCheckIn] = useState(addDays(today, 1));
  const [checkOut, setCheckOut] = useState(addDays(today, 4));
  const [rooms, setRooms] = useState([{ adults: 2, childrenAges: [] }]);
  const nights = Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000);
  const valid = checkIn >= today && nights >= 1 && nights <= 30;

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (valid) onSearch({ checkIn, checkOut, rooms, cityId: cityId ? Number(cityId) : null }); }}
      className="mb-5 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5"
    >
      <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-end">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="flex items-center gap-1.5 font-medium text-slate-700"><MapPin className="size-4 text-slate-400" /> Destination</span>
          <select value={cityId} onChange={(e) => setCityId(e.target.value)}>
            <option value="">Toute la Tunisie ({catalog?.hotels.length ?? '…'} hôtels)</option>
            {catalog?.cities.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.count})</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="flex items-center gap-1.5 font-medium text-slate-700"><CalendarDays className="size-4 text-slate-400" /> Arrivée</span>
          <input type="date" min={today} value={checkIn} onChange={(e) => {
            const v = e.target.value;
            setCheckIn(v);
            if (v && checkOut <= v) setCheckOut(addDays(v, 1));
          }} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="flex items-center justify-between font-medium text-slate-700">
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-slate-400" /> Départ</span>
            {nights >= 1 && <span className="text-xs font-normal text-slate-500">{nights} nuit{nights > 1 ? 's' : ''}</span>}
          </span>
          <input type="date" min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </label>
        <Button type="submit" size="lg" loading={loading} disabled={!valid || !catalog}>
          <Search className="size-4" /> Rechercher
        </Button>
      </div>
      <div className="mt-3">
        <RoomsEditor rooms={rooms} onChange={setRooms} />
      </div>
      {!valid && <p className="mt-2 text-xs text-red-600">Choisissez une arrivée à partir d'aujourd'hui et un séjour de 1 à 30 nuits.</p>}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/*  Résultats                                                          */
/* ------------------------------------------------------------------ */
function Chip({ on, onClick, icon: Icon, children, tone = 'brand' }) {
  const active = { brand: 'bg-brand-600 text-white ring-brand-600', red: 'bg-red-500 text-white ring-red-500', green: 'bg-emerald-600 text-white ring-emerald-600' }[tone];
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
            className={cn('inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium ring-1 ring-inset transition',
              on ? active : 'bg-white text-slate-600 ring-slate-200 hover:text-slate-900')}>
      <Icon className="size-3.5" /> {children}
    </button>
  );
}

function Conditions({ offer }) {
  return (
    <span className="flex flex-wrap gap-1">
      {offer.not_refundable
        ? <Badge tone="bad">Non remboursable</Badge>
        : offer.cancellation_deadline && <Badge tone="ok">Annulation gratuite → {offer.cancellation_deadline.slice(0, 5)}</Badge>}
      {offer.on_request && <Badge tone="warn">Sur demande</Badge>}
      {offer.min_stay > 1 && <Badge tone="muted">Min. {offer.min_stay} nuits</Badge>}
    </span>
  );
}

function HotelRow({ hotel, search, nights, siteUrl }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const { best } = hotel;
  const discount = discountOf(hotel, best);
  const free = freeChildLabel(hotel.free_child);
  const link = siteLink(siteUrl, hotel, search);

  const copy = async (offer) => {
    try {
      await navigator.clipboard.writeText(quoteText(hotel, offer, search, nights, link));
      toast.success('Offre copiée : collez-la dans WhatsApp ou un e-mail.');
    } catch {
      toast.error('Copie impossible dans ce navigateur.');
    }
  };

  return (
    <li className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/70">
      <div className="flex flex-col gap-4 p-3 sm:flex-row sm:p-4">
        <div className="relative h-36 shrink-0 self-start overflow-hidden rounded-lg bg-slate-100 sm:h-28 sm:w-44">
          {hotel.image
            ? <img src={hotel.image} alt="" loading="lazy" className="size-full object-cover" />
            : <Building2 className="m-auto mt-12 size-8 text-slate-300" />}
          <div className="absolute left-0 top-2 flex flex-col gap-1">
            {discount > 0 && <span className="rounded-r-md bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">-{Math.round(discount)} %</span>}
            {free && <span className="rounded-r-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">Enfant gratuit</span>}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-base font-semibold text-slate-900">{hotel.name}</h3>
            {hotel.stars > 0 ? (
              <span className="flex" aria-label={`${hotel.stars} étoiles`}>
                {Array.from({ length: Math.min(hotel.stars, 5) }, (_, i) => <Star key={i} className="size-3.5 fill-gold-500 text-gold-500" />)}
              </span>
            ) : <Badge tone="muted">Non classé</Badge>}
            {hotel.recommended > 0 && <Badge tone="ok"><ThumbsUp className="size-3" /> Recommandé MyGo</Badge>}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-slate-500"><MapPin className="size-3.5" /> {hotel.city}</p>
          {hotel.promo?.title && <p className="mt-1.5 text-[13px] font-medium text-amber-700">{hotel.promo.title}</p>}
          {free && <p className="mt-1 flex items-center gap-1 text-[13px] font-medium text-emerald-700"><Baby className="size-3.5" /> {free}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
            <BedDouble className="size-4 text-slate-400" />
            <span className="font-medium">{best.room_name}</span>
            {best.board_name && <Badge tone="teal">{best.board_name}</Badge>}
            <Conditions offer={best} />
          </p>
          {!!hotel.facilities.length && <p className="mt-1.5 text-xs text-slate-400">{hotel.facilities.slice(0, 4).join(' · ')}</p>}
        </div>

        <div className="flex shrink-0 flex-row items-end justify-between gap-3 border-t border-slate-100 pt-3 sm:w-52 sm:flex-col sm:border-0 sm:pt-0">
          <div className="sm:text-right">
            {best.client_base_price && <p className="text-xs text-slate-400 line-through">{tnd(best.client_base_price)}</p>}
            <p className="text-xl font-bold text-brand-700">{tnd(best.client_price)}</p>
            <p className="text-xs text-slate-500">{nights} nuit{nights > 1 ? 's' : ''} · {tnd(best.client_price / nights)}/nuit</p>
            <p className="mt-1 text-xs text-slate-500">Coût {tnd(best.supplier_price)} · <span className="font-semibold text-emerald-700">marge {tnd(marginOf(best))}</span></p>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button size="sm" onClick={() => copy(best)}><Copy className="size-3.5" /> Copier l'offre</Button>
            <a href={link} target="_blank" rel="noreferrer" title="Voir sur le site"
               className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 hover:text-slate-900">
              <ExternalLink className="size-4" />
            </a>
          </div>
        </div>
      </div>

      {hotel.offers.length > 1 && (
        <>
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
                  className="flex w-full items-center justify-center gap-1 border-t border-slate-100 bg-slate-50/60 py-2 text-[13px] font-medium text-slate-600 hover:text-slate-900">
            {open ? 'Masquer' : `Voir les ${hotel.offers.length} offres`}
            <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
          </button>
          {open && (
            <div className="overflow-x-auto border-t border-slate-100">
              <table className="w-full text-[13px]">
                <thead className="bg-slate-50 text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Chambre</th>
                    <th className="px-4 py-2 font-medium">Pension</th>
                    <th className="px-4 py-2 font-medium">Conditions</th>
                    <th className="px-4 py-2 text-right font-medium">Coût</th>
                    <th className="px-4 py-2 text-right font-medium">Prix client</th>
                    <th className="px-4 py-2 text-right font-medium">Marge</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hotel.offers.map((o, i) => (
                    <tr key={i} className={i === 0 ? 'bg-brand-50/40' : undefined}>
                      <td className="px-4 py-2 font-medium text-slate-800">{o.room_name}</td>
                      <td className="px-4 py-2 text-slate-600">{o.board_name}</td>
                      <td className="px-4 py-2"><Conditions offer={o} /></td>
                      <td className="whitespace-nowrap px-4 py-2 text-right text-slate-500">{tnd(o.supplier_price)}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right font-semibold text-slate-900">
                        {o.client_base_price && <span className="mr-1.5 text-xs font-normal text-slate-400 line-through">{tnd(o.client_base_price)}</span>}
                        {tnd(o.client_price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-right text-emerald-700">{tnd(marginOf(o))}</td>
                      <td className="px-4 py-2 text-right">
                        <button type="button" onClick={() => copy(o)} title="Copier cette offre"
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-700">
                          <Copy className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function HotelSearchPage() {
  const catalog = useHotelCatalog();
  const searchMutation = useHotelSearch();
  const [search, setSearch] = useState(null);       // dernière recherche envoyée
  const [f, setF] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState('price');
  const [shown, setShown] = useState(PAGE);
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setShown(PAGE); };

  const run = (s) => { setSearch(s); setShown(PAGE); searchMutation.mutate(s); };
  const data = searchMutation.data;
  const items = useMemo(() => data?.items ?? [], [data]);
  const list = useMemo(() => filterHotels(items, f, sort), [items, f, sort]);
  const siteUrl = catalog.data?.public_site_url || DEFAULT_SITE;
  const filtered = JSON.stringify(f) !== JSON.stringify(EMPTY_FILTERS);

  const all = useMemo(() => filterHotels(items, EMPTY_FILTERS, 'price'), [items]);
  const stats = [
    { label: 'Hôtels disponibles', value: data ? all.length : null, icon: Hotel },
    { label: 'Prix le plus bas', value: all[0] ? tnd(all[0].best.client_price) : data ? '—' : null, icon: TrendingUp, tone: 'ok' },
    { label: 'En promotion', value: data ? all.filter((h) => discountOf(h, h.best) > 0).length : null, icon: BadgePercent, tone: 'bad',
      onClick: () => set('promo', !f.promo), active: f.promo },
    { label: 'Enfant gratuit', value: data ? all.filter((h) => h.free_child.length).length : null, icon: Baby, tone: 'ok',
      onClick: () => set('freeChild', !f.freeChild), active: f.freeChild },
  ];

  return (
    <>
      <PageHeader
        title="Recherche hôtels"
        description="Tarifs MyGo en direct avec votre marge : comparez, filtrez et envoyez la meilleure offre au client."
      />

      {catalog.isError && <Alert tone="bad" className="mb-4">{errText(catalog.error)}</Alert>}
      <SearchForm catalog={catalog.data} loading={searchMutation.isPending} onSearch={run} />
      {searchMutation.isError && <Alert tone="bad" className="mb-4">{errText(searchMutation.error)}</Alert>}

      {!search && (
        <EmptyState icon={Search} title="Lancez une recherche"
                    text="Choisissez les dates et les voyageurs du client : les prix affichés incluent votre marge, comme sur le site." />
      )}

      {search && searchMutation.isPending && (
        <div className="flex flex-col items-center gap-3 py-16 text-sm text-slate-500">
          <Spinner /> Interrogation de MyGo pour {travellersLabel(search.rooms)}… (environ 10 secondes)
        </div>
      )}

      {data && !searchMutation.isPending && (
        <>
          <StatCards items={stats} />

          {/* Filtres : une ligne, appliqués instantanément sur les résultats */}
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
            <div className="relative min-w-48 flex-1 sm:max-w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input type="search" className="h-8 pl-9 text-[13px]" placeholder="Hôtel ou ville" value={f.q}
                     onChange={(e) => set('q', e.target.value)} />
            </div>
            <Segmented size="sm" value={f.minStars} onChange={(v) => set('minStars', v)}
                       options={[[0, 'Toutes'], [3, '3★+'], [4, '4★+'], [5, '5★']]} />
            <select className="h-8 w-auto py-0 text-[13px]" value={f.board} onChange={(e) => set('board', e.target.value)} aria-label="Pension">
              {BOARDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <input inputMode="numeric" className="h-8 w-32 text-[13px]" placeholder="Budget max TND" value={f.maxPrice}
                   onChange={(e) => set('maxPrice', e.target.value.replace(/[^\d.,]/g, ''))} aria-label="Budget maximum en TND" />
            <Chip on={f.promo} onClick={() => set('promo', !f.promo)} icon={BadgePercent} tone="red">Promotions</Chip>
            <Chip on={f.freeChild} onClick={() => set('freeChild', !f.freeChild)} icon={Baby} tone="green">Enfant gratuit</Chip>
            <Chip on={f.refundable} onClick={() => set('refundable', !f.refundable)} icon={Check}>Remboursable</Chip>
            <Chip on={f.instant} onClick={() => set('instant', !f.instant)} icon={Hourglass}>Confirmation immédiate</Chip>
            <Chip on={f.recommended} onClick={() => set('recommended', !f.recommended)} icon={ThumbsUp}>Recommandés</Chip>
            {filtered && (
              <button type="button" onClick={() => { setF(EMPTY_FILTERS); setShown(PAGE); }}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-500 hover:text-slate-900">
                <RotateCcw className="size-3.5" /> Réinitialiser
              </button>
            )}
            <div className="ml-auto flex items-center gap-2 text-[13px] text-slate-500">
              Trier
              <Segmented size="sm" className="whitespace-nowrap" value={sort} onChange={setSort} options={SORTS} />
            </div>
          </div>

          <p className="mb-3 text-[13px] text-slate-500">
            <strong className="text-slate-900">{list.length}</strong> hôtel{list.length > 1 ? 's' : ''}
            {filtered ? ` sur ${all.length}` : ''} · {data.nights} nuit{data.nights > 1 ? 's' : ''} · {travellersLabel(search.rooms)}
          </p>

          {list.length === 0 ? (
            <EmptyState icon={Hotel} title="Aucun hôtel ne correspond"
                        text="Élargissez les filtres (pension, budget, étoiles) ou changez les dates." />
          ) : (
            <>
              <ul className="space-y-3">
                {list.slice(0, shown).map((h) => (
                  <HotelRow key={h.id} hotel={h} search={search} nights={data.nights} siteUrl={siteUrl} />
                ))}
              </ul>
              {shown < list.length && (
                <div className="mt-5 text-center">
                  <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
                    Afficher plus ({list.length - shown})
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
