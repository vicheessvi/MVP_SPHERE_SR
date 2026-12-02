# Plan

## Constitution Check

PASS до/после design: чтение существующей SQLite, без источников в браузер/новых
событий/сетевых опросов. Unknown остаётся unknown; новый текст сопровождается
пояснением. Устройства вне домена/фильтров не выдаются за отсутствие данных.
Частичная/прежняя SR не становится молча общей; source/identity gates прежние.

## Design

`ReadModel.offhours`: additive domainSummary из SR-only CTE (current=yes,
category=vcs, accounted=true), count/group by normalized domain, totals + labels.
Event CTE/denominator/cohorts остаются с текущим domain и прочими filters.
Ни новых SQLite таблиц, ни миграции источников, ни перечитывания XML.

`runtime/db-views.js`: applied filter panel и период, заголовок с denominator,
отдельная SR-сводка/кликабельные домены. Стандартный select сохраняется. Клик
меняет domain и снимает event drilldown. Прочие допустимые фильтры сохраняются;
недоступные в новом домене значения нормализует прежний metadata cascade ДО
событийного запроса. Навигация/revision/новое действие отменяют pending domain intent.
Unknown label общий для rings/select/table/XLSX; note объясняет прежнюю семантику.
При старом backend без summary не подменять общий итог текущим denominator.
`styles.css`: компактный, адаптивный header/cards, длинные подписи без overflow.

TDD SQL/JS → readonly aggregate → UI/XLSX → real browser domains/mobile → docs/
regressions/safety. Перезапуск Python для нового поля, без переимпорта данных.
