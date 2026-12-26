# Установка Ultron: пошаговый туториал на русском

Эта инструкция проведёт вас от пустого компьютера до работающего Ultron, который слышит
слово **«Ultron»** и отвечает по-русски. Займёт примерно 20–30 минут, из них большая часть —
скачивание пакетов.

Всё, что нужно, — бесплатно: ни подписки, ни аккаунта у нас, ни банковской карты.

---

## Что понадобится

| Что | Зачем | Где взять |
|---|---|---|
| **Windows 10/11** | Основная платформа: орб, Pilot (управление ПК), HUD | уже есть |
| **Python 3.11–3.13** | Сервер Ultron | ставится сам через `uv`, отдельно не нужен |
| **uv** | Менеджер Python-пакетов и виртуального окружения | [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/) |
| **Node.js 22.22+** | Интерфейс (HUD) и OmniRoute | [nodejs.org](https://nodejs.org) |
| **Ollama** | Локальная модель: запасной вариант, когда облако недоступно | [ollama.com/download](https://ollama.com/download) |
| **Микрофон** | Голосовое управление | встроенный подойдёт |
| **Ключ NVIDIA** | Бесплатный облачный «мозг», быстрые ответы | [build.nvidia.com](https://build.nvidia.com) |

> **Linux и macOS.** Сервер, HUD и CLI работают и там; орб есть на Windows и Linux.
> Pull управления ПК (Pilot) пока только для Windows. Для Linux есть отдельные нюансы —
> см. раздел [Linux](#linux) ниже.

---

## Шаг 1. Поставьте uv и Node.js

**Windows.** Откройте PowerShell (не от имени администратора) и выполните:

```powershell
winget install --id=astral-sh.uv -e
winget install --id=OpenJS.NodeJS.LTS -e
```

Закройте и снова откройте терминал, чтобы новые команды попали в `PATH`, и проверьте:

```powershell
uv --version
node --version
```

`node --version` должно показать **v22.22** или новее. Если показывает старую версию —
установите Node заново с [nodejs.org](https://nodejs.org).

**Если `winget` недоступен**, поставьте вручную:

- uv: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
- Node.js: установщик `.msi` с [nodejs.org](https://nodejs.org)

---

## Шаг 2. Скачайте и установите Ultron

Выберите папку без пробелов и кириллицы в пути, например `C:\Projects`:

```powershell
cd C:\Projects
git clone https://github.com/codeWithNitish01/OpenUltron.git
cd OpenUltron
```

Теперь одним махом поставьте Python-зависимости и интерфейс:

```powershell
uv sync --extra desktop --extra voice --extra ultron-desktop --extra browser
cd frontend
npx -y npm@11.19.0 install
cd ..
```

Что происходит:

- `uv sync …` создаёт папку `.venv` и ставит сервер, голос, орб и браузерный модуль;
- `npx -y npm@11.19.0 install` собирает зависимости фронтенда. Именно `npm@11.19.0`,
  а не `npm install`: со старым npm сборка падает с `Unsupported engine`.

> **Нет Rust?** Просто не добавляйте `--group desktop-native`. Всё будет работать,
> чуть медленнее. С Rust — быстрее за счёт нативной настройки.

Проверить, что всё встало:

```powershell
uv run ultron doctor
```

---

## Шаг 3. Локальная модель (Ollama) — по желанию, но полезно

```powershell
winget install --id=Ollama.Ollama -e
ollama pull qwen3.5:2b
ollama run qwen3.5:2b "Say hi in five words"
```

Модель весит около 2 ГБ и идёт на 4 ГБ видеопамяти или на процессоре. Она же отвечает
на вопрос «что у меня на экране», если не задать `ULTRON_VISION_MODEL`.

**Хотите полностью офлайн?** Тогда шаги 4 и 5 (ключи и OmniRoute) можно пропустить:
Ultron будет отвечать из Ollama, когда облако недоступно. Ответы медленнее — примерно
2–3 секунды до первого слова на средней видеокарте против меньше секунды в облаке.

---

## Шаг 4. Бесплатный ключ NVIDIA

1. Откройте **[build.nvidia.com](https://build.nvidia.com)** и войдите (или создайте
   бесплатный аккаунт NVIDIA Developer).
2. Найдите модель **Nemotron** и откройте её страницу.
3. Нажмите **Get API Key** (иногда называется *Generate API Key*) и скопируйте ключ.
   Он начинается с `nvapi-`.
4. Сохраните его — он понадобится в двух следующих шагах.

**Второй провайдер (по желанию): OpenRouter.** Зайдите на [openrouter.ai](https://openrouter.ai),
откройте **Keys → Create Key**. Ключ начинается с `sk-or-`, а модели с суффиксом `:free`
бесплатны. Два провайдера означают, что лимит на одном не остановит Ultron.

---

## Шаг 5. OmniRoute — бесплатный роутер моделей

OmniRoute — локальный шлюз, совместимый с OpenAI. Ultron отправляет запросы ему, а он
перебирает бесплатные модели по порядку и сам переключается, если одна не ответила.

```powershell
npm install -g omniroute
$env:OMNIROUTE_SERVER_HOST="127.0.0.1"   # слушать только локально
omniroute --no-open
```

2. Откройте дашборд: **http://127.0.0.1:20128**
3. В разделе провайдеров добавьте **NVIDIA** с ключом `nvapi-…`, а если есть — **OpenRouter**
   с `sk-or-…`.
4. Создайте **combo** с именем ровно **`ultron-free`** и добавьте модели в таком порядке:
   1. модель NVIDIA Nemotron (сначала быстрые варианты «lightning»/«nano», потом крупнее);
   2. одну-две бесплатные модели OpenRouter `:free`.
5. Аутентификацию по API-ключу для локального использования оставьте **выключенной**.

> **Важно: зафиксируйте ключ шифрования OmniRoute.** Он шифрует сохранённые ключи
> провайдеров. Положите постоянный `STORAGE_ENCRYPTION_KEY` в `~/.omniroute/.env`
> (любая длинная случайная строка, например из `openssl rand -hex 32`). Без него после
> перезапуска сохранённые ключи станут нечитаемыми.

Нужно другое имя combo? Задайте `OMNIROUTE_MODELS=<имя>`.

### Или вообще без OmniRoute

Пропишите в файле ключей (шаг 6) две строки — и Ultron пойдёт к провайдеру напрямую:

```ini
ULTRON_PROVIDER=gemini
GEMINI_API_KEY=ваш-ключ
```

| `ULTRON_PROVIDER` | Имя ключа | Модель по умолчанию |
|---|---|---|
| `gemini` | `GEMINI_API_KEY` ([Google AI Studio](https://aistudio.google.com/apikey)) | `gemini-3.8-flash` |
| `openai` | `OPENAI_API_KEY` | `gpt-6-luna` |
| `claude` | `ANTHROPIC_API_KEY` | `claude-haiku-5-5` |
| `glm` | `ZAI_API_KEY` ([Z.ai](https://z.ai)) | `glm-5.3-flash` |
| `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-chat` |
| `openrouter` | `OPENROUTER_API_KEY` | `nvidia/nemotron-3.5-lightning:free` |
| `nvidia` | `NVIDIA_API_KEY` | `nvidia/nemotron-3.5-lightning-30b-a3b` |
| `custom` | `ULTRON_API_KEY` + `ULTRON_API_BASE=https://…/v1` | задайте `ULTRON_BRAIN_MODEL` |

Вариант `custom` подходит для любого OpenAI-совместимого сервиса: Groq, Mistral, Together,
LM Studio и так далее. Если провайдер упал, Ultron переключится на локальную модель Ollama.

---

## Шаг 6. Файл ключей

Создайте файл `C:\Users\<вы>\.openjarvis\cloud-keys.env` (на Linux и macOS —
`~/.openjarvis/cloud-keys.env`). Он лежит вне репозитория, поэтому случайно не попадёт
в git, а приложение его значения никогда не пишет в логи.

```ini
NVIDIA_API_KEY=nvapi-xxxxxxxx
OPENROUTER_API_KEY=sk-or-xxxxxxxx

# По желанию: ваше имя. Подставляется только на этом ПК, в облако не уходит.
ULTRON_CREATOR=ВашеИмя

# По желанию: Telegram-бот (токен у @BotFather)
TELEGRAM_BOT_TOKEN=

# По желанию: чтение почты и черновики Gmail (пароль приложения Google, не обычный!)
GMAIL_ADDRESS=
GMAIL_APP_PASSWORD=

# По желанию: секретный iCal-адрес Google Календаря
GOOGLE_CALENDAR_ICS=

# По желанию: город для погоды и запасная локальная модель
ULTRON_HOME_CITY=Астана
OMNIROUTE_LOCAL_FALLBACK=qwen3.5:2b
```

Затем укажите модель в `~/.openjarvis/config.toml`:

```toml
[intelligence]
default_model = "ultron-free"
```

### Язык и голос

Русский уже включён по умолчанию: Ultron слушает русскую речь (`ULTRON_STT_LANGUAGE=ru`),
отвечает по-русски и говорит голосом `ru-RU-DmitryNeural`. Ничего настраивать не нужно —
просто говорите по-русски.

Нужен другой язык? Добавьте в файл ключей:

```ini
ULTRON_STT_LANGUAGE=pt
ULTRON_REPLY_LANGUAGE=Brazilian Portuguese
ULTRON_VOICE=pt-BR-AntonioNeural
```

- `ULTRON_STT_LANGUAGE` — код языка для распознавания речи (Whisper). По умолчанию `ru`.
  Нужна многоязычная модель Whisper (`small` или `base`), а не английская `.en`.
- `ULTRON_REPLY_LANGUAGE` — язык ответов. По умолчанию `Russian` (пакет `ru`
  в `src/ultron/languages`).
- `ULTRON_VOICE` — нейроголос Edge для озвучки. Кириллические ответы и так читаются
  русским голосом автоматически.
- В интерфейсе: **Настройки → Язык, на котором вы говорите → Русский**. Сам HUD и
  приложение Ultron тоже на русском.

---

## Шаг 7. Первый запуск

**Windows, приложение с орбом**

Дважды щёлкните **`Start Ultron.cmd`** в папке проекта — или запустите вручную:

```powershell
.venv\Scripts\pythonw.exe -m ultron.ultron_desktop --open
```

Скрипт поднимет OmniRoute и сервер Ultron в фоне, покажет значок в трее и плавающий орб,
а затем откроет окно Ultron. Полезные ключи запуска:

| Команда | Что делает |
|---|---|
| `Start Ultron.cmd` | обычный запуск (в первый раз спросит ключ, можно пропустить) |
| `Start Ultron.cmd --setup` | сменить ИИ, ключи и дополнения |
| `Start Ultron.cmd --no-start` | только настройка и проверки, без запуска |
| `Start Ultron.cmd --shortcut` | ярлыки на рабочем столе и в меню «Пуск» |

Правый клик по орбу или значку в трее — меню: выключить микрофон, приватный офлайн-голос,
выход.

**Любая ОС: сервер и HUD в браузере**

```bash
uv run ultron gui
```

Затем откройте **http://localhost:5173/ultron**.

> Именно `localhost`, а не `127.0.0.1`: Vite на части систем слушает IPv6, и по
> `127.0.0.1` вы получите «Network error».

**Linux**

```bash
uv sync --extra desktop --extra voice --extra ultron-desktop --extra browser --python 3.11
.venv/bin/python -m ultron.ultron_desktop --open
```

На Linux берите Python 3.11: у `tflite-runtime` для слова-активатора нет колёс под более
новые версии. Для значка в трее нужен AppIndicator (`libayatana-appindicator` в Arch,
`gir1.2-ayatanaappindicator3-0.1` в Ubuntu) и `uv pip install PyGObject`; ещё нужны `tk`
и `espeak-ng` для офлайн-голоса. Без этого приложение работает, но значка в трее на
Wayland-панелях (например, Waybar) не будет, а орб показывается на тёмном квадрате.
Подробности — в [`linux.md`](linux.md).

---

## Шаг 8. Первое знакомство и ваш голос

1. При первом запуске Ultron показывает короткое знакомство: что он умеет и где что лежит.
2. Дальше он попросит прочитать вслух три коротких предложения — так он учится узнавать
   **ваш** голос, чтобы слушаться только вас, а не видео и не других людей.
3. Отпечаток голоса — маленький файл в `~/.openjarvis`, созданный локальной моделью.
   Он не покидает компьютер. Сказать «забудь мой голос» — отключить, «запомни мой голос» —
   записать заново (то же самое в **Настройки → Ваш голос**).

Теперь проверьте:

> «Ultron, какая погода?»
>
> «Ultron, проверь систему»
>
> «Ultron, открой Spotify и сделай громче»

Слово-активатор — **«Ultron»**, дальше вопрос. В течение минуты после ответа можно
просто продолжать говорить. `Пробел`, клик по орбу или переключатель **Без рук** включают
прослушивание без кнопки.

> Слушатель всегда один. Пока микрофон в HUD включён, плавающий орб ставится на паузу,
> чтобы вас не отвечали дважды. Выключите микрофон в HUD (или закройте его) — и орб
> вернётся примерно через 8 секунд.

---

## Шаг 9. Телефон (по желанию)

1. Скачайте `Ultron-1.0.7-test-arm64.apk` со страницы
   [релиза](https://github.com/codeWithNitish01/OpenUltron/releases/tag/android-v1.0.7-test)
   прямо на телефон и разрешите установку: Android предупредит, что версия не из Play Store.
2. Выберите, как Ultron будет думать: **связать с ПК**, **ключ ИИ** (бесплатный от
   OpenRouter, NVIDIA или Google) или **на этом телефоне** (Gemma, лучше при 6 ГБ памяти
   и больше). Остальное можно добавить позже.
3. Чтобы связать с компьютером: в окне Ultron на ПК откройте **Настройки → Телефон**,
   нажмите **Сопрячь телефон**, и на телефоне введите адрес компьютера (Tailscale) и
   **ключ сопряжения**.
4. Тапните по орбу и говорите — или печатайте. Кнопка камеры слева; для Pilot нажмите
   на прицел и разрешите **Ultron Pilot** в настройках спецвозможностей Android.

Таймеры, будильники, фонарик и громкость работают ещё до добавления ключа.
Подробный гайд: [`android.md`](android.md).

---

## Обновление

```powershell
cd C:\Projects\OpenUltron
git pull
uv sync --extra desktop --extra voice --extra ultron-desktop --extra browser
cd frontend; npx -y npm@11.19.0 install; cd ..
```

Если `ultron gui` не стартует после обновления — закройте открытое окно `ultron chat`
(оно держит `ultron.exe`) и повторите `uv sync`.

---

## Если что-то не работает

| Симптом | Что делать |
|---|---|
| Орб не реагирует на «Ultron» | Микрофон слушает вкладка HUD (см. выше), или выбран не тот микрофон. Загляните в `~/.openjarvis/desktop.log`: там должны быть строки `Listening on …` и `Wake check:`. |
| «Network error» при открытии HUD | Откройте `http://localhost:5173`, а не `http://127.0.0.1`. |
| Nemotron отвечает пустотой | Уберите `OMNIROUTE_REASONING` (по умолчанию `none`). Режим рассуждений тратит весь ответ на скрытые размышления. |
| Ключи провайдеров «протухли» после перезапуска | Задайте постоянный `STORAGE_ENCRYPTION_KEY` в `~/.omniroute/.env` и введите ключи заново один раз. |
| `npm error Unsupported engine` | Установите фронтенд через `npx -y npm@11.19.0 install` в папке `frontend`, а не `npm install`. |
| Первый локальный ответ долгий | Это нормально: модель один раз загружается в память (10–20 с), потом остаётся «тёплой». |
| Windows 11 Smart App Control блокирует `ultron.exe` (`os error 4551`) | Ultron запускает сервер и HUD через `python.exe -m ultron.cli`. Если блокировка повторяется, используйте `.venv\Scripts\python.exe -m ultron.cli doctor` вместо `ultron doctor`. |
| «Pilot mode needs desktop control» | Pilot работает только на Windows и требует, чтобы `ULTRON_DISABLE_DESKTOP_CONTROL` не был задан. |

Логи: `~/.openjarvis/desktop.log` (орб) и `~/.openjarvis/server.log` (сервер).
Общая проверка установки: `uv run ultron doctor`.

---

## Куда всё сложилось

| Путь | Что там |
|---|---|
| `C:\Projects\OpenUltron` | код, `.venv`, `frontend` |
| `~/.openjarvis/cloud-keys.env` | ваши ключи (вне репозитория) |
| `~/.openjarvis/config.toml` | модель и настройки |
| `~/.openjarvis/*.log` | логи орба и сервера |
| `~/.omniroute/.env` | ключ шифрования хранилища OmniRoute |
| `src/ultron/languages/ru.json` | русский языковой пакет (голос, слова «да»/«нет», правила) |

Дальше: [все возможности HUD](../tutorials/index.md) · [конфигурация](configuration.md) ·
[голосовой ассистент в деталях](voice-assistant.md)
