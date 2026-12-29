import { cardRules } from '@soiree/app-core';
import { cardDef, heroDef, type CardId, type HeroId } from '@soiree/sim';
import { createSignal, For, Show, type JSX } from 'solid-js';
import { render } from 'solid-js/web';
import duchess from '../plates/duchess.webp';
import rekindle from '../plates/rekindle.webp';
import reliquary from '../plates/reliquary.webp';
import snuff from '../plates/snuff.webp';
import waxSeal from '../plates/waxseal.webp';
import type { Director } from '../director/director.ts';
import type { Pick } from '../overworld/board.ts';
import './hud.css';

type View = 'board' | 'between' | 'fight';
interface Hit { id: number; amount: number; x: number; y: number }
const [view, setView] = createSignal<View>('board');
const [selected, setSelected] = createSignal<Pick>(null);
const [ready, setReady] = createSignal(false);
const [busy, setBusy] = createSignal(false);
const [rehearsing, setRehearsing] = createSignal(false);
const [said, say] = createSignal('');
const [hits, setHits] = createSignal<Hit[]>([]);
const WHO = { left: 'tallowDuchess', right: 'brassReliquary' } as const satisfies Record<string, HeroId>;
const PLATE: Partial<Record<HeroId, string>> = { tallowDuchess: duchess, brassReliquary: reliquary };
const ART: Partial<Record<CardId, string>> = { snuff, waxSeal, rekindle };
const full = { left: heroDef(WHO.left).stats.hp, right: heroDef(WHO.right).stats.hp };
const [hp, setHp] = createSignal({ ...full });
/** Every caption is on the page from the start and only fades, so none has to be painted mid-blow. */
const SAYINGS = ['Gutter', 'Grapeshot'];
let n = 0;

/** What the director may change; everything else here only reads. */
export const ui = {
  setView: (v: View) => { setView(v); if (v === 'between') say(''); }, setSelected, setReady, setBusy, say,
  /** Draws the fight's interface once, too faintly to see, so the browser's first-time work is over before it matters. */
  async rehearse(): Promise<void> {
    setRehearsing(true); setHits([{ id: -1, amount: 0, x: -200, y: -200 }]);
    for (let i = 0; i < 24; i++) await new Promise(requestAnimationFrame);
    setRehearsing(false); setHits((h) => h.filter((x) => x.id >= 0));
  },
  hit(who: 'left' | 'right', amount: number, at: { x: number; y: number }) {
    const id = n++; setHp((h) => ({ ...h, [who]: Math.max(0, h[who] - amount) })); setHits((h) => [...h, { id, amount, ...at }]); setTimeout(() => setHits((h) => h.filter((x) => x.id !== id)), 1100);
  },
};

/** A pressure gauge: ticks round the rim, a needle, the number in the middle. */
function Gauge(p: { value: number; max: number; label: string }): JSX.Element {
  const a = () => -120 + 240 * (p.value / p.max);
  return (
    <figure class="gauge" aria-label={`${p.label}: ${p.value} of ${p.max}`}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="48" class="rim" /><circle r="41" class="dial" />
        <For each={Array.from({ length: 21 }, (_, i) => i)}>{(i) => <line y1={i % 5 ? -36 : -33} y2="-39" transform={`rotate(${-120 + i * 12})`} class={i <= (p.value / p.max) * 20 ? 'lit' : ''} />}</For>
        <path d="M-2 6 L0 -31 L2 6 Z" class="needle" style={{ transform: `rotate(${a()}deg)` }} /><circle r="4.5" class="hub" />
        <text y="25">{p.value}</text>
      </svg>
      <figcaption>{p.label}</figcaption>
    </figure>
  );
}

function Card(p: { id: CardId; owner: HeroId; tilt: number }): JSX.Element {
  const d = cardDef(p.id);
  return (
    <article class="card" tabindex="0" style={{ '--tilt': `${p.tilt}deg`, '--drop': `${Math.abs(p.tilt) * 2.2}px` }}>
      <span class="cost">{d.cost}</span><h3>{d.name}</h3>
      <div class="art" style={{ 'background-image': `url(${ART[p.id] ?? PLATE[p.owner]})` }} />
      <p class="kind">{d.stages.includes('play') ? `Initiative ${d.initiative}` : d.stages.join(', ')}</p>
      <p class="text">{d.text}</p>
      <div class="rules" role="note"><For each={cardRules(p.id)}>{(l) => <p>{l}</p>}</For></div>
    </article>
  );
}

function Inspector(p: { id: HeroId }): JSX.Element {
  const d = () => heroDef(p.id);
  return (
    <aside class="panel" aria-live="polite">
      <header style={{ 'background-image': `url(${PLATE[p.id]})` }}><h2>{d().name}</h2></header>
      <dl class="stats"><For each={[['Health', d().stats.hp], ['Damage', d().stats.dmg], ['Resist', d().stats.res], ['Speed', d().stats.spd]] as const}>{([k, v]) => <div><dt>{k}</dt><dd>{v}</dd></div>}</For></dl>
      <For each={[['On the map', d().map], ['In a fight', d().fight], ['Ultimate', d().ult]] as const}>{([k, a]) => <section><h4><span>{k}</span> {a.name}</h4><p>{a.text}</p></section>}</For>
    </aside>
  );
}

function Plate(p: { who: 'left' | 'right' }): JSX.Element {
  return (
    <div class={`foe ${p.who}`}>
      <h2>{heroDef(WHO[p.who]).name}</h2>
      <div class="life"><i style={{ width: `${(hp()[p.who] / full[p.who]) * 100}%` }} /><b style={{ width: `${(hp()[p.who] / full[p.who]) * 100}%` }} /></div>
      <span>{hp()[p.who]}</span>
    </div>
  );
}

function Hud(p: { d: Director }): JSX.Element {
  const hand: CardId[] = ['snuff', 'waxSeal', 'rekindle'];
  return (
    <>
      <div class="layer board" classList={{ off: view() !== 'board', faint: rehearsing() }} inert={view() !== 'board'}>
        <Show when={selected()} fallback={<p class="tip">Click a hero to read their kit. Drag to look round, scroll to come closer.</p>}>{(s) => <Inspector id={s() === 'duchess' ? 'tallowDuchess' : 'brassReliquary'} />}</Show>
        <div class="hand"><For each={hand}>{(id, i) => <Card id={id} owner="tallowDuchess" tilt={(i() - 1) * 4} />}</For></div>
        <div class="corner"><Gauge value={12} max={20} label="Mana" /><button type="button" disabled={busy()} onClick={() => p.d.dive()}>Begin the fight</button><small>{ready() ? '' : 'The hall is still being lit; a fight now is fought on the board.'}</small></div>
      </div>
      <div class="layer fight" classList={{ off: view() !== 'fight', faint: rehearsing() }} inert={view() !== 'fight'}>
        <Plate who="left" /><Plate who="right" /><For each={SAYINGS}>{(s) => <p class="said" data-on={said() === s}>{s}</p>}</For>
        <div class="foot"><button class="thin" type="button" disabled={busy()} onClick={() => { if (hp().left < 200 || hp().right < 200) setHp({ ...full }); p.d.exchange(); }}>Strike again</button><button class="thin" type="button" disabled={busy()} onClick={() => p.d.rise()}>Return to the estate</button></div>
      </div>
      <div class="hits" aria-hidden="true"><For each={hits()}>{(h) => <b style={{ left: `${h.x}px`, top: `${h.y}px` }}>{h.amount}</b>}</For></div>
    </>
  );
}
export function mount(root: Element, d: Director): void { render(() => <Hud d={d} />, root); }
