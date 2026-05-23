// Marrow — a quiet ledger.
// Full app: today (morning ritual + week), protocols, plants, arc.
// Data persists to localStorage. No accounts, no network, no sync.

const { useState, useEffect, useRef } = React;

// ───────────────────────────────────────────────────────────────
// Storage hook
// ───────────────────────────────────────────────────────────────
function useStored(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) return JSON.parse(raw);
    } catch {}
    return typeof initial === 'function' ? initial() : initial;
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }, [key, val]);
  return [val, setVal];
}

// ───────────────────────────────────────────────────────────────
// Date helpers
// ───────────────────────────────────────────────────────────────
function toRoman(num) {
  if (num <= 0) return '';
  const map = [
    ['m', 1000], ['cm', 900], ['d', 500], ['cd', 400],
    ['c', 100], ['xc', 90], ['l', 50], ['xl', 40],
    ['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1],
  ];
  let r = '', n = num;
  for (const [s, v] of map) { while (n >= v) { r += s; n -= v; } }
  return r;
}
const DAY_NAMES = ['sun','mon','tue','wed','thu','fri','sat'];
const MONTH_NAMES = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function dateLineRoman(d) {
  return `${DAY_NAMES[d.getDay()]} · ${toRoman(d.getMonth()+1)} · ${toRoman(d.getDate())} · ${toRoman(d.getFullYear())}`;
}
function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
function parseKey(k) {
  const [y,m,d] = k.split('-').map(Number);
  return new Date(y, m-1, d);
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate()+n); return x; }
function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function sameDay(a,b) { return dateKey(a) === dateKey(b); }
function shortStamp(d) {
  return `${MONTH_NAMES[d.getMonth()]} · ${toRoman(d.getDate())}`;
}

// ───────────────────────────────────────────────────────────────
// Editable — single-line contentEditable. Commits on blur/Enter.
// ───────────────────────────────────────────────────────────────
function Editable({ value, onChange, className, style, placeholder, autoFocus, multiline }) {
  const ref = useRef(null);
  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
      const r = document.createRange();
      r.selectNodeContents(ref.current);
      r.collapse(false);
      const s = window.getSelection();
      s.removeAllRanges(); s.addRange(r);
    }
  }, [autoFocus]);
  return (
    <span
      ref={ref}
      className={className}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onBlur={(e) => onChange(e.currentTarget.textContent)}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.textContent = String(value ?? ''); e.currentTarget.blur(); }
      }}
      style={{
        outline: 'none', cursor: 'text', borderRadius: 2,
        padding: '0 2px', margin: '0 -2px',
        ...style,
      }}
    >{value}</span>
  );
}

// ───────────────────────────────────────────────────────────────
// Shared chrome — top date strip, bottom tab bar
// ───────────────────────────────────────────────────────────────
function TopStrip({ left, right }) {
  return (
    <div className="mw-datestrip" style={{ paddingTop: 18 }}>
      <span>{left}</span>
      <span className="dot">·</span>
      <span>{right}</span>
    </div>
  );
}

function TabBar({ active, onChange }) {
  const tabs = [
    { id: 'today', label: 'today', glyph: '☉' },
    { id: 'protocols', label: 'protocols', glyph: '℞' },
    { id: 'plants', label: 'plants', glyph: '✿' },
    { id: 'arc', label: 'arc', glyph: '∞' },
  ];
  return (
    <div className="mw-tabbar" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={t.id === active}
          className={'tab' + (t.id === active ? ' active' : '')}
          onClick={() => onChange(t.id)}
        >
          <span className="glyph">{t.glyph}</span>
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Bristol glyphs (from the design)
// ───────────────────────────────────────────────────────────────
function BristolGlyph({ kind }) {
  const c = 'var(--ink-2)';
  const s = { width: 26, height: 26 };
  const C = (cx, cy, r) => <circle cx={cx} cy={cy} r={r} fill={c} />;
  switch (kind) {
    case 'lumps':   return <svg viewBox="0 0 26 26" style={s}>{C(7,9,3.2)}{C(14,7,2.6)}{C(20,10,3)}{C(9,17,2.8)}{C(17,17,3.2)}</svg>;
    case 'lumpy':   return <svg viewBox="0 0 26 26" style={s}><ellipse cx="13" cy="13" rx="9" ry="5" fill="none" stroke={c} strokeWidth="1.2"/><circle cx="9" cy="13" r="1.6" fill={c}/><circle cx="13" cy="13" r="1.6" fill={c}/><circle cx="17" cy="13" r="1.6" fill={c}/></svg>;
    case 'cracked': return <svg viewBox="0 0 26 26" style={s}><rect x="3" y="10" width="20" height="6" rx="3" fill={c}/><line x1="8" y1="10" x2="8" y2="16" stroke="var(--paper)" strokeWidth="0.7"/><line x1="13" y1="10" x2="13" y2="16" stroke="var(--paper)" strokeWidth="0.7"/><line x1="18" y1="10" x2="18" y2="16" stroke="var(--paper)" strokeWidth="0.7"/></svg>;
    case 'smooth':  return <svg viewBox="0 0 26 26" style={s}><rect x="2" y="11" width="22" height="4" rx="2" fill={c}/></svg>;
    case 'soft':    return <svg viewBox="0 0 26 26" style={s}><ellipse cx="9" cy="13" rx="6" ry="3" fill={c}/><ellipse cx="18" cy="13" rx="4" ry="2.4" fill={c}/></svg>;
    case 'mushy':   return <svg viewBox="0 0 26 26" style={s}><ellipse cx="13" cy="13" rx="10" ry="2.6" fill={c} opacity="0.9"/></svg>;
    case 'liquid':  return <svg viewBox="0 0 26 26" style={s}><ellipse cx="13" cy="13" rx="11" ry="1.8" fill={c} opacity="0.6"/><ellipse cx="13" cy="13" rx="7" ry="0.9" fill={c} opacity="0.9"/></svg>;
    default: return null;
  }
}
const BRISTOL = [
  { r: 'I',   shape: 'lumps'   },
  { r: 'II',  shape: 'lumpy'   },
  { r: 'III', shape: 'cracked' },
  { r: 'IV',  shape: 'smooth'  },
  { r: 'V',   shape: 'soft'    },
  { r: 'VI',  shape: 'mushy'   },
  { r: 'VII', shape: 'liquid'  },
];

const ENERGY_WORDS = ['clear','foggy','heavy','light','scattered','settled','depleted','ready'];

// ───────────────────────────────────────────────────────────────
// 1 · Today — morning ritual capture + this week + welcome back
// ───────────────────────────────────────────────────────────────
function emptyEntry() {
  return { tongue: '', bristol: null, energy: [], notes: '' };
}

function TodayScreen({ entries, setEntries, currentDate, setCurrentDate, onOpenPlants }) {
  const key = dateKey(currentDate);
  const entry = entries[key] || emptyEntry();
  const patch = (p) => {
    setEntries((e) => ({ ...e, [key]: { ...emptyEntry(), ...(e[key] || {}), ...p } }));
  };
  const toggleEnergy = (w) => {
    const set = new Set(entry.energy);
    if (set.has(w)) set.delete(w); else set.add(w);
    patch({ energy: Array.from(set) });
  };

  const isToday = sameDay(currentDate, new Date());
  const isFuture = startOfDay(currentDate) > startOfDay(new Date());

  // Welcome back: only show on "today" if last filled-in entry is > 7 days ago.
  const filledKeys = Object.keys(entries).filter((k) => {
    const e = entries[k];
    return e && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim()));
  }).sort();
  const lastFilled = filledKeys.length ? parseKey(filledKeys[filledKeys.length-1]) : null;
  const gapDays = lastFilled ? Math.floor((startOfDay(new Date()) - startOfDay(lastFilled)) / 86400000) : null;
  const showWelcomeBack = isToday && (!entries[key] || !filledKeys.includes(key)) && gapDays != null && gapDays >= 7;

  return (
    <div className="mw-screen">
      <TopStrip left={dateLineRoman(currentDate)} right={isToday ? 'today' : (isFuture ? 'ahead' : 'past')} />
      <div style={{ height: 6 }} />
      <div className="mw-daynav">
        <button onClick={() => setCurrentDate(addDays(currentDate, -1))} aria-label="previous day">‹ prev</button>
        <span style={{ flex: 1, textAlign: 'center' }} className={isToday ? 'now' : ''}>
          {isToday ? 'today' : `${shortStamp(currentDate)}`}
        </span>
        <button
          onClick={() => setCurrentDate(addDays(currentDate, 1))}
          disabled={isFuture}
          style={{ opacity: isFuture ? 0.3 : 1 }}
          aria-label="next day"
        >next ›</button>
      </div>

      {showWelcomeBack && (
        <div style={{ padding: '20px 0 8px' }}>
          <div className="mw-welcome-banner">
            <div className="mw-eyebrow">{toRoman(gapDays)} days · no count kept</div>
            <div style={{
              marginTop: 8, fontFamily: 'var(--display)', fontSize: 22, lineHeight: 1.15,
              color: 'var(--ink)',
            }}>The page held itself open.</div>
            <div style={{ marginTop: 10 }} className="mw-quote">
              "There are seasons for tending, and seasons for being tended to. Both are practice."
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: '14px 28px 0' }}>
        <div className="mw-eyebrow">morning · attendance</div>
        <h1 className="mw-title">A quiet attendance.</h1>
      </div>

      {/* TONGUE */}
      <div style={{ padding: '22px 28px 18px' }}>
        <div className="mw-section-h">tongue</div>
        <div style={{ marginTop: 12 }}>
          <div className="mw-tongue">
            <div className="cross" />
            <div className="guide" />
            <div style={{
              position: 'absolute', top: 10, left: 12,
              fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
              color: 'var(--ink-3)', textTransform: 'uppercase',
            }}>plate · {shortStamp(currentDate)}</div>
            <div style={{
              position: 'absolute', bottom: 10, right: 12,
              fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em',
              color: 'var(--ink-3)', textTransform: 'uppercase',
            }}>describe below</div>
          </div>
          <textarea
            className="mw-textarea"
            style={{ marginTop: 10, minHeight: 70 }}
            placeholder="scalloped edges, coating thickness, colour, moisture…"
            value={entry.tongue}
            onChange={(e) => patch({ tongue: e.target.value })}
          />
        </div>
      </div>

      {/* STOOL · BRISTOL */}
      <div style={{ padding: '6px 28px 18px' }}>
        <div className="mw-section-h">stool · bristol</div>
        <div style={{
          marginTop: 12,
          display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0,
          border: '0.5px solid var(--rule)',
          background: 'var(--paper)',
        }}>
          {BRISTOL.map((b, i) => {
            const on = entry.bristol === b.r;
            return (
              <button
                key={b.r}
                type="button"
                onClick={() => patch({ bristol: on ? null : b.r })}
                className={'mw-bristol-cell mw-chip-btn' + (on ? ' on' : '')}
                style={{
                  borderRight: i < 6 ? '0.5px solid var(--rule)' : 'none',
                  cursor: 'pointer',
                }}
                aria-pressed={on}
              >
                <BristolGlyph kind={b.shape} />
                <div className="roman">{b.r}</div>
              </button>
            );
          })}
        </div>
        {entry.bristol && (
          <div style={{
            marginTop: 10, fontFamily: 'var(--serif)', fontStyle: 'italic',
            fontSize: 15, color: 'var(--ink-2)',
          }}>
            {({
              'I': 'separate hard lumps, like nuts — hard to pass.',
              'II': 'sausage-shaped but lumpy.',
              'III': 'sausage-shape with cracks on the surface.',
              'IV': 'smooth, complete, easy.',
              'V': 'soft blobs with clear-cut edges.',
              'VI': 'fluffy pieces, ragged edges, mushy.',
              'VII': 'watery — no solid pieces.',
            })[entry.bristol]}
          </div>
        )}
      </div>

      {/* ENERGY */}
      <div style={{ padding: '6px 28px 24px' }}>
        <div className="mw-section-h">energy on waking</div>
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ENERGY_WORDS.map((w) => {
            const on = entry.energy.includes(w);
            return (
              <button
                key={w}
                type="button"
                onClick={() => toggleEnergy(w)}
                className={'mw-chip mw-chip-btn' + (on ? ' on' : '')}
                aria-pressed={on}
              >{w}</button>
            );
          })}
        </div>
      </div>

      {/* NOTES */}
      <div style={{ padding: '0 28px 24px' }}>
        <div className="mw-section-h">a line, if any</div>
        <textarea
          className="mw-textarea"
          style={{ marginTop: 12 }}
          placeholder="weather, dreams, a thought as you woke…"
          value={entry.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </div>

      {/* footer caption */}
      <div style={{
        padding: '6px 28px 8px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderTop: '0.5px solid var(--rule)', marginTop: 6,
      }}>
        <span className="mw-caption">no streak · saved on its own</span>
        <span className="mw-caption">{entriesFilledThisWeek(entries)} of seven this week</span>
      </div>

      <ThisWeek entries={entries} currentDate={currentDate} />
    </div>
  );
}

function entriesFilledThisWeek(entries) {
  const now = startOfDay(new Date());
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const k = dateKey(addDays(now, -i));
    const e = entries[k];
    if (e && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim()))) count++;
  }
  return toRoman(count) || '—';
}

// "this week" synthesis (read-only)
function ThisWeek({ entries, currentDate }) {
  const now = startOfDay(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, -6 + i));
  const present = days.filter((d) => {
    const e = entries[dateKey(d)];
    return e && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length));
  });

  // top energy words this week
  const tally = {};
  days.forEach((d) => {
    const e = entries[dateKey(d)] || {};
    (e.energy || []).forEach((w) => { tally[w] = (tally[w] || 0) + 1; });
  });
  const topEnergy = Object.entries(tally).sort((a,b) => b[1]-a[1]).slice(0, 3);

  return (
    <div style={{ padding: '28px 28px 36px', borderTop: '0.5px solid var(--rule)', marginTop: 14 }}>
      <div className="mw-eyebrow">a quiet weekly note</div>
      <h2 className="mw-title" style={{ fontSize: 24 }}>What the week has been saying.</h2>

      <div style={{ marginTop: 18 }} className="mw-section-h">observed</div>
      {present.length === 0 ? (
        <div style={{ marginTop: 14 }} className="mw-obs">
          Nothing logged this week yet. The week is waiting.
        </div>
      ) : (
        <>
          <div style={{ marginTop: 14 }} className="mw-obs">
            {toRoman(present.length)} of seven mornings have been attended to so far this week.
          </div>
          {topEnergy.length > 0 && (
            <div style={{ marginTop: 16 }} className="mw-obs">
              {topEnergy.map(([w, n], i) => (
                <span key={w}>
                  <em>{w}</em>{n > 1 ? ` (×${toRoman(n)})` : ''}{i < topEnergy.length - 1 ? ' · ' : ''}
                </span>
              ))}
              {' '}have been the words that came back.
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: 22 }} className="mw-section-h">the seven days</div>
      <div style={{ marginTop: 10 }}>
        {days.slice().reverse().map((d) => {
          const e = entries[dateKey(d)] || {};
          const filled = (e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim());
          return (
            <div key={dateKey(d)} className="mw-listrow" style={{ gridTemplateColumns: '70px 1fr auto' }}>
              <span className="mw-caption">{DAY_NAMES[d.getDay()]} · {toRoman(d.getDate())}</span>
              <span style={{ fontFamily: 'var(--serif)', fontSize: 14, fontStyle: 'italic', color: 'var(--ink-2)' }}>
                {filled
                  ? [
                      e.bristol ? `bristol ${e.bristol}` : null,
                      (e.energy && e.energy.length) ? e.energy.slice(0, 3).join(', ') : null,
                      (e.tongue && e.tongue.trim()) ? 'tongue noted' : null,
                    ].filter(Boolean).join(' · ')
                  : <span style={{ opacity: 0.5 }}>—</span>}
              </span>
              <span className="mw-caption" style={{ opacity: filled ? 1 : 0.4 }}>
                {filled ? '✓' : ' '}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 2 · Protocols — editable
// ───────────────────────────────────────────────────────────────
const DEFAULT_PROTOCOLS = [
  { id: 'p1', name: 'Marshmallow tea',           dose: '1 tsp root · cold infusion',  cadence: 'daily, morning',         day: 21, of: '',  taken: false },
  { id: 'p2', name: 'Bitters',                   dose: '15 drops · gentian compound', cadence: '15 min before meals',    day: 41, of: '',  taken: false },
  { id: 'p3', name: 'Rose infusion',             dose: '2 tsp petals',                cadence: 'evenings',               day: 9,  of: '',  taken: false },
  { id: 'p4', name: 'Oregon grape root tincture', dose: '30 drops · 2× daily',        cadence: 'with breakfast & lunch', day: 6,  of: 14,  taken: false },
  { id: 'p5', name: 'Chew each bite',            dose: '20 ×',                        cadence: 'every meal',             day: 41, of: '',  taken: false },
  { id: 'p6', name: 'Cherries',                  dose: '20 fruit',                    cadence: 'with afternoon tea',     day: 12, of: '',  taken: false },
];

function ProtocolsScreen({ items, setItems }) {
  const [newlyAddedId, setNewlyAddedId] = useState(null);

  const patch = (id, p) => setItems((xs) => xs.map((x) => x.id === id ? { ...x, ...p } : x));
  const remove = (id) => setItems((xs) => xs.filter((x) => x.id !== id));
  const add = () => {
    const id = 'p' + Date.now();
    setItems((xs) => [...xs, { id, name: 'untitled', dose: 'dose', cadence: 'cadence', day: 1, of: '', taken: false }]);
    setNewlyAddedId(id);
  };
  const reset = () => {
    if (confirm('Reset protocols to the defaults? This clears your edits.')) {
      setItems(DEFAULT_PROTOCOLS);
    }
  };

  const active = items.length;

  return (
    <div className="mw-screen">
      <TopStrip left={`active · ${toRoman(active) || '—'}`} right="protocols" />
      <div style={{ height: 8 }} />
      <div style={{ padding: '14px 28px 0' }}>
        <div className="mw-eyebrow">in practice</div>
        <h1 className="mw-title">What you are tending.</h1>
      </div>

      <div style={{ padding: '28px 28px 0' }}>
        <div className="mw-section-h">active</div>
        <div style={{ marginTop: 6 }}>
          {items.map((p) => (
            <div key={p.id} className="mw-prow" style={{
              padding: '16px 0', borderBottom: '0.5px solid var(--rule)',
              display: 'grid', gridTemplateColumns: '28px 1fr auto 22px', gap: 12, alignItems: 'baseline',
              position: 'relative',
            }}>
              <button
                onClick={() => patch(p.id, { taken: !p.taken })}
                aria-label={p.taken ? 'mark not taken' : 'mark taken'}
                style={{
                  width: 18, height: 18, borderRadius: 9, padding: 0,
                  border: '0.5px solid var(--ink-2)',
                  background: p.taken ? 'var(--ink)' : 'transparent',
                  marginTop: 2, cursor: 'pointer',
                }} />
              <div>
                <Editable
                  value={p.name}
                  onChange={(v) => patch(p.id, { name: v || 'untitled' })}
                  autoFocus={newlyAddedId === p.id}
                  className="mw-edit-name"
                  style={{
                    display: 'inline-block',
                    fontFamily: 'var(--display)', fontSize: 17, letterSpacing: '0.01em',
                    color: 'var(--ink)',
                  }}
                />
                <div style={{ marginTop: 3, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: 'var(--ink-2)' }}>
                  <Editable value={p.dose} onChange={(v) => patch(p.id, { dose: v })} />
                  {' · '}
                  <Editable value={p.cadence} onChange={(v) => patch(p.id, { cadence: v })} />
                </div>
              </div>
              <div className="mw-caption" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                day&nbsp;
                <Editable
                  value={String(p.day)}
                  onChange={(v) => {
                    const n = parseInt(String(v).replace(/[^0-9]/g, ''), 10);
                    patch(p.id, { day: Number.isFinite(n) ? n : p.day });
                  }}
                />
                {String(p.of) ? <> / <Editable value={String(p.of)} onChange={(v) => patch(p.id, { of: v.replace(/[^0-9]/g, '') })} /></> : (
                  <span className="mw-of-add" onClick={() => patch(p.id, { of: '14' })} style={{ marginLeft: 4, opacity: 0.45, cursor: 'pointer' }}>/ ∞</span>
                )}
              </div>
              <button
                onClick={() => remove(p.id)}
                aria-label="remove protocol"
                className="mw-prow-x"
                style={{
                  width: 22, height: 22, padding: 0,
                  border: 'none', background: 'transparent',
                  cursor: 'pointer', color: 'var(--ink-3)',
                  fontFamily: 'var(--serif)', fontSize: 18, lineHeight: 1,
                  opacity: 0,
                  transition: 'opacity 0.12s, color 0.12s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--rust)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--ink-3)')}
              >×</button>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '18px 28px 36px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <button onClick={add} className="mw-caption mw-link">+ begin a new protocol</button>
        <button onClick={reset} className="mw-link" style={{ opacity: 0.6, fontSize: 9 }}>reset to defaults</button>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 3 · Plants — list + detail (history is editable)
// ───────────────────────────────────────────────────────────────
const DEFAULT_PLANTS = [
  {
    id: 'marshmallow',
    name: 'Marshmallow',
    latin: 'Althaea officinalis',
    family: 'malvaceae · root, leaf, flower',
    fig: 'iii',
    plate: 'botanical plate · Köhler 1887',
    properties: [
      { k: 'taste',    v: 'sweet · mucilaginous' },
      { k: 'temp',     v: 'cooling' },
      { k: 'moisture', v: 'moistening' },
      { k: 'tcm',      v: 'yin · lung · stomach' },
    ],
    quote: 'A gentle, slippery friend to the dry & inflamed tissue. She lines the road for what must pass through.',
    cite: '— Matthew Wood, Earthwise Herbal',
    firstMet: 'jan · xviii · mmxxvi',
    history: [
      { id: 'h1', date: 'iii.04', note: 'cold infusion overnight, 1tsp root. Felt soft on the gut wall — sleep deeper.' },
      { id: 'h2', date: 'iii.19', note: 'switched to tea at breakfast. Tongue coating thinning by day 9.' },
      { id: 'h3', date: 'iv.02',  note: 'paired with bitters 15min before dinner. Bloating noticeably lighter.' },
      { id: 'h4', date: 'v.11',   note: 'three weeks in. Considering a taper.' },
    ],
    carriedIn: 'marshmallow tea · daily · bitters protocol',
  },
];

function PlantsList({ plants, onOpen, onAdd }) {
  return (
    <div className="mw-screen">
      <TopStrip left={`relations · ${toRoman(plants.length) || '—'}`} right="plants" />
      <div style={{ height: 8 }} />
      <div style={{ padding: '14px 28px 0' }}>
        <div className="mw-eyebrow">a small materia medica</div>
        <h1 className="mw-title">Plants you are with.</h1>
      </div>

      <div style={{ padding: '24px 28px 20px' }}>
        <div className="mw-section-h">in relationship</div>
        <div style={{
          marginTop: 16,
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18,
        }}>
          {plants.map((p) => (
            <button key={p.id} className="mw-plant-card" onClick={() => onOpen(p.id)}>
              <div className="mw-plate">
                <span className="annot" style={{ fontSize: 9 }}>{p.name.toLowerCase()}</span>
              </div>
              <div style={{ marginTop: 8, fontFamily: 'var(--display)', fontSize: 17, color: 'var(--ink)' }}>{p.name}</div>
              <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-2)' }}>{p.latin}</div>
              <div style={{ marginTop: 6 }} className="mw-caption">
                {(p.history || []).length ? `${toRoman((p.history || []).length)} entries` : 'no entries yet'}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '8px 28px 36px', textAlign: 'center' }}>
        <button onClick={onAdd} className="mw-link">+ begin a new relationship</button>
      </div>
    </div>
  );
}

function PlantDetail({ plant, onPatch, onBack, onRemove }) {
  if (!plant) return null;
  const patch = (p) => onPatch(plant.id, p);
  const patchProp = (i, p) => {
    const props = [...plant.properties];
    props[i] = { ...props[i], ...p };
    patch({ properties: props });
  };
  const addEntry = () => {
    const id = 'h' + Date.now();
    const d = new Date();
    const date = `${toRoman(d.getMonth()+1)}.${String(d.getDate()).padStart(2,'0')}`;
    patch({ history: [...(plant.history || []), { id, date, note: '' }] });
  };
  const updateEntry = (id, p) => {
    patch({ history: (plant.history || []).map((h) => h.id === id ? { ...h, ...p } : h) });
  };
  const removeEntry = (id) => {
    patch({ history: (plant.history || []).filter((h) => h.id !== id) });
  };

  return (
    <div className="mw-screen">
      <TopStrip left={plant.latin} right="plants" />
      <div style={{ height: 8 }} />
      <div style={{ padding: '4px 28px 0' }}>
        <button onClick={onBack} className="mw-link">‹ all plants</button>
      </div>

      <div style={{ padding: '10px 28px 0' }}>
        <div className="mw-eyebrow">
          <Editable value={plant.family} onChange={(v) => patch({ family: v })} />
        </div>
        <h1 className="mw-title" style={{ fontSize: 34, marginTop: 6 }}>
          <Editable value={plant.name} onChange={(v) => patch({ name: v || 'untitled' })} />
        </h1>
        <div style={{
          marginTop: 4, fontFamily: 'var(--serif)', fontStyle: 'italic',
          fontSize: 17, color: 'var(--ink-2)',
        }}>
          <Editable value={plant.latin} onChange={(v) => patch({ latin: v })} />
        </div>
      </div>

      <div style={{ padding: '20px 28px 0' }}>
        <div className="mw-plate" style={{ aspectRatio: '3 / 4' }}>
          <span className="annot">
            <Editable value={plant.plate || 'botanical plate'} onChange={(v) => patch({ plate: v })} />
          </span>
          <div style={{
            position: 'absolute', top: 10, right: 10,
            fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em',
            color: 'var(--ink-3)', textTransform: 'uppercase',
          }}>fig. <Editable value={plant.fig || ''} onChange={(v) => patch({ fig: v })} /></div>
        </div>
      </div>

      <div style={{ padding: '18px 28px 0' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
          {(plant.properties || []).map((x, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
              <span className="mw-caption">
                <Editable value={x.k} onChange={(v) => patchProp(i, { k: v })} />
              </span>
              <span style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: 'var(--ink-2)' }}>
                <Editable value={x.v} onChange={(v) => patchProp(i, { v })} />
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '22px 28px 0' }}>
        <hr className="mw-rule" />
        <div style={{ marginTop: 18 }} className="mw-quote">
          "<Editable value={plant.quote || ''} onChange={(v) => patch({ quote: v })} placeholder="a quote, or a note in the margin" multiline />"
        </div>
        <div style={{ marginTop: 10 }} className="mw-cite">
          <Editable value={plant.cite || ''} onChange={(v) => patch({ cite: v })} placeholder="— attribution" />
        </div>
      </div>

      <div style={{ padding: '24px 28px 0' }}>
        <div className="mw-section-h">your relationship</div>
        <div style={{
          marginTop: 14,
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
          fontFamily: 'var(--serif)', fontSize: 15, color: 'var(--ink-2)',
        }}>
          <span style={{ fontStyle: 'italic' }}>first met</span>
          <span className="mw-caption">
            <Editable value={plant.firstMet || ''} onChange={(v) => patch({ firstMet: v })} placeholder="—" />
          </span>
        </div>

        <div style={{ marginTop: 18 }}>
          {(plant.history || []).map((e, i) => (
            <div key={e.id} className="mw-hrow" style={{
              display: 'grid', gridTemplateColumns: '64px 1fr 22px', gap: 14,
              padding: '12px 0', borderTop: i === 0 ? 'none' : '0.5px solid var(--rule)',
              alignItems: 'baseline',
            }}>
              <span className="mw-caption" style={{ paddingTop: 2 }}>
                <Editable value={e.date} onChange={(v) => updateEntry(e.id, { date: v })} />
              </span>
              <span style={{ fontFamily: 'var(--serif)', fontSize: 15, lineHeight: 1.5, color: 'var(--ink)', fontStyle: 'italic' }}>
                <Editable value={e.note} onChange={(v) => updateEntry(e.id, { note: v })} placeholder="what you noticed…" multiline />
              </span>
              <button className="mw-hrow-x" aria-label="remove entry" onClick={() => removeEntry(e.id)}>×</button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14, textAlign: 'center' }}>
          <button onClick={addEntry} className="mw-link">+ note something today</button>
        </div>
      </div>

      <div style={{ padding: '20px 28px 36px' }}>
        <hr className="mw-rule" style={{ marginTop: 10 }} />
        <div style={{ marginTop: 12 }} className="mw-caption">
          carried in: <Editable value={plant.carriedIn || ''} onChange={(v) => patch({ carriedIn: v })} placeholder="—" />
        </div>
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <button onClick={() => { if (confirm(`End your relationship with ${plant.name}? Its history will be lost.`)) onRemove(plant.id); }} className="mw-link" style={{ opacity: 0.5 }}>
            remove plant
          </button>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 4 · Arc — bloodwork + clinician notes + baselines + anchors
// ───────────────────────────────────────────────────────────────
const DEFAULT_ARC = {
  bloodwork: [
    { id: 'b1', name: 'Ferritin', val: '31',  unit: 'ng/mL', arrow: '↘' },
    { id: 'b2', name: 'B12',      val: '402', unit: 'pg/mL', arrow: '↗' },
    { id: 'b3', name: 'Vit. D',   val: '38',  unit: 'ng/mL', arrow: '→' },
    { id: 'b4', name: 'Copper',   val: '74',  unit: 'µg/dL', arrow: '↘' },
  ],
  imaging: [
    { id: 'i1', date: 'iv.07',  src: 'Ezra · whole-body MRI', note: 'baseline. nothing remarkable. small note on T-spine.' },
    { id: 'i2', date: 'iii.22', src: 'Dr. Sun · acupuncture',  note: 'spleen qi vacuity. damp accumulating. begin marshmallow.' },
    { id: 'i3', date: 'ii.14',  src: 'naturopath visit',        note: 'reviewed Function panel. discuss absorption upstream.' },
  ],
  baselines: [
    { id: 'ba1', name: 'eyes',  last: '7d ago' },
    { id: 'ba2', name: 'hair',  last: '21d ago' },
    { id: 'ba3', name: 'nails', last: '3w ago' },
    { id: 'ba4', name: 'skin',  last: '2d ago' },
  ],
  anchors: {
    birthChart: { title: 'sun in pisces', sub: 'moon scorpio · cancer rising' },
    humanDesign: { title: 'projector', sub: 'splenic authority' },
  },
};

const SPARKLINE_POINTS = [
  '0,8 18,12 36,10 54,14 72,16 90,18 100,17',
  '0,16 18,14 36,12 54,10 72,9 90,7 100,6',
  '0,12 18,11 36,12 54,11 72,12 90,11 100,12',
  '0,6 18,8 36,10 54,11 72,13 90,15 100,14',
];

function ArcScreen({ arc, setArc }) {
  const patch = (p) => setArc((a) => ({ ...a, ...p }));
  const patchB  = (id, p) => setArc((a) => ({ ...a, bloodwork: a.bloodwork.map((x) => x.id === id ? { ...x, ...p } : x) }));
  const patchI  = (id, p) => setArc((a) => ({ ...a, imaging:   a.imaging.map((x)   => x.id === id ? { ...x, ...p } : x) }));
  const patchBa = (id, p) => setArc((a) => ({ ...a, baselines: a.baselines.map((x) => x.id === id ? { ...x, ...p } : x) }));
  const patchAnchor = (k, p) => setArc((a) => ({ ...a, anchors: { ...a.anchors, [k]: { ...(a.anchors[k] || {}), ...p } } }));
  const addImaging = () => {
    const d = new Date();
    const stamp = `${toRoman(d.getMonth()+1)}.${String(d.getDate()).padStart(2,'0')}`;
    setArc((a) => ({ ...a, imaging: [{ id: 'i' + Date.now(), date: stamp, src: 'visit', note: '' }, ...a.imaging] }));
  };
  const removeImaging = (id) => setArc((a) => ({ ...a, imaging: a.imaging.filter((x) => x.id !== id) }));
  const addB = () => setArc((a) => ({ ...a, bloodwork: [...a.bloodwork, { id: 'b' + Date.now(), name: 'marker', val: '—', unit: '', arrow: '→' }] }));
  const removeB = (id) => setArc((a) => ({ ...a, bloodwork: a.bloodwork.filter((x) => x.id !== id) }));

  return (
    <div className="mw-screen">
      <TopStrip left="the long arc" right="arc" />
      <div style={{ height: 8 }} />
      <div style={{ padding: '14px 28px 0' }}>
        <div className="mw-eyebrow">things that change slowly</div>
        <h1 className="mw-title">The arc.</h1>
      </div>

      <div style={{ padding: '22px 28px 0' }}>
        <div className="mw-section-h">bloodwork</div>
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          {arc.bloodwork.map((m, i) => (
            <div key={m.id} className="mw-hrow" style={{
              padding: '12px 0',
              borderTop: '0.5px solid var(--rule)',
              position: 'relative',
            }}>
              <div className="mw-caption">
                <Editable value={m.name} onChange={(v) => patchB(m.id, { name: v })} />
              </div>
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: 'var(--display)', fontSize: 26, color: 'var(--ink)' }}>
                  <Editable value={m.val} onChange={(v) => patchB(m.id, { val: v })} />
                </span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
                  <Editable value={m.unit} onChange={(v) => patchB(m.id, { unit: v })} />
                </span>
                <span style={{ marginLeft: 'auto', fontFamily: 'var(--serif)', fontSize: 16, color: 'var(--amber-2)', cursor: 'pointer' }}
                  onClick={() => {
                    const order = ['↗','→','↘'];
                    const idx = order.indexOf(m.arrow);
                    patchB(m.id, { arrow: order[(idx + 1) % order.length] });
                  }} title="cycle direction">{m.arrow}</span>
              </div>
              <svg viewBox="0 0 100 22" style={{ marginTop: 6, width: '100%', height: 22 }}>
                <polyline
                  points={SPARKLINE_POINTS[i % SPARKLINE_POINTS.length]}
                  fill="none" stroke="var(--ink-2)" strokeWidth="0.8" />
              </svg>
              <button className="mw-hrow-x" aria-label="remove marker"
                onClick={() => removeB(m.id)}
                style={{ position: 'absolute', top: 8, right: 0 }}>×</button>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, textAlign: 'center' }}>
          <button onClick={addB} className="mw-link">+ add a marker</button>
        </div>
      </div>

      <div style={{ padding: '24px 28px 0' }}>
        <div className="mw-section-h">imaging · clinician notes</div>
        <div style={{ marginTop: 12 }}>
          {arc.imaging.map((r, i) => (
            <div key={r.id} className="mw-hrow" style={{
              padding: '12px 0',
              borderTop: i === 0 ? 'none' : '0.5px solid var(--rule)',
              display: 'grid', gridTemplateColumns: '1fr 22px', gap: 8, alignItems: 'baseline',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <span className="mw-caption">
                    <Editable value={r.date} onChange={(v) => patchI(r.id, { date: v })} />
                  </span>
                  <span style={{ fontFamily: 'var(--display)', fontSize: 14, letterSpacing: '0.04em', color: 'var(--ink)' }}>
                    <Editable value={r.src} onChange={(v) => patchI(r.id, { src: v })} />
                  </span>
                </div>
                <div style={{ marginTop: 4, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 15, color: 'var(--ink-2)' }}>
                  <Editable value={r.note} onChange={(v) => patchI(r.id, { note: v })} placeholder="—" multiline />
                </div>
              </div>
              <button className="mw-hrow-x" aria-label="remove note" onClick={() => removeImaging(r.id)}>×</button>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, textAlign: 'center' }}>
          <button onClick={addImaging} className="mw-link">+ add a visit or report</button>
        </div>
      </div>

      <div style={{ padding: '24px 28px 0' }}>
        <div className="mw-section-h">baselines</div>
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {arc.baselines.map((b) => (
            <div key={b.id}>
              <div className="mw-plate" style={{ aspectRatio: '1 / 1' }}>
                <span className="annot" style={{ fontSize: 8.5 }}>
                  <Editable value={b.name} onChange={(v) => patchBa(b.id, { name: v })} />
                </span>
              </div>
              <div style={{ marginTop: 6, textAlign: 'center' }} className="mw-caption">
                <Editable value={b.last} onChange={(v) => patchBa(b.id, { last: v })} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '24px 28px 36px' }}>
        <div className="mw-section-h">anchors</div>
        <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="mw-card" style={{ padding: 14 }}>
            <div className="mw-caption">birth chart</div>
            <div style={{ marginTop: 6, fontFamily: 'var(--display)', fontSize: 16, color: 'var(--ink)' }}>
              <Editable value={arc.anchors.birthChart?.title || ''} onChange={(v) => patchAnchor('birthChart', { title: v })} placeholder="sun sign" />
            </div>
            <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-2)' }}>
              <Editable value={arc.anchors.birthChart?.sub || ''} onChange={(v) => patchAnchor('birthChart', { sub: v })} placeholder="moon · rising" />
            </div>
          </div>
          <div className="mw-card" style={{ padding: 14 }}>
            <div className="mw-caption">human design</div>
            <div style={{ marginTop: 6, fontFamily: 'var(--display)', fontSize: 16, color: 'var(--ink)' }}>
              <Editable value={arc.anchors.humanDesign?.title || ''} onChange={(v) => patchAnchor('humanDesign', { title: v })} placeholder="type" />
            </div>
            <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-2)' }}>
              <Editable value={arc.anchors.humanDesign?.sub || ''} onChange={(v) => patchAnchor('humanDesign', { sub: v })} placeholder="authority" />
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '0 28px 24px' }}>
        <hr className="mw-rule-double" />
        <div style={{ marginTop: 14, textAlign: 'center' }} className="mw-caption">
          marrow · a quiet ledger
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Root
// ───────────────────────────────────────────────────────────────
function App() {
  const [tab, setTab] = useState('today');
  const [currentDate, setCurrentDate] = useState(() => startOfDay(new Date()));
  const [entries, setEntries]     = useStored('marrow:entries:v1', {});
  const [protocols, setProtocols] = useStored('marrow:protocols:v1', DEFAULT_PROTOCOLS);
  const [plants, setPlants]       = useStored('marrow:plants:v1', DEFAULT_PLANTS);
  const [arc, setArc]             = useStored('marrow:arc:v1', DEFAULT_ARC);
  const [openPlantId, setOpenPlantId] = useState(null);

  const viewRef = useRef(null);
  // scroll back to top when changing tab or plant
  useEffect(() => {
    if (viewRef.current) viewRef.current.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab, openPlantId]);

  const openPlant = (id) => { setOpenPlantId(id); };
  const closePlant = () => setOpenPlantId(null);

  const addPlant = () => {
    const id = 'plant-' + Date.now();
    const p = {
      id,
      name: 'untitled',
      latin: 'genus species',
      family: 'family · parts',
      fig: '',
      plate: 'botanical plate',
      properties: [
        { k: 'taste', v: '—' },
        { k: 'temp', v: '—' },
        { k: 'moisture', v: '—' },
        { k: 'tcm', v: '—' },
      ],
      quote: '',
      cite: '',
      firstMet: shortStamp(new Date()),
      history: [],
      carriedIn: '',
    };
    setPlants((xs) => [...xs, p]);
    setOpenPlantId(id);
  };
  const patchPlant = (id, p) => setPlants((xs) => xs.map((x) => x.id === id ? { ...x, ...p } : x));
  const removePlant = (id) => {
    setPlants((xs) => xs.filter((x) => x.id !== id));
    setOpenPlantId(null);
  };

  const activePlant = plants.find((p) => p.id === openPlantId);

  let body;
  if (tab === 'today') {
    body = (
      <TodayScreen
        entries={entries} setEntries={setEntries}
        currentDate={currentDate} setCurrentDate={setCurrentDate}
      />
    );
  } else if (tab === 'protocols') {
    body = <ProtocolsScreen items={protocols} setItems={setProtocols} />;
  } else if (tab === 'plants') {
    body = activePlant
      ? <PlantDetail plant={activePlant} onPatch={patchPlant} onBack={closePlant} onRemove={removePlant} />
      : <PlantsList plants={plants} onOpen={openPlant} onAdd={addPlant} />;
  } else if (tab === 'arc') {
    body = <ArcScreen arc={arc} setArc={setArc} />;
  }

  return (
    <div className="mw-app">
      <div className="mw-frame">
        <div className="mw-view" ref={viewRef}>{body}</div>
        <TabBar active={tab} onChange={(t) => { setTab(t); if (t !== 'plants') setOpenPlantId(null); }} />
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
