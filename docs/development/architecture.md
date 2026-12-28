# Архитектура и структура проекта

Этот документ описывает устройство репозитория, слои кода и то, как плагин собирается и запускается внутри Cockpit. Для запуска локального цикла разработки см. [local-dev.md](local-dev.md), для тестирования — [testing.md](testing.md).

## Структура репозитория

```text
repo-root/
├── src/                               # TypeScript-исходники и статика Cockpit-пакета
│   ├── app.ts                         # оркестратор: регистрация компонентов, загрузка partials, старт Alpine
│   ├── index.html                     # каркас страницы
│   ├── style.css
│   ├── manifest.json                  # манифест Cockpit (версия и label пункта меню)
│   ├── vendor/
│   │   ├── alpine.min.js              # локальная копия Alpine ESM (без CDN)
│   │   └── alpine.min.d.ts            # типы для вендорной копии Alpine
│   ├── types/cockpit.d.ts             # ambient-тип глобала `cockpit`
│   ├── client/
│   │   ├── index.ts                   # публичные экспорты client-слоя
│   │   ├── model/                     # модели приложения (Vm, Network, Media, Usb, SharedFolder)
│   │   ├── integration/               # обёртки над `VBoxManage` и парсеры вывода
│   │   │   └── test/                  # unit-тесты integration-слоя и парсеров
│   │   ├── test/                      # unit-тесты client-слоя
│   │   └── *.ts                       # методы клиента (listVms, getVmStatus, getVmEditableInfo, modifyVm, ...)
│   ├── components/                    # Alpine-компоненты и их HTML-шаблоны
│   │   ├── app/                       # Alpine.data('app') + app.html
│   │   ├── vm-card/                   # Alpine.data('vmCard') + vm-card.html
│   │   ├── vm-details/                # vm-details.html (включается в vm-card.html)
│   │   ├── snapshot-modal/            # Alpine.store('snapshotModal') + snapshot-modal.html
│   │   ├── create-vm/                 # Alpine.store('createVmModal') + create-vm.html
│   │   └── edit-vm/                   # Alpine.store('editVmModal') + edit-vm.html
│   └── tools/
│       ├── loadPartial.ts             # fetch, разрешение <x-include> и вставка partials
│       └── utils.ts                   # утилиты UI-слоя
├── tests/
│   ├── helpers/cockpitMock.ts         # общий мок для `cockpit.spawn()`
│   ├── components.test.ts             # моки cockpit + Alpine-компоненты
│   └── loadPartial.test.ts            # моки fetch + document для loadPartial/loadPartials
├── scripts/
│   ├── copy-static.js                 # копирует статику в dist/, проставляет версию и (--dev) label
│   ├── dev.js                         # watch-режим: tsc --watch + копирование статики в dev-режиме
│   └── check-version-bump.js          # проверка увеличения version для PR в master
├── docs/                              # документация для пользователей и разработчиков
├── tsconfig.json
├── package.json
└── Makefile
```

`dist/` — результат сборки (`npm run build` / `npm run build:dev` / `npm run dev`), в git не хранится (см. `.gitignore`).

## Технологии

- **TypeScript** — компилируется `tsc` в обычные ES-модули файл-в-файл, без бандлера: Cockpit грузит `<script type="module">` с относительными импортами как есть, поэтому браузер получает ту же файловую раскладку, что и в `src/`.
- **Alpine.js 3.x** — локальная копия в `src/vendor/alpine.min.js`, без CDN.
- **`cockpit.spawn()`** — вызов `VBoxManage` от имени пользователя, открывшего сессию Cockpit.
- **`node:test`** — встроенный раннер Node.js (Node 24+ исполняет `.ts` напрямую через нативный type-stripping, без предварительной сборки).

## Слои кода

- **`src/client/integration/`** — слой интеграции с VirtualBox. Каждый файл содержит один публичный метод, который вызывает `VBoxManage` и преобразует строковый вывод в типизированную модель VirtualBox (`VBoxVm`, `VBoxVmInfo`, `VBoxMedium`, ...). Если API изменится или появится другой гипервизор (VMware, libvirt), достаточно переписать или расширить этот слой.
- **`src/client/model/`** — модели данных, удобные приложению (`Vm`, `VmDetails`, `NetworkAdapter`, `MediaItem`, `UsbFilter`, `SharedFolder`).
- **`src/client/*.ts`** — слой клиента. Каждый файл содержит один публичный метод для UI, вызывающий один или несколько методов из `integration/` и возвращающий модели приложения.
- **`src/components/*/`** — Alpine-компоненты (`Alpine.data` / `Alpine.store`) и их HTML-шаблоны без HTML-строк внутри TS.
- **`src/app.ts`** — оркестратор: регистрирует компоненты, загружает партиалы и запускает Alpine.

Внутримодульные импорты пишутся с расширением `.ts` (например `import { formatFlag } from "../../tools/utils.ts"`): так Node исполняет исходники напрямую в тестах, а `tsc` при сборке сам переписывает `.ts` на `.js` в `dist/` (`rewriteRelativeImportExtensions`). Исключение — вендорный `vendor/alpine.min.js`: это готовый JS-файл, поэтому он импортируется с `.js`, а типы берутся из `alpine.min.d.ts`.

## Как работают partials

1. `loadPartial(path, targetSelector)` и `loadPartials(paths, targetSelector)` загружают HTML-фрагменты через `fetch`.
2. Перед вставкой в DOM рекурсивно разрешаются все `<x-include src="...">` внутри каждого фрагмента.
3. `src/app.ts` загружает `components/app/app.html` в `#app`, а все модалки (`snapshot-modal.html`, `create-vm.html`, `edit-vm.html`) загружает через `loadPartials(..., "#modal-container")`.
   - `loadPartials` выполняет `fetch` параллельно, но записывает `target.innerHTML` **один раз** в заданном порядке — это исключает гонку, при которой последняя загрузившаяся модалка перезаписывала остальные.
4. `components/app/app.html` использует `<x-include src="components/vm-card/vm-card.html">` внутри `x-for`; карточка, в свою очередь, включает `components/vm-details/vm-details.html`.
5. К моменту вызова `Alpine.start()` в DOM уже находится вся разметка, поэтому ручной `Alpine.initTree()` не требуется.

## Про `cockpit.js`

`<script src="../base1/cockpit.js"></script>` в `src/index.html` подключает глобальный скрипт, который предоставляет сама среда Cockpit. В репозитории его нет — он появляется автоматически при открытии плагина через Cockpit. Тип глобала `cockpit` для TypeScript объявлен вручную в `src/types/cockpit.d.ts` (минимальный набор методов, нужных `src/client/integration/vbox.ts`).
