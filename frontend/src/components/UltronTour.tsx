import { useEffect, useRef, useState } from 'react';
import { Check, Mic, Square } from 'lucide-react';
import { authHeaders } from '../lib/api';

/** First-run tour of the Ultron window; step VOICE records the owner's voiceprint. */
export const VOICE = 4;
const MAX_MS = 10000;

type Clip = { blob: Blob; secs: number };
type Voice = { lines: string[]; enrolled: boolean } | null;

// What Ultron can do, grouped, with something to say for each (matches its tools).
const SKILLS: Array<[string, string, string]> = [
  ['На каждый день', 'Погода, поиск в интернете, новости, напоминания, Google Календарь, утренняя сводка', '«Ultron, напомни в 6 позвонить маме»'],
  ['Почта', 'Читает непрочитанные письма в Gmail и готовит ответы; ничего не отправится, пока вы не скажете «да»', '«Ultron, есть новые письма?»'],
  ['Ваш компьютер', 'Открывает и закрывает приложения и сайты, ищет и перемещает файлы, музыка и громкость, яркость, блокировка, сон, автозагрузка, очистка временных файлов', '«Ultron, открой Spotify и сделай громче»'],
  ['Экран и браузер', 'Читает, что на экране, управляет браузером (открыть, нажать, напечатать, прочитать страницу)', '«Ultron, что у меня на экране?»'],
  ['Система', 'Живые CPU, память, графика и нагрузка от приложений; полная проверка системы с оценкой в процентах', '«Ultron, проверь систему»'],
  ['Память', 'Запоминает факты, которые вы сообщаете, вспоминает и забывает их', '«Ultron, запомни, что я живу в Москве»'],
  ['О себе', 'Запускает свои регрессионные тесты, проверяет состояние компьютера и перезапускается', '«Ultron, запусти самопроверку»'],
  ['Безопасность', 'Bug-bounty разведка в разрешённых вам программах, с находками и отчётом', '«Ultron, начни bug bounty на example.com»'],
  ['Ваш голос', 'Отвечает только вашему голосу, когда его выучит. Сбросить можно в любой момент в настройках', '«Ultron, запомни мой голос» · «забудь мой голос»'],
];

/** Asks the server for the voice state until it answers: the window can open before the
 *  server does (#219). Each failure is reported. Returns a function that stops asking. */
export function loadVoice(onOk: (v: NonNullable<Voice>) => void, onErr: (why: string) => void, retryMs = 2000) {
  let timer = 0;
  let gone = false;
  const load = () =>
    fetch('/v1/ultron/voice', { headers: authHeaders() })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || `error ${r.status}`);
        return r.json();
      })
      .then((v) => !gone && onOk(v))
      .catch((e) => {
        if (gone) return;
        onErr((e as Error).message);
        timer = window.setTimeout(load, retryMs);
      });
  void load();
  return () => {
    gone = true;
    clearTimeout(timer);
  };
}

export function UltronTour({ start, onClose }: { start: number; onClose: () => void }) {
  const [step, setStep] = useState(start);
  const [voice, setVoice] = useState<Voice>(null);
  const [voiceErr, setVoiceErr] = useState('');
  useEffect(() => loadVoice((v) => (setVoice(v), setVoiceErr('')), setVoiceErr), []);
  const steps = ['Знакомство', 'Как говорить', 'Что я умею', 'Ваш экран', 'Ваш голос', 'Готово'];
  const last = step === steps.length - 1;
  // Skipping or finishing without a voiceprint still asks for one (it's what keeps
  // Ultron from obeying its own voice, videos and other people). "Позже" on that step closes.
  const close = () => (voice && !voice.enrolled && step !== VOICE ? setStep(VOICE) : onClose());
  return (
    <div className="jv-scrim jv-tour-scrim">
      <section className="jv-panel jv-tour" role="dialog" aria-modal="true" aria-label={`Настройка: ${steps[step]}`}>
        <div className="jv-tour-dots" aria-hidden>
          {steps.map((s, i) => <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''} />)}
        </div>
        <small className="jv-tour-count">Step {step + 1} of {steps.length} · {steps[step]}</small>
        {step === 0 && (
          <>
            <h2>Я Ultron</h2>
            <p>Ваш ассистент на этом компьютере. Я отвечаю на вопросы, управляю компьютером, читаю почту, ставлю напоминания и проверяю систему — всё голосом.</p>
            <p>Это короткое знакомство покажет интерфейс и выучит ваш голос, чтобы я слушался только вас. Займёт около минуты.</p>
          </>
        )}
        {step === 1 && (
          <>
            <h2>Как со мной говорить</h2>
            <ul>
              <li>Начните со слова <b>«Ultron»</b>, затем спрашивайте. В течение минуты после ответа можно просто говорить.</li>
              <li>Нажмите <kbd>пробел</kbd>, кликните по орбу или включите <b>Без рук</b>, чтобы слушать без кнопки.</li>
              <li>Перебейте меня или скажите <b>«стоп»</b>, чтобы я замолчал.</li>
              <li>Любите печатать? Используйте поле внизу.</li>
              <li>Всё, что отправляет, удаляет, оплачивает или публикует, ждёт вашего <b>«да»</b>.</li>
            </ul>
          </>
        )}
        {step === 2 && (
          <>
            <h2>Что я умею</h2>
            <dl className="jv-skills">
              {SKILLS.map(([name, what, ex]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{what}<small>{ex}</small></dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {step === 3 && (
          <>
            <h2>Ваш экран</h2>
            <ul>
              <li><b>Слева:</b> расшифровка нашего разговора.</li>
              <li><b>Справа:</b> «Система» (CPU, память, графика, скорость «мозга»), «Сейчас» (что я делаю) и «Самопроверка».</li>
              <li>Нажмите на заголовок карточки, чтобы свернуть её.</li>
              <li><b>Справа сверху:</b> всё, что я делал, и настройки. Там можно сбросить голос и повторить знакомство.</li>
            </ul>
          </>
        )}
        {step === VOICE && <VoiceSetup voice={voice} setVoice={setVoice} loadErr={voiceErr} />}
        {last && (
          <>
            <h2>Всё готово</h2>
            <p>Попробуйте сказать:</p>
            <ul>
              <li>«Ultron, какая погода?»</li>
              <li>«Ultron, проверь систему»</li>
              <li>«Ultron, напомни через десять минут размяться»</li>
            </ul>
            <p>Нажмите <kbd>пробел</kbd> или включите <b>Без рук</b> под орбом, чтобы начать слушать.</p>
          </>
        )}
        <footer className="jv-tour-foot">
          {!last && <button className="jv-reset" onClick={step === VOICE ? onClose : close}>{step === VOICE ? 'Позже' : 'Пропустить'}</button>}
          <span />
          {step > 0 && <button className="jv-reset" onClick={() => setStep(step - 1)}>Назад</button>}
          <button className="jv-reset jv-go" onClick={() => (last ? close() : setStep(step + 1))} autoFocus>
            {last ? 'Готово' : 'Далее'}
          </button>
        </footer>
      </section>
    </div>
  );
}

/** The read-aloud lines and a record button each. While the server has not answered
 *  yet, say so: three bare "…" boxes read as broken setup (issue #219). */
export function VoiceLines({
  lines, loadErr, clips, rec, secs, onRecord,
}: {
  lines: string[]; loadErr: string; clips: (Clip | null)[]; rec: number | null;
  secs: number; onRecord: (i: number) => void;
}) {
  if (!lines.length) {
    return (
      <p className="jv-voice-wait" role="status">
        {loadErr
          ? `Пока не могу достучаться до своего сервера (${loadErr}), поэтому предложений нет. Повторяю каждые 2 секунды.`
          : 'Загружаю предложения для чтения…'}
      </p>
    );
  }
  const next = clips.findIndex((c) => !c);
  return (
    <ol className="jv-voice">
      {lines.map((line, i) => (
        <li key={i} className={rec === i ? 'rec' : clips[i] ? 'ok' : i === next ? 'next' : ''}>
          <span className="jv-voice-line">“{line}”</span>
          <button
            className="jv-icon"
            onClick={() => onRecord(i)}
            disabled={rec !== null && rec !== i}
            aria-label={rec === i ? 'Остановить запись' : clips[i] ? 'Записать снова' : 'Записать'}
          >
            {rec === i ? <Square size={16} /> : clips[i] ? <Check size={16} /> : <Mic size={16} />}
          </button>
          {rec === i && <small className="jv-voice-rec">● Recording {secs.toFixed(1)} s · click to stop</small>}
        </li>
      ))}
    </ol>
  );
}

function VoiceSetup({ voice, setVoice, loadErr }: { voice: Voice; setVoice: (v: Voice) => void; loadErr: string }) {
  const lines = voice?.lines ?? [];
  const enrolled = !!voice?.enrolled;
  const setEnrolled = (e: boolean) => setVoice({ lines, enrolled: e });
  const [clips, setClips] = useState<(Clip | null)[]>([null, null, null]);
  const [rec, setRec] = useState<number | null>(null); // line being recorded
  const [secs, setSecs] = useState(0);
  const [status, setStatus] = useState('');
  const recRef = useRef<{ r: MediaRecorder; stream: MediaStream; t0: number; timer: number } | null>(null);

  useEffect(() => () => recRef.current?.stream.getTracks().forEach((t) => t.stop()), []);

  const stop = () => recRef.current?.r.state === 'recording' && recRef.current.r.stop();

  const record = async (i: number) => {
    if (rec !== null) return stop();
    setStatus('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const r = new MediaRecorder(stream);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && parts.push(e.data);
      const t0 = performance.now();
      r.onstop = () => {
        clearInterval(recRef.current?.timer);
        stream.getTracks().forEach((t) => t.stop());
        const s = (performance.now() - t0) / 1000;
        recRef.current = null;
        setRec(null);
        if (s < 1.5) return setStatus('Слишком коротко. Нажмите запись, прочитайте всё предложение и остановите.');
        setClips((c) => c.map((x, j) => (j === i ? { blob: new Blob(parts, { type: r.mimeType }), secs: s } : x)));
      };
      r.start();
      const timer = window.setInterval(() => {
        const ms = performance.now() - t0;
        setSecs(ms / 1000);
        if (ms > MAX_MS) r.stop();
      }, 100);
      recRef.current = { r, stream, t0, timer };
      setSecs(0);
      setRec(i);
    } catch (e) {
      setStatus(`Microphone unavailable: ${(e as Error).message}`);
    }
  };

  const save = async () => {
    const form = new FormData();
    clips.forEach((c, i) => c && form.append(`clip${i}`, c.blob, `clip${i}.webm`));
    setStatus('Учу ваш голос…');
    try {
      const r = await fetch('/v1/ultron/voice', { method: 'POST', headers: authHeaders(), body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.detail || `error ${r.status}`);
      setEnrolled(true);
      setClips([null, null, null]);
      setStatus('Готово. Теперь я слушаюсь только вашего голоса.');
    } catch (e) {
      setStatus(`Couldn't save it: ${(e as Error).message}`);
    }
  };

  const forget = async () => {
    await fetch('/v1/ultron/voice', { method: 'DELETE', headers: authHeaders() }).catch(() => undefined);
    setEnrolled(false);
    setStatus('Забыл. Отвечаю любому голосу, пока вы не запишете снова.');
  };

  const next = clips.findIndex((c) => !c);
  return (
    <>
      <h2>Ваш голос</h2>
      <p>
        {enrolled
          ? 'Я уже знаю ваш голос. Запишите снова, чтобы заменить.'
          : 'Прочитайте каждое предложение вслух своим обычным голосом. Так я отличаю вас от своего голоса, видео и других людей.'}
      </p>
      <VoiceLines
        lines={lines}
        loadErr={loadErr}
        clips={clips}
        rec={rec}
        secs={secs}
        onRecord={(i) => void record(i)}
      />
      <div className="jv-voice-actions">
        <button
          className="jv-reset jv-go"
          onClick={() => void save()}
          disabled={!lines.length || next !== -1 || rec !== null}
        >
          Сохранить как мой голос
        </button>
        {enrolled && <button className="jv-reset" onClick={() => void forget()}>Сбросить мой голос</button>}
      </div>
      <p className="jv-voice-status" role="status">
        {status}
      </p>
    </>
  );
}
