# Research — 073

## Decision: отдельные aggregates и сохранённая классификация

`read_model.connection-errors` использует два статуса и count(*), current SR;
его период не применялся. Новый scope применяет период до группировки, хранит
device+status. Не дедуплицирует разные сохранённые попытки по одинаковому телу.
Альтернатива one-row/device отклонена администратором. Generic errors/операционные
отчёты не смешиваются с двумя подтверждёнными статусами.

## Decision: shared metadata/time, отдельный SQL engine

Read-only research agents backend/UI подтвердили пригодность current SR helpers,
hostname time SQL, owning-thread prepared exports. `_devices` получает explicit
all-device helper, не подмену analysisKind=firmware. Unknown-time включается только
в all period и явно подписывается. Partial index ограничен двумя статусами.

## Decision: dedicated lifecycle и pure UI reuse

Version controller не становится connection mode. Общие ring/wrench/writer/error
widgets вынесены без изменения version semantics; у случаев отдельная единица.
Header dialog имеет whitelist, <=100, search, Escape/focus/abort/stale guards.
Display state отдельно от filters, никогда не меняет экспорт.

## Decision: fixed export engine namespace

Prepared export получает третий доверенный namespace connection, не динамический
import. Scope остаётся на owning thread, releases read transaction после freeze;
pages/final verify/revision/cancel/idle/admin/Origin/CSRF gates прежние. Два
одновременных экспорта — guard ресурсов, не ограничение строк или БД.

Все NEEDS CLARIFICATION разрешены; live device и внешние источники не нужны.
