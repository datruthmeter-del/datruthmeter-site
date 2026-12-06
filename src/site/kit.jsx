import { createContext, Fragment, useContext, useEffect, useState } from 'react';

/* Shared pieces every section uses. Nothing here knows about the editor: the public page
   and the /edit canvas render the same components (src/site/config.jsx). */

/* ---------- page context: what any section can reach ---------- */

export const Page = createContext({
  play: () => {},
  contactEmail: '',
  sendfoxUrl: '',
  editing: false,
});
export const usePage = () => useContext(Page);

/* Resolves an image path to something an <img> can show. Identity on the public page; the
   editor provides one that shows photos picked but not yet published (src/edit/photo-field.jsx). */
export const ImgSrc = createContext((p) => p);

/* ---------- text conventions Tim types in the editor ----------
   *word*   red
   ~word~   outlined
   a new line in a heading is a line break */
export function Accent({ text = '', outline = 'outline-text' }) {
  const lines = String(text).split('\n');
  return lines.map((line, li) => (
    <Fragment key={li}>
      {li > 0 && <br />}
      {line.split(/(\*[^*]+\*|~[^~]+~)/g).map((part, i) => {
        if (/^\*[^*]+\*$/.test(part)) return <span key={i} className="text-red">{part.slice(1, -1)}</span>;
        if (/^~[^~]+~$/.test(part)) return <span key={i} className={outline}>{part.slice(1, -1)}</span>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </Fragment>
  ));
}

export const BANDS = {
  ink: 'band-ink',
  paper: 'band-paper',
  navy: 'band-navy',
  red: 'band-red',
};

export const ytThumb = (id, own) => own || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '');

export function Img({ src, ...rest }) {
  const resolve = useContext(ImgSrc);
  if (!src) return null;
  return <img src={resolve(src)} {...rest} />;
}

/* ---------- the mark ---------- */

export function Thermo({ className = '', fill = 1 }) {
  // Drawn from his logo: a thermometer with a flame behind the bulb.
  const h = 150 * fill;
  return (
    <svg viewBox="0 0 60 220" className={className} aria-hidden>
      <path d="M30 150c-22 8-30 30-22 48 6 13 20 20 30 18-8-6-12-14-9-24 3 6 8 9 13 9-4-8-2-17 4-24 4 10 12 14 12 26 6-12 4-28-8-40-6-6-14-9-20-13z" fill="var(--color-blood)" />
      <rect x="22" y="8" width="16" height="170" rx="8" fill="none" stroke="var(--color-paper)" strokeWidth="3" />
      <rect x="26.5" y={172 - h} width="7" height={h} rx="3.5" fill="var(--color-red)" />
      <circle cx="30" cy="186" r="15" fill="var(--color-red)" stroke="var(--color-paper)" strokeWidth="3" />
    </svg>
  );
}

/* ---------- the scroll gauge ----------
   Stops are read from the page itself: any section with a "gauge word" renders
   data-gauge, so adding, removing or moving sections in the editor moves the stops. */

export function useScroll(rootRef) {
  const [state, setState] = useState({ p: 0, stops: [], active: 0 });
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const on = () => {
      const max = doc.documentElement.scrollHeight - win.innerHeight;
      const p = max > 0 ? Math.min(1, win.scrollY / max) : 0;
      const stops = [...el.querySelectorAll('[data-gauge]')].map((s) => ({ id: s.id, word: s.dataset.gauge }));
      let active = 0;
      stops.forEach((s, i) => {
        const node = s.id && doc.getElementById(s.id);
        if (node && node.getBoundingClientRect().top < win.innerHeight * 0.5) active = i;
      });
      setState((prev) => (prev.p === p && prev.active === active && prev.stops.length === stops.length && prev.stops.every((s, i) => s.word === stops[i].word && s.id === stops[i].id) ? prev : { p, stops, active }));
    };
    on();
    win.addEventListener('scroll', on, { passive: true });
    win.addEventListener('resize', on);
    const mo = new win.MutationObserver(on);
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-gauge', 'id'] });
    return () => { win.removeEventListener('scroll', on); win.removeEventListener('resize', on); mo.disconnect(); };
  }, [rootRef]);
  return state;
}

export function MeterRail({ p, stops, active }) {
  return (
    <>
      <div className="fixed left-0 right-0 top-0 z-50 h-1 bg-paper/10 lg:hidden">
        <div className="h-full bg-red" style={{ width: `${p * 100}%` }} />
      </div>
      <nav className="fixed left-0 top-0 z-40 hidden h-screen w-20 flex-col items-center justify-between border-r border-paper/10 bg-ink/80 py-6 backdrop-blur lg:flex" aria-label="Sections">
        <a href="#top" className="display text-sm tracking-widest [writing-mode:vertical-rl] rotate-180">DaTruth<span className="text-red">Meter</span></a>
        <div className="relative flex h-[46vh] w-full justify-center">
          <div className="relative h-full w-3 rounded-full border-2 border-paper/70">
            <div className="absolute bottom-0 left-0 right-0 rounded-full bg-red" style={{ height: `${Math.max(p, 0.03) * 100}%` }} />
          </div>
          <div className="absolute -bottom-6 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full border-2 border-paper/70 bg-red" />
          {stops.map((s, i) => (
            <a key={`${s.id}-${i}`} href={`#${s.id}`} aria-label={s.word} className="group absolute left-[calc(50%+14px)] flex items-center" style={{ bottom: `${(stops.length > 1 ? i / (stops.length - 1) : 0) * 92 + 2}%` }}>
              <span className={`h-px w-3 ${active >= i ? 'bg-red' : 'bg-paper/40'}`} />
            </a>
          ))}
        </div>
        <div className="mono text-center text-[9px] leading-tight text-paper/60">
          <span className="display block text-2xl text-paper tabular-nums">{Math.round(p * 100)}°</span>
          {stops[active]?.word}
        </div>
      </nav>
    </>
  );
}

/* ---------- video player ---------- */

export function Player({ id, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!id) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-night/95 p-4 text-cream" onClick={onClose} role="dialog" aria-modal>
      <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex justify-between">
          <span className="mono text-xs text-red">Now playing</span>
          <button onClick={onClose} className="mono text-xs hover:text-red">Close</button>
        </div>
        <div className="aspect-video w-full bg-night">
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title="DaTruthMeter video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      </div>
    </div>
  );
}

/* ---------- light / dark ---------- */

const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch { /* private mode: fine */ } },
};
export { store };

export function useTheme(rootRef) {
  const [pref, setPref] = useState(() => {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (q === 'light' || q === 'dark') return q;
    const s = store.get('dtm-theme');
    return s === 'light' || s === 'dark' ? s : 'system';
  });
  const mq = () => window.matchMedia('(prefers-color-scheme: light)');
  const [sys, setSys] = useState(() => (mq().matches ? 'light' : 'dark'));

  useEffect(() => {
    const m = mq();
    const on = (e) => setSys(e.matches ? 'light' : 'dark');
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  const theme = pref === 'system' ? sys : pref;

  useEffect(() => {
    const html = rootRef.current?.ownerDocument.documentElement;
    if (!html) return undefined;
    html.classList.toggle('hub-light', theme === 'light');
    return () => html.classList.remove('hub-light');
  }, [theme, rootRef]);

  const choose = (t) => { setPref(t); store.set('dtm-theme', t); };
  return [theme, choose];
}

export function ThemeSwitch({ theme, onChoose, className = '' }) {
  return (
    <div className={`mono flex border border-paper/25 text-[10px] ${className}`} role="group" aria-label="Color theme">
      {['light', 'dark'].map((t) => (
        <button key={t} onClick={() => onChoose(t)} aria-pressed={theme === t}
          className={`px-2.5 py-1.5 ${theme === t ? 'bg-paper text-ink' : 'hover:text-red'}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

/* ---------- marquee ---------- */

export function MarqueeRow({ words }) {
  const list = words.length ? words : ['Let’s tell da truth'];
  const row = [...list, ...list, ...list];
  return (
    <div className="overflow-hidden border-y border-paper/15 bg-red py-3 text-cream">
      <div className="marquee">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {row.map((w, i) => (
              <span key={i} className="display flex items-center gap-6 px-6 text-3xl sm:text-4xl">
                {w}<Thermo className="h-8 w-3" fill={0.7} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- The Syllabus signup ----------
   One form for the section and the pop-up. Site settings > SendFox form takes whatever SendFox
   gives: the one-line embed (<script ... data-form="slug">), the legacy embed code, or the bare
   form address. With a slug we read the form's public settings the way SendFox's embed.js does
   (GET {api}/embed/forms/{slug}: action, fields, reCAPTCHA), then post in place with SendFox's
   fields (email, first_name when the form has it, a_password honeypot, g-recaptcha-response),
   so the visitor never leaves the page. If the browser blocks that request, the form falls back
   to a plain post to SendFox. SendFox only serves the settings to its allowed embed domains. */

export function parseSendfox(raw = '') {
  const str = String(raw);
  const action = (str.match(/https:\/\/sendfox\.com\/form\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/) || [''])[0];
  const slug = (str.match(/data-form=["']?([A-Za-z0-9_-]+)/) || [])[1] || '';
  const api = ((str.match(/data-api=["']?(https:\/\/[^"'\s>]+)/) || [])[1] || 'https://sendfox.com').replace(/\/+$/, '');
  return { action, slug, api };
}
export const hasSendfox = (raw) => { const f = parseSendfox(raw); return Boolean(f.action || f.slug); };

const sfConfigs = {};
function loadSendfox(raw) {
  const { action, slug, api } = parseSendfox(raw);
  if (!slug) return Promise.resolve(action ? { action, fields: null, recaptcha: null } : null);
  const key = `${api}|${slug}`;
  sfConfigs[key] ||= fetch(`${api}/embed/forms/${encodeURIComponent(slug)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((c) => (c && c.action ? c : action ? { action, fields: null, recaptcha: null } : null))
    .catch(() => (action ? { action, fields: null, recaptcha: null } : null));
  return sfConfigs[key];
}

function useSendfox(raw) {
  const [conf, setConf] = useState(undefined); // undefined = loading, null = not available
  useEffect(() => {
    let on = true;
    setConf(undefined);
    loadSendfox(raw).then((c) => on && setConf(c));
    return () => { on = false; };
  }, [raw]);
  return conf;
}

let recaptchaScript;
function recaptchaToken(siteKey) {
  recaptchaScript ||= new Promise((ok, fail) => {
    const el = document.createElement('script');
    el.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    el.onload = () => ok(window.grecaptcha);
    el.onerror = (e) => { recaptchaScript = null; el.remove(); fail(e); };
    document.head.appendChild(el);
  });
  const token = recaptchaScript.then((g) => new Promise((ok, fail) => g.ready(() => g.execute(siteKey, { action: 'embedded_form' }).then(ok, fail))));
  const timeout = new Promise((ok) => setTimeout(() => ok(null), 8000));
  return Promise.race([token.catch(() => null), timeout]);
}

export const POPUP_KEY = 'dtm-syllabus-popup';

export function SyllabusForm({ compact = false, button = 'Get The Syllabus', onDone }) {
  const { sendfoxUrl, editing } = usePage();
  const conf = useSendfox(sendfoxUrl);
  const [state, setState] = useState('idle'); // idle | sending | done
  const [error, setError] = useState('');
  const live = Boolean(conf && conf.action);

  if (conf === null && !editing) {
    return <p className="mono text-[11px] text-paper/60">Sign-ups for The Syllabus open soon.</p>;
  }
  if (state === 'done') {
    return (
      <p className="display text-3xl text-red" role="status">
        {live ? 'You are on the list. Watch your inbox.' : 'Preview only. Paste the SendFox form in Site settings to switch this on.'}
      </p>
    );
  }
  const askName = !conf || !conf.fields || conf.fields.some((f) => f.name === 'first_name');

  async function submit(e) {
    e.preventDefault();
    if (!live) { if (conf === null) { setState('done'); onDone?.(); } return; }
    const form = e.currentTarget;
    setState('sending');
    setError('');
    if (conf.recaptcha && conf.recaptcha.enabled && conf.recaptcha.siteKey) {
      const t = await recaptchaToken(conf.recaptcha.siteKey);
      if (t) form.elements['g-recaptcha-response'].value = t;
    }
    let res;
    try {
      res = await fetch(conf.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    } catch {
      form.submit(); // the browser blocked the request: send them to SendFox the plain way
      return;
    }
    if (res.ok) { setState('done'); onDone?.(); return; }
    let msg = res.status === 429 ? 'Too many sign-ups from this device right now. Please try again later.' : 'That did not go through. Please try again.';
    try {
      const j = await res.json();
      const first = j && j.errors && Object.values(j.errors).flat()[0];
      if (first) msg = String(first);
    } catch { /* keep the plain message */ }
    setError(msg);
    setState('idle');
  }

  return (
    <form action={live ? conf.action : undefined} method="post" onSubmit={submit}
      className={`grid gap-3 ${compact ? '' : askName ? 'sm:grid-cols-[1fr_1.3fr_auto]' : 'sm:grid-cols-[1fr_auto]'}`}>
      {askName && (
        <label className="block">
          <span className="sr-only">First name</span>
          <input name="first_name" autoComplete="given-name" placeholder="First name"
            className="w-full border border-paper/25 bg-transparent px-4 py-3 font-[family-name:var(--font-mono)] text-sm outline-none placeholder:text-paper/45 focus:border-red" />
        </label>
      )}
      <label className="block">
        <span className="sr-only">Email</span>
        <input name="email" type="email" required autoComplete="email" placeholder="you@school.org"
          className="w-full border border-paper/25 bg-transparent px-4 py-3 font-[family-name:var(--font-mono)] text-sm outline-none placeholder:text-paper/45 focus:border-red" />
      </label>
      <div style={{ position: 'absolute', left: '-5000px' }} aria-hidden="true">
        <input type="text" name="a_password" tabIndex={-1} defaultValue="" autoComplete="off" />
        <input type="hidden" name="g-recaptcha-response" defaultValue="" />
      </div>
      <button disabled={state === 'sending' || conf === undefined} className="display bg-red px-7 py-3 text-xl text-cream hover:bg-blood disabled:opacity-60">
        {state === 'sending' ? 'Sending…' : button}
      </button>
      {error && <p className={`text-sm text-red ${compact ? '' : 'sm:col-span-full'}`} role="alert">{error}</p>}
    </form>
  );
}

export function SyllabusPopup({ show, onClose, kicker, title, body }) {
  const { sendfoxUrl } = usePage();
  const conf = useSendfox(sendfoxUrl);
  useEffect(() => {
    if (!show) return undefined;
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [show, onClose]);
  if (!show || !conf) return null;
  return (
    <div className="pop-in fixed bottom-4 right-3 z-[75] w-[calc(100%-1.5rem)] max-w-sm border border-paper/25 bg-ink p-6 shadow-2xl sm:right-6" role="dialog" aria-label={title}>
      <div className="flex items-start justify-between gap-4">
        <p className="mono text-[10px] text-red">{kicker}</p>
        <button onClick={onClose} className="mono text-[10px] hover:text-red" aria-label="Close">Close</button>
      </div>
      <p className="display mt-2 text-4xl">{title}</p>
      <p className="mt-2 text-paper/75">{body}</p>
      <div className="mt-5"><SyllabusForm compact onDone={() => store.set(POPUP_KEY, 'subscribed')} /></div>
    </div>
  );
}

/* ---------- inquiry form (opens the visitor's email) ---------- */

export function InquiryForm({ heading, options }) {
  const { contactEmail } = usePage();
  const kinds = options.length ? options : ['General'];
  const [kind, setKind] = useState(kinds[0]);
  const send = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `${f.get('message') || ''}\n\n${f.get('name') || ''}\n${f.get('org') || ''}`;
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(`${kind}: ${f.get('org') || f.get('name') || 'Inquiry'}`)}&body=${encodeURIComponent(body)}`;
  };
  return (
    <form onSubmit={send} className="border border-paper/25 p-6 sm:p-8">
      <p className="mono text-[10px] text-red">Inquire</p>
      <p className="display mt-2 text-4xl">{heading}</p>
      <div className="mono mt-6 flex flex-wrap gap-2 text-[10px]" role="radiogroup" aria-label="What is this about">
        {kinds.map((k) => (
          <button type="button" key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
            className={`border px-3 py-2 ${kind === k ? 'border-red bg-red text-cream' : 'border-paper/25 hover:border-paper'}`}>{k}</button>
        ))}
      </div>
      {[['name', 'Your name', 'name'], ['org', 'School, district or organization', 'organization']].map(([n, l, ac]) => (
        <label key={n} className="mt-5 block">
          <span className="mono text-[10px] text-paper/60">{l}</span>
          <input name={n} autoComplete={ac} className="mt-1 w-full border-b border-paper/40 bg-transparent py-2 text-lg outline-none focus:border-red" />
        </label>
      ))}
      <label className="mt-5 block">
        <span className="mono text-[10px] text-paper/60">What you have in mind</span>
        <textarea name="message" rows={3} className="mt-1 w-full resize-none border-b border-paper/40 bg-transparent py-2 text-lg outline-none focus:border-red" />
      </label>
      <button className="display mt-7 w-full bg-paper px-6 py-4 text-xl text-ink hover:bg-red hover:text-cream">Send</button>
      <p className="mono mt-3 text-[9px] text-paper/50">Opens your email, addressed to {contactEmail}</p>
    </form>
  );
}
