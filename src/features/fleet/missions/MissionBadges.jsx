import { LIVE, liveState } from '../shared/liveState';

export default function MissionBadges({ m, now }) {
  const s = LIVE[liveState(m, now)] ?? LIVE.upcoming;
  return (
    <span className="badges">
      <span className={`badge ${s.cls}`}>{s.label}</span>
      {m.needs_control && <span className="badge warn">À contrôler</span>}
      {m.driver_report && !m.controlled && (
        <span className={`badge ${m.driver_report === 'done' ? 'ok' : 'bad'}`} title={m.driver_report_note || 'Compte rendu du chauffeur'}>
          Chauffeur : {m.driver_report === 'done' ? 'effectuée' : 'non effectuée'}
        </span>
      )}
      {!m.driver_report && m.driver_ack_at && m.status === 'planned' && <span className="badge teal" title="Le chauffeur a confirmé avoir vu la mission">Vue par le chauffeur</span>}
      {m.changes_count > 0 && <span className="badge info" title="Modifiée depuis sa création">Modifiée</span>}
    </span>
  );
}