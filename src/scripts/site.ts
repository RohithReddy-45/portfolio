import { mentions, skillPhrases } from '@/lib/skills';

declare global {
  interface Window { umami?: { track: (name: string, data?: Record<string, string | number>) => void } }
}

type LinkItem = { label: string; href: string; group: string; keywords?: string };
type Command = { label: string; group: string; keywords?: string; onlyOnSearch?: boolean; hint?: string; run: () => void };

const track = (name: string, data?: Record<string, string | number>) => {
  try { window.umami?.track(name, data); } catch { /* analytics is optional */ }
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;

const data: { email: string; links: LinkItem[] } = JSON.parse(el('site-data')?.textContent || '{"email":"","links":[]}');

// ---- toast ----------------------------------------------------------------
const toast = el('toast');
let toastTimer = 0;
function showToast(message: string) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

// ---- copy email -------------------------------------------------------------
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

const copyButton = el<HTMLButtonElement>('copy-email');
let copyTimer = 0;
async function copyEmail() {
  const ok = await copyText(data.email);
  showToast(ok ? 'Email copied' : `Couldn't copy. The address is ${data.email}`);
  if (ok && copyButton) {
    copyButton.classList.add('is-copied');
    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => copyButton.classList.remove('is-copied'), 2000);
  }
}
copyButton?.addEventListener('click', copyEmail);

// ---- skills <-> projects ----------------------------------------------------
const projectEls = [...document.querySelectorAll<HTMLElement>('.project[data-skills]')];
const skillEls = [...document.querySelectorAll<HTMLElement>('.skills .skill[data-skill]')];
const usage = el('skill-usage');
let activeSkill: string | null = null;

const projectKeys = (p: HTMLElement) => (p.dataset.skills || '').split('|');

function clearHighlights() {
  activeSkill = null;
  projectEls.forEach((p) => p.classList.remove('is-match', 'is-dim'));
  document.querySelectorAll('.is-hit').forEach((e) => e.classList.remove('is-hit'));
  skillEls.forEach((s) => s.hasAttribute('aria-pressed') && s.setAttribute('aria-pressed', 'false'));
  usage?.replaceChildren();
}

function highlight(keys: Set<string>) {
  projectEls.forEach((p) => {
    const hit = projectKeys(p).some((k) => keys.has(k));
    p.classList.toggle('is-match', hit);
    p.classList.toggle('is-dim', !hit);
    p.querySelectorAll<HTMLElement>('[data-skill]').forEach((t) => t.classList.toggle('is-hit', keys.has(t.dataset.skill!)));
  });
  skillEls.forEach((s) => s.classList.toggle('is-hit', keys.has(s.dataset.skill!)));
  return projectEls.filter((p) => p.classList.contains('is-match'));
}

function goTo(target: HTMLElement | null) {
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
}

function projectLinks(projects: HTMLElement[], counts?: Map<HTMLElement, number>) {
  const nodes: (Node | string)[] = [];
  projects.forEach((p, i) => {
    if (i > 0) nodes.push(i === projects.length - 1 ? ' and ' : ', ');
    const a = document.createElement('a');
    a.href = `#${p.id}`;
    a.textContent = p.dataset.title || p.id;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (fit?.open) fit.close();
      goTo(p);
      history.replaceState(null, '', `#${p.id}`);
    });
    nodes.push(a);
    const n = counts?.get(p);
    if (n) nodes.push(` (${n})`);
  });
  return nodes;
}

function clearButton() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'text-button';
  b.textContent = 'Clear';
  b.addEventListener('click', clearHighlights);
  return b;
}

function selectSkill(button: HTMLElement) {
  const key = button.dataset.skill!;
  if (activeSkill === key) { clearHighlights(); return; }
  clearHighlights();
  activeSkill = key;
  button.setAttribute('aria-pressed', 'true');
  const used = highlight(new Set([key]));
  usage?.append(`${button.textContent} is used in `, ...projectLinks(used), '. ', clearButton());
  track('Skill', { skill: button.textContent || key });
}

skillEls.forEach((s) => {
  if (s.tagName === 'BUTTON') s.addEventListener('click', () => selectSkill(s));
});

// ---- job description match ---------------------------------------------------
const fit = el<HTMLDialogElement>('fit');
const fitText = el<HTMLTextAreaElement>('fit-text');
const fitResult = el('fit-result');

function openFit() {
  if (!fit) return;
  fit.showModal();
  fitText?.focus();
  track('Job match opened');
}

function runFit() {
  if (!fitText || !fitResult) return;
  const text = fitText.value;
  fitResult.replaceChildren();
  if (!text.trim()) {
    fitResult.textContent = 'Paste a job description first.';
    return;
  }
  const seen = new Set<string>();
  const matched = skillEls.filter((s) => {
    const key = s.dataset.skill!;
    if (seen.has(key)) return false;
    seen.add(key);
    return skillPhrases(s.textContent || key).some((phrase) => mentions(text, phrase));
  });
  track('Job match', { matches: matched.length });

  if (!matched.length) {
    clearHighlights();
    fitResult.textContent = 'None of the skills listed on this page appear in this text.';
    return;
  }

  const keys = new Set(matched.map((s) => s.dataset.skill!));
  clearHighlights();
  activeSkill = 'job';
  highlight(keys);

  const counts = new Map(projectEls.map((p) => [p, projectKeys(p).filter((k) => keys.has(k)).length]));
  const ranked = projectEls.filter((p) => counts.get(p)! > 0).sort((a, b) => counts.get(b)! - counts.get(a)!);

  const summary = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${matched.length} ${matched.length === 1 ? 'skill' : 'skills'}`;
  summary.append(strong, ' from this posting appear on this page:');
  const chips = document.createElement('ul');
  chips.className = 'fit-chips';
  matched.forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s.textContent;
    chips.append(li);
  });
  fitResult.append(summary, chips);
  if (ranked.length) {
    const p = document.createElement('p');
    p.className = 'fit-projects';
    p.append('Most relevant projects: ', ...projectLinks(ranked, counts), '.');
    fitResult.append(p);
  }
  usage?.append(`Highlighting ${matched.length} ${matched.length === 1 ? 'skill' : 'skills'} from a job description. `, clearButton());
}

el('fit-open')?.addEventListener('click', openFit);
el('fit-run')?.addEventListener('click', runFit);
fitText?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); runFit(); }
});
fit?.querySelector('[data-close]')?.addEventListener('click', () => fit.close());
fit?.addEventListener('click', (e) => { if (e.target === fit) fit.close(); });

// ---- command menu -----------------------------------------------------------
const palette = el<HTMLDialogElement>('palette');
const input = el<HTMLInputElement>('palette-input');
const list = el<HTMLUListElement>('palette-list');
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
document.querySelectorAll('.mod-key').forEach((k) => { k.textContent = isMac ? '⌘' : 'Ctrl'; });

const section = (label: string, id: string, keywords = ''): Command => ({ label, group: 'Go to', keywords, run: () => goTo(el(id)) });
const external = (href: string) => () => window.open(href, '_blank', 'noopener');

const commands: Command[] = [
  section('Experience', 'experience', 'work ctrlcampus job'),
  section('Projects', 'projects', 'work portfolio'),
  section('Skills', 'skills', 'stack tech'),
  section('Personal GitHub', 'github', 'commits activity contributions'),
  { label: 'Copy email address', group: 'Actions', keywords: 'contact mail', run: copyEmail },
  { label: 'Match a job description', group: 'Actions', keywords: 'fit job posting jd recruiter compare', run: openFit },
  { label: 'Switch theme', group: 'Actions', keywords: 'dark light mode', run: () => el('theme-toggle')?.click() },
  ...data.links.map((l): Command => ({ label: l.label, group: l.group, keywords: l.keywords, hint: '↗', run: external(l.href) })),
  ...skillEls.filter((s) => s.tagName === 'BUTTON').map((s): Command => ({
    label: `Projects using ${s.textContent}`,
    group: 'Skills',
    onlyOnSearch: true,
    run: () => { goTo(el('skills')); if (activeSkill !== s.dataset.skill) selectSkill(s); },
  })),
];
// Group order in the menu; "Open resume" leads the actions.
const GROUP_ORDER = ['Actions', 'Go to', 'Profiles', 'Projects', 'Skills'];
commands.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group)
  || Number(b.label === 'Open resume') - Number(a.label === 'Open resume'));

let visible: Command[] = [];
let activeIndex = 0;

function filterCommands(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return commands.filter((c) => !c.onlyOnSearch);
  const order = GROUP_ORDER;
  return commands
    .filter((c) => {
      const hay = `${c.label} ${c.group} ${c.keywords ?? ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => Number(!a.label.toLowerCase().startsWith(words[0])) - Number(!b.label.toLowerCase().startsWith(words[0]))
      || order.indexOf(a.group) - order.indexOf(b.group));
}

function render() {
  if (!list || !input) return;
  visible = filterCommands(input.value);
  activeIndex = Math.min(activeIndex, Math.max(visible.length - 1, 0));
  list.replaceChildren();
  if (!visible.length) {
    const li = document.createElement('li');
    li.className = 'palette-empty';
    li.setAttribute('role', 'presentation');
    li.textContent = 'No matches';
    list.append(li);
    input.removeAttribute('aria-activedescendant');
    return;
  }
  let group = '';
  visible.forEach((c, i) => {
    if (!input.value.trim() && c.group !== group) {
      group = c.group;
      const h = document.createElement('li');
      h.className = 'group';
      h.setAttribute('role', 'presentation');
      h.textContent = group;
      list.append(h);
    }
    const li = document.createElement('li');
    li.id = `cmd-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === activeIndex));
    const label = document.createElement('span');
    label.textContent = c.label;
    li.append(label);
    const hint = c.hint ?? (input.value.trim() ? c.group : '');
    if (hint) {
      const span = document.createElement('span');
      span.className = 'option-hint';
      span.textContent = hint;
      li.append(span);
    }
    li.addEventListener('mousemove', () => { if (activeIndex !== i) { activeIndex = i; updateActive(); } });
    li.addEventListener('click', () => runCommand(c));
    list.append(li);
  });
  updateActive();
}

function updateActive() {
  list?.querySelectorAll('[role="option"]').forEach((o, i) => o.setAttribute('aria-selected', String(i === activeIndex)));
  const active = el(`cmd-${activeIndex}`);
  if (active && input) {
    input.setAttribute('aria-activedescendant', active.id);
    active.scrollIntoView({ block: 'nearest' });
  }
}

function openPalette() {
  if (!palette || !input || palette.open) return;
  if (fit?.open) fit.close();
  input.value = '';
  activeIndex = 0;
  render();
  palette.showModal();
  input.focus();
  track('Command menu');
}

function runCommand(c: Command) {
  palette?.close();
  track('Command', { command: c.label });
  c.run();
}

input?.addEventListener('input', () => { activeIndex = 0; render(); });
input?.addEventListener('keydown', (e) => {
  if (!visible.length) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); activeIndex = (activeIndex + 1) % visible.length; updateActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); activeIndex = (activeIndex - 1 + visible.length) % visible.length; updateActive(); }
  else if (e.key === 'Home') { e.preventDefault(); activeIndex = 0; updateActive(); }
  else if (e.key === 'End') { e.preventDefault(); activeIndex = visible.length - 1; updateActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); runCommand(visible[activeIndex]); }
});
palette?.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });
el('palette-open')?.addEventListener('click', openPalette);

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (palette?.open) palette.close(); else openPalette();
  } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target) && !palette?.open && !fit?.open) {
    e.preventDefault();
    openPalette();
  } else if (e.key === 'Escape' && activeSkill && !palette?.open && !fit?.open) {
    clearHighlights();
  }
});
