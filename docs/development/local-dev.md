# Локальная разработка

Руководство для разработки плагина с живой пересборкой в `dist/` и подключением отдельной dev-версии в Cockpit без конфликта с установленным прод-плагином. Об устройстве проекта см. [architecture.md](architecture.md), о проверке изменений — [testing.md](testing.md).

## Почему не хватало `npx tsc --watch`

Сам по себе `npx tsc --watch` компилирует только `src/**/*.ts` в `dist/**/*.js`, но:

- не копирует статику (`index.html`, `style.css`, `manifest.json`, `components/**/*.html`, `vendor/alpine.min.js`) в `dist/`;
- не проставляет `<meta name="app-version">` в `dist/index.html`;
- не отслеживает изменения в `.html`, `.css` и `manifest.json`;
- оставляет `label` в `dist/manifest.json` таким же, как у продакшн-плагина (`"VirtualBox"`), из-за чего dev- и prod-версии конфликтуют в меню Cockpit.

Вместо `npx tsc --watch` используйте `npm run dev` (скрипт `scripts/dev.js`).

## Установка зависимостей и dev-симлинк

Выполняется один раз:

```bash
npm install
mkdir -p ~/.local/share/cockpit
npm run build:dev
ln -s "$(pwd)/dist" ~/.local/share/cockpit/virtualbox_DEV
```

В результате:

- исходный `src/manifest.json` остаётся нетронутым (`"label": "VirtualBox"`);
- в `dist/manifest.json` записывается `"label": "VirtualBox_DEV"`;
- в боковом меню Cockpit появляется отдельный пункт **VirtualBox_DEV**, который не конфликтует с установленным плагином `virtualbox`.

> Если симлинк `virtualbox_DEV` уже существует, удалять его не нужно — он указывает на `dist/`, и каждая пересборка автоматически видна Cockpit.

## Цикл разработки (watch)

Запустите режим отслеживания изменений:

```bash
npm run dev
# или через make
make dev
```

Команда `npm run dev`:

1. Очищает `dist/` и копирует всю статику с `"label": "VirtualBox_DEV"` в `dist/manifest.json` (проставляя версию в `dist/index.html`).
2. Запускает `tsc --watch --preserveWatchOutput` для пересборки `src/**/*.ts` → `dist/**/*.js`.
3. Следит за изменениями не-`.ts` файлов в `src/` (`.html`, `.css`, `manifest.json`, `vendor/`) и при сохранении перекопирует статику в `dist/` с сохранением `"label": "VirtualBox_DEV"`.

После сохранения файла обновите страницу в браузере жёсткой перезагрузкой (`Ctrl+Shift+R`), чтобы Cockpit подхватил обновлённые модули и шаблоны.

## Разовые команды сборки

| Команда | Что делает | `label` в `dist/manifest.json` |
| --- | --- | --- |
| `npm run dev` | Watch-сборка TS + статики (для разработки) | `VirtualBox_DEV` |
| `npm run build:dev` | Разовая сборка для ручного теста в Cockpit | `VirtualBox_DEV` |
| `npm run build` | Разовая продакшн-сборка (используется в CI) | `VirtualBox` (из `src/manifest.json`) |
| `npm run typecheck` | Проверка типов без записи `dist/` | — |

## Удаление dev-симлинка

```bash
rm ~/.local/share/cockpit/virtualbox_DEV
```

Продакшн-версия плагина (если установлена в `~/.local/share/cockpit/virtualbox` или `/usr/share/cockpit/virtualbox`) при этом не затрагивается.
