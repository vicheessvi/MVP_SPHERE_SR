(function(root){
  "use strict";
  const policy=/* PROJECT_VERSION_POLICY_JSON_START */
  {
    "schemaVersion": 1,
    "ruleVersion": "controller-project-config-latest-v3",
    "firmwareRuleVersion": "firmware-version-analytics-v1",
    "classFields": ["equipmentTypeRaw", "equipmentTypeNormalized"],
    "typeFields": ["modelTypeRaw", "modelTypeNormalized"],
    "classHeaders": ["Класс оборудования", "Тип оборудования"],
    "typeHeaders": ["Тип", "Тип модели", "Тим"],
    "mainClass": "controller",
    "childClass": "device",
    "classAliases": {"controller": "controller", "контроллер": "controller", "device": "device", "дочернее устройство": "device"},
    "childType": "контроллер",
    "projectPath": ["webBlocks", "Project Info", "Version"],
    "projectFallbackPaths": [["controllerConfig", "projfilevers"], ["webBlocks", "controllerConfig", "projfilevers"], ["webBlocks", "Project Info", "controllerConfig", "projfilevers"], ["webBlocks", "Project Info", "TLP Project", "controllerConfig", "projfilevers"]],
    "firmwarePath": ["webBlocks", "Firmware", "Version"],
    "pollStatuses": ["success", "authorization_error", "network_unreachable", "processing_error", "not_implemented", "unsupported", "protocol_required", "unmatched", "not_polled", "partial", "unknown"],
    "maxVersionLength": 160
  }
  /* PROJECT_VERSION_POLICY_JSON_END */;
  function freeze(value){if(value&&typeof value==="object"){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
  root.MVP_PROJECT_VERSION_POLICY=freeze(policy);
  if(typeof module==="object"&&module.exports)module.exports=root.MVP_PROJECT_VERSION_POLICY;
})(globalThis);
