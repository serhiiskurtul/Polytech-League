import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createTableTennisMatch, deleteTableTennisMatch } from '@/entities/sport/api/tabletennis.api';
import { createBadmintonMatch, deleteBadmintonMatch } from '@/entities/sport/api/badminton.api';
import styles from '../TournamentViewPage.module.css';

// Особисті матчі настільного тенісу та бадмінтону: гра до 2 виграних партій.
// Очки в таблиці (1 за перемогу) рахує бекенд після кожної зміни матчів.

type RacketSport = 'table_tennis' | 'badminton';

interface RacketMatchesPanelProps {
  sport: RacketSport;
  eventId: number;
  matches: any[];
  players: any[];
  isAdmin: boolean;
  onChanged: () => void;
}

const SCORES = ['2:0', '2:1', '1:2', '0:2'];

const playerName = (player: any, fallbackId: number | null | undefined, players: any[]) => {
  if (player) return `${player.firstName ?? ''} ${player.lastName ?? ''}`.trim();
  const p = players.find((x: any) => x.playerId === fallbackId);
  return p?.playerName ?? '—';
};

const RacketMatchesPanel: React.FC<RacketMatchesPanelProps> = ({ sport, eventId, matches, players, isAdmin, onChanged }) => {
  const placeLabel = sport === 'badminton' ? 'Корт' : 'Стіл';
  const [form, setForm] = useState({ round: 1, place: 1, player1Id: '', player2Id: '', score: '2:0' });
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const rows = (matches || [])
    .filter((m: any) => m.player1Id && m.player2Id)
    .map((m: any) => {
      const home = sport === 'badminton' ? m.homeScore : m.homeTeamScore;
      const away = sport === 'badminton' ? m.awayScore : m.awayTeamScore;
      return {
        id: m.id,
        round: parseInt(m.stage, 10) || 1,
        place: sport === 'badminton' ? m.courtNumber : m.tableNumber,
        player1Id: m.player1Id,
        player2Id: m.player2Id,
        player1Name: playerName(m.player1, m.player1Id, players),
        player2Name: playerName(m.player2, m.player2Id, players),
        home: home ?? 0,
        away: away ?? 0,
      };
    })
    .filter((r) => !filter || `${r.player1Name} ${r.player2Name}`.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => a.round - b.round || a.place - b.place);

  const handleAdd = async () => {
    const p1 = Number(form.player1Id);
    const p2 = Number(form.player2Id);
    if (!p1 || !p2) { toast.error('Оберіть обох гравців!'); return; }
    if (p1 === p2) { toast.error('Гравець не може грати сам проти себе!'); return; }

    const [home, away] = form.score.split(':').map(Number);
    const winnerId = home > away ? p1 : p2;

    setSaving(true);
    try {
      if (sport === 'badminton') {
        await createBadmintonMatch({
          eventId, player1Id: p1, player2Id: p2, homeScore: home, awayScore: away,
          winnerPlayerId: winnerId, stage: String(form.round), courtNumber: form.place, setsToWin: 2,
        });
      } else {
        await createTableTennisMatch({
          tournamentId: eventId, player1Id: p1, player2Id: p2, homeTeamScore: home, awayTeamScore: away,
          winnerId, stage: String(form.round), tableNumber: form.place, setsToWin: 2,
        });
      }
      toast.success('Матч додано!');
      setForm({ ...form, player1Id: '', player2Id: '', score: '2:0', place: form.place + 1 });
      onChanged();
    } catch (err) {
      console.error(err);
      toast.error('Помилка при додаванні матчу');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (matchId: number) => {
    if (!window.confirm('Видалити цей матч?')) return;
    try {
      if (sport === 'badminton') await deleteBadmintonMatch(matchId);
      else await deleteTableTennisMatch(matchId);
      toast.success('Матч видалено');
      onChanged();
    } catch (err) {
      console.error(err);
      toast.error('Помилка при видаленні матчу');
    }
  };

  const inputStyle: React.CSSProperties = { padding: '8px', borderRadius: '6px', border: '1px solid #ccc' };

  return (
    <div>
      {isAdmin && (
        <div style={{ background: '#f5f5f5', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
          <h3 style={{ marginTop: 0, marginBottom: '16px', color: '#111' }}>[Admin] Додати матч (до 2 виграних партій)</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}>
            <label style={{ display: 'flex', flexDirection: 'column', fontSize: '12px', color: '#666' }}>
              Тур
              <input type="number" min="1" value={form.round} onChange={(e) => setForm({ ...form, round: parseInt(e.target.value) || 1 })} style={{ ...inputStyle, width: '64px' }} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', fontSize: '12px', color: '#666' }}>
              {placeLabel}
              <input type="number" min="1" value={form.place} onChange={(e) => setForm({ ...form, place: parseInt(e.target.value) || 1 })} style={{ ...inputStyle, width: '64px' }} />
            </label>
            <select value={form.player1Id} onChange={(e) => setForm({ ...form, player1Id: e.target.value })} style={inputStyle}>
              <option value="">-- Гравець 1 --</option>
              {players.map((p: any) => <option key={`p1-${p.playerId}`} value={p.playerId}>{p.playerName}</option>)}
            </select>
            <select value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} style={inputStyle} title="Рахунок за партіями">
              {SCORES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={form.player2Id} onChange={(e) => setForm({ ...form, player2Id: e.target.value })} style={inputStyle}>
              <option value="">-- Гравець 2 --</option>
              {players.map((p: any) => <option key={`p2-${p.playerId}`} value={p.playerId}>{p.playerName}</option>)}
            </select>
            <button type="button" disabled={saving} onClick={handleAdd} style={{ padding: '8px 16px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Зберегти
            </button>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
            Рахунок — партії Гравця 1 : партії Гравця 2. За перемогу 1 очко, за поразку 0.
          </div>
        </div>
      )}

      <div style={{ marginBottom: '16px' }}>
        <input type="text" placeholder="Пошук за учасником..." value={filter} onChange={(e) => setFilter(e.target.value)} style={{ ...inputStyle, minWidth: '220px' }} />
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>Тур</th>
              <th>{placeLabel}</th>
              <th>Гравець 1</th>
              <th>Рахунок</th>
              <th>Гравець 2</th>
              {isAdmin && <th>Дії</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? rows.map((r) => (
              <tr key={r.id}>
                <td>{r.round}</td>
                <td>{r.place}</td>
                <td style={{ fontWeight: r.home > r.away ? 700 : 400 }}>
                  <Link to={`/players/${r.player1Id}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>{r.player1Name}</Link>
                </td>
                <td><strong>{r.home}:{r.away}</strong></td>
                <td style={{ fontWeight: r.away > r.home ? 700 : 400 }}>
                  <Link to={`/players/${r.player2Id}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>{r.player2Name}</Link>
                </td>
                {isAdmin && (
                  <td>
                    <button type="button" onClick={() => handleDelete(r.id)} title="Видалити матч" style={{ padding: '4px 8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                      <i className="fas fa-trash"></i>
                    </button>
                  </td>
                )}
              </tr>
            )) : (
              <tr><td colSpan={isAdmin ? 6 : 5}>{filter ? 'Матчі не знайдені за фільтром' : 'Ще немає зіграних матчів'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RacketMatchesPanel;
