import { BOILER_GROUPS, DEFAULT_BOILER_ID, findBoiler } from './boilers.js';
import { calculate, fmt } from './calc.js';
import type { Floor, Inputs, Insulation, Mixing, NoteLevel, Result, Source, System, Thermostat } from './types.js';

const LINKS: ReadonlyArray<readonly [string, string]> = [
  ['John Visser cv-optimalisatie, Intergas Kombi Kompakt HRE 36/30', 'https://www.youtube.com/watch?v=l0QIEHRronQ'],
  ['Nefit Bosch, adviesinstellingen Enviline hybride', 'https://www.nefit-bosch.nl/media/country_pool/professioneel/documenten/luchtwarmtepompen/advies-instellingen-nefit-bosch-enviline-hybride-v01-09-2023.pdf'],
  ['Nefit Bosch, technisch bulletin 66 (hybride)', 'https://www.nefit-bosch.nl/media/country_pool/professioneel/installateurs/technisch_bulletin_66.pdf'],
  ['Intergas, brochure Kombi Kompakt HR', 'https://www.intergas-verwarming.nl/app/uploads/2018/02/Brochure-Intergas-HR.pdf'],
  ['Remeha, instructie comfortklachten', 'https://kennisbank.remeha.nl/wp-content/uploads/sites/52/2024/11/Instructie-Comfortklachten-Warmtepompen-Hybride-Ace.pdf'],
];

const LEVEL_LABEL: Record<NoteLevel, string> = { bad: 'Fout', warn: 'Let op', info: 'Tip', ok: 'Goed' };

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Element #${id} ontbreekt in index.html`);
  return node as T;
}

/** Kleine helper om elementen te bouwen zonder innerHTML. */
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: { className?: string; text?: string; title?: string; colSpan?: number; href?: string; type?: string; id?: string } = {},
  ...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.className) node.className = props.className;
  if (props.text !== undefined) node.textContent = props.text;
  if (props.title) node.title = props.title;
  if (props.id) node.id = props.id;
  if (props.colSpan && node instanceof HTMLTableCellElement) node.colSpan = props.colSpan;
  if (props.href && node instanceof HTMLAnchorElement) node.href = props.href;
  if (props.type && node instanceof HTMLButtonElement) node.type = props.type as 'button';
  for (const c of children) node.append(c);
  return node;
}

function populateBoilers(select: HTMLSelectElement): void {
  for (const group of BOILER_GROUPS) {
    const og = document.createElement('optgroup');
    og.label = group.label;
    for (const b of group.boilers) {
      const o = document.createElement('option');
      o.value = b.id;
      o.textContent = (group.label === 'Anders' ? '' : `${group.label} `) + b.name;
      o.selected = b.id === DEFAULT_BOILER_ID;
      og.append(o);
    }
    select.append(og);
  }
}

export function readInputs(): Inputs {
  const val = (id: string): string => byId<HTMLInputElement | HTMLSelectElement>(id).value;
  const num = (id: string): number => Number(val(id)) || 0;
  return {
    source: val('src') as Source,
    boilerId: val('boiler'),
    manualMinKw: num('minkw'),
    manualMaxKw: num('maxkw') || 25,
    system: val('sys') as System,
    area: num('area'),
    groups: Math.max(1, num('groups')),
    insulation: val('insul') as Insulation,
    floor: val('floor') as Floor,
    lossKw: num('loss'),
    mixing: val('mix') as Mixing,
    buffer: val('buffer') === 'ja',
    outdoorSensor: val('outdoor') === 'ja',
    thermostat: val('thermo') as Thermostat,
  };
}

function toPlainText(result: Result): string {
  const lines = ['Vloerverwarming instellingen'];
  for (const r of result.rows) {
    if (r.kind === 'group') lines.push('', r.title);
    else lines.push(`- ${r.name}${r.param ? ` (par. ${r.param})` : ''}: ${r.value}`);
  }
  return lines.join('\n');
}

function renderResult(result: Result): HTMLElement[] {
  const out: HTMLElement[] = [];
  out.push(h('h2', { text: 'Jouw instellingen' }));

  out.push(
    h('div', { className: 'tiles' }, ...result.tiles.map((t) =>
      h('div', { className: 'tile' },
        h('div', { className: 'k', text: t.label }),
        h('div', { className: 'v', text: t.value }),
        h('div', { className: 's', text: t.sub }),
      ),
    )),
  );

  const tbody = h('tbody');
  for (const r of result.rows) {
    if (r.kind === 'group') {
      tbody.append(h('tr', { className: 'grp' }, h('td', { colSpan: 3, text: r.title })));
    } else {
      const nameCell = h('td', { text: r.name });
      if (r.param) nameCell.append(h('span', { className: 'par', text: r.param, title: 'Parameter op de Intergas' }));
      tbody.append(h('tr', {}, nameCell, h('td', { className: 'val', text: r.value }), h('td', { className: 'why', text: r.why })));
    }
  }
  out.push(
    h('div', { className: 'tablewrap' },
      h('table', {},
        h('thead', {}, h('tr', {}, h('th', { text: 'Instelling' }), h('th', { text: 'Waarde' }), h('th', { text: 'Waarom' }))),
        tbody,
      ),
    ),
  );

  out.push(h('h3', { text: 'Let op' }));
  out.push(
    h('ul', { className: 'notes' }, ...result.notes.map((n) =>
      h('li', { className: `n-${n.level}` },
        h('span', { className: 'pill', text: LEVEL_LABEL[n.level] }),
        h('span', { text: n.text }),
      ),
    )),
  );

  out.push(h('h3', { text: 'Bijstellen' }));
  out.push(h('ol', { className: 'steps' }, ...result.steps.map((s) => h('li', { text: s }))));

  const status = h('span', { id: 'copied' });
  status.setAttribute('role', 'status');
  const copy = h('button', { type: 'button', text: 'Kopieer instellingen' });
  copy.addEventListener('click', () => {
    const text = toPlainText(result);
    const done = (m: string): void => void (status.textContent = m);
    try {
      navigator.clipboard.writeText(text).then(
        () => done('Gekopieerd'),
        () => done('Kopiëren is hier niet toegestaan'),
      );
    } catch {
      done('Kopiëren is hier niet toegestaan');
    }
  });
  out.push(h('div', { className: 'actions' }, copy, status));

  out.push(h('h3', { text: 'Bronnen' }));
  out.push(
    h('ul', { className: 'src' }, ...LINKS.map(([title, url]) =>
      h('li', {}, h('a', { text: title, href: url })),
    )),
  );
  out.push(
    h('p', {
      className: 'disc',
      text: 'Dit zijn startwaarden, geen garantie. Het vermogen van de ketel komt uit fabrikantgegevens en kan per uitvoering afwijken. De warmtevraag is een schatting. Laat bij twijfel je installateur meekijken en volg de handleiding van je ketel.',
    }),
  );
  return out;
}

export function render(): void {
  const inputs = readInputs();
  const boiler = findBoiler(inputs.boilerId);
  byId('boilerPick').hidden = inputs.source === 'wp';
  byId('manual').hidden = !boiler.manual;

  const result = calculate(inputs, boiler);

  const found = byId('found');
  found.replaceChildren();
  if (boiler.manual) {
    found.textContent = 'Vul het vermogen van je ketel hieronder in.';
  } else {
    found.append(
      'Gevonden voor deze ketel: laagste vermogen ',
      h('b', { text: `${fmt(result.minKw)} kW` }),
      ', hoogste ',
      h('b', { text: `${fmt(result.maxKw)} kW` }),
      boiler.estimated ? '. Indicatief, controleer in je handleiding.' : '.',
    );
  }

  byId('out').replaceChildren(...renderResult(result));
}

export function init(): void {
  populateBoilers(byId<HTMLSelectElement>('boiler'));
  const form = byId<HTMLFormElement>('form');
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', render);
  form.addEventListener('change', render);
  render();
}
