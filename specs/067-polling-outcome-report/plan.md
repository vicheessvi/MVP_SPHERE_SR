# Plan

## Constitution Check

PASS до design: отчёт производный, не меняет источники/контракты устройств;
ошибки/неизвестное не становятся успехом. Только локальные безопасные проекции
и выбранная рабочая БД. Production Python standard library. Нет новых прав записи.

## Design

Изолированный `runtime/polling-report.js`: whitelist diagnostics, общий classifier,
таблица/filter/pager и локальный SheetJS XLSX. Текущий job — временный operational
context, не вся история. Recovery outcomes получают optional typed diagnostics;
старые manifests остаются читаемыми, выбранные actions/bindings неизменны.
Успехи read-only JSON планов — отдельный компактный positive proof индексов;
ошибки/writes подробные, proof не применим к write плану/ошибке и не выводится
из существования файла. Проверка масштаба 25 614 целей; metadata-журнал не
отбрасывается произвольным byte ceiling. Это не новая квота базы/истории.

SQLite read model: новый label pollingReports и native mode polling (только этот
label), atomic append/upsert по run/index без JSON/event rebuild. Report view
возвращает только scalar safe projection и страницы <=100; импортированные JSON
читаются из pollingResults с bounded diagnostics/fallback, без полного payload.
Полные JSON-импорты/аналитика и staging прежних режимов не заменяются.

`app.js` подключает current/recovery report к monitor, сохраняет компактный отчёт
после завершения/прерывания, показывает отдельную ошибку/retry сохранения. Открытие
journal — только reporting. Новые JSON projection сохраняют diagnostics; исторические
не переписываются. Нет фоновых vendor requests/автоматического повторения writes.

PASS после design: source refs, строгие поля/коды, неизменяемые snapshots и отдельные
статусы, safe XLSX, admin/Origin/CSRF и DB revision gate сохраняются. Отклонений нет.
