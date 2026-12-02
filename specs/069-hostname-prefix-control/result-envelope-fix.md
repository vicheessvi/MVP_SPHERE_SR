# SpecKit-lite — Host Name в Extron meta/result

Дата: 2026-12-02. Уточнение feature 069 по пользовательским скриншотам.

## Цель и доказательство

Администратор показал два раздела одного опроса: webBlocks.Device Info.Host Name
и webBlocks.LAN Settings.Host Name. Оба содержат объект с meta.uri и строкой result.
Непустое имя без VAC- ошибочно получало «Нет подтверждённых данных». Пример,
переданный ранее отдельным файлом, имел прямую строку и не представлял этот случай.
Изображения, реальные имена, адреса и URI в проект не копируются.

Причина воспроизведена до исправления: JS и Python readers принимали только строку
в approved paths, объект получал invalid_value; обёрнутая Model также давала
model_mismatch. Текущий producer распаковывал однопольные result/value/data,
но сохранял двухпольный meta/result объект и не мог сформировать typed read name.

## Входит / не входит

- Для существующего Extron transport policy явно разрешает одноуровневый result
  envelope с optional object meta в approved Host Name/Model paths.
- Legacy string остаётся совместимой. Берётся только строковый result, не meta.uri.
  Нет рекурсивного поиска, JSON-in-string парсинга, URI-запросов или Site Name alias.
- Повтор значения в двух местах — одно наблюдение; расхождение — конфликт.
  Пустая строка — missing; null/object/error envelope — unconfirmed.
- Explicit failed typed observation по-прежнему не заменяется legacy fallback;
  model/adapter/parse/match/latest guards и VAC-/VKS- не меняются.
- Producer распаковывает exact meta/result resource response только при совпадении
  meta.uri с URI уже выбранного ресурса текущего bundle. Цели/число requests/TLS/
  auth не расширяются, метаданные не становятся request target.
- Текущие сохранённые pollingResults читаются новым reader без изменения records
  и исходников. Никаких обновлений БД пользователя или сетевых опросов в разработке.

## Acceptance и риски

JS/Python/SQL parity для обоих paths, string+wrapped, одинаковых/конфликтных values,
обёрнутой Model, пустоты/null/ошибки/nested envelope. Свежий producer даёт одинаковые
строковые Host Name в двух разделах плюс typed hostName read/empty; неправильный
meta.uri не подтверждает значение и не вызывает дополнительного запроса.
UI проверяет сохранённые wrappers и ручной импорт, источники подписаны `→ result`,
данные выдаются страницами и исходные records не меняются.

Для применения нужен полный проект и restart Python после завершения активных
операций. Если оболочки уже сохранены в БД, повторный импорт не нужен. Если прежний
снимок действительно не сохранил значение либо содержит явную failed observation,
оно не выдумывается и не восстанавливается из более старого успешного файла.
