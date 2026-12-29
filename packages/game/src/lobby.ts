import { autosaving, loadAutosave, LocalSession } from '@soiree/app-core';
import { heroDef, HERO_IDS, LANE_NAMES, ROLE_LANE, ROLES, type Difficulty, type HeroId } from '@soiree/sim';
import { button, h, picture, type Page } from './hud.ts';
import type { Studio } from './studio.ts';
/** Everything before the match: who to play against, and with whom. */
const PAIRS = ROLES.map((r) => HERO_IDS.filter((x) => heroDef(x).role === r)) as [HeroId, HeroId][], STORE = 'soiree.lineup';
const BLURB: Record<Difficulty, string> = { novice: 'Plays on a whim.', tactician: 'Reads the board.' };
function recall(): HeroId[] | null { try { const r = JSON.parse(localStorage.getItem(STORE) ?? 'null') as unknown; return Array.isArray(r) && r.length === PAIRS.length && r.every((x, i) => PAIRS[i]!.includes(x as HeroId)) ? r as HeroId[] : null; } catch { return null; } }
function remember(x: HeroId[]): void { try { localStorage.setItem(STORE, JSON.stringify(x)); } catch { /* a private window forgets */ } }

/** What stands under the name on the title page. */
export function doors(pick: (d: Difficulty) => void, go: (s: LocalSession) => void): HTMLElement {
  const save = loadAutosave(), say = h('p', 'blurb', save ? `Your last match waits at tick ${save.state.mapTick}.` : 'Choose your rival.'), hint = (b: HTMLElement, t: string) => { for (const e of ['pointerenter', 'focus']) b.addEventListener(e, () => { say.textContent = t; }); return b; };
  return h('div', 'doors', save && hint(button('Continue', () => go(autosaving(LocalSession.resume(save))), 'go big'), `Against the ${save.setup.difficulty}, from tick ${save.state.mapTick}.`), h('div', 'pair', ...(['novice', 'tactician'] as const).map((d) => hint(button(d === 'novice' ? 'Novice' : 'Tactician', () => pick(d), save ? 'big' : 'go big'), BLURB[d]))), say);
}
export function lineup(s: Studio, page: Page, difficulty: Difficulty, back: () => void, go: (s: LocalSession) => void): HTMLElement {
  const mine = recall() ?? PAIRS.map((q) => q[0]), info = h('aside', 'kit'), cols = h('div', 'cols'); const other = (i: number) => PAIRS[i]!.find((x) => x !== mine[i])!; const show = (id: HeroId | null) => { info.replaceChildren(id ? page.hero(id) : h('p', '', 'Click a pair to trade. Whoever you leave plays for your rival.')); };
  const lay = (i: number, spin = false): HTMLElement => { const role = ROLES[i]!, lane = ROLE_LANE[role], one = (id: HeroId, own: boolean) => { const f = h('div', own ? 'dancer mine' : 'dancer theirs', picture(s, `fig:${id}`, own ? 210 : 158, own ? 280 : 200), h('strong', '', heroDef(id).name)); f.addEventListener('pointerenter', () => show(id)); return f; }; const b = h('button', `col${spin ? ' spin' : ''}`, one(other(i), false), h('span', 'role', h('b', '', role), lane === -1 ? 'the jungle' : `${{ top: 'top', mid: 'middle', bot: 'bottom' }[LANE_NAMES[lane]]} lane`), one(mine[i]!, true)); b.type = 'button'; b.setAttribute('aria-label', `${role}: you have ${heroDef(mine[i]!).name}, they have ${heroDef(other(i)).name}. Trade.`); b.addEventListener('click', () => { trade(i); show(mine[i]!); }); b.addEventListener('focus', () => show(mine[i]!)); return b; };
  const trade = (i: number) => { mine[i] = other(i); remember(mine); const n = lay(i, true), was = cols.children[i]!, had = was === document.activeElement; was.replaceWith(n); if (had) n.focus(); }; cols.append(...ROLES.map((_, i) => lay(i))); show(null);
  return h('div', 'lineup', h('header', '', h('h1', '', 'Choose your company'), h('p', '', `Your rival, a ${difficulty}, takes whoever you leave.`)), h('div', 'floor', h('div', 'names', h('span', 'theirs', 'Theirs'), h('span', 'mine', 'Yours')), cols, info), h('footer', '', button('Back', back), button('Shuffle', () => ROLES.forEach((_, i) => { if (Math.random() < 0.5) trade(i); })), button('Begin', () => { remember(mine); go(autosaving(new LocalSession({ seed: (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0, difficulty, side: 0, teams: [[...mine], ROLES.map((_, i) => other(i))] }))); }, 'go big')));
}
