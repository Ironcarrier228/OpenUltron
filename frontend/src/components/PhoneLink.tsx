import { useEffect, useMemo, useRef, useState } from 'react';
import { ScanLine, X } from 'lucide-react';
import { cloudNames, pcKeys } from '../lib/brain';
import { readQr, type PhoneLink } from '../lib/phone';
import { linkCode, parseTailnetAddress, qr, readLinkCode } from '../lib/qr';
import { CAM_CSS, openCam } from './PhoneVision';

/** On the PC: the code the phone scans. Dark on white, with the quiet border readers need. */
export function LinkQr({ address, pairKey }: { address: string; pairKey: string }) {
  const path = useMemo(() => {
    try {
      return qr(linkCode(address, pairKey)).flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
    } catch {
      return ''; // a very long PC name: type it in instead
    }
  }, [address, pairKey]);
  if (!path) return null;
  return (
    <svg viewBox="0 0 45 45" role="img" aria-label="QR-код для привязки телефона" shapeRendering="crispEdges" style={{ width: 220, maxWidth: '100%', borderRadius: 12, background: '#fff' }}>
      <path d={path} fill="#000" />
    </svg>
  );
}

/** Validate a manually typed PC link using the same https + *.ts.net rule as the QR code. */
export function validateManualLink(addressRaw: string, keyRaw: string): { address: string; key: string } | { error: string } {
  const address = parseTailnetAddress(addressRaw);
  if (!address) return { error: 'Use the https://…ts.net address shown on your PC.' };
  const key = keyRaw.trim();
  if (!key) return { error: 'Введите ключ сопряжения, показанный на компьютере.' };
  return { address, key };
}

/** On the phone: run alone, or linked to the PC. */
export function PhoneLinkSettings(p: {
  link: PhoneLink;
  linked: boolean;
  onChange: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onForget: () => void;
}) {
  const { link } = p;
  const paired = !!(link.address && link.key);
  const clouds = cloudNames(link);
  const pc = pcKeys();
  const hasPcKeys = (['nvidia', 'openrouter', 'google', 'claude', 'openai'] as const).some((k) => !!pc[k]) || !!pc.other;
  const [linkError, setLinkError] = useState('');
  const field = (k: 'address' | 'key') => ({
    value: link[k],
    onChange: (e: { target: { value: string } }) => {
      setLinkError('');
      p.onChange({ ...link, [k]: e.target.value });
    },
  });
  const saveManual = () => {
    const res = validateManualLink(link.address, link.key);
    if ('error' in res) return setLinkError(res.error);
    setLinkError('');
    p.onSave({ ...link, ...res });
  };
  return (
    <>
      <div className="ph-tabs pl-mode" role="group" aria-label="Как работает Ultron">
        <button aria-pressed={link.standalone} onClick={() => p.onSave({ ...link, standalone: true })}>Автономно</button>
        <button aria-pressed={!link.standalone} onClick={() => p.onSave({ ...link, standalone: false })}>Связан с компьютером</button>
      </div>
      {link.standalone ? (
        <p className="jv-hint">Ultron работает только на этом телефоне.</p>
      ) : (
        <>
          <p className="jv-hint" role="status">
            {p.linked
              ? `Связано с ${link.address.replace('https://', '')}. Тот же мозг, инструменты и чат, что на компьютере.`
              : paired
                ? 'Компьютер не отвечает, поэтому Ultron работает на телефоне, пока не ответит.'
                : 'На компьютере откройте Ultron → Настройки → Телефон → Сопряжение телефона. Отсканируйте показанный код.'}
          </p>
          <button className="jv-reset jv-go" onClick={p.onScan}>
            <ScanLine size={18} aria-hidden /> {paired ? 'Сканировать новый код' : 'Сканировать QR-код'}
          </button>
          <details>
            <summary>Ввести вручную</summary>
            <label>
              Адрес компьютера (Tailscale)
              <input {...field('address')} placeholder="https://my-pc.tail1234.ts.net" autoCapitalize="none" />
            </label>
            <label>
              Ключ сопряжения (с компьютера)
              <input type="password" {...field('key')} />
            </label>
            <button className="jv-reset" onClick={saveManual}>Сохранить и подключиться</button>
            {linkError && <p className="jv-hint" role="alert">{linkError}</p>}
          </details>
          {paired && <button className="jv-reset" onClick={p.onForget}>Забыть этот компьютер и его ключи ИИ</button>}
        </>
      )}
      <p className="jv-hint">
        {clouds.length
          ? `Без компьютера: ${clouds.join(', ')}${hasPcKeys ? ' (ключи скопированы с компьютера)' : ''}.`
          : 'Без компьютера Ultron нужен бесплатный ключ ИИ или Gemma на телефоне.'}
      </p>
    </>
  );
}

/** Any other AI with an OpenAI-style address. It stays off until you switch it on, because it may cost you. */
export function OtherAi({ link, onChange, onSave }: { link: PhoneLink; onChange: (l: PhoneLink) => void; onSave: (l: PhoneLink) => void }) {
  const [saved, setSaved] = useState(false);
  const field = (k: 'cloudBase' | 'cloudKey' | 'cloudModel') => ({
    value: link[k],
    onChange: (e: { target: { value: string } }) => (setSaved(false), onChange({ ...link, [k]: e.target.value })),
  });
  return (
    <>
      <p className="jv-hint">Для любого ИИ-сервиса с адресом в стиле OpenAI. Ключ остаётся на телефоне и отправляется только по этому адресу.</p>
      <label>
        Ключ API
        <input type="password" {...field('cloudKey')} autoComplete="off" />
      </label>
      <label>
        Модель
        <input {...field('cloudModel')} autoCapitalize="none" />
      </label>
      <label>
        Адрес API
        <input {...field('cloudBase')} autoCapitalize="none" />
      </label>
      <button className="jv-reset jv-go" onClick={() => (onSave(link), setSaved(true))}>Сохранить</button>
      <p className="jv-hint" role="status">
        {saved ? 'Saved. ' : ''}It may cost you, so it stays off until you switch it on under AI and keys.
      </p>
    </>
  );
}

/** On the phone: point the back camera at the PC's code. Links only after you say yes. */
export function PhoneScan({ onLink, onExit }: { onLink: (l: { address: string; key: string }) => void; onExit: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [found, setFound] = useState<{ address: string; key: string } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (found) return;
    let dead = false;
    let stream: MediaStream | null = null;
    void (async () => {
      try {
        const s = await openCam('back');
        if (dead) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        while (!dead) {
          const text = await readQr(v);
          if (dead) return;
          if (text) {
            const l = readLinkCode(text);
            if (l) return setFound(l);
            setNote('Это не код Ultron. На компьютере: Настройки → Телефон → Сопряжение телефона.');
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch (e) {
        if (!dead) setNote((e as Error).name === 'NotAllowedError' ? 'Ultron нужна камера. Разрешите её: Настройки Android → Приложения → Ultron → Разрешения.' : 'Сканер не запустился. Выберите «Ввести вручную».');
      }
    })();
    return () => {
      dead = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [found]);

  return (
    <div className="pv pl-scan" role="dialog" aria-label="Отсканируйте код на компьютере">
      <video ref={video} className="pv-cam" muted playsInline />
      <div className="pv-frame" aria-hidden><i /><i /><i /><i /></div>
      <header className="pv-top">
        <button className="ph-ico" onClick={onExit} aria-label="Закрыть сканер"><X size={24} /></button>
        <b>Сканировать код компьютера</b>
      </header>
      {found ? (
        <section className="pl-ask" role="alertdialog" aria-label="Связать этот телефон?">
          <h3>Связать с этим компьютером?</h3>
          <p>{found.address.replace('https://', '')}</p>
          <p>Ultron будет использовать мозг и инструменты этого компьютера, общий чат и скопирует его ключи ИИ на телефон. Соглашайтесь, только если это ваш компьютер.</p>
          <button className="jv-reset jv-go" onClick={() => onLink(found)}>Да, связать</button>
          <button className="jv-reset" onClick={onExit}>No</button>
        </section>
      ) : (
        note && <p className="pv-note" role="status">{note}</p>
      )}
      <style>{CAM_CSS + CSS}</style>
    </div>
  );
}

const CSS = `
.pl-scan{z-index:12}
.pl-scan .pv-top{min-height:56px;font-weight:500;font-size:17px}
.pl-scan .pv-frame{inset:0;margin:auto;width:70vw;height:70vw;max-width:340px;max-height:340px}
.pl-ask{position:absolute;left:14px;right:14px;bottom:max(env(safe-area-inset-bottom),14px);z-index:4;display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:32px;background:#1d0b0b;color:var(--text)}
.pl-ask h3{margin:0;font-size:24px;font-weight:400;letter-spacing:-.02em}
.pl-ask p{margin:0;line-height:1.45;overflow-wrap:anywhere}.pl-ask p+p{color:var(--muted)}
.pl-ask .jv-reset{height:52px;border-radius:26px;border:1px solid var(--edge);background:none;color:var(--text);font:500 16px "Geist Variable",sans-serif}
`;
