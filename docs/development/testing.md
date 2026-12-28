# Тестирование

Проект покрывается автоматическими unit-тестами (`node:test`) и ручной проверкой в Cockpit через отдельную dev-версию **VirtualBox_DEV**. Настройка dev-симлинка описана в [local-dev.md](local-dev.md).

## Автоматические тесты

Запуск всех unit- и мок-тестов:

```bash
npm test
# или
node --test
```

Проверка типов без генерации `dist/`:

```bash
npm run typecheck
```

Что покрывается:

- `src/client/integration/test/*.test.ts` — тесты integration-слоя и парсеров вывода `VBoxManage` (`parseKeyValue`, `parseVmGeneralInfo`, `parseVmNics`, `parseVmStorageAttachments`, `parseVmUsbFilters`, `parseVmSharedFolderMappings`, `parseVmInfo`, `listVms`, `listHdds`, `listDvds`, `listSnapshots`, `controlVm`, `createVm`, `modifyVm`, `restartVrde` и др.).
- `src/client/test/*.test.ts` — тесты client-слоя.
- `tests/helpers/cockpitMock.ts` — общий мок для `cockpit.spawn()`.
- `tests/components.test.ts` — моки `cockpit` и минимальный стаб Alpine.js для проверки логики компонентов и модалок.
- `tests/loadPartial.test.ts` — моки `fetch()` и `document` для проверки `loadPartial` / `loadPartials`, включая порядок вставки при разной скорости загрузки партиалов.

> В Node.js 24 из-за бага [nodejs/node#64555](https://github.com/nodejs/node/issues/64555) явный аргумент директории (`node --test tests/`) может падать с `MODULE_NOT_FOUND`. Запускайте `node --test` без аргументов — он корректно находит все тесты сам.

## Ручное тестирование в Cockpit

Полный цикл проверки изменений на реальном сервере с Cockpit и VirtualBox:

1. **Соберите dev-версию** (или оставьте запущенным `npm run dev`):
   ```bash
   npm run build:dev
   ```
   Убедитесь, что в `dist/manifest.json` указано `"label": "VirtualBox_DEV"`.

2. **Проверьте симлинк** (создаётся один раз, см. [local-dev.md](local-dev.md)):
   ```bash
   ln -s "$(pwd)/dist" ~/.local/share/cockpit/virtualbox_DEV
   ls -la ~/.local/share/cockpit/virtualbox_DEV
   ```

3. **Откройте Cockpit** под тем же ОС-пользователем, которому принадлежит `~/.local/share/cockpit/virtualbox_DEV`, и выберите в меню **VirtualBox_DEV** (после пересборки сделайте `Ctrl+Shift+R`).

4. **Откройте DevTools** (`F12`):
   - вкладка **Console** — не должно быть ошибок загрузки модулей, Alpine или неперехваченных исключений;
   - вкладка **Network** — при необходимости можно включить ограничение скорости (Slow 3G / throttling), чтобы проверить отсутствие гонок при загрузке `components/**/*.html`.

5. **Пройдите чек-лист:**
   - **Загрузка списка:** отображаются все ВМ пользователя и их текущие статусы; в шапке видна версия плагина; кнопка «Обновить» обновляет список.
   - **Детали ВМ:** клик по карточке раскрывает блоки (Общая, Сети, Носители, USB, Общие папки); повторный клик сворачивает.
   - **Модалка «Снапшоты»:** в меню «Ещё» → «Снапшоты» открывается окно, список загружается, закрытие кнопкой и кликом вне окна работает.
   - **Модалка «Параметры VM»:** в меню «Ещё» → «Параметры VM» открывается окно с предзаполненными полями (память, CPU, VRDE, автозапуск, USB-фильтры, общие папки); закрывается кнопкой «Отмена» и кликом вне окна.
   - **Модалка «Создать VM»:** кнопка «Создать VM» в шапке открывает окно создания; переключение Bridge / NAT показывает нужные поля; закрытие работает.
   - **Все три модалки после перезагрузки:** откройте по очереди «Создать VM», «Снапшоты» и «Параметры VM» в рамках одной загрузки страницы (и повторно после `Ctrl+Shift+R` с throttling в Network) — каждая должна открываться с первого клика.
   - **Действия питания (на тестовой ВМ):** старт/пауза/сохранение/ACPI-выключение обновляют статус карточки и строку статуса в шапке.

6. **Перед открытием PR** убедитесь, что прод-сборка, типы и тесты зелёные:
   ```bash
   npm run typecheck && npm test && npm run build
   ```
