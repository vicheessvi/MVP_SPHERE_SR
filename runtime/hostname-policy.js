(function (root) {
  "use strict";
  // This marked region is valid JSON. Python reads data only, never executes JS.
  const policy = /* HOSTNAME_POLICY_JSON_START */
  {
    "schemaVersion": 1,
    "ruleVersion": "network-hostname-prefix-v1",
    "caseSensitive": true,
    "trimOuterWhitespace": true,
    "prefixes": {
      "vcs": "VKS",
      "controller": "VAC",
      "child_controller": "VAC",
      "panel": "VAC",
      "switch": "VAC",
      "matrix_switch": "VAC",
      "scaler": "VAC",
      "audio_processor": "VAC"
    },
    "sources": {
      "extron_web_dynamic_resources_v1": {
        "canonicalSources": ["extron_host_name_resource_v1"],
        "allowResultEnvelope": true,
        "adapterKeyAliases": {"child_controller/extron": ["controller/extron"]},
        "legacyPaths": [
          ["webBlocks", "LAN Settings", "Host Name"],
          ["webBlocks", "Device Info", "Host Name"]
        ]
      }
    }
  }
  /* HOSTNAME_POLICY_JSON_END */;
  function freeze(value) { if(value&&typeof value==="object"){Object.values(value).forEach(freeze);Object.freeze(value);}return value; }
  root.MVP_HOSTNAME_POLICY=freeze(policy);
  if(typeof module==="object"&&module.exports)module.exports=root.MVP_HOSTNAME_POLICY;
})(globalThis);
