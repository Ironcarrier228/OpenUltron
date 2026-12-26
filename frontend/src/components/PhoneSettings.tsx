import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, AudioLines, ChevronRight, CircleHelp, ExternalLink, Heart, KeyRound, MessageSquareText, Monitor, Palette, type LucideIcon } from 'lucide-react';
import { cloudNames, errorText, openKeyPage } from '../lib/brain';
import type { PhoneLink } from '../lib/phone';
import { NOTES, type Notes } from '../lib/releaseNotes';
import type { License } from '../lib/license';
import type { Settings } from '../pages/UltronPage';
import { OtherAi, PhoneLinkSettings } from './PhoneLink';
import { GemmaStep, KeyStep, SETUP_CSS, useGemma } from './PhoneSetup';
import { UpdateRow, type UpdateState } from './PhoneUpdate';

/**
 * Settings on the phone, laid out like Android's own: a short menu with the current value under
 * each name, every topic on its own page, and "О программе и помощь" last. The PC keeps its drawer.
 */
export type SettingsPage = 'menu' | 'ai' | 'gemma' | 'other' | 'pc' | 'voice' | 'talk' | 'look' | 'support' | 'about' | 'help' | 'notes';
const PARENT: Partial<Record<SettingsPage, SettingsPage>> = { gemma: 'ai', other: 'ai', help: 'about', notes: 'about' };
/** Where "back" goes; null closes Settings. */
export const pageBefore = (page: SettingsPage): SettingsPage | null => (page === 'menu' ? null : PARENT[page] ?? 'menu');

const TITLES: Record<SettingsPage, string> = {
  menu: 'Настройки',
  ai: 'ИИ и ключи',
  gemma: 'Gemma на этом телефоне',
  other: 'Другой ИИ',
  pc: 'Ваш компьютер',
  voice: 'Голос и язык',
  talk: 'Разговор',
  look: 'Вид и тема',
  support: 'Поддержать Ultron',
  about: 'О программе и помощь',
  help: 'Что можно сказать',
  notes: 'Что нового',
};
const LANGS: Record<Settings['lang'], string> = {
  'ru-RU': 'Русский',
  'en-IN': 'English (India)',
  'en-GB': 'English (UK)',
  'en-US': 'English (US)',
  'hi-IN': 'हिन्दी',
  'pt-BR': 'Português (Brasil)',
};
type LookId = Settings['orb'] | 'humanoid';
const LOOKS: [LookId, string, string][] = [
  ['neural', 'Нейронный орб', 'Красный орб, который реагирует на всё. Родной вид Ultron'],
  ['classic', 'Сетчатый орб', 'Светящаяся сетка. Легче — для старых телефонов'],
  ['humanoid', 'Гуманоид', 'Голограмма на весь экран'],
];
const lookOf = (s: Settings): LookId => (s.look === 'humanoid' ? 'humanoid' : s.orb);
const HELP: [title: string, text: string, say?: string][] = [
  ['Поговорите с ним', 'Коснитесь орба и говорите или пишите ниже.', 'Какая погода в Москве?'],
  ['Быстрые команды', 'Будильники, таймеры, музыка, громкость, звонки и запуск приложений работают сразу, без ключа ИИ.', 'Поставь таймер на 10 минут'],
  ['Покажите ему что-нибудь', 'Нажмите на камеру, наведите на меню, растение или страницу, и спросите.', 'Переведи это'],
  ['Разрешите ему работать с приложениями', 'Нажмите на прицел и назовите задачу. Пилот спросит перед публикацией, отправкой, покупкой или удалением, а STOP всё завершает.', 'Открой калькулятор и посчитай 5 плюс 4'],
  ['Память', 'Он хранит то, что вы ему сказали, на этом телефоне.', 'Запомни, что я паркуюсь на 3-м уровне'],
  ['Смените вид', 'Нажмите на фигуру сверху или скажите это.', 'Режим гуманоида'],
  ['С вашим компьютером', 'Когда они связаны, команды идут на компьютер. Добавьте «на моём телефоне», чтобы выполнить их здесь.', 'Поставь будильник на 7 на моём телефоне'],
];

type Props = {
  page: SettingsPage;
  onPage: (p: SettingsPage | null) => void;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onReset: () => void;
  onLook: (look: Settings['look'], orb: Settings['orb']) => void;
  accents: Record<Settings['accent'], { label: string; c: string }>;
  pcVoices: readonly (readonly [id: string, name: string])[];
  phoneVoices: SpeechSynthesisVoice[];
  link: PhoneLink;
  linked: boolean; // the PC answers right now
  onLink: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onForget: () => void;
  adhd: boolean | null; // null: kept on the PC, which isn't there
  onAdhd: (on: boolean) => void;
  supporter: License | null;
  onKey: (key: string) => Promise<boolean>;
  onSupport: () => void;
  updates: UpdateState;
};

export function PhoneSettings(p: Props) {
  const { page, onPage: go, settings: s, update, link } = p;
  const gemma = useGemma();
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true }); // a screen reader says where you are
  }, [page]);

  const clouds = cloudNames(link);
  const version = p.updates.mine.split('-')[0];
  const found = p.updates.update?.version;
  const male = s.kokoroVoice[1] === 'm';
  const voiceName = !p.linked || s.engine !== 'browser' ? (male ? 'Мужской' : 'Женский') : 'Голос телефона';

  return (
    <aside ref={body} className="jv-drawer ps" role="dialog" aria-modal="true" aria-labelledby="ps-title">
      <style>{SETUP_CSS + CSS}</style>
      <header className="ps-head">
        <button className="ph-ico" onClick={() => go(pageBefore(page))} aria-label={page === 'menu' ? 'Закрыть настройки' : 'Назад'}><ArrowLeft size={24} /></button>
        <h2 id="ps-title" ref={title} tabIndex={-1}>{TITLES[page]}</h2>
      </header>
      <div className="ps-page" key={page}>
        {page === 'menu' && (
          <>
            <Card>
              <Row icon={KeyRound} name="ИИ и ключи" now={clouds.join(', ') || (gemma?.state === 'ready' ? 'Gemma на этом телефоне' : 'Добавить бесплатный ключ')} onClick={() => go('ai')} />
              <Row icon={Monitor} name="Ваш компьютер" now={link.standalone ? 'Не используется' : p.linked ? 'Связан' : link.address && link.key ? 'Не отвечает' : 'Ещё не связан'} onClick={() => go('pc')} />
            </Card>
            <Card>
              <Row icon={AudioLines} name="Голос и язык" now={`${voiceName}, ${LANGS[s.lang]}`} onClick={() => go('voice')} />
              <Row icon={MessageSquareText} name="Разговор" now={`${s.replyStyle === 'short' ? 'Короткие' : 'Подробные'} ответы${s.callMe ? `, обращается «${s.callMe}»` : ''}`} onClick={() => go('talk')} />
              <Row icon={Palette} name="Вид и тема" now={`${LOOKS.find(([l]) => l === lookOf(s))?.[1]}, ${p.accents[s.accent].label}`} onClick={() => go('look')} />
            </Card>
            <Card>
              <Row icon={Heart} name="Поддержать Ultron" now={p.supporter ? `Спасибо, ${p.supporter.who}` : 'Ultron бесплатен. Помогите ему жить'} onClick={() => go('support')} />
              <Row icon={CircleHelp} name="О программе и помощь" now={found ? `Версия ${found} уже готова` : `Версия ${version}`} dot={!!found} onClick={() => go('about')} />
            </Card>
          </>
        )}

        {page === 'ai' && (
          <>
            <div className="pu ps-pu"><KeyStep link={link} onSave={p.onSave} /></div>
            <Card>
              <Row name="Gemma на этом телефоне" now={gemma?.state === 'ready' ? 'Готов, работает без интернета' : 'Приватно и бесплатно, без ключа. 2,5 ГБ'} onClick={() => go('gemma')} />
              <Row name="Другой ИИ" now={link.cloudKey ? 'Ключ добавлен' : 'Любой сервис с адресом в стиле OpenAI'} onClick={() => go('other')} />
            </Card>
          </>
        )}
        {page === 'gemma' && <div className="pu ps-pu"><GemmaStep link={link} gemma={gemma} onSave={p.onSave} /></div>}
        {page === 'other' && <OtherAi link={link} onChange={p.onLink} onSave={p.onSave} />}

        {page === 'pc' && (
          <>
            <PhoneLinkSettings link={link} linked={p.linked} onChange={p.onLink} onSave={p.onSave} onScan={p.onScan} onForget={p.onForget} />
            {p.linked && (
              <label>
                Ваш компьютер отвечает через
                <select value={s.model} onChange={(e) => update({ model: e.target.value as Settings['model'] })}>
                  <option value="ultron-free">Сначала облако (быстро, бесплатно)</option>
                  <option value="qwen3.5:2b">Только свой ИИ (приватно, медленнее)</option>
                </select>
              </label>
            )}
          </>
        )}

        {page === 'voice' && (
          <>
            <label>
              Язык, на котором вы говорите
              <select value={s.lang} onChange={(e) => update({ lang: e.target.value as Settings['lang'] })}>
                {(Object.keys(LANGS) as Settings['lang'][]).map((l) => <option key={l} value={l}>{LANGS[l]}</option>)}
              </select>
            </label>
            {p.linked && (
              <label>
                Голосовой движок
                <select value={s.engine} onChange={(e) => update({ engine: e.target.value as Settings['engine'] })}>
                  <option value="ultron">Ultron (глубокий, металлический)</option>
                  <option value="browser">Голос телефона (мгновенно)</option>
                  <option value="kokoro">Kokoro (ваш компьютер, ~3 с на предложение)</option>
                </select>
              </label>
            )}
            {!p.linked ? (
              <Pick name="Голос" now={male ? 'bm_george' : 'bf_emma'} from={[['bm_george', 'Мужской'], ['bf_emma', 'Женский']]} onPick={(v) => update({ kokoroVoice: v })} />
            ) : s.engine === 'browser' ? (
              <label>
                Голос
                <select value={s.browserVoice} onChange={(e) => update({ browserVoice: e.target.value })}>
                  <option value="">Авто (лучший русский голос)</option>
                  {p.phoneVoices.filter((v) => /^en/i.test(v.lang)).map((v) => <option key={v.name} value={v.name}>{v.name} · {v.lang}</option>)}
                </select>
              </label>
            ) : (
              <label>
                Голос
                <select value={s.kokoroVoice} onChange={(e) => update({ kokoroVoice: e.target.value })}>
                  {p.pcVoices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
            )}
            <label>
              <span>Скорость речи <output>{s.rate.toFixed(2)}×</output></span>
              <input type="range" min="0.7" max="1.5" step="0.05" value={s.rate} onChange={(e) => update({ rate: Number(e.target.value) })} />
            </label>
            <Card>
              <Switch name="Скажите «Ultron», чтобы начать" now="Уточнения в течение 30 секунд не требуют этого" on={s.wakeWord} onFlip={(on) => update({ wakeWord: on })} />
            </Card>
          </>
        )}

        {page === 'talk' && (
          <>
            <Pick name="Ответы" now={s.replyStyle} from={[['short', 'Короткие'], ['detailed', 'Подробные']]} onPick={(v) => update({ replyStyle: v })} />
            <label>
              Ultron обращается к вам
              <input value={s.callMe} onChange={(e) => update({ callMe: e.target.value })} placeholder="sir" />
            </label>
            <label>
              Кто его создал, если спросят
              <input value={s.creator} onChange={(e) => update({ creator: e.target.value })} placeholder="Ваше имя" />
              <small>Остаётся на этом телефоне.</small>
            </label>
            {p.adhd !== null && (
              <Card>
                <Switch name="Режим ADHD" now="Короткие ответы, сначала следующий шаг, по одному шагу. Хранится на компьютере" on={p.adhd} onFlip={p.onAdhd} />
              </Card>
            )}
          </>
        )}

        {page === 'look' && (
          <>
            <fieldset>
              <legend>Ваш вид по умолчанию</legend>
              <Card>
                {LOOKS.map(([l, name, about]) => (
                  <label key={l} className="ps-row">
                    <span><b>{name}</b><small>{about}</small></span>
                    <input type="radio" name="look" checked={lookOf(s) === l} onChange={() => p.onLook(l === 'humanoid' ? 'humanoid' : 'orb', l === 'humanoid' ? s.orb : l)} />
                  </label>
                ))}
              </Card>
            </fieldset>
            <p className="jv-hint">Ultron открывается с этим видом. Скажите «режим гуманоида» или «режим орба», или нажмите на фигуру сверху, чтобы сменить его сейчас.</p>
            <fieldset>
              <legend>Цвет <output>{p.accents[s.accent].label}</output></legend>
              <div className="jv-swatches">
                {(Object.keys(p.accents) as Settings['accent'][]).map((k) => (
                  <button key={k} className={s.accent === k ? 'on' : ''} style={{ '--sw': p.accents[k].c } as CSSProperties} onClick={() => update({ accent: k })} aria-label={p.accents[k].label} aria-pressed={s.accent === k} />
                ))}
              </div>
            </fieldset>
          </>
        )}

        {page === 'support' && <Support supporter={p.supporter} onKey={p.onKey} onSupport={p.onSupport} />}

        {page === 'about' && (
          <>
            <UpdateRow s={p.updates} />
            <Card>
              <Row name="Что нового" now="Что изменилось в каждой версии" onClick={() => go('notes')} />
              <Row name="Что можно сказать" now="Примеры всего, что умеет Ultron" onClick={() => go('help')} />
            </Card>
            <Links from={[['problem', 'Сообщить о проблеме', 'Открывает GitHub. Никогда не публикуйте ключи ИИ'], ['privacy', 'Приватность', 'Что покидает телефон и куда уходит'], ['star', 'Исходный код', 'Открытый код от Nitish и участников'], ['credits', 'Благодарности', 'Проекты, на которых построен Пилот']]} />
            <Reset onReset={p.onReset} />
          </>
        )}
        {page === 'help' && (
          <Card>
            {HELP.map(([name, text, say]) => (
              <div key={name} className="ps-text">
                <b>{name}</b>
                <p>{text}</p>
                {say && <q>{say}</q>}
              </div>
            ))}
          </Card>
        )}
        {page === 'notes' && (
          <>
            {NOTES.map((n) => (
              <section key={n.version} aria-labelledby={`v${n.version}`}>
                <h3 id={`v${n.version}`}>Версия {n.version}{n.version === version && <small>У вас эта версия</small>}</h3>
                <Card><Changes notes={n} /></Card>
              </section>
            ))}
            <Links from={[['releases', 'Все версии', 'На GitHub']]} />
          </>
        )}
      </div>
    </aside>
  );
}

/** Once after an update: what the new version brings. */
export function WhatsNew({ notes, onClose }: { notes: Notes; onClose: () => void }) {
  return (
    <div className="ph-scrim up-over" onClick={onClose}>
      <style>{CSS}</style>
      <section className="ph-sheet ps-new" role="dialog" aria-modal="true" aria-labelledby="ps-new" onClick={(e) => e.stopPropagation()}>
        <h2 id="ps-new">Что нового в {notes.version}</h2>
        <div className="ps-scroll" tabIndex={0} role="group" aria-label="Изменения"><Changes notes={notes} /></div>
        <button className="ph-start" autoFocus onClick={onClose}>Понятно</button>
      </section>
    </div>
  );
}

const Changes = ({ notes }: { notes: Notes }) => notes.items.map(([name, text]) => <div key={name} className="ps-text"><b>{name}</b><p>{text}</p></div>);
const Card = ({ children }: { children: ReactNode }) => <div className="ps-card">{children}</div>;

function Row({ icon: Icon, name, now, dot, out, onClick }: { icon?: LucideIcon; name: string; now: string; dot?: boolean; out?: boolean; onClick: () => void }) {
  return (
    <button className="ps-row" onClick={onClick}>
      {Icon && <Icon size={24} strokeWidth={1.75} aria-hidden />}
      <span><b>{name}</b><small className={dot ? 'on' : ''}>{now}</small></span>
      {out ? <ExternalLink size={18} aria-hidden /> : <ChevronRight size={20} aria-hidden />}
    </button>
  );
}

function Switch({ name, now, on, onFlip }: { name: string; now: string; on: boolean; onFlip: (on: boolean) => void }) {
  return (
    <label className="ps-row">
      <span><b>{name}</b><small>{now}</small></span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onFlip(e.target.checked)} />
    </label>
  );
}

/** One of two: both are in sight, one tap. */
function Pick<T extends string>({ name, now, from, onPick }: { name: string; now: T; from: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="ps-pick">
      <span>{name}</span>
      <div className="ph-tabs pl-mode" role="group" aria-label={name}>
        {from.map(([v, label]) => <button key={v} aria-pressed={now === v} onClick={() => onPick(v)}>{label}</button>)}
      </div>
    </div>
  );
}

function Links({ from }: { from: [page: Parameters<typeof openKeyPage>[0], name: string, now: string][] }) {
  const [note, setNote] = useState('');
  return (
    <>
      <Card>
        {from.map(([page, name, now]) => <Row key={page} out name={name} now={now} onClick={() => (setNote(''), void openKeyPage(page).catch((e) => setNote(errorText(e))))} />)}
      </Card>
      {note && <p className="jv-hint" role="alert">{note}</p>}
    </>
  );
}

function Reset({ onReset }: { onReset: () => void }) {
  const [step, setStep] = useState<'' | 'ask' | 'done'>('');
  if (step !== 'ask')
    return (
      <>
        <button className="jv-reset" onClick={() => setStep('ask')}>Сбросить настройки</button>
        {step && <p className="jv-hint" role="status">Готово. Всё вернулось к исходному виду.</p>}
      </>
    );
  return (
    <div className="ps-ask" role="alertdialog" aria-label="Сбросить настройки?">
      <p>Голос, язык, разговор, вид и цвет вернутся к исходным. Ключи ИИ, связь с компьютером и память останутся.</p>
      <button className="jv-reset jv-go" onClick={() => (onReset(), setStep('done'))}>Да, сбросить</button>
      <button className="jv-reset" autoFocus onClick={() => setStep('')}>Cancel</button>
    </div>
  );
}

function Support({ supporter, onKey, onSupport }: { supporter: Props['supporter']; onKey: Props['onKey']; onSupport: () => void }) {
  const [key, setKey] = useState('');
  const [bad, setBad] = useState(false);
  return (
    <>
      <p className="jv-hint">Ultron бесплатен и открыт. Небольшая поддержка оплачивает время, которое в него вложено.</p>
      <button className="jv-reset jv-go" onClick={onSupport}>Поддержать Ultron</button>
      {supporter ? (
        <p className="jv-hint">Спасибо, {supporter.who}. Новые функции приходят к вам первыми{supporter.exp < '2090' ? `, до ${supporter.exp}` : ''}.</p>
      ) : (
        <form onSubmit={(e) => (e.preventDefault(), void onKey(key).then((ok) => setBad(!ok)))}>
          <label>
            Ключ поддержки
            <input value={key} onChange={(e) => (setKey(e.target.value), setBad(false))} placeholder="PRO1...." spellCheck={false} autoCapitalize="none" />
          </label>
          <button className="jv-reset" disabled={!key.trim()}>Добавить ключ</button>
          <p className="jv-hint" role="status">
            {bad ? 'Ключ недействителен или закончился.' : 'Поддерживающие получают новые функции примерно на шесть недель раньше остальных. Всё остальное остаётся бесплатным.'}
          </p>
        </form>
      )}
    </>
  );
}

const CSS = `
.jv-phone .jv-drawer.ps{position:fixed;inset:0;z-index:10;display:block;color-scheme:dark;padding-top:0;animation:ps-in .22s cubic-bezier(.2,.8,.2,1)}
.ps-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;max-width:640px;margin:0 auto;padding:max(env(safe-area-inset-top),36px) 0 14px;background:#0d0404}
.ps-head .ph-ico{flex:none;margin-left:-10px}
.jv-phone .ps-head h2{flex:1;min-width:0;line-height:1.15;outline:none;overflow-wrap:anywhere}
.ps-page{display:flex;flex-direction:column;gap:22px;max-width:640px;margin:0 auto;padding-top:6px;animation:ps-in .22s cubic-bezier(.2,.8,.2,1)}
@keyframes ps-in{from{opacity:0;transform:translateX(24px)}}
.ps-card{overflow:hidden;border:1px solid var(--edge);border-radius:24px;background:#1d0b0b}
.ps-card>*+*{border-top:1px solid var(--edge)}
.jv-phone .jv-drawer .ps-row{display:flex;flex-direction:row;align-items:center;gap:18px;width:100%;min-height:72px;padding:12px 18px;border-width:0;background:none;color:var(--text);text-align:left;font:400 16px/1.35 "Geist Variable",sans-serif}
.ps-card>.ps-row+.ps-row{border-top:1px solid var(--edge)!important}
.ps-row:active{background:rgba(255,255,255,.07)}
.ps-row:focus-visible{outline-offset:-3px}
.ps-row>svg{flex:none;color:var(--muted)}.ps-row>svg:first-child{color:color-mix(in srgb,var(--acc) 62%,#fff)}
.ps-row span{flex:1;min-width:0}.ps b,.ps-new b{font-weight:500}.ps-row b{display:block;font-size:17px}
.ps small{display:block;margin-top:2px;font-size:14px;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}
.ps small.on{color:var(--text)}.ps small.on::before{content:"";display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:var(--acc)}
.ps legend output{float:none;margin-left:10px;font-size:15px;font-weight:400;color:var(--muted)}
.ps-pick{display:flex;flex-direction:column;gap:8px;font-size:15px;color:var(--muted)}
.ps-pick .ph-tabs button,.ps .pl-mode button{min-width:0;padding-inline:8px;overflow-wrap:anywhere}
.ps input[type=radio]{flex:none;width:24px;height:24px;margin:0;accent-color:var(--acc)}
.ps-text{padding:16px 18px;font-size:16px;line-height:1.45}.ps-text b{font-size:17px}
.ps-text p{margin:4px 0 0;color:var(--muted);text-wrap:pretty}.ps-text q{display:block;margin-top:8px;color:var(--text)}
.ps h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin:0 0 10px;font:500 18px/1.3 "Geist Variable",sans-serif;color:var(--text)}
.ps h3 small{margin:0}
.ps form,.ps-ask{display:flex;flex-direction:column;gap:14px}.ps-ask p{margin:0;font-size:16px;line-height:1.45;color:var(--text)}
.ps .jv-hint{margin:0}.ps .jv-reset{flex:none}
.jv-phone .jv-drawer .pu.ps-pu{position:static;padding:0;overflow:visible;background:none}
.jv-phone .ps-new{height:auto;max-height:86dvh;padding:28px 0 max(env(safe-area-inset-bottom),20px)}
.ps-new h2{margin:0;padding:0 24px 8px;font:400 26px/1.2 "Geist Variable",sans-serif;letter-spacing:-.02em}
.ps-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 6px;margin-bottom:14px}.ps-scroll>*+*{border-top:1px solid var(--edge)}
.ps-new .ph-start{flex:none}
/* narrow phones, big text: the colours wrap */
.jv-phone .ps .jv-swatches{flex-wrap:wrap;justify-content:flex-start;gap:12px}
@media (prefers-reduced-motion:reduce){.jv-phone .jv-drawer.ps,.ps-page{animation:none}}
`;
