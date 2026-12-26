import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('@tauri-apps/api/core', () => ({ Channel: class {}, invoke: async () => ({ state: 'none', done: 0 }) }));
vi.mock('./PhoneVision', () => ({ CAM_CSS: '', openCam: vi.fn() }));
import { loadLink } from '../lib/phone';
import { pageBefore, PhoneSettings, WhatsNew, type SettingsPage } from './PhoneSettings';
import { NOTES } from '../lib/releaseNotes';

type Props = Parameters<typeof PhoneSettings>[0];
const settings: Props['settings'] = {
  accent: 'ultron', ears: 'browser', lang: 'en-IN', engine: 'ultron', browserVoice: '', kokoroVoice: 'bf_emma', rate: 1, model: 'ultron-free',
  replyStyle: 'short', callMe: 'sir', creator: '', autoListen: false, wakeWord: true, sensitivity: 3, pauseMs: 1600, bargeIn: true, look: 'orb', orb: 'neural',
};
const quiet: Props['updates'] = { mine: '1.0.6', update: null, step: 'none', percent: 0, error: '', open: false, close: vi.fn(), go: vi.fn(), show: vi.fn(), check: vi.fn() };
const color = (label: string) => ({ label, c: '#f00' });
const html = (page: SettingsPage, more: Partial<Props> = {}) =>
  renderToStaticMarkup(
    <PhoneSettings page={page} onPage={vi.fn()} settings={settings} update={vi.fn()} onReset={vi.fn()} onLook={vi.fn()}
      accents={{ ultron: color('Ultron red'), neon: color('Neon'), arc: color('Arc'), crimson: color('Crimson'), gold: color('Gold'), emerald: color('Emerald'), violet: color('Violet') }}
      pcVoices={[['bm_george', 'George'], ['bf_emma', 'Emma']]} phoneVoices={[]} link={loadLink()} linked={false} onLink={vi.fn()} onSave={vi.fn()}
      onScan={vi.fn()} onForget={vi.fn()} adhd={null} onAdhd={vi.fn()} supporter={null} onKey={vi.fn()} onSupport={vi.fn()}
      updates={quiet} {...more} />,
  ).replace(/<style>.*?<\/style>/gs, '');

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
});

it('lists every topic with its value now, About and help last', () => {
  const menu = html('menu');
  const names = [...menu.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
  expect(names).toEqual(['ИИ и ключи', 'Ваш компьютер', 'Голос и язык', 'Разговор', 'Вид и тема', 'Поддержать Ultron', 'О программе и помощь']);
  for (const now of ['Добавить бесплатный ключ', 'Женский, English (India)', 'Короткие ответы, обращается «sir»', 'Нейронный орб, Ultron red', 'Версия 1.0.6']) expect(menu).toContain(now);
});

it('marks About and help when a new version is out', () => {
  const update = { version: '1.0.6', url: '', sha256: '', mb: 38, news: [] } as unknown as Props['updates']['update'];
  expect(html('menu', { updates: { ...quiet, update } })).toContain('Версия 1.0.6 уже готова');
});

it('keeps every setting reachable', () => {
  const linked = { linked: true, adhd: false };
  const on: [SettingsPage, string[], Partial<Props>?][] = [
    ['ai', ['OpenRouter', 'NVIDIA', 'Google', 'Claude', 'OpenAI', 'Gemma на этом телефоне', 'Другой ИИ']],
    ['gemma', ['Скачать (2,5 ГБ']],
    ['other', ['Ключ API', 'Модель', 'Адрес API']],
    ['pc', ['Автономно', 'Связан с компьютером']],
    ['pc', ['Ваш компьютер отвечает через'], linked],
    ['voice', ['Язык, на котором вы говорите', 'Мужской', 'Женский', 'Скорость речи', 'Скажите «Ultron», чтобы начать']],
    ['voice', ['Голосовой движок', 'Emma'], linked],
    ['talk', ['Ответы', 'Ultron обращается к вам', 'Кто его создал']],
    ['talk', ['Режим ADHD'], linked],
    ['look', ['Нейронный орб', 'Сетчатый орб', 'Гуманоид', 'aria-label="Violet"']],
    ['support', ['Ключ поддержки', 'Поддержать Ultron']],
    ['about', ['Проверить обновления', 'Что нового', 'Что можно сказать', 'Сообщить о проблеме', 'Приватность', 'Исходный код', 'Благодарности', 'Сбросить настройки']],
    ['notes', NOTES.map((n) => `Версия ${n.version}`)],
  ];
  for (const [page, texts, more] of on) for (const t of texts) expect(html(page, more), page).toContain(t);
  expect(html('talk')).not.toContain('ADHD');
});

it('goes back one page at a time', () => {
  expect(pageBefore('notes')).toBe('about');
  expect(pageBefore('gemma')).toBe('ai');
  expect(pageBefore('look')).toBe('menu');
  expect(pageBefore('menu')).toBeNull();
});

it('tells what is new after an update', () => {
  const card = renderToStaticMarkup(<WhatsNew notes={NOTES[0]} onClose={vi.fn()} />);
  expect(card).toContain(`Что нового в ${NOTES[0].version}`);
  for (const [name] of NOTES[0].items) expect(card).toContain(name);
});
