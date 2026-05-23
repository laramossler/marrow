// Marrow — a quiet ledger, with Supabase sync.
// All data lives in Supabase under the signed-in user. RLS keeps it private.

const { useState, useEffect, useRef } = React;

// ───────────────────────────────────────────────────────────────
// Storage hook (used for local-only things like Supabase config + UI state)
// ───────────────────────────────────────────────────────────────
function useLocal(key, initial) {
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
// Chrome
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
          key={t.id} role="tab"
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
// Bristol glyphs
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
  { r: 'I', shape: 'lumps' }, { r: 'II', shape: 'lumpy' }, { r: 'III', shape: 'cracked' },
  { r: 'IV', shape: 'smooth' }, { r: 'V', shape: 'soft' }, { r: 'VI', shape: 'mushy' }, { r: 'VII', shape: 'liquid' },
];
const ENERGY_WORDS = ['clear','foggy','heavy','light','scattered','settled','depleted','ready'];

// ───────────────────────────────────────────────────────────────
// Supabase client — credentials baked in.
// The publishable / anon key is safe in the client; RLS policies
// (created by supabase/schema.sql) scope every row to its owner.
// ───────────────────────────────────────────────────────────────
const SUPABASE_URL = 'https://cipbqgchmkwqzsihcpcc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ULE9xmfuz-oeyhZMvc73mQ_rAoVBnH1';

const supabaseClient = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

// ───────────────────────────────────────────────────────────────
// Sync tracking — visible "saving / saved / failed" status
// + a registry of pending-flush callbacks so we can drain
// debounced writes on tab close / hide.
// ───────────────────────────────────────────────────────────────
const _syncListeners = new Set();
let _inflight = 0;
let _lastSavedAt = null;
let _lastError = null;
function _notify() {
  const snap = { inflight: _inflight, lastSavedAt: _lastSavedAt, error: _lastError };
  _syncListeners.forEach((fn) => fn(snap));
}
function trackSync(promise) {
  _inflight += 1; _notify();
  return promise.then((r) => {
    if (r && r.error) { _lastError = r.error.message || String(r.error); }
    else { _lastSavedAt = Date.now(); _lastError = null; }
    return r;
  }).catch((e) => { _lastError = e && e.message ? e.message : String(e); throw e; })
    .finally(() => { _inflight -= 1; _notify(); });
}
function useSyncStatus() {
  const [s, setS] = useState({ inflight: _inflight, lastSavedAt: _lastSavedAt, error: _lastError });
  useEffect(() => { _syncListeners.add(setS); return () => { _syncListeners.delete(setS); }; }, []);
  return s;
}

const _flushers = new Set();
function flushAllPending() { _flushers.forEach((f) => { try { f(); } catch {} }); }
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushAllPending);
  window.addEventListener('pagehide', flushAllPending);
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAllPending();
  });
}

// ───────────────────────────────────────────────────────────────
// Sync hooks
// ───────────────────────────────────────────────────────────────
// useSyncedArray — array of rows with a string PK (default 'id') and a position.
// Mutations are diffed against last-pushed state; upserts + deletes are batched
// with a short debounce so quick typing doesn't fire a request per keystroke.
function useSyncedArray(client, userId, table, { keyField = 'id', defaults = [], orderBy = 'position' } = {}) {
  const [items, _set] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const pushedRef = useRef([]);     // last snapshot we've pushed to server (or loaded from)
  const pendingRef = useRef(null);  // debounce timer
  const nextRef = useRef([]);       // most-recent local state (for debounce)

  // Initial load
  useEffect(() => {
    let cancelled = false;
    if (!client || !userId) return;
    (async () => {
      const { data, error } = await client.from(table).select('*').eq('user_id', userId).order(orderBy);
      if (cancelled) return;
      if (error) { console.error('load', table, error); setLoaded(true); return; }
      _set(data || []);
      pushedRef.current = data || [];
      nextRef.current = data || [];
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [client, userId, table]);

  // Diff & sync (debounced)
  const doSync = async () => {
    if (!client || !userId) return;
    const prev = pushedRef.current;
    const next = nextRef.current.map((x, i) => ({ ...x, position: i }));
    const prevByKey = Object.fromEntries(prev.map((x) => [x[keyField], x]));
    const nextByKey = Object.fromEntries(next.map((x) => [x[keyField], x]));

    const toUpsert = next.filter((x) => {
      const p = prevByKey[x[keyField]];
      return !p || !shallowEqualRow(p, x);
    }).map((x) => ({ ...x, user_id: userId, updated_at: new Date().toISOString() }));

    const toDeleteKeys = prev.filter((p) => !nextByKey[p[keyField]]).map((p) => p[keyField]);

    pushedRef.current = next;

    if (toUpsert.length) {
      await trackSync(client.from(table).upsert(toUpsert)).catch((e) => console.error('upsert', table, e));
    }
    if (toDeleteKeys.length) {
      await trackSync(client.from(table).delete().eq('user_id', userId).in(keyField, toDeleteKeys))
        .catch((e) => console.error('delete', table, e));
    }
  };
  const flushNow = () => {
    if (pendingRef.current) { clearTimeout(pendingRef.current); pendingRef.current = null; doSync(); }
  };
  const scheduleSync = (next) => {
    nextRef.current = next;
    if (pendingRef.current) clearTimeout(pendingRef.current);
    pendingRef.current = setTimeout(() => { pendingRef.current = null; doSync(); }, 300);
  };

  // Register a flusher so tab-close / hide can drain pending writes.
  useEffect(() => {
    _flushers.add(flushNow);
    return () => { _flushers.delete(flushNow); flushNow(); };
  }, [client, userId]);

  const setItems = (updater) => {
    _set((cur) => {
      const next = typeof updater === 'function' ? updater(cur) : updater;
      scheduleSync(next);
      return next;
    });
  };

  return [items, setItems, loaded];
}

// Compare two rows ignoring updated_at; used to decide whether to upsert.
function shallowEqualRow(a, b) {
  if (a === b) return true;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete('updated_at');
  for (const k of keys) {
    const av = a[k], bv = b[k];
    if (av === bv) continue;
    if (Array.isArray(av) && Array.isArray(bv)) {
      if (av.length !== bv.length) return false;
      for (let i = 0; i < av.length; i++) if (av[i] !== bv[i]) return false;
      continue;
    }
    if (typeof av === 'object' && typeof bv === 'object' && av && bv) {
      if (JSON.stringify(av) !== JSON.stringify(bv)) return false;
      continue;
    }
    return false;
  }
  return true;
}

// ───────────────────────────────────────────────────────────────
// Default seed data (inserted into Supabase on first sign-in)
// ───────────────────────────────────────────────────────────────
const SEED = {
  protocols: [
    { id: 'p1', name: 'Marshmallow tea',           dose: '1 tsp root · cold infusion',  cadence: 'daily, morning',         day: 21, of_count: '',   taken: false, position: 0 },
    { id: 'p2', name: 'Bitters',                   dose: '15 drops · gentian compound', cadence: '15 min before meals',    day: 41, of_count: '',   taken: false, position: 1 },
    { id: 'p3', name: 'Rose infusion',             dose: '2 tsp petals',                cadence: 'evenings',               day: 9,  of_count: '',   taken: false, position: 2 },
    { id: 'p4', name: 'Oregon grape root tincture',dose: '30 drops · 2× daily',         cadence: 'with breakfast & lunch', day: 6,  of_count: '14', taken: false, position: 3 },
    { id: 'p5', name: 'Chew each bite',            dose: '20 ×',                        cadence: 'every meal',             day: 41, of_count: '',   taken: false, position: 4 },
    { id: 'p6', name: 'Cherries',                  dose: '20 fruit',                    cadence: 'with afternoon tea',     day: 12, of_count: '',   taken: false, position: 5 },
  ],
  plants: [
    {
      id: 'marshmallow', name: 'Marshmallow', latin: 'Althaea officinalis',
      family: 'malvaceae · root, leaf, flower', fig: 'iii',
      plate: 'botanical plate · Köhler 1887',
      properties: [
        { k: 'taste', v: 'sweet · mucilaginous' },
        { k: 'temp', v: 'cooling' },
        { k: 'moisture', v: 'moistening' },
        { k: 'tcm', v: 'yin · lung · stomach' },
      ],
      quote: 'A gentle, slippery friend to the dry & inflamed tissue. She lines the road for what must pass through.',
      cite: '— Matthew Wood, Earthwise Herbal',
      first_met: 'jan · xviii · mmxxvi',
      carried_in: 'marshmallow tea · daily · bitters protocol',
      history: [
        { id: 'h1', date: 'iii.04', note: 'cold infusion overnight, 1tsp root. Felt soft on the gut wall — sleep deeper.' },
        { id: 'h2', date: 'iii.19', note: 'switched to tea at breakfast. Tongue coating thinning by day 9.' },
        { id: 'h3', date: 'iv.02',  note: 'paired with bitters 15min before dinner. Bloating noticeably lighter.' },
        { id: 'h4', date: 'v.11',   note: 'three weeks in. Considering a taper.' },
      ],
      position: 0,
    },
  ],
  bloodwork: [
    { id: 'b1', name: 'Ferritin', val: '31',  unit: 'ng/mL', arrow: '↘', position: 0 },
    { id: 'b2', name: 'B12',      val: '402', unit: 'pg/mL', arrow: '↗', position: 1 },
    { id: 'b3', name: 'Vit. D',   val: '38',  unit: 'ng/mL', arrow: '→', position: 2 },
    { id: 'b4', name: 'Copper',   val: '74',  unit: 'µg/dL', arrow: '↘', position: 3 },
  ],
  imaging: [
    { id: 'i1', date: 'iv.07',  src: 'Ezra · whole-body MRI', note: 'baseline. nothing remarkable. small note on T-spine.', position: 0 },
    { id: 'i2', date: 'iii.22', src: 'Dr. Sun · acupuncture',  note: 'spleen qi vacuity. damp accumulating. begin marshmallow.', position: 1 },
    { id: 'i3', date: 'ii.14',  src: 'naturopath visit',        note: 'reviewed Function panel. discuss absorption upstream.', position: 2 },
  ],
  baselines: [
    { id: 'ba1', name: 'eyes',  last: '7d ago',  position: 0 },
    { id: 'ba2', name: 'hair',  last: '21d ago', position: 1 },
    { id: 'ba3', name: 'nails', last: '3w ago',  position: 2 },
    { id: 'ba4', name: 'skin',  last: '2d ago',  position: 3 },
  ],
  anchors: [
    { key: 'birthChart',  title: 'sun in pisces', sub: 'moon scorpio · cancer rising' },
    { key: 'humanDesign', title: 'projector',     sub: 'splenic authority' },
  ],
};

async function seedIfNeeded(client, userId) {
  // Check profile
  const { data: prof, error: e1 } = await client.from('profiles').select('initialized').eq('user_id', userId).maybeSingle();
  if (e1) { console.error('profile check', e1); return; }
  if (prof && prof.initialized) return;

  const stamp = (rows) => rows.map((r) => ({ ...r, user_id: userId }));
  await client.from('protocols').upsert(stamp(SEED.protocols));
  await client.from('plants').upsert(stamp(SEED.plants));
  await client.from('bloodwork').upsert(stamp(SEED.bloodwork));
  await client.from('imaging').upsert(stamp(SEED.imaging));
  await client.from('baselines').upsert(stamp(SEED.baselines));
  await client.from('anchors').upsert(stamp(SEED.anchors));
  await client.from('profiles').upsert({ user_id: userId, initialized: true });
}

// ───────────────────────────────────────────────────────────────
// SaveBadge — small floating pill in the corner showing sync state.
// Quiet when idle; "saving…" while writes are in flight; "save failed"
// in rust if anything goes wrong, with the error in the tooltip.
// ───────────────────────────────────────────────────────────────
function SaveBadge() {
  const s = useSyncStatus();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(id);
  }, []);

  let label, tone;
  if (s.error) { label = 'save failed'; tone = 'err'; }
  else if (s.inflight > 0) { label = 'saving…'; tone = 'busy'; }
  else if (s.lastSavedAt) {
    const sec = Math.max(0, Math.floor((Date.now() - s.lastSavedAt) / 1000));
    if (sec < 4) label = 'saved';
    else if (sec < 60) label = `saved · ${sec}s ago`;
    else if (sec < 3600) label = `saved · ${Math.floor(sec/60)}m ago`;
    else label = 'saved';
    tone = 'idle';
  } else {
    label = 'idle'; tone = 'idle';
  }

  const styles = {
    err:  { color: 'var(--rust)',  borderColor: 'var(--rust)' },
    busy: { color: 'var(--ink-2)', borderColor: 'var(--ink-3)' },
    idle: { color: 'var(--ink-3)', borderColor: 'var(--rule)' },
  }[tone];

  return (
    <div
      title={s.error || ''}
      style={{
        position: 'fixed', right: 14, bottom: 74,
        zIndex: 50, pointerEvents: s.error ? 'auto' : 'none',
        padding: '4px 9px', borderRadius: 999,
        background: 'rgba(247, 244, 235, 0.86)',
        backdropFilter: 'blur(6px)',
        border: `0.5px solid ${styles.borderColor}`,
        fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: styles.color,
        opacity: tone === 'idle' && s.lastSavedAt && (Date.now() - s.lastSavedAt) > 6000 ? 0.45 : 1,
        transition: 'opacity 0.3s',
      }}
    >
      {label}
      {/* re-render hint */}
      <span style={{ display: 'none' }}>{tick}</span>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Auth screen — magic-link email sign-in
// ───────────────────────────────────────────────────────────────
function AuthScreen({ client }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const sendLink = async () => {
    setErr(null); setBusy(true);
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    if (error) setErr(error.message);
    else setSent(true);
  };

  return (
    <div className="mw-screen" style={{ overflowY: 'auto' }}>
      <div style={{ padding: '80px 28px 24px', textAlign: 'center' }}>
        <div className="mw-eyebrow">marrow</div>
        <h1 className="mw-title" style={{ fontSize: 38, marginTop: 10 }}>a quiet ledger.</h1>
        <div style={{ marginTop: 14, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 16, color: 'var(--ink-2)' }}>
          tongue · digestion · energy · plants · protocols.
        </div>
      </div>

      {!sent ? (
        <div style={{ padding: '40px 28px 0' }}>
          <div className="mw-section-h">sign in</div>
          <input
            className="mw-input"
            type="email" inputMode="email" autoComplete="email"
            placeholder="your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ marginTop: 14, fontSize: 17 }}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
          />
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <button
              className="mw-action"
              disabled={!email.includes('@') || busy}
              onClick={sendLink}
            >{busy ? 'sending…' : 'send a link'}</button>
          </div>
          {err && (
            <div style={{ marginTop: 18, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 14, color: 'var(--rust)', textAlign: 'center' }}>
              {err}
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: '40px 28px 0', textAlign: 'center' }}>
          <div className="mw-quote">
            "A link has been sent to <em>{email}</em>. Open it on the device where you want to keep this open."
          </div>
          <div style={{ marginTop: 22 }}>
            <button className="mw-link" onClick={() => { setSent(false); setEmail(''); }}>use a different email</button>
          </div>
        </div>
      )}

    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Loading splash
// ───────────────────────────────────────────────────────────────
function LoadingScreen({ note }) {
  return (
    <div className="mw-screen" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', padding: 28 }}>
        <div className="mw-eyebrow">marrow</div>
        <div style={{ marginTop: 14, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 16, color: 'var(--ink-2)' }}>
          {note || 'opening the ledger…'}
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 1 · Today — morning ritual capture + this week
// ───────────────────────────────────────────────────────────────
function emptyEntry(date) { return { date, tongue: '', bristol: null, energy: [], notes: '', tongue_photo_url: null }; }

// Downscale a captured photo before upload so we don't push 5MB iPhone
// JPEGs across the wire. Returns a Blob (jpeg) or the original if it
// couldn't be processed.
async function shrinkImage(file, maxDim = 1400, quality = 0.82) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b || file), 'image/jpeg', quality));
  } catch {
    return file;
  }
}

function TongueSection({ entry, patch, dateLabel, client, userId, dateKey }) {
  const [busy, setBusy] = useState(false);
  const onPickFile = async (file) => {
    if (!client || !userId) return;
    setBusy(true);
    try {
      const blob = await shrinkImage(file);
      const ext = (blob.type && blob.type.includes('png')) ? 'png' : 'jpg';
      const path = `${userId}/${dateKey}-${Date.now()}.${ext}`;
      const upload = client.storage.from('tongue').upload(path, blob, {
        upsert: true, contentType: blob.type || 'image/jpeg', cacheControl: '3600',
      });
      const res = await trackSync(upload);
      if (res && res.error) throw res.error;
      const { data } = client.storage.from('tongue').getPublicUrl(path);
      patch({ tongue_photo_url: data.publicUrl });
    } catch (e) {
      console.error('tongue upload', e);
      alert('Photo upload failed: ' + (e.message || e));
    } finally {
      setBusy(false);
    }
  };
  const onClear = () => patch({ tongue_photo_url: null });

  return (
    <div style={{ padding: '22px 28px 18px' }}>
      <div className="mw-section-h">tongue</div>
      <div style={{ marginTop: 12 }}>
        <TonguePlate
          photoUrl={entry.tongue_photo_url}
          onPickFile={onPickFile}
          onClear={onClear}
          dateLabel={dateLabel}
          busy={busy}
        />
        <textarea
          className="mw-textarea"
          style={{ marginTop: 10, minHeight: 70 }}
          placeholder="scalloped edges, coating thickness, colour, moisture…"
          value={entry.tongue || ''}
          onChange={(e) => patch({ tongue: e.target.value })}
        />
      </div>
    </div>
  );
}

function TonguePlate({ photoUrl, onPickFile, onClear, dateLabel, busy }) {
  const fileRef = useRef(null);
  return (
    <div className="mw-tongue">
      {photoUrl
        ? <img src={photoUrl} className="mw-tongue-photo" alt="tongue" />
        : <><div className="cross" /><div className="guide" /></>
      }
      <div style={{ position: 'absolute', top: 10, left: 12, zIndex: 2, fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>plate · {dateLabel}</div>
      <input
        ref={fileRef} type="file" accept="image/*" capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f) onPickFile(f); e.target.value = ''; }}
      />
      <button className="mw-tongue-photo-btn" onClick={() => fileRef.current && fileRef.current.click()} disabled={busy}>
        {busy ? 'uploading…' : (photoUrl ? '↻ retake' : '+ photo')}
      </button>
      {photoUrl && !busy && (
        <button className="mw-tongue-photo-btn" style={{ right: 96 }} onClick={onClear}>× remove</button>
      )}
    </div>
  );
}

function TodayScreen({ entries, upsertEntry, currentDate, setCurrentDate, client, userId }) {
  const key = dateKey(currentDate);
  const entry = entries.find((e) => e.date === key) || emptyEntry(key);
  const patch = (p) => upsertEntry(key, p);
  const toggleEnergy = (w) => {
    const set = new Set(entry.energy || []);
    if (set.has(w)) set.delete(w); else set.add(w);
    patch({ energy: Array.from(set) });
  };

  const isToday = sameDay(currentDate, new Date());
  const isFuture = startOfDay(currentDate) > startOfDay(new Date());

  // welcome back: last filled entry is > 7 days ago, and today is empty
  const filled = entries.filter((e) =>
    (e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim())
  ).slice().sort((a,b) => a.date.localeCompare(b.date));
  const lastFilled = filled.length ? parseKey(filled[filled.length-1].date) : null;
  const gapDays = lastFilled ? Math.floor((startOfDay(new Date()) - startOfDay(lastFilled)) / 86400000) : null;
  const todayFilled = entries.some((e) => e.date === dateKey(new Date()) && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim())));
  const showWelcomeBack = isToday && !todayFilled && gapDays != null && gapDays >= 7;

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
            <div style={{ marginTop: 8, fontFamily: 'var(--display)', fontSize: 22, lineHeight: 1.15, color: 'var(--ink)' }}>
              The page held itself open.
            </div>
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

      <TongueSection
        entry={entry}
        patch={patch}
        dateLabel={shortStamp(currentDate)}
        client={client}
        userId={userId}
        dateKey={key}
      />

      <div style={{ padding: '6px 28px 18px' }}>
        <div className="mw-section-h">stool · bristol</div>
        <div style={{
          marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0,
          border: '0.5px solid var(--rule)', background: 'var(--paper)',
        }}>
          {BRISTOL.map((b, i) => {
            const on = entry.bristol === b.r;
            return (
              <button
                key={b.r}
                type="button"
                onClick={() => patch({ bristol: on ? null : b.r })}
                className={'mw-bristol-cell mw-chip-btn' + (on ? ' on' : '')}
                style={{ borderRight: i < 6 ? '0.5px solid var(--rule)' : 'none', cursor: 'pointer' }}
                aria-pressed={on}
              >
                <BristolGlyph kind={b.shape} />
                <div className="roman">{b.r}</div>
              </button>
            );
          })}
        </div>
        {entry.bristol && (
          <div style={{ marginTop: 10, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 15, color: 'var(--ink-2)' }}>
            {({
              'I':'separate hard lumps, like nuts — hard to pass.',
              'II':'sausage-shaped but lumpy.',
              'III':'sausage-shape with cracks on the surface.',
              'IV':'smooth, complete, easy.',
              'V':'soft blobs with clear-cut edges.',
              'VI':'fluffy pieces, ragged edges, mushy.',
              'VII':'watery — no solid pieces.',
            })[entry.bristol]}
          </div>
        )}
      </div>

      <div style={{ padding: '6px 28px 24px' }}>
        <div className="mw-section-h">energy on waking</div>
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ENERGY_WORDS.map((w) => {
            const on = (entry.energy || []).includes(w);
            return (
              <button key={w} type="button" onClick={() => toggleEnergy(w)}
                className={'mw-chip mw-chip-btn' + (on ? ' on' : '')} aria-pressed={on}>
                {w}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ padding: '0 28px 24px' }}>
        <div className="mw-section-h">a line, if any</div>
        <textarea
          className="mw-textarea"
          style={{ marginTop: 12 }}
          placeholder="weather, dreams, a thought as you woke…"
          value={entry.notes || ''}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </div>

      <div style={{
        padding: '6px 28px 8px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderTop: '0.5px solid var(--rule)', marginTop: 6,
      }}>
        <span className="mw-caption">no streak · saved on its own</span>
        <span className="mw-caption">{entriesFilledThisWeek(entries)} of seven this week</span>
      </div>

      <ThisWeek entries={entries} />
    </div>
  );
}

function entriesFilledThisWeek(entries) {
  const now = startOfDay(new Date());
  const map = Object.fromEntries(entries.map((e) => [e.date, e]));
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const e = map[dateKey(addDays(now, -i))];
    if (e && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim()))) count++;
  }
  return toRoman(count) || '—';
}

function ThisWeek({ entries }) {
  const now = startOfDay(new Date());
  const map = Object.fromEntries(entries.map((e) => [e.date, e]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, -6 + i));
  const present = days.filter((d) => {
    const e = map[dateKey(d)];
    return e && ((e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length));
  });

  const tally = {};
  days.forEach((d) => {
    const e = map[dateKey(d)] || {};
    (e.energy || []).forEach((w) => { tally[w] = (tally[w] || 0) + 1; });
  });
  const topEnergy = Object.entries(tally).sort((a,b) => b[1]-a[1]).slice(0,3);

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
              ))} have been the words that came back.
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: 22 }} className="mw-section-h">the seven days</div>
      <div style={{ marginTop: 10 }}>
        {days.slice().reverse().map((d) => {
          const e = map[dateKey(d)] || {};
          const filled = (e.tongue && e.tongue.trim()) || e.bristol != null || (e.energy && e.energy.length) || (e.notes && e.notes.trim());
          return (
            <div key={dateKey(d)} className="mw-listrow" style={{ gridTemplateColumns: '70px 1fr auto' }}>
              <span className="mw-caption">{DAY_NAMES[d.getDay()]} · {toRoman(d.getDate())}</span>
              <span style={{ fontFamily: 'var(--serif)', fontSize: 14, fontStyle: 'italic', color: 'var(--ink-2)' }}>
                {filled
                  ? [
                      e.bristol ? `bristol ${e.bristol}` : null,
                      (e.energy && e.energy.length) ? e.energy.slice(0,3).join(', ') : null,
                      (e.tongue && e.tongue.trim()) ? 'tongue noted' : null,
                    ].filter(Boolean).join(' · ')
                  : <span style={{ opacity: 0.5 }}>—</span>}
              </span>
              <span className="mw-caption" style={{ opacity: filled ? 1 : 0.4 }}>{filled ? '✓' : ' '}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 2 · Protocols
// ───────────────────────────────────────────────────────────────
function ProtocolsScreen({ items, setItems }) {
  const [newlyAddedId, setNewlyAddedId] = useState(null);
  const patch  = (id, p) => setItems((xs) => xs.map((x) => x.id === id ? { ...x, ...p } : x));
  const remove = (id) => setItems((xs) => xs.filter((x) => x.id !== id));
  const add = () => {
    const id = 'p' + Date.now();
    setItems((xs) => [...xs, { id, name: 'untitled', dose: 'dose', cadence: 'cadence', day: 1, of_count: '', taken: false, position: xs.length }]);
    setNewlyAddedId(id);
  };

  return (
    <div className="mw-screen">
      <TopStrip left={`active · ${toRoman(items.length) || '—'}`} right="protocols" />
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
              display: 'grid', gridTemplateColumns: '28px 1fr auto 22px', gap: 12, alignItems: 'baseline', position: 'relative',
            }}>
              <button
                onClick={() => patch(p.id, { taken: !p.taken })}
                aria-label={p.taken ? 'mark not taken' : 'mark taken'}
                style={{ width: 18, height: 18, borderRadius: 9, padding: 0, border: '0.5px solid var(--ink-2)', background: p.taken ? 'var(--ink)' : 'transparent', marginTop: 2, cursor: 'pointer' }} />
              <div>
                <Editable
                  value={p.name}
                  onChange={(v) => patch(p.id, { name: v || 'untitled' })}
                  autoFocus={newlyAddedId === p.id}
                  className="mw-edit-name"
                  style={{ display: 'inline-block', fontFamily: 'var(--display)', fontSize: 17, letterSpacing: '0.01em', color: 'var(--ink)' }}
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
                {String(p.of_count) ? <> / <Editable value={String(p.of_count)} onChange={(v) => patch(p.id, { of_count: v.replace(/[^0-9]/g, '') })} /></> : (
                  <span className="mw-of-add" onClick={() => patch(p.id, { of_count: '14' })} style={{ marginLeft: 4, opacity: 0.45, cursor: 'pointer' }}>/ ∞</span>
                )}
              </div>
              <button
                onClick={() => remove(p.id)} aria-label="remove protocol" className="mw-prow-x"
                style={{
                  width: 22, height: 22, padding: 0, border: 'none', background: 'transparent',
                  cursor: 'pointer', color: 'var(--ink-3)', fontFamily: 'var(--serif)', fontSize: 18, lineHeight: 1,
                  opacity: 0, transition: 'opacity 0.12s, color 0.12s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--rust)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--ink-3)')}
              >×</button>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '18px 28px 36px', textAlign: 'center' }}>
        <button onClick={add} className="mw-caption mw-link">+ begin a new protocol</button>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// 3 · Plants
// ───────────────────────────────────────────────────────────────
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
        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          {plants.map((p) => (
            <button key={p.id} className="mw-plant-card" onClick={() => onOpen(p.id)}>
              <div className="mw-plate">
                <span className="annot" style={{ fontSize: 9 }}>{(p.name || '').toLowerCase()}</span>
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
    const props = [...(plant.properties || [])];
    props[i] = { ...(props[i] || {}), ...p };
    patch({ properties: props });
  };
  const addEntry = () => {
    const id = 'h' + Date.now();
    const d = new Date();
    const date = `${toRoman(d.getMonth()+1)}.${String(d.getDate()).padStart(2,'0')}`;
    patch({ history: [...(plant.history || []), { id, date, note: '' }] });
  };
  const updateEntry = (id, p) => patch({ history: (plant.history || []).map((h) => h.id === id ? { ...h, ...p } : h) });
  const removeEntry = (id) => patch({ history: (plant.history || []).filter((h) => h.id !== id) });

  return (
    <div className="mw-screen">
      <TopStrip left={plant.latin || '—'} right="plants" />
      <div style={{ height: 8 }} />
      <div style={{ padding: '4px 28px 0' }}>
        <button onClick={onBack} className="mw-link">‹ all plants</button>
      </div>

      <div style={{ padding: '10px 28px 0' }}>
        <div className="mw-eyebrow">
          <Editable value={plant.family || ''} onChange={(v) => patch({ family: v })} placeholder="family · parts" />
        </div>
        <h1 className="mw-title" style={{ fontSize: 34, marginTop: 6 }}>
          <Editable value={plant.name || ''} onChange={(v) => patch({ name: v || 'untitled' })} />
        </h1>
        <div style={{ marginTop: 4, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 17, color: 'var(--ink-2)' }}>
          <Editable value={plant.latin || ''} onChange={(v) => patch({ latin: v })} placeholder="genus species" />
        </div>
      </div>

      <div style={{ padding: '20px 28px 0' }}>
        <div className="mw-plate" style={{ aspectRatio: '3 / 4' }}>
          <span className="annot">
            <Editable value={plant.plate || 'botanical plate'} onChange={(v) => patch({ plate: v })} />
          </span>
          <div style={{ position: 'absolute', top: 10, right: 10, fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
            fig. <Editable value={plant.fig || ''} onChange={(v) => patch({ fig: v })} />
          </div>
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
            <Editable value={plant.first_met || ''} onChange={(v) => patch({ first_met: v })} placeholder="—" />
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
          carried in: <Editable value={plant.carried_in || ''} onChange={(v) => patch({ carried_in: v })} placeholder="—" />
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
// 4 · Arc
// ───────────────────────────────────────────────────────────────
const SPARKLINE_POINTS = [
  '0,8 18,12 36,10 54,14 72,16 90,18 100,17',
  '0,16 18,14 36,12 54,10 72,9 90,7 100,6',
  '0,12 18,11 36,12 54,11 72,12 90,11 100,12',
  '0,6 18,8 36,10 54,11 72,13 90,15 100,14',
];

function ArcScreen({ bloodwork, setBloodwork, imaging, setImaging, baselines, setBaselines, anchors, setAnchors, onSignOut }) {
  const patchRow = (set, id, p) => set((xs) => xs.map((x) => x.id === id ? { ...x, ...p } : x));
  const removeRow = (set, id) => set((xs) => xs.filter((x) => x.id !== id));

  const addBloodwork = () => setBloodwork((xs) => [...xs, { id: 'b' + Date.now(), name: 'marker', val: '—', unit: '', arrow: '→', position: xs.length }]);
  const addImaging = () => {
    const d = new Date();
    const stamp = `${toRoman(d.getMonth()+1)}.${String(d.getDate()).padStart(2,'0')}`;
    setImaging((xs) => [{ id: 'i' + Date.now(), date: stamp, src: 'visit', note: '', position: 0 }, ...xs.map((x, i) => ({ ...x, position: i + 1 }))]);
  };

  const anchorByKey = (k) => anchors.find((a) => a.key === k) || { key: k, title: '', sub: '' };
  const patchAnchor = (k, p) => {
    setAnchors((xs) => {
      const exists = xs.some((a) => a.key === k);
      if (exists) return xs.map((a) => a.key === k ? { ...a, ...p } : a);
      return [...xs, { key: k, title: '', sub: '', ...p }];
    });
  };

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
          {bloodwork.map((m, i) => (
            <div key={m.id} className="mw-hrow" style={{ padding: '12px 0', borderTop: '0.5px solid var(--rule)', position: 'relative' }}>
              <div className="mw-caption">
                <Editable value={m.name} onChange={(v) => patchRow(setBloodwork, m.id, { name: v })} />
              </div>
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: 'var(--display)', fontSize: 26, color: 'var(--ink)' }}>
                  <Editable value={m.val} onChange={(v) => patchRow(setBloodwork, m.id, { val: v })} />
                </span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
                  <Editable value={m.unit} onChange={(v) => patchRow(setBloodwork, m.id, { unit: v })} />
                </span>
                <span style={{ marginLeft: 'auto', fontFamily: 'var(--serif)', fontSize: 16, color: 'var(--amber-2)', cursor: 'pointer' }}
                  onClick={() => {
                    const order = ['↗','→','↘'];
                    const idx = order.indexOf(m.arrow);
                    patchRow(setBloodwork, m.id, { arrow: order[(idx + 1) % order.length] });
                  }}
                  title="cycle direction"
                >{m.arrow}</span>
              </div>
              <svg viewBox="0 0 100 22" style={{ marginTop: 6, width: '100%', height: 22 }}>
                <polyline points={SPARKLINE_POINTS[i % SPARKLINE_POINTS.length]} fill="none" stroke="var(--ink-2)" strokeWidth="0.8" />
              </svg>
              <button className="mw-hrow-x" aria-label="remove marker"
                onClick={() => removeRow(setBloodwork, m.id)}
                style={{ position: 'absolute', top: 8, right: 0 }}>×</button>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 8, textAlign: 'center' }}>
          <button onClick={addBloodwork} className="mw-link">+ add a marker</button>
        </div>
      </div>

      <div style={{ padding: '24px 28px 0' }}>
        <div className="mw-section-h">imaging · clinician notes</div>
        <div style={{ marginTop: 12 }}>
          {imaging.map((r, i) => (
            <div key={r.id} className="mw-hrow" style={{
              padding: '12px 0', borderTop: i === 0 ? 'none' : '0.5px solid var(--rule)',
              display: 'grid', gridTemplateColumns: '1fr 22px', gap: 8, alignItems: 'baseline',
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <span className="mw-caption">
                    <Editable value={r.date} onChange={(v) => patchRow(setImaging, r.id, { date: v })} />
                  </span>
                  <span style={{ fontFamily: 'var(--display)', fontSize: 14, letterSpacing: '0.04em', color: 'var(--ink)' }}>
                    <Editable value={r.src} onChange={(v) => patchRow(setImaging, r.id, { src: v })} />
                  </span>
                </div>
                <div style={{ marginTop: 4, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 15, color: 'var(--ink-2)' }}>
                  <Editable value={r.note} onChange={(v) => patchRow(setImaging, r.id, { note: v })} placeholder="—" multiline />
                </div>
              </div>
              <button className="mw-hrow-x" aria-label="remove note" onClick={() => removeRow(setImaging, r.id)}>×</button>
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
          {baselines.map((b) => (
            <div key={b.id}>
              <div className="mw-plate" style={{ aspectRatio: '1 / 1' }}>
                <span className="annot" style={{ fontSize: 8.5 }}>
                  <Editable value={b.name} onChange={(v) => patchRow(setBaselines, b.id, { name: v })} />
                </span>
              </div>
              <div style={{ marginTop: 6, textAlign: 'center' }} className="mw-caption">
                <Editable value={b.last} onChange={(v) => patchRow(setBaselines, b.id, { last: v })} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '24px 28px 24px' }}>
        <div className="mw-section-h">anchors</div>
        <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="mw-card" style={{ padding: 14 }}>
            <div className="mw-caption">birth chart</div>
            <div style={{ marginTop: 6, fontFamily: 'var(--display)', fontSize: 16, color: 'var(--ink)' }}>
              <Editable value={anchorByKey('birthChart').title} onChange={(v) => patchAnchor('birthChart', { title: v })} placeholder="sun sign" />
            </div>
            <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-2)' }}>
              <Editable value={anchorByKey('birthChart').sub} onChange={(v) => patchAnchor('birthChart', { sub: v })} placeholder="moon · rising" />
            </div>
          </div>
          <div className="mw-card" style={{ padding: 14 }}>
            <div className="mw-caption">human design</div>
            <div style={{ marginTop: 6, fontFamily: 'var(--display)', fontSize: 16, color: 'var(--ink)' }}>
              <Editable value={anchorByKey('humanDesign').title} onChange={(v) => patchAnchor('humanDesign', { title: v })} placeholder="type" />
            </div>
            <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-2)' }}>
              <Editable value={anchorByKey('humanDesign').sub} onChange={(v) => patchAnchor('humanDesign', { sub: v })} placeholder="authority" />
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '0 28px 28px' }}>
        <hr className="mw-rule-double" />
        <div style={{ marginTop: 14, textAlign: 'center' }} className="mw-caption">
          marrow · a quiet ledger
        </div>
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button className="mw-link" onClick={onSignOut} style={{ opacity: 0.5 }}>sign out</button>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Main app — assumes signed-in user
// ───────────────────────────────────────────────────────────────
function MarrowApp({ client, userId, onSignOut }) {
  const [tab, setTab] = useState('today');
  const [currentDate, setCurrentDate] = useState(() => startOfDay(new Date()));
  const [openPlantId, setOpenPlantId] = useState(null);

  const [entries,   setEntries,   eL] = useSyncedArray(client, userId, 'entries',   { keyField: 'date', orderBy: 'date' });
  const [protocols, setProtocols, pL] = useSyncedArray(client, userId, 'protocols');
  const [plants,    setPlants,    plL]= useSyncedArray(client, userId, 'plants');
  const [bloodwork, setBloodwork, bL] = useSyncedArray(client, userId, 'bloodwork');
  const [imaging,   setImaging,   iL] = useSyncedArray(client, userId, 'imaging');
  const [baselines, setBaselines, baL]= useSyncedArray(client, userId, 'baselines');
  const [anchors,   setAnchors,   aL] = useSyncedArray(client, userId, 'anchors', { keyField: 'key', orderBy: 'key' });

  const allLoaded = eL && pL && plL && bL && iL && baL && aL;

  const viewRef = useRef(null);
  useEffect(() => { if (viewRef.current) viewRef.current.scrollTo({ top: 0, behavior: 'auto' }); }, [tab, openPlantId]);

  const upsertEntry = (date, patch) => {
    setEntries((xs) => {
      const existing = xs.find((e) => e.date === date);
      if (existing) return xs.map((e) => e.date === date ? { ...e, ...patch } : e);
      return [...xs, { date, tongue: '', bristol: null, energy: [], notes: '', ...patch }];
    });
  };

  const openPlant = (id) => setOpenPlantId(id);
  const closePlant = () => setOpenPlantId(null);
  const addPlant = () => {
    const id = 'plant-' + Date.now();
    setPlants((xs) => [...xs, {
      id, name: 'untitled', latin: 'genus species', family: 'family · parts',
      fig: '', plate: 'botanical plate',
      properties: [{ k: 'taste', v: '—' }, { k: 'temp', v: '—' }, { k: 'moisture', v: '—' }, { k: 'tcm', v: '—' }],
      quote: '', cite: '', first_met: shortStamp(new Date()), carried_in: '',
      history: [], position: xs.length,
    }]);
    setOpenPlantId(id);
  };
  const patchPlant = (id, p) => setPlants((xs) => xs.map((x) => x.id === id ? { ...x, ...p } : x));
  const removePlant = (id) => { setPlants((xs) => xs.filter((x) => x.id !== id)); setOpenPlantId(null); };
  const activePlant = plants.find((p) => p.id === openPlantId);

  if (!allLoaded) return <LoadingScreen note="opening the ledger…" />;

  let body;
  if (tab === 'today') {
    body = <TodayScreen entries={entries} upsertEntry={upsertEntry} currentDate={currentDate} setCurrentDate={setCurrentDate} client={client} userId={userId} />;
  } else if (tab === 'protocols') {
    body = <ProtocolsScreen items={protocols} setItems={setProtocols} />;
  } else if (tab === 'plants') {
    body = activePlant
      ? <PlantDetail plant={activePlant} onPatch={patchPlant} onBack={closePlant} onRemove={removePlant} />
      : <PlantsList plants={plants} onOpen={openPlant} onAdd={addPlant} />;
  } else if (tab === 'arc') {
    body = <ArcScreen
      bloodwork={bloodwork} setBloodwork={setBloodwork}
      imaging={imaging} setImaging={setImaging}
      baselines={baselines} setBaselines={setBaselines}
      anchors={anchors} setAnchors={setAnchors}
      onSignOut={onSignOut}
    />;
  }

  return (
    <>
      <div className="mw-view" ref={viewRef}>{body}</div>
      <TabBar active={tab} onChange={(t) => { setTab(t); if (t !== 'plants') setOpenPlantId(null); }} />
    </>
  );
}

// ───────────────────────────────────────────────────────────────
// Root — handles auth → seed → app
// ───────────────────────────────────────────────────────────────
function Root() {
  const client = supabaseClient;
  const [session, setSession] = useState(undefined);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!client) { setSession(null); return; }
    let sub;
    (async () => {
      const { data } = await client.auth.getSession();
      setSession(data.session || null);
      const { data: s } = client.auth.onAuthStateChange((_evt, sess) => setSession(sess || null));
      sub = s.subscription;
    })();
    return () => { if (sub) sub.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!client || !session?.user?.id) { setSeeded(false); return; }
    (async () => {
      try { await seedIfNeeded(client, session.user.id); } catch (e) { console.error('seed', e); }
      setSeeded(true);
    })();
  }, [session?.user?.id]);

  const signOut = async () => { if (client) await client.auth.signOut(); };

  let body;
  if (!client) {
    body = <LoadingScreen note="the network library hasn't loaded — check your connection." />;
  } else if (session === undefined) {
    body = <LoadingScreen note="reading the air…" />;
  } else if (!session) {
    body = <AuthScreen client={client} />;
  } else if (!seeded) {
    body = <LoadingScreen note="preparing the pages…" />;
  } else {
    body = <MarrowApp client={client} userId={session.user.id} onSignOut={signOut} />;
  }

  return (
    <div className="mw-app">
      <div className="mw-frame">{body}</div>
      {session && seeded && <SaveBadge />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root />);
