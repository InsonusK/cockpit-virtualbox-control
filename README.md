# VirtualBox Cockpit Plugin

Cockpit-плагин для управления виртуальными машинами VirtualBox прямо из браузера через `VBoxManage`.

## Зачем

Позволяет просматривать список ВМ и их подробную конфигурацию, управлять питанием, создавать и восстанавливать снапшоты, а также создавать и редактировать машины в веб-интерфейсе Cockpit — без отдельного бэкенда и SSH-доступа. Все команды выполняются через `cockpit.spawn()` от имени пользователя, открывшего сессию Cockpit.

## Установка (для разработки)

Требуется Node.js 24+ (для запуска `.ts`-тестов без сборки и рекурсивного `fs.watch`).

```bash
npm install
mkdir -p ~/.local/share/cockpit
npm run build:dev
ln -s "$(pwd)/dist" ~/.local/share/cockpit/virtualbox_DEV
```

В боковом меню Cockpit появится отдельный пункт **VirtualBox_DEV**, который не конфликтует с установленным продакшн-плагином **VirtualBox**.

Для установки релизной версии на сервер см. [docs/development/release.md](docs/development/release.md).

## Быстрый старт

Запустите сборку в режиме отслеживания изменений (пересобирает TypeScript и копирует статику с `"label": "VirtualBox_DEV"`):

```bash
npm run dev
```

После сохранения изменений обновите вкладку Cockpit (`Ctrl+Shift+R`). Проверьте код и тесты:

```bash
npm run typecheck && npm test
```

## Документация

| Тема | Документ | О чём |
| --- | --- | --- |
| Использование | [docs/usage.md](docs/usage.md) | Функции интерфейса, управление питанием, снапшоты, параметры ВМ |
| Автозапуск ВМ | [docs/autostart-setup.md](docs/autostart-setup.md) | Одноразовая настройка базы автозапуска VirtualBox на хосте |
| Архитектура | [docs/development/architecture.md](docs/development/architecture.md) | Структура репозитория, слои кода, partials и `cockpit.js` |
| Локальная разработка | [docs/development/local-dev.md](docs/development/local-dev.md) | `npm run dev`, `build:dev`, симлинк `virtualbox_DEV` |
| Тестирование | [docs/development/testing.md](docs/development/testing.md) | Unit-тесты и пошаговая инструкция по ручной проверке в Cockpit |
| Релиз и деплой | [docs/development/release.md](docs/development/release.md) | Проверки PR, публикация релизов и развёртывание на сервер |
