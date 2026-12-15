import { useEffect, useMemo, useState } from 'react';
import {
  Archive, ArrowLeft, Bus, CheckCheck, Compass, Eye, HelpCircle, Hotel, Inbox, Mail, MailOpen,
  MessageCircle, Moon, Phone, Plane, Search, Sparkles, StickyNote, Trash2, Map as MapIcon,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Avatar from '@/components/ui/Avatar';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { removeMessage, updateMessage, useCounts, useMessages } from './messagesApi';
import './contact.css';

const SUBJECTS = {
  general: 'Question générale', hotels: 'Hôtels en Tunisie', omra: 'Omra', trips: 'Voyage organisé',
  flights: 'Vols', circuits: 'Circuits', transport: 'Location de bus',
};
const SUBJECT_ICON = { general: HelpCircle, hotels: Hotel, omra: Moon, trips: MapIcon, flights: Plane, circuits: Compass, transport: Bus };
const STATUS = { new: 'Nouveau', read: 'Lu', answered: 'Répondu', archived: 'Archivé' };
const STATUS_ICON = { new: Sparkles, read: Eye, answered: CheckCheck, archived: Archive };

function Subject({ code }) {
  const Icon = SUBJECT_ICON[code] ?? HelpCircle;
  return <span className={`cm-chip ${code}`}><Icon size={12} aria-hidden="true" />{SUBJECTS[code] ?? code}</span>;
}

/** « il y a 5 min », « hier », « 12/10/2026 » */
const ago = (iso) => {
  const d = new Date(String(iso).replace(' ', 'T'));
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.floor(m / 60)} h`;
  if (m < 2880) return 'hier';
  return d.toLocaleDateString('fr-FR');
};
const full = (iso) => new Date(String(iso).replace(' ', 'T')).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
/** Numéro tunisien à 8 chiffres : on ajoute 216 pour le lien WhatsApp */
const waNumber = (phone) => { const d = String(phone).replace(/\D/g, ''); return d.length === 8 ? `216${d}` : d.replace(/^00/, ''); };

function Detail({ msg, onClose, onChanged }) {
  const [notes, setNotes] = useState(msg.admin_notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setNotes(msg.admin_notes ?? ''); setError(''); }, [msg.id]);

  const run = async (fn) => { setBusy(true); setError(''); try { await fn(); onChanged?.(); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  const setStatus = (status) => run(() => updateMessage(msg.id, { status }));
  const saveNotes = () => run(() => updateMessage(msg.id, { admin_notes: notes }));
  const confirm = useConfirm();
  const del = async () => {
    if (!(await confirm({ title: 'Supprimer le message', confirmLabel: 'Supprimer', message: `Supprimer définitivement le message de ${msg.name} ?` }))) return;
    run(async () => { await removeMessage(msg.id); onClose(); });
  };

  return (
    <div className="cm-detail">
      <button className="cm-back" onClick={onClose}><ArrowLeft size={15} /> Retour</button>
      <div className="cm-head">
        <Avatar name={msg.name} size={44} />
        <div className="cm-who">
          <h2>{msg.name}</h2>
          <small>{full(msg.created_at)}</small>
        </div>
        <Subject code={msg.subject} />
      </div>

      <div className="cm-reach">
        {msg.phone && <a href={`tel:${msg.phone}`}><Phone size={14} /> {msg.phone}</a>}
        {msg.phone && <a className="wa" href={`https://wa.me/${waNumber(msg.phone)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} /> WhatsApp</a>}
        {msg.email && <a href={`mailto:${msg.email}?subject=${encodeURIComponent('Re: ' + SUBJECTS[msg.subject] + ' — Seif Tours')}`}><Mail size={14} /> {msg.email}</a>}
      </div>

      <div className="cm-body">{msg.message}</div>

      {error && <div className="alert bad">{error}</div>}
      <div className="cm-seg" role="group" aria-label="Statut">
        {Object.entries(STATUS).map(([k, v]) => {
          const Icon = STATUS_ICON[k];
          return (
            <button key={k} className={`${k} ${msg.status === k ? 'on' : ''}`} aria-pressed={msg.status === k} disabled={busy} onClick={() => msg.status !== k && setStatus(k)}>
              <Icon size={14} aria-hidden="true" />{v}
            </button>
          );
        })}
      </div>

      <div className="cm-notes">
        <label htmlFor="cm-notes"><StickyNote size={14} aria-hidden="true" /> Notes internes</label>
        <textarea id="cm-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Rappelé le… devis envoyé…" />
        <div className="cm-foot">
          <button className="cm-btn primary" disabled={busy || notes === (msg.admin_notes ?? '')} onClick={saveNotes}>Enregistrer les notes</button>
          <button className="cm-btn danger" disabled={busy} onClick={del}><Trash2 size={14} aria-hidden="true" /> Supprimer</button>
        </div>
        {msg.handled_by_name && <small className="cm-handled">Dernier traitement : {msg.handled_by_name}, {full(msg.handled_at)}</small>}
      </div>
    </div>
  );
}

export default function ContactMessagesPage() {
  const [status, setStatus] = useState('');             // '' = tous sauf archivés
  const [subject, setSubject] = useState('');
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 350); return () => clearTimeout(t); }, [q]);

  const { data, loading, error } = useMessages({ status, subject, q: dq, limit: 100 });
  const counts = useCounts().data;
  const items = data?.items ?? [];
  const open = useMemo(() => items.find((m) => m.id === openId) ?? null, [items, openId]);

  // Ouvrir un message « Nouveau » le marque comme lu
  const select = (m) => {
    setOpenId(m.id);
    if (m.status === 'new') updateMessage(m.id, { status: 'read' }).catch(() => {});
  };

  const tabs = [
    ['', 'Boîte de réception', Inbox, (counts?.new ?? 0) + (counts?.read ?? 0) + (counts?.answered ?? 0)],
    ['new', 'Nouveaux', Sparkles, counts?.new], ['read', 'Lus', MailOpen, counts?.read],
    ['answered', 'Répondus', CheckCheck, counts?.answered], ['archived', 'Archivés', Archive, counts?.archived],
  ];

  return (
    <div className="cm">
      <PageHeader
        title="Messages des clients"
        description={counts?.new ? `${counts.new} nouveau${counts.new > 1 ? 'x' : ''} message${counts.new > 1 ? 's' : ''} à traiter` : 'Demandes envoyées depuis la page Contact du site'}
      />

      <div className="cm-tabs" role="tablist">
        {tabs.map(([k, label, Icon, n]) => (
          <button key={k} role="tab" aria-selected={status === k} className={`cm-tab ${status === k ? 'on' : ''} ${k === 'new' ? 'new' : ''}`} onClick={() => { setStatus(k); setOpenId(null); }}>
            <Icon size={14} aria-hidden="true" />{label}{n ? <b>{n}</b> : null}
          </button>
        ))}
      </div>
      <div className="cm-tools">
        <label className="cm-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" placeholder="Nom, téléphone, e-mail, message" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Sujet">
          <option value="">Tous les sujets</option>
          {Object.entries(SUBJECTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error && <div className="alert bad">{error.message}</div>}

      <div className="cm-shell">
        <div className="cm-list" role="list">
          {loading && !data ? <div className="cm-empty">Chargement…</div>
            : items.length === 0 ? (
              <div className="cm-empty"><span className="cm-empty-ic"><Inbox size={22} /></span><h3>Aucun message</h3><p>Les messages envoyés depuis la page Contact du site apparaissent ici.</p></div>
            ) : items.map((m) => (
              <button key={m.id} role="listitem" className={`cm-item ${m.status === 'new' ? 'unread' : ''} ${m.id === openId ? 'sel' : ''}`} onClick={() => select(m)}>
                <Avatar name={m.name} size={34} />
                <div className="cm-item-main">
                  <div className="cm-row1"><strong>{m.name}</strong><time dateTime={m.created_at}>{ago(m.created_at)}</time></div>
                  <p className="cm-prev">{m.message}</p>
                  <div className="cm-tags">
                    <Subject code={m.subject} />
                    {status === '' && m.status === 'answered' && <span className="cm-chip answered"><CheckCheck size={12} aria-hidden="true" />Répondu</span>}
                  </div>
                </div>
              </button>
            ))}
        </div>

        {open ? <Detail msg={open} onClose={() => setOpenId(null)} />
          : <div className="cm-detail cm-empty cm-placeholder"><span className="cm-empty-ic"><Mail size={22} /></span><h3>Sélectionnez un message</h3><p>Le contenu et les boutons Appeler, WhatsApp et E-mail s'affichent ici.</p></div>}
      </div>
    </div>
  );
}
