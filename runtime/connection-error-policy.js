(function(root){"use strict";
  const policy=
/* CONNECTION_ERROR_POLICY_JSON_START */
{"schemaVersion":1,"ruleVersion":"connection-cases-v1","statuses":{"authorization_error":"Ошибка авторизации","network_unreachable":"Недоступно по сети"},"cohorts":{"auth_only":"Только ошибки авторизации","network_only":"Только недоступность по сети","both":"Оба типа ошибок"},"columns":{"deviceId":"Устройство","model":"Модель","ip":"IP","lastDate":"Последний случай","status":"Тип ошибки","cases":"Случаев","locationId":"Локация","address":"Адрес","mac":"MAC"}}
/* CONNECTION_ERROR_POLICY_JSON_END */
  ;root.MVP_CONNECTION_ERROR_POLICY=policy;if(typeof module==="object"&&module.exports)module.exports=policy;
})(globalThis);
