# Релиз и деплой

Описание процесса выпуска новых версий и развёртывания плагина на сервер с Cockpit. О локальной сборке для разработки см. [local-dev.md](local-dev.md).

## Проверки PR в `master`

`master` — защищённая ветка с исходниками на TypeScript (та же раскладка, что и в `develop`), принимающая изменения только через PR. Никаких исключений в правилах защиты не требуется: workflow не коммитят обратно в ветку, поэтому хватает штатного `GITHUB_TOKEN`.

Каждый PR в `master` проверяется workflow `.github/workflows/pr-master.yml`. Проверки запускаются, только если PR меняет файлы в `src/` или `tests/`:

- проверка типов (`npm run typecheck`);
- запуск тестов (`npm test`);
- проверка, что `version` в `src/manifest.json` (формат `X.Y.Z`) увеличен относительно версии в `master`.

## Публикация релиза

После мержа PR в `master` workflow `.github/workflows/release-master.yml` (если PR затрагивал `src/` или `tests/`):

1. Собирает продакшн-версию командой `npm run build` (с `"label": "VirtualBox"`).
2. Упаковывает `dist/` в `dist.tar.gz`.
3. Считает контрольную сумму и сохраняет рядом `dist.tar.gz.sha256`.
4. Публикует оба файла как asset'ы GitHub Release с тегом `v<версия из src/manifest.json>` и автоматически сгенерированными release notes (`--generate-notes`).

Скомпилированный JavaScript в git не попадает.

## Деплой на сервер

На целевых серверах Node.js и npm не нужны — единственная сборка выполняется в CI. Ansible скачивает `dist.tar.gz` из нужного GitHub Release, проверяет его по `dist.tar.gz.sha256` и распаковывает.

Варианты установки:

- **Per-user (по умолчанию):** `~/.local/share/cockpit/virtualbox` — плагин виден только этой учётной записи ОС.
- **Системный:** `/usr/share/cockpit/virtualbox` — плагин виден всем пользователям хоста (требуется root; директория должна оставаться root-owned и не быть group/world-writable).

Ни один из вариантов не меняет привилегии выполнения `VBoxManage`: плагин не запрашивает superuser-мост Cockpit, поэтому команды всегда идут от имени того ОС-пользователя, который открыл сессию.

Подробные шаги деплоя описаны в [procedure-prod-deploy.md](../skills/devops/virtualbox-cockpit-plugin-install.skill/procedure-prod-deploy.md).
