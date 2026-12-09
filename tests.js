(function (global) {
  "use strict";

  if (typeof require === "function" && !global.XLSX) {
    global.XLSX = require("./vendor/xlsx.full.min.js");
  }
  if (typeof require === "function" && !global.MvpSphereSR) {
    require("./app.js");
  }
  if (typeof require === "function" && !global.MvpSphereSRFixtures) {
    require("./tests/fixtures/expectations.js");
  }
  if (typeof require === "function" && !global.MvpSphereSRTimelineExpectations) {
    require("./tests/fixtures/timeline-expectations.js");
  }
  if (typeof require === "function" && !global.MvpSphereSRBaselineExpectations) {
    require("./tests/fixtures/baseline-expectations.js");
  }

  const api = global.MvpSphereSR;
  const runtimeModelCatalog = typeof require === "function" ? require("./runtime/model-catalog") : null;
  const pollingRecovery = typeof require === "function" ? require("./runtime/polling-recovery") : global.MVP_POLLING_RECOVERY;
  const teLogEvents = typeof require === "function" ? require("./runtime/huawei-te-log-events") : global.MVP_HUAWEI_TE_LOG_EVENTS;
  const huawei310LogEvents = typeof require === "function" ? require("./runtime/huawei-310-log-events") : global.MVP_HUAWEI_310_LOG_EVENTS;
  const huawei300LogEvents = typeof require === "function" ? require("./runtime/huawei-300-log-events") : global.MVP_HUAWEI_300_LOG_EVENTS;
  const fixtures = global.MvpSphereSRFixtures;
  const timelineExpected = global.MvpSphereSRTimelineExpectations;
  const baselineExpected = global.MvpSphereSRBaselineExpectations;
  const tests = [];
  if(typeof require==="function")test("Ошибки подключения: случаи/устройства, девять фильтров, скрытые столбцы и XLSX",async()=>{
    await require("./scripts/test-connection-errors").run();
  });
  if(typeof require==="function")test("Прошивки: все типы, одна строка, четыре фильтра, круги и полный XLSX",async()=>{
    await require("./scripts/test-firmware-versions").run();
  });
  if(typeof require==="function")test("Проекты контроллеров: последние пригодные пары, фильтры и XLSX",async()=>{
    await require("./scripts/test-project-versions").run();
  });
  if(typeof require==="function")test("Host Name: строгие префиксы, сетевой источник, последний JSON и отдельные маршруты",async()=>{
    await require("./scripts/test-hostname-audit").run();
  });
  if(typeof require==="function")test("ВКС Учёт: общий итог доменов отделён от выборки, подписи и XLSX согласованы",async()=>{
    await require("./scripts/test-offhours-domains").run();
  });
  if (typeof require === "function") test("Отчёт любых выбранных задач различает частичный успех, неясную запись и ошибки сохранения", async () => {
    await require("./scripts/test-polling-report").run();
  });

  if (typeof require === "function") test("Фрагменты журналов публикуются с provenance, а короткое чтение не становится успехом", async () => {
    await require("./scripts/test-log-fragments").run();
  });

  if (typeof require === "function") test("Смешанный Answer mode v5: per-device bindings, No change и recovery", async () => {
    await require("./scripts/test-mixed-answer-plan").run();
  });

  if (typeof require === "function") test("Перепроверка логов продолжает остальные файлы, сохраняет доказательства и принимает XML padding", async () => {
    await require("./scripts/test-resilient-log-recheck").run();
  });

  if (typeof require === "function") test("План v4: явные листы XLSX, действия и безопасное продолжение", async () => {
    await require("./scripts/test-explicit-plan").run();
  });

  if (typeof require === "function") test("Кнопка опроса обрабатывает Answer Mode внутри формы плана", () => {
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    const submit = source.slice(source.indexOf("async function handleSubmit"), source.indexOf("async function handleChange"));
    const plan = submit.slice(submit.indexOf('const pollingPlanForm = event.target.closest("[data-polling-plan-form]")'));
    assert(plan.indexOf('formData.get("teFamilyAnswerMode")') >= 0);
    assert(plan.indexOf('formData.get("teFamilyAnswerMode")') < plan.indexOf("const result = createPollingPlan"));
    assert(plan.indexOf("if (ui.pollingPlanSelection.teFamilyAnswerMode && !global.confirm") > plan.indexOf("const result = createPollingPlan"));
    assert(plan.indexOf("if (ui.pollingPlanSelection.teFamilyAnswerMode && !global.confirm") < plan.indexOf("await startAutomaticPolling"));
    const change = source.slice(source.indexOf("async function handleChange"), source.indexOf("function handleInput"));
    assert(change.includes('POLLING_WRITE_FIELDS.includes(event.target.name)'));
    for (const name of ["teFamilyAnswerMode", "huawei310AnswerMode", "huawei300AnswerMode", "polycomPointToPointAnswerMode", "polycomMultipointAnswerMode"]) assert(source.slice(source.indexOf("const POLLING_WRITE_FIELDS"), source.indexOf("function hasPollingWriteSelection")).includes(`"${name}"`));
    assert(source.includes('name="huawei310AnswerMode"'));
    assert(plan.includes('formData.get("huawei310AnswerMode")'));
    assert(plan.includes('if (ui.pollingPlanSelection.huawei310AnswerMode && !global.confirm'));
    assert(source.includes('name="huawei300AnswerMode"'));
    assert(plan.includes('formData.get("huawei300AnswerMode")'));
    assert(plan.includes('if (ui.pollingPlanSelection.huawei300AnswerMode && !global.confirm'));
    assert(source.includes('name="polycomPointToPointAnswerMode"'));
    assert(source.includes('name="polycomMultipointAnswerMode"'));
    assert(plan.includes('formData.get("polycomPointToPointAnswerMode")'));
    assert(plan.includes('formData.get("polycomMultipointAnswerMode")'));
    assert(change.includes('syncZeroIntervalConsent(pollingPlanForm)'));
  });

  test("План показывает первичную настройку и вход, а пароль не сохраняется в state", () => {
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    assert(source.includes('data-admin-access-form'));
    assert(source.includes('runtimeRequest(setup ? "/api/admin/setup" : "/api/admin/login"'));
    assert(source.includes('ui.adminAccess?.adminUnlocked !== true'));
    assert(source.includes('data-admin-lock'));
  });

  test("Журнал восстановления не содержит credential hash и исключает сохранённые устройства", () => {
    const plan = { schemaVersion: 3, authenticationInputSha256: "a".repeat(64), managementTasks: [], devices: [{ ip: "192.0.2.1" }, { ip: "192.0.2.2" }] };
    const manifest = pollingRecovery.create(plan, true, "2026-01-01T00:00:00Z");
    assert(!JSON.stringify(manifest).includes("a".repeat(64)));
    pollingRecovery.record(manifest, 0, true);
    pollingRecovery.record(manifest, 1, false);
    const pending = pollingRecovery.remaining(manifest, [0]);
    assert(JSON.stringify(pending.originalIndices) === JSON.stringify([1]));
    assert(pending.plan.devices[0].ip === "192.0.2.2");
  });

  test("Восстановление не повторяет неясную write-операцию", () => {
    const plan = { schemaVersion: 3, managementTasks: ["set_te20_http_closed"], devices: [{ ip: "192.0.2.1" }, { ip: "192.0.2.2" }, { ip: "192.0.2.3" }] };
    const manifest = pollingRecovery.create(plan, true);
    pollingRecovery.record(manifest, 0, true);
    const pending = pollingRecovery.remaining(manifest, [0]);
    assert(JSON.stringify(pending.skippedForReview) === JSON.stringify([1]));
    assert(JSON.stringify(pending.originalIndices) === JSON.stringify([2]));
    const retired=pollingRecovery.create({...plan,managementTasks:["disable_insecure_management_services"]},true);
    assertEqual(pollingRecovery.validate(retired).plan.managementTasks[0],"disable_insecure_management_services");
    let legacyRejected=false;try{pollingRecovery.remaining(retired,[]);}catch(error){legacyRejected=error.message==="legacy_port_action_retired";}assert(legacyRejected,"History is readable, retired bulk cannot resume");
    let rejected = false;
    try { pollingRecovery.create({ schemaVersion: 3, devices: [{ ip: "192.0.2.1", password: "x" }] }, true); } catch { rejected = true; }
    assert(rejected);
  });

  test("Интерфейс предоставляет ручное продолжение и не импортирует журнал как устройство", () => {
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    assert(source.includes('data-resume-automatic-polling'));
    assert(source.includes('file.name === "polling-recovery.json"'));
    assert(source.includes('recoveryTargetsMatchCurrentSource'));
  });

  class MemoryStorage {
    constructor(initial) {
      this.values = new Map(Object.entries(initial || {}));
      this.failNextSet = false;
    }

    getItem(key) {
      return this.values.has(key) ? this.values.get(key) : null;
    }

    setItem(key, value) {
      if (this.failNextSet) {
        this.failNextSet = false;
        const error = new Error("Synthetic quota exceeded");
        error.name = "QuotaExceededError";
        throw error;
      }
      this.values.set(key, String(value));
    }

    removeItem(key) {
      this.values.delete(key);
    }
  }

  function test(name, fn) {
    tests.push({ name, fn });
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message || "Assertion failed");
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message || "Values differ"}: expected ${String(expected)}, got ${String(actual)}`);
    }
  }

  async function createIpChangeState() {
    let result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    return api.ingestSnapshotText(result.state, {
      name: "ip-changed.json",
      text: JSON.stringify(fixtures.snapshots.variant("ip")),
      uploadedById: "user-av-engineer"
    });
  }

  async function createAmbiguousState() {
    let result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    const original = result.state.assets.find((asset) => asset.kind === "touch_panel");
    const duplicate = JSON.parse(JSON.stringify(original));
    duplicate.id = `${original.id}-ambiguous`;
    result.state.assets.push(duplicate);
    result = await api.ingestSnapshotText(result.state, {
      name: "ip-changed.json",
      text: JSON.stringify(fixtures.snapshots.variant("ip")),
      uploadedById: "user-av-engineer"
    });
    return { result, original, duplicate };
  }

  test("API и state schema доступны", () => {
    assert(api, "MvpSphereSR API отсутствует");
    assertEqual(api.STATE_VERSION, 3);
    assertEqual(api.STORAGE_KEY, "mvpSphereSrState.v3");
    assertEqual(api.LEGACY_STORAGE_KEY, "mvpSphereSrState.v2");
    assertEqual(api.SESSION_KEY, "mvpSphereSrSession.v1");
  });

  test("Demo state содержит все обязательные массивы", () => {
    const state = api.createDemoState();
    api.STATE_ARRAY_KEYS.forEach((key) => assert(Array.isArray(state[key]), `${key} должен быть массивом`));
    assert(api.validateState(state).ok, "Demo state должен проходить validation");
  });

  test("State содержит только роль Администратор МЦТП", () => {
    const state = api.createDemoState();
    const roles = state.users.map((user) => user.role).sort();
    assertEqual(roles.join(","), "administrator");
    assertEqual(state.users.find((user) => user.role === "administrator").name, "Администратор МЦТП");
    assertEqual(state.users.filter((user) => user.active).length, 1);
  });

  test("Навигация Оборудование проходит полный render-click-render lifecycle", () => {
    const equipment = api.PRODUCT_CATALOG.buildNavigation().find((item) => item.route === "equipment");
    const toggleTarget = { closest(selector) { return selector === "[data-equipment-toggle]" ? this : null; } };
    const routeTarget = (route) => ({
      dataset: { route },
      closest(selector) { return selector === "[data-route]" ? this : null; }
    });
    let navigation = api.createNavigationState();
    let html = api.renderEquipmentNavigationGroup(equipment, navigation);
    const click = (target) => {
      const action = api.resolveNavigationAction(target);
      assert(action, "Клик должен распознаваться production resolver");
      navigation = api.reduceNavigationState(navigation, action);
      html = api.renderEquipmentNavigationGroup(equipment, navigation);
    };
    const assertCollapsed = () => {
      assertEqual(navigation.equipmentExpanded, false);
      assert(html.includes('aria-expanded="false"'));
      assert(html.includes('class="nav-children hidden" hidden'));
    };
    const assertExpanded = () => {
      assertEqual(navigation.equipmentExpanded, true);
      assert(html.includes('aria-expanded="true"'));
      assert(html.includes('class="nav-children"'));
      assert(!html.includes('class="nav-children hidden"'));
      api.EQUIPMENT_CATEGORY_CATALOG.forEach((item) => assert(html.includes(`data-route="${item.route}"`), `${item.title} отсутствует`));
    };

    assertCollapsed();
    click(toggleTarget);
    assertExpanded();
    click(toggleTarget);
    assertCollapsed();
    click(toggleTarget);
    assertExpanded();

    ["vcs", "controllers", "panels", "switches", "matrix-switches", "scalers", "audio-processors"].forEach((route) => {
      click(routeTarget(route));
      assertEqual(navigation.route, route);
      assertExpanded();
      assert(html.includes(`nav-child active" type="button" data-route="${route}"`), `${route} должен быть активным`);
      click(toggleTarget);
      assertCollapsed();
      assertEqual(navigation.route, route, "Ручное сворачивание не должно менять active route");
      html = api.renderEquipmentNavigationGroup(equipment, navigation);
      assertCollapsed();
      click(toggleTarget);
      assertExpanded();
    });

    navigation = api.createNavigationState({ route: "controllers", equipmentExpanded: false });
    html = api.renderEquipmentNavigationGroup(equipment, navigation);
    assertCollapsed();
  });

  test("Migration принимает v1 и отклоняет неизвестную будущую версию", () => {
    const current = api.migrateState(api.createDemoState());
    assert(current.ok);
    assert(!current.migrated);
    const legacy = api.deepClone(api.createDemoState());
    legacy.version = 1;
    ["srImports", "locations", "inventoryDevices", "pollingRuns", "pollingResults", "deviceChanges", "inventoryIssues"].forEach((key) => delete legacy[key]);
    delete legacy.settings.ignoredPollingPaths;
    legacy.users.push({ id: "user-av-engineer", name: "AV-инженер", login: "engineer", password: "engineer", role: "av_engineer", active: true });
    const migrated = api.migrateState(legacy);
    assert(migrated.ok, migrated.errors?.join("; "));
    assert(migrated.migrated);
    assertEqual(migrated.state.version, 3);
    assertEqual(migrated.state.users.length, 1);
    assertEqual(migrated.state.users[0].role, "administrator");
    const future = api.createDemoState();
    future.version = 99;
    const rejected = api.migrateState(future);
    assert(!rejected.ok);
    assert(rejected.errors.some((item) => item.includes("Неподдерживаемая версия")));
  });

  test("Load мигрирует legacy storage key в v3 atomically", () => {
    const legacy = api.deepClone(api.createDemoState());
    legacy.version = 1;
    ["srImports", "locations", "inventoryDevices", "pollingRuns", "pollingResults", "deviceChanges", "inventoryIssues"].forEach((key) => delete legacy[key]);
    delete legacy.settings.ignoredPollingPaths;
    const storage = new MemoryStorage({ [api.LEGACY_STORAGE_KEY]: JSON.stringify(legacy) });
    const loaded = api.loadState(storage);
    assertEqual(loaded.state.version, 3);
    assert(storage.getItem(api.STORAGE_KEY), "v3 state должен быть сохранён");
    assert(storage.getItem(api.LEGACY_STORAGE_KEY), "legacy evidence не удаляется автоматически");
  });

  test("SR normalization сохраняет raw и классифицирует семь категорий", () => {
    assertEqual(api.classifySrDevice({"Класс оборудования":"device","Тим":"Контроллер"}),"child_controller");
    assertEqual(api.classifySrDevice({"Класс оборудования":"Дочернее устройство","Тип":"Контроллер"}),"child_controller");
    assertEqual(api.classifySrDevice({"Класс оборудования":"Контроллер","Тип":"Контроллер"}),"controller");
    assertEqual(api.formatCategoryLabel("controller"),"Главные контроллеры");
    assertEqual(api.normalizeSrHeader("  Тип Модели "), "тип модели");
    assertEqual(api.normalizeManufacturer("Huawey"), "huawei");
    assertEqual(api.classifySrDevice({ "Тип модели": " Video Conference " }), "vcs");
    assertEqual(api.classifySrDevice({ "Тип оборудования": " CONTROLLER " }), "controller");
    assertEqual(api.classifySrDevice({ "Тип модели": "Панель управления" }), "panel");
    assertEqual(api.classifySrDevice({ "Тип модели": " Коммутатор " }), "switch");
    assertEqual(api.classifySrDevice({ "Тип модели": "МАТРИЧНЫЙ КОММУТАТОР" }), "matrix_switch");
    assertEqual(api.classifySrDevice({ "Тип модели": "Скалер" }), "scaler");
    assertEqual(api.classifySrDevice({ "Тип модели": "Аудио процессор" }), "audio_processor");
    assertEqual(api.classifySrDevice({ "Тип модели": "Неизвестно" }), "other");
    assertEqual(new Set(api.EQUIPMENT_CATEGORY_CATALOG.map((item) => item.id)).size, 8);
    assertEqual(api.classifySrDevice({ "Тип оборудования": "controller", "Тип модели": "Коммутатор" }), "controller", "Контроллер определяется только утверждённым полем Тип оборудования");
    assertEqual(api.classifySrDevice({ "Тип модели": "\u00A0Video\u200B Conference\u00A0" }), "vcs", "Скрытые Excel-пробелы должны нормализоваться без substring matching");
    assertEqual(api.classifySrDevice({ "Тип оборудования": "\u00A0 Controller \uFEFF" }), "controller");
    assertEqual(api.classifySrDevice({ "Тип модели": "Video Conference endpoint" }), "other", "Substring matching запрещён");
  });

  test("Время результата использует только lastModified конкретного файла", () => {
    const known = api.resolvePollingResultTimestamp({ lastModified: Date.UTC(2026, 6, 1, 9, 41, 28) });
    assertEqual(known.capturedAt, "2026-07-01T09:41:28.000Z");
    assertEqual(known.source, "file_last_modified");
    const unknown = api.resolvePollingResultTimestamp({ capturedAt: "2026-07-01T09:41:28.000Z" });
    assertEqual(unknown.capturedAt, null);
    assertEqual(unknown.source, "unavailable");
  });

  test("Folder timestamp parser использует YYYY-MM-DD_HH-MM-SS", () => {
    const parsed = api.parseRunFolderTimestamp("2026-06-01_09-41-28");
    assert(parsed.ok, parsed.error);
    const date = new Date(parsed.capturedAt);
    assertEqual(date.getFullYear(), 2026);
    assertEqual(date.getMonth(), 5);
    assertEqual(date.getDate(), 1);
    assert(!api.parseRunFolderTimestamp("2026-02-30_09-41-28").ok);
  });

  test("Общая папка группирует JSON по ближайшим датированным родителям", () => {
    const grouped = api.groupPollingFilesByRunFolder([
      { name: "10.0.0.2.json", relativePath: "export/2026-06-02_10-15-00/vendor/10.0.0.2.json" },
      { name: "10.0.0.1.JSON", relativePath: "export/2026-06-01_09-41-28/10.0.0.1.JSON" },
      { name: "10.0.0.3.json", relativePath: "export/invalid-date/10.0.0.3.json" },
      { name: "note.txt", relativePath: "export/2026-06-01_09-41-28/note.txt" }
    ]);
    assertEqual(grouped.batches.length, 2);
    assertEqual(grouped.batches[0].folderName, "2026-06-01_09-41-28");
    assertEqual(grouped.batches[1].folderPath, "export/2026-06-02_10-15-00");
    assertEqual(grouped.batches[1].files[0].relativePath, "export/2026-06-02_10-15-00/vendor/10.0.0.2.json");
    assertEqual(grouped.rejected.length, 1);
    assertEqual(grouped.ignored.length, 1);
  });

  test("Одинаковые имена папок в разных ветвях не смешиваются", () => {
    const grouped = api.groupPollingFilesByRunFolder([
      { name: "10.0.0.1.json", relativePath: "export/a/2026-06-01_09-41-28/10.0.0.1.json" },
      { name: "10.0.0.2.json", relativePath: "export/b/2026-06-01_09-41-28/10.0.0.2.json" }
    ]);
    assertEqual(grouped.batches.length, 2);
    assert(grouped.batches[0].folderPath !== grouped.batches[1].folderPath);
  });

  test("Группировка 1000 JSON по 10 папкам выполняется без заметной задержки", () => {
    const files = Array.from({ length: 1000 }, (_, index) => {
      const day = String((index % 10) + 1).padStart(2, "0");
      return { name: `10.20.${Math.floor(index / 250)}.${(index % 250) + 1}.json`, relativePath: `export/2026-06-${day}_09-41-28/device-${index}.json` };
    });
    const started = Date.now();
    const grouped = api.groupPollingFilesByRunFolder(files);
    assertEqual(grouped.batches.length, 10);
    assertEqual(grouped.batches.reduce((sum, batch) => sum + batch.files.length, 0), 1000);
    assert(Date.now() - started < 1000, "Группировка должна укладываться в 1 секунду");
  });

  test("Polling filename parser нормализует IPv4 и не падает на invalid", () => {
    assertEqual(api.parsePollingFilenameIp(" 10.10.20.30.json ").ip, "10.10.20.30");
    assert(!api.parsePollingFilenameIp("controller.json").ok);
    assert(!api.parsePollingFilenameIp("999.1.1.1.json").ok);
  });

  test("Extron type и ping status определяются только по надёжным признакам", () => {
    const primary = { failedStage: "ping", Ping: { ok: false }, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" } } };
    const panel = { webBlocks: { "Project Info": { "Controller Type": "TLP" } } };
    assertEqual(api.detectExtronJsonDeviceType(primary), "controller");
    assertEqual(api.detectExtronJsonDeviceType(panel), "panel");
    assertEqual(api.derivePollingStatus(primary).pingStatus, "failed");
    assertEqual(api.derivePollingStatus({ failedStage: "ping" }).pingStatus, "unknown");
    assertEqual(api.derivePollingStatus(primary).pollStatus, "network_unreachable");
    assertEqual(api.derivePollingStatus({ ok: false, failedStage: "authorization" }).pollStatus, "authorization_error");
    assertEqual(api.derivePollingStatus({ ok: false }).pollStatus, "processing_error");
    assertEqual(api.derivePollingStatus({ ok: false, error: "No credentials were accepted" }).pollStatus, "authorization_error");
    assertEqual(api.derivePollingStatus({ ok: false, error: "Connection closed" }).pollStatus, "processing_error");
    assert(api.formatPollStatus("processing_error") !== api.formatPollStatus("authorization_error"));
  });

  test("Polling registry содержит подтверждённый локальный Extron transport без browser poll", () => {
    const controller = api.resolvePollingCapability({ category: "controller", manufacturerNormalized: "extron" });
    const panel = api.resolvePollingCapability({ category: "panel", manufacturerNormalized: "extron" });
    assertEqual(controller.support, "implemented");
    assertEqual(panel.support, "implemented");
    assertEqual(controller.poll, undefined);
    assertEqual(panel.transport, "extron_web_dynamic_resources_v1");
  });

  test("Huawei TE20, TE-family и Huawei 310 маршрутизируются по точным transport", () => {
    const supported = ["TE30", "TE40", "TE50", "TE60"].map((modelRaw) => api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw }));
    const te20 = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE20" });
    const tx50 = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TX50" });
    const bar310Aliases = ["Bar 310", "CloudLink Bar 310", "CloudLinc Bar 310"].map((modelRaw) => api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw }));
    const box310Aliases = ["Box 310", "CloudLink Box 310", "CloudLinc Box 310"].map((modelRaw) => api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw }));
    const box610Aliases = ["Box 610", "CloudLink Box 610", "CloudLinc Box 610"].map((modelRaw) => api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw }));
    supported.forEach((item) => {
      assertEqual(item.support, "implemented");
      assertEqual(item.transport, "huawei_te_web_cgi_v1");
    });
    ["te30", "te40", "te50", "te60"].forEach((modelNormalized) => {
      assertEqual(api.ANALYZED_PARAMETER_RULES.filter((rule) => rule.manufacturerNormalized === "huawei" && rule.modelNormalized === modelNormalized).length, 2);
    });
    assertEqual(te20.support, "implemented");
    assertEqual(te20.transport, "huawei_te20_web_cgi_v1");
    assertEqual(te20.managementTasks.join(","), "disable_insecure_management_services,set_te20_auto_answer_automatic,set_te20_auto_answer_manual,set_te20_http_open,set_te20_http_closed,set_te20_telnet_open,set_te20_telnet_closed,disable_te20_auto_update,set_te20_ssh_enabled,set_te20_ssh_disabled,set_te20_ntp_settings,set_te20_power_settings");
    assertEqual(api.ANALYZED_PARAMETER_RULES.filter((rule) => rule.manufacturerNormalized === "huawei" && rule.modelNormalized === "te20").length, 2);
    bar310Aliases.forEach((item) => {
      assertEqual(item.support, "implemented");
      assertEqual(item.transport, "huawei_310_rest_v1");
      assertEqual((item.managementTasks || []).join(","), "disable_insecure_management_services,set_huawei_310_auto_answer_automatic,set_huawei_310_auto_answer_manual");
      assertEqual(api.ANALYZED_PARAMETER_RULES.filter((rule) => rule.manufacturerNormalized === "huawei" && rule.modelNormalized === item.modelNormalized).length, 2);
    });
    [...box310Aliases, ...box610Aliases].forEach((item) => {
      assertEqual(item.support, "implemented");
      assertEqual(item.transport, "huawei_310_rest_v1");
      assertEqual((item.managementTasks || []).join(","), "disable_insecure_management_services,set_huawei_310_auto_answer_automatic,set_huawei_310_auto_answer_manual");
      assertEqual(api.ANALYZED_PARAMETER_RULES.filter((rule) => rule.manufacturerNormalized === "huawei" && rule.modelNormalized === item.modelNormalized).length, 2);
    });
    assertEqual(tx50.support, "not_implemented");
    assertEqual(tx50.transport, null);
    const fileMode = api.resolveLaunchMode({ protocol: "file:", fileMarker: true });
    assertEqual(fileMode.kind, "file");
    assertEqual(fileMode.credentialsAvailable, false);
  });

  test("CloudLink Bar 300, Box 300 и Box 600 сохраняют отдельные transport и общий Answer mode", () => {
    const models = [
      ["Bar 300", "huawei_bar300_web_cgi_v1"],
      ["Box 300", "huawei_box300_web_cgi_v1"],
      ["Box 600", "huawei_box600_web_cgi_v1"]
    ];
    models.forEach(([model, transport]) => {
      [model, `CloudLink ${model}`, `CloudLinc ${model}`, `Huawei ${model}`, `Huawei CloudLink ${model}`].forEach((modelRaw) => {
        const capability = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw });
        assertEqual(capability.support, "implemented");
        assertEqual(capability.transport, transport);
        assertEqual((capability.managementTasks || []).join(","), "set_huawei_300_auto_answer_automatic,set_huawei_300_auto_answer_manual");
        if (runtimeModelCatalog) {
          const manifest = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: modelRaw });
          assertEqual(manifest.transport, transport);
          assert(!runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: modelRaw }, "disable_insecure_management_services").supported);
        }
      });
    });
  });

  test("Polycom Group 300, 310, 500 и 700 имеют отдельные маршруты и один guarded Answer mode action", () => {
    [300, 310, 500, 700].forEach((number) => {
      [`RealPresence Group ${number}`, `Polycom RealPresence Group ${number}`].forEach((modelRaw) => {
        const capability = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Polycom", modelRaw });
        assertEqual(capability.support, "implemented");
        assertEqual(capability.transport, `polycom_group${number}_web_v1`);
        assertEqual((capability.managementTasks || []).join(","), "set_polycom_group_auto_answer");
        if (runtimeModelCatalog) {
          const manifest = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Polycom", model: modelRaw });
          assertEqual(manifest.transport, `polycom_group${number}_web_v1`);
          assert(!runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Polycom", model: modelRaw }, "disable_insecure_management_services").supported);
          assert(runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Polycom", model: modelRaw }, "set_polycom_group_auto_answer").supported);
        }
      });
    });
    const variant = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Polycom", modelRaw: "RealPresence Group 310-C" });
    assertEqual(variant.support, "not_implemented");
    assertEqual(variant.transport, null);
    const hdx = runtimeModelCatalog && runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Polycom", model: "HDX 7000" });
    if (hdx) assertEqual(hdx.protocolStatus, "protocol_required");
    const polyAlias = api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Poly", modelRaw: "RealPresence Group 310" });
    assertEqual(polyAlias.transport, "polycom_group310_web_v1");
    if (runtimeModelCatalog) assert(runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Poly", model: "RealPresence Group 310" }, "set_polycom_group_auto_answer").supported);
  });

  test("Runtime catalog выбирает TE20, TE-family, Bar 310 и Box-контракты раньше fallback", () => {
    if (!runtimeModelCatalog) return;
    const supported = ["TE30", "TE40", "TE50", "TE60"].map((model) => runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model }));
    const te20 = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "TE20" });
    const tx50 = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "TX50" });
    const bar310 = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "Bar 310" });
    const box310 = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "Box 310" });
    const box610 = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "Box 610" });
    const unknown = runtimeModelCatalog.resolveManifest({ category: "vcs", manufacturer: "Huawei", model: "Unknown Huawei" });
    supported.forEach((item) => {
      assertEqual(item.key, "vcs/huawei/te-family");
      assertEqual(item.transport, "huawei_te_web_cgi_v1");
    });
    assertEqual(te20.key, "vcs/huawei/te20-legacy");
    assertEqual(te20.protocolStatus, "supported");
    assertEqual(te20.transport, "huawei_te20_web_cgi_v1");
    const te20Action = runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: "TE20" }, "disable_insecure_management_services");
    assert(te20Action.supported);
    assertEqual(te20Action.transport, "huawei_te20_web_cgi_v1");
    assertEqual(bar310.key, "vcs/huawei/bar310");
    assertEqual(bar310.transport, "huawei_310_rest_v1");
    const barAction = runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: "Bar 310" }, "disable_insecure_management_services");
    assert(barAction.supported);
    assertEqual(barAction.transport, "huawei_310_rest_v1");
    assertEqual(box310.key, "vcs/huawei/box310");
    assertEqual(box310.transport, "huawei_310_rest_v1");
    assertEqual(box610.key, "vcs/huawei/box610");
    assertEqual(box610.transport, "huawei_310_rest_v1");
    assertEqual(runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: "Box 310" }, "disable_insecure_management_services").transport, "huawei_310_rest_v1");
    assertEqual(runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: "Box 610" }, "disable_insecure_management_services").transport, "huawei_310_rest_v1");
    assert(!runtimeModelCatalog.resolveManagementAction({ category: "vcs", manufacturer: "Huawei", model: "Box 610-S" }, "disable_insecure_management_services").supported);
    assertEqual(tx50.key, "vcs/huawei");
    assertEqual(tx50.transport, null);
    assertEqual(unknown.key, "vcs/huawei");
    assertEqual(unknown.transport, null);
  });

  test("Первый load создаёт и сохраняет demo state", () => {
    const storage = new MemoryStorage();
    const loaded = api.loadState(storage);
    assert(loaded.created, "State должен быть помечен созданным");
    assert(storage.getItem(api.STORAGE_KEY), "State должен быть сохранён");
    assert(api.validateState(loaded.state).ok);
  });

  test("Повторный load восстанавливает сохранённый state", () => {
    const storage = new MemoryStorage();
    const state = api.createDemoState();
    state.settings.retentionDays = 365;
    assert(api.saveState(state, storage).ok);
    const loaded = api.loadState(storage);
    assertEqual(loaded.state.settings.retentionDays, 365);
    assertEqual(loaded.recovery, null);
  });

  test("Demo login session хранится отдельно в sessionStorage", () => {
    const state = api.createDemoState();
    const sessionStorage = new MemoryStorage();
    const saved = api.writeSessionUserId(state, "user-administrator", sessionStorage);
    assert(saved.ok, saved.errors?.join("; "));
    assertEqual(sessionStorage.getItem(api.SESSION_KEY), "user-administrator");
    assertEqual(api.readSessionUserId(state, sessionStorage), "user-administrator");
    assertEqual(state.currentUserId, null, "Persistent state не должен содержать session user");
  });

  test("Новая вкладка без sessionStorage всегда начинает с login screen", () => {
    const state = api.createDemoState();
    state.currentUserId = "user-administrator";
    const cleaned = api.clearPersistedUserSession(state);
    assertEqual(cleaned.currentUserId, null);
    assertEqual(state.currentUserId, "user-administrator", "Очистка должна быть immutable");
    assertEqual(api.readSessionUserId(cleaned, new MemoryStorage()), null);
  });

  test("Невалидная или завершённая session очищается", () => {
    const state = api.createDemoState();
    const sessionStorage = new MemoryStorage({ [api.SESSION_KEY]: "missing-user" });
    assertEqual(api.readSessionUserId(state, sessionStorage), null);
    assertEqual(sessionStorage.getItem(api.SESSION_KEY), null);
    assert(api.clearSessionUserId(sessionStorage));
  });

  test("Повреждённый JSON не перезаписывается", () => {
    const corrupt = "{not-json";
    const storage = new MemoryStorage({ [api.STORAGE_KEY]: corrupt });
    const loaded = api.loadState(storage);
    assertEqual(loaded.recovery.kind, "corrupt_state");
    assertEqual(storage.getItem(api.STORAGE_KEY), corrupt, "Corrupt raw должен сохраниться");
  });

  test("State validation отклоняет неверный currentUser reference", () => {
    const state = api.createDemoState();
    state.currentUserId = "missing-user";
    const result = api.validateState(state);
    assert(!result.ok);
    assert(result.errors.some((item) => item.includes("currentUserId")));
  });

  test("State validation отклоняет Snapshot с неизвестным Project", () => {
    const state = api.createDemoState();
    state.snapshots.push({ id: "snapshot-1", projectId: "missing-project" });
    const result = api.validateState(state);
    assert(!result.ok);
    assert(result.errors.some((item) => item.includes("projectId")));
  });

  test("Quota preflight сохраняет предыдущее state", () => {
    const storage = new MemoryStorage();
    const original = api.createDemoState();
    assert(api.saveState(original, storage).ok);
    const before = storage.getItem(api.STORAGE_KEY);
    const oversized = api.deepClone(original);
    oversized.history.push({ details: "x".repeat(2000) });
    const result = api.saveState(oversized, storage, { maxBytes: 500 });
    assertEqual(result.kind, "quota_preflight");
    assertEqual(storage.getItem(api.STORAGE_KEY), before);
  });

  test("Storage exception не повреждает предыдущее state", () => {
    const storage = new MemoryStorage();
    const original = api.createDemoState();
    assert(api.saveState(original, storage).ok);
    const before = storage.getItem(api.STORAGE_KEY);
    const changed = api.deepClone(original);
    changed.settings.retentionDays = 730;
    storage.failNextSet = true;
    const result = api.saveState(changed, storage);
    assert(!result.ok);
    assertEqual(storage.getItem(api.STORAGE_KEY), before);
  });

  test("Backup исключает активную login-сессию", () => {
    const state = api.createDemoState();
    state.currentUserId = state.users[0].id;
    const backup = api.createBackup(state);
    assertEqual(backup.schema, api.BACKUP_SCHEMA);
    assertEqual(backup.state.currentUserId, null);
    assert(api.validateBackup(backup).ok);
  });

  test("Backup round-trip восстанавливает валидный state", () => {
    const state = api.createDemoState();
    state.settings.retentionDays = 400;
    const backupText = JSON.stringify(api.createBackup(state));
    const storage = new MemoryStorage();
    const result = api.importBackupText(backupText, storage);
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.state.settings.retentionDays, 400);
    assertEqual(api.loadState(storage).state.settings.retentionDays, 400);
  });

  test("Backup transform и history сохраняются одной атомарной записью", () => {
    const source = api.createDemoState();
    const storage = new MemoryStorage();
    const result = api.importBackupText(JSON.stringify(api.createBackup(source)), storage, {
      transformState(imported) {
        return api.appendHistory(imported, {
          actorName: "System",
          action: "Synthetic import",
          entityType: "system"
        });
      }
    });
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.state.history.at(-1).action, "Synthetic import");
    assertEqual(api.loadState(storage).state.history.at(-1).action, "Synthetic import");
  });

  test("Malformed backup не заменяет current state", () => {
    const storage = new MemoryStorage();
    const state = api.createDemoState();
    assert(api.saveState(state, storage).ok);
    const before = storage.getItem(api.STORAGE_KEY);
    const result = api.importBackupText('{"schema":"wrong"}', storage);
    assert(!result.ok);
    assertEqual(storage.getItem(api.STORAGE_KEY), before);
  });

  test("Backup с нарушенной referential integrity отклоняется", () => {
    const state = api.createDemoState();
    state.assets.push({ id: "asset-1", projectId: "missing-project" });
    const payload = {
      schema: api.BACKUP_SCHEMA,
      version: api.STATE_VERSION,
      exportedAt: new Date().toISOString(),
      state
    };
    const result = api.validateBackup(payload);
    assert(!result.ok);
    assert(result.errors.some((item) => item.includes("assets")));
  });

  test("HTML escaping исключает разметку из dynamic values", () => {
    const escaped = api.escapeHtml('<img src=x onerror="alert(1)">');
    assert(!escaped.includes("<img"));
    assert(escaped.includes("&lt;img"));
  });

  test("Extron v1 contract распознаётся и проходит validation", () => {
    const payload = fixtures.snapshots.baseline();
    assertEqual(api.detectSnapshotProfile(payload), "extron-v1");
    const result = api.validateExtronV1(payload);
    assert(result.ok, result.errors.join("; "));
  });

  test("Extron v1 contract отклоняет отсутствующее required field и неверный completeness enum", () => {
    const missing = fixtures.snapshots.baseline();
    delete missing.collectorVersion;
    assert(!api.validateExtronV1(missing).ok);
    const invalidEnum = fixtures.snapshots.baseline();
    invalidEnum.completeness.devices = "maybe";
    assert(!api.validateExtronV1(invalidEnum).ok);
  });

  test("Неизвестная schemaVersion классифицируется unsupported", () => {
    const payload = fixtures.snapshots.baseline();
    payload.schemaVersion = "9.0";
    assertEqual(api.detectSnapshotProfile(payload), "unsupported");
  });

  test("Legacy Extron определяется детерминированно", () => {
    const payload = fixtures.snapshots.legacy();
    assertEqual(api.detectSnapshotProfile(payload), "extron-legacy-v1");
    const metadata = api.deriveLegacyMetadata(payload);
    assert(metadata.ok);
    assertEqual(metadata.capturedAt, "2026-06-01T06:41:28.000Z");
  });

  test("Formatting normalizers устраняют только незначимые различия", () => {
    assertEqual(api.normalizeMac("AA-BB-CC-DD-EE-01"), "aa:bb:cc:dd:ee:01");
    assertEqual(api.normalizeText(" Main   Panel "), "main panel");
    assertEqual(api.normalizeBoolean("Off"), false);
    assertEqual(api.normalizeBoolean("true"), true);
    assertEqual(api.normalizeUnordered(["b", "a", "a"]).join(","), "a,a,b");
  });

  test("Normalization объединяет доказанные source duplicates", () => {
    const result = api.normalizeSnapshot(fixtures.snapshots.baseline(), "extron-v1");
    assertEqual(result.assetObservations.length, 3, "Controller + 2 devices expected");
    assert(!result.qualityIssues.some((issue) => issue.code === "duplicate_source_conflict"));
  });

  test("Normalization отмечает конфликт доказанных source duplicates", () => {
    const payload = fixtures.snapshots.baseline();
    const duplicate = JSON.parse(JSON.stringify(payload.webBlocks["Project Info"]["Connected Devices"][0]));
    duplicate.name = "Conflicting panel name";
    payload.webBlocks["Project Info"]["TLP Project"].systemdevs.push(duplicate);
    const result = api.normalizeSnapshot(payload, "extron-v1");
    assert(result.qualityIssues.some((issue) => issue.code === "duplicate_source_conflict"));
  });

  test("Secret detection возвращает marker без raw secret", () => {
    const payload = fixtures.snapshots.baseline();
    payload.successfulCredential = { username: "synthetic", password: "SYNTHETIC-SECRET" };
    const issues = api.detectSecrets(payload);
    assertEqual(issues.length, 1);
    assertEqual(issues[0].code, "secret_detected");
    assert(!JSON.stringify(issues).includes("SYNTHETIC-SECRET"));
  });

  test("Первый supported snapshot создаёт Project/Assets без ChangeSet", async () => {
    const state = api.createDemoState();
    const result = await api.ingestSnapshotText(state, {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    assertEqual(result.outcome, "processed");
    assertEqual(result.state.projects.length, 1);
    assertEqual(result.state.snapshots.length, 1);
    assertEqual(result.state.assets.length, 3);
    assertEqual(result.state.changeSets.length, 0);
  });

  test("IP change остаётся тем же Asset и создаёт один event", async () => {
    let state = api.createDemoState();
    let result = await api.ingestSnapshotText(state, { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    state = result.state;
    result = await api.ingestSnapshotText(state, { name: "ip-changed.json", text: JSON.stringify(fixtures.snapshots.variant("ip")), uploadedById: "user-av-engineer" });
    assertEqual(result.outcome, "processed");
    const events = result.state.changeSets.at(-1).events;
    assertEqual(events.length, 1);
    assertEqual(events[0].eventType, "ip_changed");
    assertEqual(events[0].changeSetId, result.state.changeSets.at(-1).id);
    assertEqual(events[0].oldValue, "10.20.30.21");
    assertEqual(events[0].newValue, "10.20.30.31");
  });

  [
    ["mac", "mac_changed"],
    ["name", "name_changed"],
    ["added", "device_added"]
  ].forEach(([variant, expectedEvent]) => {
    test(`${variant} fixture создаёт ${expectedEvent}`, async () => {
      let result = await api.ingestSnapshotText(api.createDemoState(), {
        name: "baseline.json",
        text: JSON.stringify(fixtures.snapshots.baseline()),
        uploadedById: "user-av-engineer"
      });
      result = await api.ingestSnapshotText(result.state, {
        name: `${variant}.json`,
        text: JSON.stringify(fixtures.snapshots.variant(variant)),
        uploadedById: "user-av-engineer"
      });
      assert(result.state.changeSets.at(-1).events.some((event) => event.eventType === expectedEvent));
    });
  });

  test("Formatting-only snapshot не создаёт ChangeEvent", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "formatting-only.json", text: JSON.stringify(fixtures.snapshots.variant("formatting")), uploadedById: "user-av-engineer" });
    assertEqual(result.state.changeSets.at(-1).events.length, 0);
  });

  test("Повтор идентичных bytes не создаёт второй Snapshot", async () => {
    const text = JSON.stringify(fixtures.snapshots.baseline());
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text, uploadedById: "user-av-engineer" });
    const historyCount = result.state.history.length;
    result = await api.ingestSnapshotText(result.state, { name: "duplicate.json", text, uploadedById: "user-av-engineer" });
    assertEqual(result.outcome, "duplicate");
    assertEqual(result.state.snapshots.length, 1);
    assertEqual(result.state.history.length, historyCount);
  });

  test("Ambiguous stable identity блокирует definitive field change", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    const original = result.state.assets.find((asset) => asset.kind === "touch_panel");
    const duplicate = JSON.parse(JSON.stringify(original));
    duplicate.id = `${original.id}-ambiguous`;
    result.state.assets.push(duplicate);
    result = await api.ingestSnapshotText(result.state, {
      name: "ip-changed.json",
      text: JSON.stringify(fixtures.snapshots.variant("ip")),
      uploadedById: "user-av-engineer"
    });
    const events = result.state.changeSets.at(-1).events;
    assert(events.some((event) => event.eventType === "match_review_required"));
    assert(!events.some((event) => event.eventType === "ip_changed"));
  });

  test("Complete section создаёт confirmed_removal", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "removed.json", text: JSON.stringify(fixtures.snapshots.variant("removed")), uploadedById: "user-av-engineer" });
    assert(result.state.changeSets.at(-1).events.some((event) => event.eventType === "confirmed_removal"));
  });

  test("Unknown completeness создаёт possible_removal", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "missing.json", text: JSON.stringify(fixtures.snapshots.variant("missing")), uploadedById: "user-av-engineer" });
    assert(result.state.changeSets.at(-1).events.some((event) => event.eventType === "possible_removal"));
  });

  test("Legacy snapshot ожидает manual project mapping", async () => {
    const result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "sample-a.json",
      text: JSON.stringify(fixtures.snapshots.legacy()),
      uploadedById: "user-av-engineer"
    });
    assertEqual(result.outcome, "needs_mapping");
    assertEqual(result.state.snapshots[0].status, "needs_project_mapping");
    const mapped = api.mapSnapshotToProject(result.state, result.snapshotId, {
      displayName: "Legacy Room",
      actorId: "user-av-engineer"
    });
    assert(mapped.ok, mapped.errors?.join("; "));
    assertEqual(mapped.state.snapshots[0].status, "partial");
    assertEqual(mapped.state.projects.length, 1);
  });

  test("End-to-end intake сохраняет previous comparison и восстанавливает его из storage", async () => {
    const storage = new MemoryStorage();
    let result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    assert(api.saveState(result.state, storage).ok);
    result = await api.ingestSnapshotText(api.loadState(storage).state, {
      name: "ip-changed.json",
      text: JSON.stringify(fixtures.snapshots.variant("ip")),
      uploadedById: "user-av-engineer"
    });
    assert(api.saveState(result.state, storage).ok);
    const restored = api.loadState(storage).state;
    assertEqual(restored.snapshots.length, 2);
    assertEqual(restored.changeSets.length, 1);
    assertEqual(restored.changeSets[0].events[0].eventType, "ip_changed");
  });

  test("Raw input больше прежних 3 MiB не отклоняется quota guard", async () => {
    const state = api.createDemoState();
    const result = await api.ingestSnapshotText(state, {
      name: "too-large.json",
      text: "x".repeat(4 * 1024 * 1024),
      uploadedById: "user-av-engineer"
    });
    assert(result.outcome !== "quota_rejected");
  });

  test("Timeline сортируется по capturedAt, сохраняя отдельный uploadedAt", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), {
      name: "baseline.json",
      text: JSON.stringify(fixtures.snapshots.baseline()),
      uploadedById: "user-av-engineer"
    });
    result = await api.ingestSnapshotText(result.state, {
      name: "ip-changed.json",
      text: JSON.stringify(fixtures.snapshots.variant("ip")),
      uploadedById: "user-av-engineer"
    });
    result = await api.ingestSnapshotText(result.state, {
      name: "late-snapshot.json",
      text: JSON.stringify(fixtures.snapshots.late()),
      uploadedById: "user-av-engineer"
    });
    const projectId = result.state.projects[0].id;
    const timeline = api.getProjectTimeline(result.state, projectId);
    assertEqual(timeline.map((item) => item.capturedAt).join("|"), timelineExpected.capturedOrder.join("|"));
    assert(timeline.every((item) => item.uploadedAt), "uploadedAt должен сохраняться отдельно");
    assertEqual(api.getProjectCurrentSnapshot(result.state, projectId).capturedAt, timelineExpected.capturedOrder.at(-1));
    const currentState = api.getProjectCurrentState(result.state, projectId);
    const mainPanel = currentState.assets.find(({ asset }) => asset.displayName === "Main Panel");
    assertEqual(mainPanel.observation.fields.ipAddress.rawValue, "10.20.30.31");
  });

  test("Timeline ties имеют стабильный порядок независимо от порядка массива state", async () => {
    const firstPayload = fixtures.snapshots.baseline();
    const secondPayload = fixtures.snapshots.variant("name");
    secondPayload.capturedAt = firstPayload.capturedAt;
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "a.json", text: JSON.stringify(firstPayload), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "b.json", text: JSON.stringify(secondPayload), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const forward = api.getProjectTimeline(result.state, projectId).map((item) => item.rawSha256).join("|");
    const reversedState = JSON.parse(JSON.stringify(result.state));
    reversedState.snapshots.reverse();
    const reversed = api.getProjectTimeline(reversedState, projectId).map((item) => item.rawSha256).join("|");
    assertEqual(reversed, forward);
  });

  test("Selected-date comparison идемпотентно сравнивает две даты одного Project", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "ip-changed.json", text: JSON.stringify(fixtures.snapshots.variant("ip")), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const timeline = api.getProjectTimeline(result.state, projectId);
    const first = api.createSelectedComparison(result.state, projectId, timeline[1].id, timeline[0].id);
    assert(first.ok, first.errors?.join("; "));
    const second = api.createSelectedComparison(first.state, projectId, timeline[0].id, timeline[1].id);
    assert(second.ok, second.errors?.join("; "));
    assertEqual(second.changeSetId, first.changeSetId);
    assertEqual(second.state.changeSets.filter((item) => item.mode === "selected").length, 1);
    assertEqual(second.state.changeSets.find((item) => item.id === second.changeSetId).events[0].eventType, "ip_changed");
    assert(api.validateState(second.state).ok);
  });

  test("Late snapshot перестраивает active previous graph без удаления старого ChangeSet", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "ip-changed.json", text: JSON.stringify(fixtures.snapshots.variant("ip")), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const oldChangeSetId = api.getActivePreviousChangeSets(result.state, projectId)[0].id;
    result = await api.ingestSnapshotText(result.state, { name: "late-snapshot.json", text: JSON.stringify(fixtures.snapshots.late()), uploadedById: "user-av-engineer" });
    const timeline = api.getProjectTimeline(result.state, projectId);
    const byId = new Map(timeline.map((item) => [item.id, item]));
    const activeEdges = api.getActivePreviousChangeSets(result.state, projectId).map((item) => [byId.get(item.fromSnapshotId).capturedAt, byId.get(item.toSnapshotId).capturedAt]);
    assertEqual(JSON.stringify(activeEdges), JSON.stringify(timelineExpected.activePreviousEdges));
    const superseded = result.state.changeSets.find((item) => item.id === oldChangeSetId);
    assertEqual(superseded.status, "superseded");
    assert(result.state.changeSets.some((item) => item.supersedesId === oldChangeSetId));
    assertEqual(result.state.changeSets.length, 3);
    assert(api.validateState(result.state).ok);
  });

  test("Baseline replacement сохраняет историю и единственный active assignment", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "ip-changed.json", text: JSON.stringify(fixtures.snapshots.variant("ip")), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const timeline = api.getProjectTimeline(result.state, projectId);
    const first = api.assignBaseline(result.state, projectId, timeline[0].id, { actorId: "user-av-engineer", reason: "Initial approval" });
    assert(first.ok, first.errors?.join("; "));
    const rejected = api.assignBaseline(first.state, projectId, timeline[1].id, { actorId: "user-av-engineer", reason: "Unconfirmed update" });
    assert(!rejected.ok);
    assertEqual(rejected.state.baselineAssignments.length, 1);
    const second = api.assignBaseline(rejected.state, projectId, timeline[1].id, { actorId: "user-av-engineer", reason: "Approved update", confirmReplace: true });
    assert(second.ok, second.errors?.join("; "));
    assertEqual(second.state.baselineAssignments.length, 2);
    assertEqual(second.state.baselineAssignments[0].status, baselineExpected.assignmentStatuses.replaced);
    assertEqual(second.state.baselineAssignments[1].status, baselineExpected.assignmentStatuses.active);
    assertEqual(second.state.baselineAssignments[1].supersedesId, second.state.baselineAssignments[0].id);
    assertEqual(second.state.baselineAssignments.filter((item) => item.status === "active").length, 1);
    assertEqual(api.getActiveBaselineAssignment(second.state, projectId).id, second.state.baselineAssignments[1].id);
  });

  test("Persistent baseline drift остаётся видимым при пустом latest previous diff", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const baselineSnapshotId = result.state.snapshots[0].id;
    const assigned = api.assignBaseline(result.state, projectId, baselineSnapshotId, { actorId: "user-av-engineer", reason: "Approved configuration" });
    assert(assigned.ok, assigned.errors?.join("; "));
    result = await api.ingestSnapshotText(assigned.state, { name: "ip-changed.json", text: JSON.stringify(fixtures.snapshots.variant("ip")), uploadedById: "user-av-engineer" });
    result = await api.ingestSnapshotText(result.state, { name: "persistent-drift.json", text: JSON.stringify(baselineExpected.persistentDrift()), uploadedById: "user-av-engineer" });
    const latestPrevious = api.getActivePreviousChangeSets(result.state, projectId).at(-1);
    assertEqual(latestPrevious.events.length, 0);
    const drift = api.getBaselineDrift(result.state, projectId);
    assert(drift.assignment);
    assertEqual(drift.currentSnapshot.id, api.getProjectCurrentSnapshot(result.state, projectId).id);
    assert(drift.events.some((event) => event.eventType === baselineExpected.driftEventType));
    assertEqual(result.state.changeSets.filter((item) => item.mode === "baseline" && item.status === "active").length, 1);
    assertEqual(result.state.changeSets.filter((item) => item.mode === "baseline" && item.status === "superseded").length, 2);
  });

  test("Expiration-pending baseline нельзя завершить без явного подтверждения", async () => {
    let result = await api.ingestSnapshotText(api.createDemoState(), { name: "baseline.json", text: JSON.stringify(fixtures.snapshots.baseline()), uploadedById: "user-av-engineer" });
    const projectId = result.state.projects[0].id;
    const assigned = api.assignBaseline(result.state, projectId, result.state.snapshots[0].id, { actorId: "user-av-engineer", reason: "Approved" });
    const pending = api.markBaselineExpirationPending(assigned.state, projectId, { actorId: "system", reason: "Retention candidate" });
    assert(pending.ok, pending.errors?.join("; "));
    assertEqual(api.getActiveBaselineAssignment(pending.state, projectId).status, baselineExpected.assignmentStatuses.pending);
    const rejected = api.endBaseline(pending.state, projectId, { actorId: "user-av-engineer", reason: "Cleanup", confirmExpiration: false });
    assert(!rejected.ok);
    assert(rejected.errors.some((item) => item.includes(baselineExpected.expirationGuardError)));
    const ended = api.endBaseline(pending.state, projectId, { actorId: "user-av-engineer", reason: "Explicit cleanup", confirmExpiration: true });
    assert(ended.ok, ended.errors?.join("; "));
    assertEqual(ended.state.baselineAssignments[0].status, baselineExpected.assignmentStatuses.ended);
    assertEqual(api.getActiveBaselineAssignment(ended.state, projectId), null);
    assertEqual(ended.state.changeSets.filter((item) => item.mode === "baseline" && item.status === "active").length, 0);
    assert(api.validateState(ended.state).ok);
  });

  test("Change Event contract содержит обязательные поля и безопасные evidence", async () => {
    const result = await createIpChangeState();
    const changeSet = result.state.changeSets.find((item) => item.mode === "previous" && item.status === "active");
    const event = changeSet.events[0];
    ["id", "changeSetId", "projectId", "entityType", "eventType", "category", "severity", "fromSnapshotId", "toSnapshotId", "matchConfidence", "ruleId", "rulesetVersion", "evidence", "reviewStatus", "createdAt"].forEach((field) => {
      assert(Object.prototype.hasOwnProperty.call(event, field), `Change Event должен содержать ${field}`);
    });
    assertEqual(event.changeSetId, changeSet.id);
    assert(event.evidence.every((item) => item.sourcePath && !JSON.stringify(item).includes("SYNTHETIC-SECRET")));
  });

  test("Event selector применяет project/period/entity/category/type/severity/confidence/review filters", async () => {
    const result = await createIpChangeState();
    const projectId = result.state.projects[0].id;
    const event = result.state.changeSets.find((item) => item.mode === "previous" && item.status === "active").events[0];
    const filters = {
      projectId,
      dateFrom: "2026-06-08T00:00:00Z",
      dateTo: "2026-06-08T23:59:59Z",
      entityType: event.entityType,
      category: event.category,
      eventType: event.eventType,
      severity: event.severity,
      matchConfidence: event.matchConfidence,
      reviewStatus: "unreviewed"
    };
    assertEqual(api.getChangeEvents(result.state, filters).length, 1);
    assertEqual(api.getChangeEvents(result.state, Object.assign({}, filters, { severity: "critical" })).length, 0);
  });

  test("ReviewDecision append-only и latest projection не меняют исходное событие", async () => {
    const result = await createIpChangeState();
    const originalState = JSON.stringify(result.state.snapshots);
    const event = result.state.changeSets.find((item) => item.mode === "previous" && item.status === "active").events[0];
    const first = api.addReviewDecision(result.state, event.id, { decision: "expected", comment: "Approved synthetic change", actorId: "user-av-engineer" });
    assert(first.ok, first.errors?.join("; "));
    const second = api.addReviewDecision(first.state, event.id, { decision: "needs_attention", comment: "Needs follow-up", actorId: "user-av-engineer" });
    assert(second.ok, second.errors?.join("; "));
    assertEqual(second.state.reviewDecisions.length, 2);
    assertEqual(second.state.reviewDecisions[1].supersedesId, second.state.reviewDecisions[0].id);
    assertEqual(api.getLatestReviewDecision(second.state, event.id).decision, "needs_attention");
    assertEqual(api.getChangeEvents(second.state, { reviewStatus: "needs_attention" }).length, 1);
    assertEqual(JSON.stringify(second.state.snapshots), originalState);
  });

  test("Единственная роль разрешает действия администратора, а режимы запуска выбираются fail-closed", () => {
    const state = api.createDemoState();
    assert(!api.canPerformAction(state, "user-av-engineer", "review_event"));
    assert(!api.canPerformAction(state, "user-av-engineer", "export_backup"));
    assert(!api.canPerformAction(state, "user-av-engineer", "reset_state"));
    assert(!api.canPerformAction(state, "user-av-engineer", "manage_users"));
    assert(api.canPerformAction(state, "user-administrator", "reset_state"));
    assertEqual(state.users.length, 1);
    assertEqual(api.resolveLaunchMode({ protocol: "file:", fileMarker: true }).kind, "file");
    assertEqual(api.resolveLaunchMode({ protocol: "http:", secureMarker: true }).kind, "local");
    assertEqual(api.resolveLaunchMode({ protocol: "http:" }), null);
    const first = api.createVolatileStorage();
    first.setItem("synthetic", "value");
    assertEqual(first.getItem("synthetic"), "value");
    assertEqual(api.createVolatileStorage().getItem("synthetic"), null);
  });

  test("Папка автоматического запуска имеет совместимое уникальное timestamp-имя", () => {
    const startedAt = new Date(2026, 8, 1, 9, 41, 28);
    assertEqual(api.formatPollingRunFolderName(startedAt), "2026-09-01_09-41-28");
    assertEqual(api.chooseUniquePollingRunFolderName(["2026-09-01_09-41-28"], startedAt), "2026-09-01_09-41-29");
    assertEqual(api.parseRunFolderTimestamp("2026-09-01_09-41-29").capturedAt, new Date(2026, 8, 1, 9, 41, 29).toISOString());
  });

  test("MatchDecision choose пересчитывает зависимый diff и сохраняет старый ChangeSet", async () => {
    const setup = await createAmbiguousState();
    const projectId = setup.result.state.projects[0].id;
    const snapshot = api.getProjectCurrentSnapshot(setup.result.state, projectId);
    const observation = snapshot.assetObservations.find((item) => !item.assetId && item.matchCandidates.length);
    const oldChangeSet = api.getActivePreviousChangeSets(setup.result.state, projectId)[0];
    const rawSnapshotsBefore = setup.result.state.snapshots.map((item) => item.rawText).join("|");
    const resolved = api.resolveMatchDecision(setup.result.state, snapshot.id, observation.id, {
      action: "choose",
      selectedAssetId: setup.original.id,
      actorId: "user-av-engineer",
      reason: "Confirmed by synthetic inventory"
    });
    assert(resolved.ok, resolved.errors?.join("; "));
    assertEqual(resolved.state.matchDecisions.length, 1);
    assertEqual(resolved.state.changeSets.find((item) => item.id === oldChangeSet.id).status, "superseded");
    const active = api.getActivePreviousChangeSets(resolved.state, projectId)[0];
    assert(active.events.some((item) => item.eventType === "ip_changed"));
    assert(!active.events.some((item) => item.eventType === "match_review_required"));
    assertEqual(resolved.state.snapshots.map((item) => item.rawText).join("|"), rawSnapshotsBefore);
  });

  test("MatchDecision history append-only и unresolved selector отражает последнее решение", async () => {
    const setup = await createAmbiguousState();
    const projectId = setup.result.state.projects[0].id;
    const snapshot = api.getProjectCurrentSnapshot(setup.result.state, projectId);
    const observation = snapshot.assetObservations.find((item) => !item.assetId && item.matchCandidates.length);
    const chosen = api.resolveMatchDecision(setup.result.state, snapshot.id, observation.id, { action: "choose", selectedAssetId: setup.original.id, actorId: "user-av-engineer", reason: "First decision" });
    const unmatched = api.resolveMatchDecision(chosen.state, snapshot.id, observation.id, { action: "unmatched", actorId: "user-av-engineer", reason: "Reverted after review" });
    assert(unmatched.ok, unmatched.errors?.join("; "));
    assertEqual(unmatched.state.matchDecisions.length, 2);
    assertEqual(unmatched.state.matchDecisions[1].supersedesId, unmatched.state.matchDecisions[0].id);
    assert(api.getUnresolvedMatches(unmatched.state, projectId).some((item) => item.observation.id === observation.id));
    assert(api.validateState(unmatched.state).ok);
  });

  test("MatchDecision create_new и replace создают явную Asset identity", async () => {
    const createSetup = await createAmbiguousState();
    const createProjectId = createSetup.result.state.projects[0].id;
    const createSnapshot = api.getProjectCurrentSnapshot(createSetup.result.state, createProjectId);
    const createObservation = createSnapshot.assetObservations.find((item) => !item.assetId && item.matchCandidates.length);
    const created = api.resolveMatchDecision(createSetup.result.state, createSnapshot.id, createObservation.id, {
      action: "create_new",
      actorId: "user-av-engineer",
      reason: "Confirmed distinct hardware"
    });
    assert(created.ok, created.errors?.join("; "));
    assert(created.resolvedAssetId);
    assert(!api.getUnresolvedMatches(created.state, createProjectId).some((item) => item.observation.id === createObservation.id));

    const replaceSetup = await createAmbiguousState();
    const replaceProjectId = replaceSetup.result.state.projects[0].id;
    const replaceSnapshot = api.getProjectCurrentSnapshot(replaceSetup.result.state, replaceProjectId);
    const replaceObservation = replaceSnapshot.assetObservations.find((item) => !item.assetId && item.matchCandidates.length);
    const replaced = api.resolveMatchDecision(replaceSetup.result.state, replaceSnapshot.id, replaceObservation.id, {
      action: "replace",
      selectedAssetId: replaceSetup.original.id,
      actorId: "user-av-engineer",
      reason: "Hardware replacement confirmed"
    });
    assert(replaced.ok, replaced.errors?.join("; "));
    const oldAsset = replaced.state.assets.find((item) => item.id === replaceSetup.original.id);
    assertEqual(oldAsset.status, "replaced");
    assertEqual(oldAsset.replacementAssetId, replaced.resolvedAssetId);
    assert(replaced.state.assets.some((item) => item.id === replaced.resolvedAssetId));
  });

  test("Retention удаляет обычный expired snapshot, пишет audit и не создаёт ChangeEvent", async () => {
    const result = await createIpChangeState();
    const oldSnapshot = api.getProjectTimeline(result.state, result.state.projects[0].id)[0];
    const originalEventIds = result.state.changeSets.flatMap((item) => item.events || []).map((item) => item.id);
    result.state.settings.retentionDays = 3;

    const retained = api.applyRetention(result.state, {
      now: "2026-06-08T12:00:00Z",
      actorId: "user-administrator",
      reason: "Scheduled startup retention"
    });

    assert(retained.ok, retained.errors?.join("; "));
    assertEqual(retained.expiredCount, 1);
    assert(!retained.state.snapshots.some((item) => item.id === oldSnapshot.id));
    assertEqual(retained.state.retentionAudits.length, 1);
    assertEqual(retained.state.retentionAudits[0].formerSnapshotId, oldSnapshot.id);
    assertEqual(retained.state.retentionAudits[0].formerRawSha256, oldSnapshot.rawSha256);
    assert(retained.state.retentionAudits[0].removedCounts.changeSets >= 1);
    const remainingEvents = retained.state.changeSets.flatMap((item) => item.events || []);
    assert(remainingEvents.every((item) => originalEventIds.includes(item.id)));
    assert(!remainingEvents.some((item) => item.eventType.includes("retention")));
    assert(api.validateState(retained.state).ok);
  });

  test("Retention сохраняет expired active baseline и переводит его в expiration_pending", async () => {
    const result = await createIpChangeState();
    const projectId = result.state.projects[0].id;
    const oldest = api.getProjectTimeline(result.state, projectId)[0];
    const assigned = api.assignBaseline(result.state, projectId, oldest.id, {
      actorId: "user-av-engineer",
      reason: "Approved synthetic baseline"
    });
    assigned.state.settings.retentionDays = 3;

    const retained = api.applyRetention(assigned.state, {
      now: "2026-06-08T12:00:00Z",
      actorId: "system",
      reason: "Startup retention"
    });

    assert(retained.ok, retained.errors?.join("; "));
    assertEqual(retained.expiredCount, 0);
    assertEqual(retained.pendingBaselineCount, 1);
    assert(retained.state.snapshots.some((item) => item.id === oldest.id));
    assertEqual(api.getActiveBaselineAssignment(retained.state, projectId).status, "expiration_pending");
    assertEqual(retained.state.retentionAudits.length, 0);
    assert(api.validateState(retained.state).ok);
  });

  test("Retention идемпотентен и backup после очистки проходит round-trip", async () => {
    const result = await createIpChangeState();
    result.state.settings.retentionDays = 3;
    const first = api.applyRetention(result.state, { now: "2026-06-08T12:00:00Z", actorId: "user-administrator" });
    const second = api.applyRetention(first.state, { now: "2026-06-08T12:00:00Z", actorId: "user-administrator" });
    assert(first.ok && second.ok);
    assertEqual(second.changed, false);
    assertEqual(second.state.retentionAudits.length, first.state.retentionAudits.length);
    const storage = new MemoryStorage();
    const restored = api.importBackupText(JSON.stringify(api.createBackup(first.state)), storage);
    assert(restored.ok, restored.errors?.join("; "));
    assertEqual(restored.state.snapshots.length, first.state.snapshots.length);
    assertEqual(restored.state.retentionAudits.length, first.state.retentionAudits.length);
  });

  test("Quota failure при сохранении retention не меняет сохранённый state", async () => {
    const result = await createIpChangeState();
    result.state.settings.retentionDays = 3;
    const storage = new MemoryStorage();
    assert(api.saveState(result.state, storage).ok);
    const before = storage.getItem(api.STORAGE_KEY);
    const retained = api.applyRetention(result.state, { now: "2026-06-08T12:00:00Z", actorId: "system" });
    storage.failNextSet = true;
    const saved = api.saveState(retained.state, storage);
    assert(!saved.ok);
    assertEqual(storage.getItem(api.STORAGE_KEY), before);
  });

  test("Corrupt-state recovery блокирует startup retention и сохраняет диагностический raw", () => {
    const corrupt = "{synthetic-corrupt-state";
    const storage = new MemoryStorage({ [api.STORAGE_KEY]: corrupt });
    const loaded = api.loadState(storage);
    assertEqual(loaded.recovery.kind, "corrupt_state");
    assertEqual(storage.getItem(api.STORAGE_KEY), corrupt);
    assertEqual(loaded.state.snapshots.length, 0);
    assertEqual(loaded.state.retentionAudits.length, 0);
  });

  function srHeaders() {
    return [
      "Название комнаты", "Адрес комнаты", "VIP комната", "Тип оборудования", "Наименование",
      "Модель", "Тип модели", "Производитель", "IP", "MAC", "SIP URI",
      "Инвентарный номер", "Серийный номер", "VIP оборудование"
    ];
  }

  function srRow(overrides) {
    return {
      "Название комнаты": "Переговорная 101", "Адрес комнаты": "Москва", "VIP комната": "Да",
      "Тип оборудования": "endpoint", "Наименование": "ВКС", "Модель": "Room Kit",
      "Тип модели": "Video Conference", "Производитель": "Cisco", "IP": " 10.10.20.30 ",
      "MAC": "00-11-22-33-44-55", "SIP URI": "room@example.test", "Инвентарный номер": "INV-1",
      "Серийный номер": "SER-1", "VIP оборудование": "Нет", ...(overrides || {})
    };
  }

  function currentSrRow(overrides) {
    return {
      "SmartRoom ID локации": "LOC-101", "Наименование локации": "Переговорная 101",
      "Общий статус локации": "В учёте", "Описание локации": "Основная переговорная",
      "Комментарий при переводе в учёт локации": "Принято", "Адрес локации": "Москва",
      "Сервисный статус": "Обслуживается", "Признак VIP": "Да", "Избранная локация": "Нет",
      "Открытые заявки": "1", "Закрытые заявки": "2", "Кол-во оборудования": "3",
      "Табельный номер": "000001", "Контактное лицо": "Тестовый пользователь", "Подрядчик": "Тестовый подрядчик",
      "Описание подрядчика": "Локальный", "Срок гарантийных обязательств": "2027-01-01",
      "SmartRoom ID оборудования": "EQ-101", "Класс оборудования": "endpoint",
      "Наименование оборудования": "ВКС", "Общий статус оборудования": "В работе",
      "Статус UDP": "Доступен", "Статус ICMP": "Доступен", "Статус TCP": "Доступен",
      "Статус авторизации": "Успешно", "SmartRoomID контроллера": "CTRL-101", "Описание": "Терминал",
      "Комментарий при переводе в учёт оборудования": "Принято", "ID устройства": "DEVICE-101",
      "Тип": "Video Conference", "Производитель": "Cisco", "Модель": "Room Kit",
      "IP адрес": "192.0.2.30", "MAC адрес": "02-00-00-00-00-30", "Домен": "Domain-A",
      "SIP URI": "room@example.test", "Инвентарный номер": "INV-101", "Серийный номер": "SER-101",
      "Статус питания": "Включено", "Тип интерфейса": "Ethernet", "Протокол IP": "IPv4", "802.1x": "Выключен",
      ...(overrides || {})
    };
  }

  function categoryRows(category, count, prefix) {
    const descriptor = api.EQUIPMENT_CATEGORY_CATALOG.find((item) => item.id === category);
    return Array.from({ length: count }, (_, index) => srRow({
      "Название комнаты": `${prefix} ${index + 1}`,
      "Тип оборудования": category === "controller" ? (index % 2 ? " Controller " : "controller") : "device",
      "Тип модели": category === "controller" ? "Control Unit" : (index === 1 ? ` ${descriptor.srValue} ` : descriptor.srValue),
      "Наименование": `${prefix} устройство ${index + 1}`,
      "Модель": `${prefix} Model`, "Производитель": "Synthetic Vendor",
      "Инвентарный номер": `${prefix}-INV-${index + 1}`,
      "Серийный номер": `${prefix}-SER-${index + 1}`,
      MAC: `02-00-${String(category.length).padStart(2, "0")}-00-${String(Math.floor(index / 100)).padStart(2, "0")}-${String(index % 100).padStart(2, "0")}`,
      IP: `192.0.2.${index + 1}`
    }));
  }

  test("Контрольные количества ВКС, Контроллеров и Скалеров проходят все этапы без потерь", async () => {
    for (const [category, prefix] of [["vcs", "VCS"], ["controller", "CTRL"], ["scaler", "SCALE"]]) {
      const rows = categoryRows(category, 10, prefix);
      const imported = await api.processSrImportRows(api.createDemoState(), {
        filename: `${prefix}.xlsx`, headers: srHeaders(), rawSha256: `count-${category}`, rows, yieldControl: async () => {}
      });
      const report = api.diagnoseSrCategoryPipeline(rows, imported.state);
      assertEqual(report.ruleRows[category], 10, `${category}: строки SR по правилу`);
      assertEqual(report.normalizedRows[category], 10, `${category}: normalization`);
      assertEqual(report.classifiedRows[category], 10, `${category}: classification`);
      assertEqual(report.identityRows[category], 10, `${category}: identity/dedup`);
      assertEqual(report.inventoryRows[category], 10, `${category}: inventory`);
      assertEqual(report.tableRows[category], 10, `${category}: table`);
      assertEqual(api.getInventoryAnalytics(imported.state, category).unpolled, 10, `${category}: отсутствие JSON не уменьшает inventory`);
    }
  });

  test("Пять Скалеров сохраняются при неполных идентификаторах и конфликте IP", async () => {
    const scaler = (index, overrides) => srRow({
      "Название комнаты": `Scaler room ${index}`, "Тип оборудования": "device", "Тип модели": "Скалер",
      "Наименование": `Scaler ${index}`, "Модель": "Synthetic Scaler", "Производитель": "Synthetic Vendor",
      "Инвентарный номер": `SC-INV-${index}`, "Серийный номер": `SC-SER-${index}`,
      MAC: `02-10-00-00-00-0${index}`, IP: `192.0.2.${100 + index}`, ...(overrides || {})
    });
    const rows = [
      scaler(1),
      scaler(2),
      scaler(3, { IP: "" }),
      scaler(4, { MAC: "" }),
      scaler(5, { "Наименование": "Отдельный скалер с тем же IP", "Инвентарный номер": "", "Серийный номер": "", MAC: "", IP: "192.0.2.104" })
    ];
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "scaler-minus-one.xlsx", headers: srHeaders(), rawSha256: "scaler-minus-one", rows, yieldControl: async () => {}
    });
    assertEqual(imported.state.inventoryDevices.filter((item) => item.inCurrentSr !== false && item.category === "scaler").length, 5);
    assert(imported.state.inventoryIssues.some((item) => item.kind === "identity_collision" && item.rowNumber === 6));
  });

  test("Одинаковые модели и пустые идентификаторы не объединяют разные строки", async () => {
    const rows = [
      ...categoryRows("vcs", 2, "SAME-VCS"),
      ...categoryRows("controller", 2, "SAME-CTRL"),
      ...categoryRows("scaler", 2, "SAME-SCALER"),
      srRow({ "Название комнаты": "Без ID", "Тип оборудования": "device", "Тип модели": "Скалер", "Наименование": "No ID", "Инвентарный номер": "", "Серийный номер": "", MAC: "", IP: "", "SIP URI": "" }),
      srRow({ "Название комнаты": "Без ID", "Тип оборудования": "device", "Тип модели": "Скалер", "Наименование": "No ID", "Инвентарный номер": "", "Серийный номер": "", MAC: "", IP: "", "SIP URI": "" })
    ];
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "same-models.xlsx", headers: srHeaders(), rawSha256: "same-models", rows, yieldControl: async () => {}
    });
    assertEqual(imported.state.inventoryDevices.filter((item) => item.category === "vcs").length, 2);
    assertEqual(imported.state.inventoryDevices.filter((item) => item.category === "controller").length, 2);
    assertEqual(imported.state.inventoryDevices.filter((item) => item.category === "scaler").length, 4);
    assertEqual(new Set(imported.state.inventoryDevices.map((item) => item.id)).size, 8);
  });

  test("Надёжный точный duplicate объединяется, а конфликт strong identity сохраняется отдельно", async () => {
    const original = srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Инвентарный номер": "DUP-INV", "Серийный номер": "DUP-SER" });
    const collision = srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Наименование": "Другой скалер", "Инвентарный номер": "DUP-INV", "Серийный номер": "OTHER-SER", MAC: "00-11-22-33-55-99", IP: "192.0.2.220" });
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "dedup.xlsx", headers: srHeaders(), rawSha256: "dedup", rows: [original, { ...original }, collision], yieldControl: async () => {}
    });
    assertEqual(imported.state.inventoryDevices.filter((item) => item.category === "scaler").length, 2);
    assert(imported.state.inventoryIssues.some((item) => item.kind === "duplicate_sr_row" && item.details?.matchKind === "inventory"));
    assert(imported.state.inventoryIssues.some((item) => item.kind === "identity_collision" && item.details?.matchKind === "inventory"));
  });

  test("Массовые identity collisions сохраняют линейный indexed pipeline", async () => {
    const rows = Array.from({ length: 1500 }, (_, index) => srRow({
      "Название комнаты": `Collision room ${index}`, "Тип оборудования": "device", "Тип модели": "Скалер",
      "Наименование": `Collision scaler ${index}`, "Инвентарный номер": "SHARED-INVENTORY",
      "Серийный номер": `COLLISION-SERIAL-${index}`, MAC: "", IP: "", "SIP URI": ""
    }));
    const startedAt = Date.now();
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "collision-scale.xlsx", headers: srHeaders(), rawSha256: "collision-scale", rows, yieldControl: async () => {}
    });
    const elapsedMs = Date.now() - startedAt;
    assertEqual(imported.state.inventoryDevices.filter((item) => item.category === "scaler").length, 1500);
    assertEqual(imported.state.inventoryIssues.filter((item) => item.kind === "identity_collision").length, 1499);
    assert(elapsedMs < 5000, `Collision pipeline занял ${elapsedMs} ms`);
  });

  test("Карточка и таблица без пользовательских фильтров считают только актуальную SR", async () => {
    const first = await api.processSrImportRows(api.createDemoState(), {
      filename: "current-1.xlsx", headers: srHeaders(), rawSha256: "current-1", rows: categoryRows("vcs", 2, "CURRENT"), yieldControl: async () => {}
    });
    const second = await api.processSrImportRows(first.state, {
      filename: "current-2.xlsx", headers: srHeaders(), rawSha256: "current-2", rows: categoryRows("vcs", 1, "CURRENT"), yieldControl: async () => {}
    });
    const cardCount = api.getInventoryAnalytics(second.state, "vcs").total;
    const tableCount = api.filterInventoryDevices(second.state, "vcs", {}).length;
    assertEqual(cardCount, 1);
    assertEqual(tableCount, cardCount);
    assertEqual(api.filterInventoryDevices(second.state, "vcs", { current: "all" }).length, 2);
  });

  test("SR import принимает optional Домен, классифицирует категории и сохраняет raw", () => {
    const result = api.importSrRows(api.createDemoState(), {
      filename: "sr.xlsx", headers: srHeaders(), rawSha256: "sr-1",
      rows: [srRow(), srRow({ "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-56", "IP": "10.10.20.31", "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron" }), srRow({ "Инвентарный номер": "INV-3", "Серийный номер": "SER-3", "MAC": "00-11-22-33-44-57", "IP": "10.10.20.32", "Тип модели": "Панель управления", "Производитель": "Extron" })]
    });
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.state.inventoryDevices.length, 3);
    assertEqual(result.state.inventoryDevices.map((item) => item.category).sort().join(","), "controller,panel,vcs");
    assertEqual(result.state.inventoryDevices[0].domain, null);
    assertEqual(result.state.inventoryDevices[0].rawRow.IP, " 10.10.20.30 ");
  });

  test("Новая выгрузка SR принимает 42 канонических столбца и нормализует новые поля", async () => {
    assertEqual(api.SR_CANONICAL_HEADERS.length, 42);
    assertEqual(new Set(api.SR_CANONICAL_HEADERS).size, 42);
    const row = currentSrRow();
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "current-schema.xlsx", headers: api.SR_CANONICAL_HEADERS, rawSha256: "current-schema", rows: [row], yieldControl: async () => {}
    });
    assert(imported.ok, imported.errors?.join("; "));
    const device = imported.state.inventoryDevices[0];
    const location = imported.state.locations[0];
    assertEqual(device.smartRoomEquipmentId, "EQ-101");
    assertEqual(device.externalDeviceId, "DEVICE-101");
    assertEqual(device.equipmentTypeRaw, "endpoint");
    assertEqual(device.nameRaw, "ВКС");
    assertEqual(device.authorizationStatus, "Успешно");
    assertEqual(device.ipNormalized, "192.0.2.30");
    assertEqual(device.macNormalized, "02:00:00:00:00:30");
    assertEqual(device.powerStatus, "Включено");
    assertEqual(device.ipProtocol, "IPv4");
    assertEqual(device.dot1x, "Выключен");
    assertEqual(device.rawRow["Комментарий при переводе в учёт оборудования"], "Принято");
    assertEqual(location.smartRoomLocationId, "LOC-101");
    assertEqual(location.name, "Переговорная 101");
    assertEqual(location.overallStatus, "В учёте");
    assertEqual(location.contractor, "Тестовый подрядчик");
    assertEqual(location.warrantyTerm, "2027-01-01");
    assertEqual(location.vip, true);

    const sheet = global.XLSX.utils.aoa_to_sheet([api.SR_CANONICAL_HEADERS, api.SR_CANONICAL_HEADERS.map((header) => row[header])]);
    const workbook = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(workbook, sheet, "SR");
    const bytes = global.XLSX.write(workbook, { type: "array", bookType: "xlsx" });
    const workbookResult = await api.importSrWorkbook(api.createDemoState(), { filename: "current-schema.xlsx", arrayBuffer: bytes, actorId: "user-administrator" });
    assert(workbookResult.ok, workbookResult.errors?.join("; "));
    assertEqual(workbookResult.state.inventoryDevices[0].smartRoomEquipmentId, "EQ-101");

    const managementTargets = api.parseManagementTargetRows({
      headers: api.SR_CANONICAL_HEADERS,
      rows: [currentSrRow({ "Производитель": "Huawei", "Модель": "TE40", "Тип": "Video Conference" })]
    });
    assert(managementTargets.ok, managementTargets.errors?.join("; "));
    assertEqual(managementTargets.devices[0].ipNormalized, "192.0.2.30");
  });

  test("Канонический заголовок SR имеет приоритет над прежним псевдонимом", () => {
    const row = currentSrRow({
      "Наименование локации": "Каноническая локация", "Название комнаты": "Прежнее название",
      "Класс оборудования": "endpoint", "Тип оборудования": "controller",
      "IP адрес": "192.0.2.41", IP: "192.0.2.99",
      "MAC адрес": "02-00-00-00-00-41", MAC: "02-00-00-00-00-99"
    });
    const normalized = api.normalizedSrRow(row);
    assertEqual(normalized.roomName, "Каноническая локация");
    assertEqual(normalized.equipmentTypeRaw, "endpoint");
    assertEqual(normalized.category, "vcs");
    assertEqual(normalized.ipNormalized, "192.0.2.41");
    assertEqual(normalized.macNormalized, "02:00:00:00:00:41");
  });

  test("SmartRoom ID сохраняют идентичность локации и оборудования при изменении названия и адресов", async () => {
    const first = await api.processSrImportRows(api.createDemoState(), {
      filename: "stable-id-1.xlsx", headers: api.SR_CANONICAL_HEADERS, rawSha256: "stable-id-1", rows: [currentSrRow()], yieldControl: async () => {}
    });
    const deviceId = first.state.inventoryDevices[0].id;
    const locationId = first.state.locations[0].id;
    const second = await api.processSrImportRows(first.state, {
      filename: "stable-id-2.xlsx", headers: api.SR_CANONICAL_HEADERS, rawSha256: "stable-id-2",
      rows: [currentSrRow({ "Наименование локации": "Новое название", "Адрес локации": "Новый адрес", "Наименование оборудования": "Новое имя", "IP адрес": "192.0.2.31", "MAC адрес": "02-00-00-00-00-31", "Инвентарный номер": "INV-NEW", "Серийный номер": "SER-NEW" })],
      yieldControl: async () => {}
    });
    assertEqual(second.state.locations.length, 1);
    assertEqual(second.state.inventoryDevices.length, 1);
    assertEqual(second.state.locations[0].id, locationId);
    assertEqual(second.state.locations[0].name, "Новое название");
    assertEqual(second.state.inventoryDevices[0].id, deviceId);
    assertEqual(second.state.inventoryDevices[0].ipNormalized, "192.0.2.31");
    assert(second.state.inventoryDevices[0].ipHistory.includes("192.0.2.30"));
  });

  test("Повторная SR сохраняет Device identity, IP history и флаг актуальности", () => {
    let result = api.importSrRows(api.createDemoState(), { filename: "one.xlsx", headers: srHeaders(), rawSha256: "one", rows: [srRow(), srRow({ "Инвентарный номер": "INV-OLD", "Серийный номер": "SER-OLD", "MAC": "00-11-22-33-44-99", "IP": "10.10.20.99" })] });
    const stableId = result.state.inventoryDevices.find((item) => item.inventoryNumber === "INV-1").id;
    result = api.importSrRows(result.state, { filename: "two.xlsx", headers: srHeaders(), rawSha256: "two", rows: [srRow({ IP: "10.10.20.40" })] });
    const current = result.state.inventoryDevices.find((item) => item.id === stableId);
    assertEqual(current.ipNormalized, "10.10.20.40");
    assert(current.ipHistory.includes("10.10.20.30"));
    assertEqual(result.state.inventoryDevices.find((item) => item.inventoryNumber === "INV-OLD").inCurrentSr, false);
  });

  test("XLSX parser читает локальный workbook без CDN", async () => {
    const sheet = global.XLSX.utils.aoa_to_sheet([srHeaders(), srHeaders().map((header) => srRow()[header])]);
    const workbook = global.XLSX.utils.book_new();
    global.XLSX.utils.book_append_sheet(workbook, sheet, "SR");
    const bytes = global.XLSX.write(workbook, { type: "array", bookType: "xlsx" });
    const result = await api.importSrWorkbook(api.createDemoState(), { filename: "local.xlsx", arrayBuffer: bytes, actorId: "user-administrator" });
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.state.inventoryDevices.length, 1);
  });

  test("Индексный SR import выполняет один lookup на строку и публикует прогресс", async () => {
    const rows = Array.from({ length: 600 }, (_, index) => srRow({
      "Название комнаты": `Зал ${Math.floor(index / 3)}`,
      "Инвентарный номер": `PERF-${index}`,
      "Серийный номер": `PERF-SN-${index}`,
      MAC: `02-00-00-00-${String(Math.floor(index / 100)).padStart(2, "0")}-${String(index % 100).padStart(2, "0")}`,
      IP: `10.60.${Math.floor(index / 250)}.${(index % 250) + 1}`
    }));
    const progress = [];
    let yields = 0;
    const result = await api.processSrImportRows(api.createDemoState(), {
      filename: "synthetic.xlsx", headers: srHeaders(), rows, batchSize: 100,
      yieldControl: async () => { yields += 1; },
      onProgress: (item) => progress.push(item)
    });
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.metrics.normalizedRows, 600);
    assertEqual(result.metrics.locationLookups, 600);
    assertEqual(result.metrics.identityLookups, 600);
    assertEqual(result.state.inventoryDevices.length, 600);
    assert(yields >= 5);
    ["Обработка строк", "Формирование перечня оборудования", "Обновление аналитики", "Готово"].forEach((stage) => assert(progress.some((item) => item.stage === stage), stage));
  });

  test("SR import сохраняет пассивные устройства без inventory, serial, MAC и IP", async () => {
    const passive = (name) => srRow({
      "Тип оборудования": "device", "Тип модели": "Аудио процессор", "Наименование": name,
      "Инвентарный номер": "", "Серийный номер": "", MAC: "", IP: "", "SIP URI": ""
    });
    const first = await api.processSrImportRows(api.createDemoState(), {
      filename: "passive-1.xlsx", headers: srHeaders(), rawSha256: "passive-1", rows: [passive("DSP"), passive("DSP")], yieldControl: async () => {}
    });
    assert(first.ok, first.errors?.join("; "));
    assertEqual(first.acceptedCount, 2);
    assertEqual(first.rejectedCount, 0);
    assertEqual(first.state.inventoryDevices.filter((item) => item.category === "audio_processor").length, 2);
    assertEqual(first.state.inventoryIssues.filter((item) => item.kind === "missing_identity").length, 2);
    const stableIds = first.state.inventoryDevices.map((item) => item.id).sort().join(",");
    const second = await api.processSrImportRows(first.state, {
      filename: "passive-2.xlsx", headers: srHeaders(), rawSha256: "passive-2", rows: [passive("DSP"), passive("DSP")], yieldControl: async () => {}
    });
    assertEqual(second.state.inventoryDevices.length, 2);
    assertEqual(second.state.inventoryDevices.map((item) => item.id).sort().join(","), stableIds);
  });

  test("Главный и дочерний контроллеры не создают дубли при повторной SR и принимают JSON", async () => {
    const row=srRow({"Тип оборудования":"Дочернее устройство","Тип модели":"Контроллер","Производитель":"Extron","Модель":"HCR 102",IP:"192.0.2.21"});
    const first=api.importSrRows(api.createDemoState(),{filename:"child.xlsx",headers:srHeaders(),rawSha256:"child-one",rows:[row]});
    assert(first.ok);assertEqual(first.state.inventoryDevices.length,1);const id=first.state.inventoryDevices[0].id;
    first.state.inventoryDevices[0].category="other"; // Legacy derived category, not another device.
    const second=api.importSrRows(first.state,{filename:"child.xlsx",headers:srHeaders(),rawSha256:"child-two",rows:[row]});
    assert(second.ok);assertEqual(second.state.inventoryDevices.length,1);assertEqual(second.state.inventoryDevices[0].id,id);assertEqual(second.state.inventoryDevices[0].category,"child_controller");
    const imported=await api.processPollingImportBatches(second.state,{files:[{name:"192.0.2.21.json",lastModified:Date.UTC(2026,11,1),relativePath:"synthetic/2026-12-01_10-00-00/192.0.2.21.json",text:JSON.stringify({ok:true,webBlocks:{"Project Info":{"Controller Type":"Primary Controller",Version:"1.0"},"LAN Settings":{"IP Address":"192.0.2.21"}}})}],yieldControl:async()=>{}});
    assertEqual(imported.state.pollingResults[0].deviceId,id);assertEqual(imported.state.inventoryDevices.length,1);assertEqual(api.filterInventoryDevices(imported.state,"controller",{}).length,0);
    const noIds={...row,IP:"",MAC:"","Инвентарный номер":"","Серийный номер":"","SIP URI":""};
    const old=api.importSrRows(api.createDemoState(),{filename:"fallback.xlsx",headers:srHeaders(),rawSha256:"no-id-one",rows:[noIds]});old.state.inventoryDevices[0].category="other";
    const again=api.importSrRows(old.state,{filename:"fallback.xlsx",headers:srHeaders(),rawSha256:"no-id-two",rows:[noIds]});assertEqual(again.state.inventoryDevices.length,1);assertEqual(again.state.inventoryDevices[0].id,old.state.inventoryDevices[0].id);
    const mainRow={...noIds,"Тип оборудования":"Контроллер"},main=api.importSrRows(api.createDemoState(),{filename:"main.xlsx",headers:srHeaders(),rawSha256:"main-one",rows:[mainRow]});main.state.inventoryDevices[0].category="other";
    const mainAgain=api.importSrRows(main.state,{filename:"main.xlsx",headers:srHeaders(),rawSha256:"main-two",rows:[mainRow]});assertEqual(mainAgain.state.inventoryDevices.length,1);assertEqual(mainAgain.state.inventoryDevices[0].id,main.state.inventoryDevices[0].id);assertEqual(mainAgain.state.inventoryDevices[0].category,"controller");
  });

  test("Все восемь inventory-таблиц получают строки SR без polling history", async () => {
    const rows = api.EQUIPMENT_CATEGORY_CATALOG.map((category, index) => srRow({
      "Тип оборудования": category.id === "controller" ? "controller" : "device",
      "Тип модели": category.id === "controller" ? "Контроллер" : category.srType||category.srValue,
      "Наименование": `Без опроса ${index}`,
      "Инвентарный номер": "", "Серийный номер": "", MAC: "", IP: "", "SIP URI": ""
    }));
    const imported = await api.processSrImportRows(api.createDemoState(), {
      filename: "seven-tables.xlsx", headers: srHeaders(), rawSha256: "seven-tables", rows, yieldControl: async () => {}
    });
    api.EQUIPMENT_CATEGORY_IDS.forEach((category) => {
      assertEqual(api.filterInventoryDevices(imported.state, category, {}).length, 1, `Таблица ${category}`);
    });
  });

  test("Polling JSON сопоставляется по IP со всей базой SR независимо от категории", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "all-equipment.xlsx", headers: srHeaders(), rawSha256: "all-equipment",
      rows: [srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Synthetic", IP: "10.88.0.7" })], yieldControl: async () => {}
    });
    const device = importedSr.state.inventoryDevices[0];
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [{ name: "10.88.0.7.json", relativePath: "root/2026-08-12_12-00-00/10.88.0.7.json", lastModified: Date.UTC(2026, 7, 12, 12), text: JSON.stringify({ ok: true }) }],
      yieldControl: async () => {}
    });
    assert(polling.ok, polling.errors?.join("; "));
    assertEqual(polling.state.pollingResults[0].deviceId, device.id);
    assertEqual(polling.state.pollingResults[0].matchStatus, "matched");
  });

  test("Current IP контроллера .100 имеет приоритет над historical IP скалера .102", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "current-vs-history.xlsx", headers: srHeaders(), rawSha256: "current-vs-history", rows: [
        srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Extron", IP: "192.0.2.102", "Инвентарный номер": "SCALER-102", "Серийный номер": "SCALER-SN-102", MAC: "02-00-00-00-01-02" }),
        srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", IP: "192.0.2.100", "Инвентарный номер": "CONTROLLER-100", "Серийный номер": "CONTROLLER-SN-100", MAC: "02-00-00-00-01-00" })
      ], yieldControl: async () => {}
    });
    const scaler = importedSr.state.inventoryDevices.find((item) => item.category === "scaler");
    const controller = importedSr.state.inventoryDevices.find((item) => item.category === "controller");
    scaler.ipHistory = ["192.0.2.100"];
    const context = api.createPollingImportContext(importedSr.state);
    assertEqual(context.currentInventoryByIp.get("192.0.2.100")[0].id, controller.id);
    assertEqual(context.historicalInventoryByIp.get("192.0.2.100")[0].id, scaler.id);
    const payload = { ip: "192.0.2.100", ok: true, ping: { ok: true }, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" }, "LAN Settings": { "IP Address": "192.0.2.100" } } };
    const polling = await api.processPollingImportBatches(importedSr.state, {
      context,
      files: [{ name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-00-00/192.0.2.100.json", lastModified: Date.UTC(2026, 7, 12, 13), text: JSON.stringify(payload) }],
      yieldControl: async () => {}
    });
    const result = polling.state.pollingResults[0];
    assertEqual(result.deviceId, controller.id);
    assertEqual(result.matchStatus, "matched");
    assertEqual(polling.state.pollingResults.filter((item) => item.deviceId === scaler.id).length, 0);
    const scalerAnalytics = api.getInventoryAnalytics(polling.state, "scaler");
    assertEqual(scalerAnalytics.polled, 0);
    assertEqual(scalerAnalytics.unpolled, 1);
  });

  test("Historical IP без current-кандидата не выполняет automatic matching", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "history-only.xlsx", headers: srHeaders(), rawSha256: "history-only", rows: [
        srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Extron", IP: "192.0.2.102", "Инвентарный номер": "HISTORY-SCALER", "Серийный номер": "HISTORY-SN", MAC: "02-00-00-00-02-02" })
      ], yieldControl: async () => {}
    });
    const scaler = importedSr.state.inventoryDevices[0];
    scaler.ipHistory = ["192.0.2.100"];
    const payload = { ip: "192.0.2.100", ok: true, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" }, "LAN Settings": { "IP Address": "192.0.2.100" } } };
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [{ name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-10-00/192.0.2.100.json", text: JSON.stringify(payload) }], yieldControl: async () => {}
    });
    const result = polling.state.pollingResults[0];
    assertEqual(result.deviceId, null);
    assertEqual(result.matchStatus, "unmatched");
    assert(result.historicalCandidateDeviceIds.includes(scaler.id));
    assert(polling.state.inventoryIssues.some((item) => item.kind === "unmatched_ip" && item.details?.historicalCandidateDeviceIds?.includes(scaler.id)));
    assertEqual(api.getInventoryAnalytics(polling.state, "scaler").polled, 0);
  });

  test("Конфликт категории controller JSON и scaler SR блокирует привязку", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "category-conflict.xlsx", headers: srHeaders(), rawSha256: "category-conflict", rows: [
        srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Extron", IP: "192.0.2.100", "Инвентарный номер": "CATEGORY-SCALER" })
      ], yieldControl: async () => {}
    });
    const scaler = importedSr.state.inventoryDevices[0];
    const payload = { ip: "192.0.2.100", ok: true, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" }, "LAN Settings": { "IP Address": "192.0.2.100" } } };
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [{ name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-20-00/192.0.2.100.json", text: JSON.stringify(payload) }], yieldControl: async () => {}
    });
    const result = polling.state.pollingResults[0];
    assertEqual(result.deviceId, null);
    assertEqual(result.matchStatus, "category_conflict");
    assertEqual(result.classificationConflict, true);
    assert(polling.state.inventoryIssues.some((item) => item.kind === "classification_conflict"));
    assertEqual(polling.state.pollingResults.filter((item) => item.deviceId === scaler.id).length, 0);
    assertEqual(api.getInventoryAnalytics(polling.state, "scaler").polled, 0);
  });

  test("Категория JSON безопасно уточняет duplicate current IP", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "duplicate-current-ip.xlsx", headers: srHeaders(), rawSha256: "duplicate-current-ip", rows: [
        srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Extron", IP: "192.0.2.100", "Инвентарный номер": "DUP-SCALER", "Серийный номер": "DUP-SCALER-SN", MAC: "02-00-00-00-03-01" }),
        srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", IP: "192.0.2.100", "Инвентарный номер": "DUP-CONTROLLER", "Серийный номер": "DUP-CONTROLLER-SN", MAC: "02-00-00-00-03-02" })
      ], yieldControl: async () => {}
    });
    const controller = importedSr.state.inventoryDevices.find((item) => item.category === "controller");
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [{ name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-25-00/192.0.2.100.json", text: JSON.stringify({ ok: true, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" } } }) }],
      yieldControl: async () => {}
    });
    assertEqual(polling.state.pollingResults[0].deviceId, controller.id);
    assertEqual(polling.state.pollingResults[0].matchStatus, "matched");
  });

  test("Внутренний IP JSON подтверждает matching и блокирует конфликт адресов", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "internal-ip.xlsx", headers: srHeaders(), rawSha256: "internal-ip", rows: [
        srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", IP: "192.0.2.100", "Инвентарный номер": "INTERNAL-IP-100" })
      ], yieldControl: async () => {}
    });
    const controller = importedSr.state.inventoryDevices[0];
    const payload = (ip) => ({ ip, ok: true, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" }, "LAN Settings": { "IP Address": ip } } });
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [
        { name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-30-00/192.0.2.100.json", lastModified: 1000, text: JSON.stringify(payload("192.0.2.100")) },
        { name: "192.0.2.100.json", relativePath: "root/2026-08-12_13-31-00/192.0.2.100.json", lastModified: 2000, text: JSON.stringify(payload("192.0.2.101")) }
      ], yieldControl: async () => {}
    });
    const matched = polling.state.pollingResults.find((item) => item.internalIp === "192.0.2.100");
    const conflict = polling.state.pollingResults.find((item) => item.internalIp === "192.0.2.101");
    assertEqual(matched.deviceId, controller.id);
    assertEqual(matched.matchStatus, "matched");
    assertEqual(conflict.deviceId, null);
    assertEqual(conflict.matchStatus, "ip_conflict");
    assert(polling.state.inventoryIssues.some((item) => item.kind === "polling_ip_conflict" && item.details?.filenameIp === "192.0.2.100" && item.details?.internalIps?.includes("192.0.2.101")));
    assertEqual(polling.state.pollingResults.filter((item) => item.deviceId === controller.id).length, 1);
  });

  test("No credentials were accepted означает auth error для любого устройства Extron из SR", async () => {
    const importedSr = await api.processSrImportRows(api.createDemoState(), {
      filename: "auth-scope.xlsx", headers: srHeaders(), rawSha256: "auth-scope", rows: [
        srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", IP: "10.89.0.8", "Инвентарный номер": "AUTH-1" }),
        srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Crestron", IP: "10.89.0.9", "Инвентарный номер": "AUTH-2", "Серийный номер": "AUTH-SN-2", MAC: "00-11-22-33-44-99" }),
        srRow({ "Тип оборудования": "device", "Тип модели": "Скалер", "Производитель": "Extron", IP: "10.89.0.10", "Инвентарный номер": "AUTH-3", "Серийный номер": "AUTH-SN-3", MAC: "00-11-22-33-44-AA" })
      ], yieldControl: async () => {}
    });
    const payload = JSON.stringify({ ok: false, error: "No credentials were accepted" });
    const polling = await api.processPollingImportBatches(importedSr.state, {
      files: [
        { name: "10.89.0.8.json", relativePath: "root/2026-08-12_12-10-00/10.89.0.8.json", lastModified: Date.UTC(2026, 7, 12, 12, 10), text: payload },
        { name: "10.89.0.9.json", relativePath: "root/2026-08-12_12-10-00/10.89.0.9.json", lastModified: Date.UTC(2026, 7, 12, 12, 10), text: payload },
        { name: "10.89.0.10.json", relativePath: "root/2026-08-12_12-10-00/10.89.0.10.json", lastModified: Date.UTC(2026, 7, 12, 12, 10), text: payload }
      ], yieldControl: async () => {}
    });
    assertEqual(polling.state.pollingResults.find((item) => item.filenameIp === "10.89.0.8").operationalStatus, "authorization_error");
    assertEqual(polling.state.pollingResults.find((item) => item.filenameIp === "10.89.0.9").operationalStatus, "processing_error");
    assertEqual(polling.state.pollingResults.find((item) => item.filenameIp === "10.89.0.10").operationalStatus, "authorization_error");
  });

  test("Selective changes используют только утверждённые русские параметры", () => {
    const device = { category: "controller", manufacturerNormalized: "extron", modelNormalized: "ipc" };
    const before = { webBlocks: { Firmware: { version: "1.0" }, "Project Info": { "Controller Type": "Primary Controller" }, Diagnostics: { timestamp: "old" } } };
    const after = api.deepClone(before);
    after.webBlocks.Firmware.version = "1.1";
    after.webBlocks["Project Info"]["Controller Type"] = "Secondary Controller";
    after.webBlocks.Diagnostics.timestamp = "new";
    const changes = api.diffAnalyzedParameters(device, before, after);
    assertEqual(changes.length, 2);
    const firmware = changes.find((item) => item.parameterLabel === "Версия прошивки");
    assertEqual(firmware.oldValue, "1.0");
    assertEqual(firmware.newValue, "1.1");
    assertEqual(api.diffAnalyzedParameters({ category: "switch", manufacturerNormalized: "unknown" }, before, after).length, 0);
  });

  test("Dashboard считает все семь категорий", async () => {
    const rows = api.EQUIPMENT_CATEGORY_CATALOG.map((category, index) => srRow({
      "Тип оборудования": category.id === "controller" ? category.srValue : "device",
      "Тип модели": category.id === "controller" ? "Контроллер" : category.srType||category.srValue,
      "Инвентарный номер": `CAT-${index}`,
      "Серийный номер": `CAT-SN-${index}`,
      MAC: `02-00-00-00-00-${String(index + 1).padStart(2, "0")}`,
      IP: `10.70.0.${index + 1}`
    }));
    const imported = await api.processSrImportRows(api.createDemoState(), { filename: "categories.xlsx", headers: srHeaders(), rows, yieldControl: async () => {} });
    const summary = api.getDashboardSummary(imported.state, { period: "all" });
    assertEqual(summary.inventory.total, 8);
    api.EQUIPMENT_CATEGORY_IDS.forEach((category) => assertEqual(summary.inventory.byCategory[category], 1, category));
  });

  test("Polling run связывает filename IP, классифицирует Extron и считает изменения", async () => {
    let sr = api.importSrRows(api.createDemoState(), { filename: "sr.xlsx", headers: srHeaders(), rawSha256: "poll-sr", rows: [srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron" })] });
    const first = { ok: true, ping: { ok: true }, webBlocks: { "Project Info": { "Controller Type": "Primary Controller", Version: "1" }, Firmware: { version: "1.0" } } };
    let imported = await api.ingestPollingRunFiles(sr.state, { folderName: "2026-06-01_09-41-28", files: [{ name: "10.10.20.30.json", lastModified: Date.UTC(2026, 5, 1, 9, 41, 28), text: JSON.stringify(first) }] });
    const second = api.deepClone(first); second.webBlocks.Firmware.version = "1.1";
    imported = await api.ingestPollingRunFiles(imported.state, { folderName: "2026-06-02_09-41-28", files: [{ name: "10.10.20.30.json", lastModified: Date.UTC(2026, 5, 2, 9, 41, 28), text: JSON.stringify(second) }] });
    assertEqual(imported.state.pollingResults.length, 2);
    assertEqual(imported.state.pollingResults[0].matchStatus, "matched");
    assertEqual(imported.state.pollingResults[0].detectedCategory, "controller");
    assert(imported.state.deviceChanges.some((item) => item.path.includes("Firmware.version")));
  });

  test("Polling сохраняет malformed и unmatched как отдельные file-scoped issues", async () => {
    const result = await api.ingestPollingRunFiles(api.createDemoState(), { folderName: "2026-06-01_09-41-28", files: [{ name: "bad-name.json", text: "{" }, { name: "10.20.30.40.json", text: JSON.stringify({ ok: false, failedStage: "ping", ping: { ok: false } }) }] });
    assertEqual(result.state.pollingResults.length, 2);
    assertEqual(result.state.pollingResults[0].parseStatus, "malformed");
    assertEqual(result.state.pollingResults[1].pingStatus, "failed");
    assert(result.state.inventoryIssues.some((item) => item.kind === "malformed_json"));
    assert(result.state.inventoryIssues.some((item) => item.kind === "unmatched_ip"));
  });

  test("Пакетный импорт создаёт отдельные запуски и сохраняет provenance пути", async () => {
    const imported = await api.ingestPollingFolderTree(api.createDemoState(), {
      files: [
        { name: "10.0.0.2.json", relativePath: "export/2026-06-02_10-15-00/nested/10.0.0.2.json", text: JSON.stringify({ ok: true }) },
        { name: "10.0.0.1.json", relativePath: "export/2026-06-01_09-41-28/10.0.0.1.json", text: JSON.stringify({ ok: true }) },
        { name: "bad.json", relativePath: "export/2026-06-02_10-15-00/bad.json", text: "{" },
        { name: "unreadable.json", relativePath: "export/2026-06-02_10-15-00/unreadable.json", readError: "synthetic read failure" },
        { name: "outside.json", relativePath: "export/no-date/outside.json", text: "{}" },
        { name: "note.txt", relativePath: "export/note.txt" }
      ]
    });
    assert(imported.ok, imported.errors?.join("; "));
    assertEqual(imported.state.pollingRuns.length, 2);
    assert(new Date(imported.state.pollingRuns[0].capturedAt) < new Date(imported.state.pollingRuns[1].capturedAt));
    assertEqual(imported.state.pollingResults.length, 3);
    assertEqual(imported.state.pollingResults.find((item) => item.filename === "10.0.0.2.json").sourceRelativePath, "export/2026-06-02_10-15-00/nested/10.0.0.2.json");
    assertEqual(imported.rejected.length, 1);
    assertEqual(imported.ignored.length, 1);
    assertEqual(imported.readErrors.length, 1);
    assertEqual(imported.outcome, "partial");
  });

  test("Пакет без пригодных JSON не изменяет состояние", async () => {
    const initial = api.createDemoState();
    const imported = await api.ingestPollingFolderTree(initial, {
      files: [{ name: "outside.json", relativePath: "export/no-date/outside.json", text: "{}" }]
    });
    assert(!imported.ok);
    assertEqual(imported.state.pollingRuns.length, 0);
    assertEqual(imported.state.pollingResults.length, 0);
  });

  function scalablePollingFiles(count, options) {
    const settings = options || {};
    const devices = Math.max(1, settings.devices || count);
    return Array.from({ length: count }, (_, index) => {
      const deviceIndex = index % devices;
      const runIndex = Math.floor(index / devices);
      const day = String(runIndex + 1).padStart(2, "0");
      const ip = `10.40.${Math.floor(deviceIndex / 250)}.${(deviceIndex % 250) + 1}`;
      return {
        name: `${ip}.json`,
        relativePath: `root/2026-07-${day}_09-00-00/${ip}.json`,
        lastModified: Date.UTC(2026, 6, runIndex + 1, 9, 0, 0),
        text: JSON.stringify({ ok: true, ping: { ok: true }, webBlocks: { Firmware: { version: `${runIndex}.${deviceIndex}` } } })
      };
    });
  }

  function scalablePollingState(deviceCount) {
    const state = api.createDemoState();
    state.inventoryDevices = Array.from({ length: deviceCount }, (_, index) => ({
      id: `scalable-device-${index}`,
      category: "controller",
      manufacturerRaw: "Extron",
      manufacturerNormalized: "extron",
      ipNormalized: `10.40.${Math.floor(index / 250)}.${(index % 250) + 1}`,
      ipHistory: [],
      inCurrentSr: true,
      firstSeenAt: "2026-01-01T00:00:00.000Z",
      lastSeenAt: "2026-01-01T00:00:00.000Z",
      pollingCapability: { support: "not_implemented", transport: null }
    }));
    return state;
  }

  function pollingSemanticProjection(state) {
    return {
      runs: state.pollingRuns.map((run) => ({ identityKey: run.identityKey, fileCount: run.fileCount, successCount: run.successCount, errorCount: run.errorCount })),
      results: state.pollingResults.map((result) => ({ filename: result.filename, sourceRelativePath: result.sourceRelativePath, capturedAt: result.capturedAt, parseStatus: result.parseStatus, pollStatus: result.pollStatus, pingStatus: result.pingStatus, matchStatus: result.matchStatus, deviceId: result.deviceId, detectedCategory: result.detectedCategory, normalizedData: result.normalizedData })),
      issues: state.inventoryIssues.map((issue) => issue.kind).sort(),
      changes: state.deviceChanges.map((change) => ({ deviceId: change.deviceId, path: change.path, oldValue: change.oldValue, newValue: change.newValue })).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
    };
  }

  test("Индексированный пакетный импорт семантически совпадает с последовательным", async () => {
    const files = scalablePollingFiles(6, { devices: 2 });
    files.push({ name: "bad.json", relativePath: "root/2026-07-04_09-00-00/bad.json", text: "{" });
    const initial = scalablePollingState(2);
    const legacy = await api.ingestPollingFolderTree(api.deepClone(initial), { files, actorId: "system" });
    const optimized = await api.processPollingImportBatches(api.deepClone(initial), { files, actorId: "system", batchSize: 2, concurrency: 2, yieldControl: async () => {} });
    assert(optimized.ok, optimized.errors?.join("; "));
    assert(api.validateState(optimized.state).ok, api.validateState(optimized.state).errors?.join("; "));
    assertEqual(JSON.stringify(pollingSemanticProjection(optimized.state)), JSON.stringify(pollingSemanticProjection(legacy.state)));
  });

  test("Пакетный импорт ограничивает чтение, yield-ит и публикует согласованный прогресс", async () => {
    const files = scalablePollingFiles(12, { devices: 12 }).map((file) => ({ ...file, payload: file.text, text: undefined }));
    let activeReads = 0;
    let maxActiveReads = 0;
    let yields = 0;
    const progress = [];
    const result = await api.processPollingImportBatches(scalablePollingState(12), {
      files,
      batchSize: 4,
      concurrency: 3,
      readText: async (file) => {
        activeReads += 1;
        maxActiveReads = Math.max(maxActiveReads, activeReads);
        await new Promise((resolve) => setTimeout(resolve, 1));
        activeReads -= 1;
        return file.payload;
      },
      yieldControl: async () => { yields += 1; },
      onProgress: (snapshot) => progress.push(snapshot)
    });
    assert(result.ok);
    assert(maxActiveReads <= 3, `Одновременно читалось ${maxActiveReads}`);
    assert(yields >= 3, `Yield выполнен только ${yields} раз`);
    assertEqual(result.summary.processed, 12);
    assertEqual(result.summary.processed, result.summary.succeeded + result.summary.errors + result.summary.duplicates);
    assert(progress.some((item) => item.stage === "Чтение файлов"));
    assert(progress.some((item) => item.stage === "Готово"));
  });

  test("Индексы дают линейный lookup, быстрые дубликаты и безопасную отмену", async () => {
    const files = scalablePollingFiles(20, { devices: 20 });
    const state = scalablePollingState(20);
    const first = await api.processPollingImportBatches(state, { files, batchSize: 5, yieldControl: async () => {} });
    assertEqual(first.metrics.srLookups, 20);
    const persisted = api.buildWorkspaceProjection(first.state);
    assert(api.validateState(persisted.state).ok);
    assert(!JSON.stringify(persisted).includes("rawText"));
    assert(first.metrics.diffPairs <= 40);
    const repeated = await api.processPollingImportBatches(first.state, { files, context: first.context, batchSize: 5, yieldControl: async () => {} });
    assertEqual(repeated.summary.duplicates, 20);
    assertEqual(repeated.metrics.parses, 0);
    assertEqual(repeated.metrics.srLookups, 0);
    const afterRestore = await api.processPollingImportBatches(persisted.state, { files, batchSize: 5, yieldControl: async () => {} });
    assertEqual(afterRestore.summary.duplicates, 20);
    assertEqual(afterRestore.metrics.parses, 0);
    let stop = false;
    const cancelled = await api.processPollingImportBatches(scalablePollingState(20), {
      files,
      batchSize: 5,
      shouldCancel: () => stop,
      yieldControl: async () => { stop = true; }
    });
    assert(cancelled.cancelled);
    assert(cancelled.summary.processed > 0 && cancelled.summary.processed < files.length);
    assertEqual(cancelled.summary.processed, cancelled.state.pollingResults.length);
    assert(api.validateState(cancelled.state).ok, api.validateState(cancelled.state).errors?.join("; "));
  });

  test("Поздний результат заменяет только затронутую соседнюю пару изменений", async () => {
    const state = scalablePollingState(1);
    const payload = (version) => JSON.stringify({ ok: true, ping: { ok: true }, webBlocks: { Firmware: { version } } });
    const first = await api.processPollingImportBatches(state, { files: [
      { name: "10.40.0.1.json", relativePath: "root/2026-07-01_09-00-00/10.40.0.1.json", lastModified: Date.UTC(2026, 6, 1, 9), text: payload("1") },
      { name: "10.40.0.1.json", relativePath: "root/2026-07-03_09-00-00/10.40.0.1.json", lastModified: Date.UTC(2026, 6, 3, 9), text: payload("3") }
    ], yieldControl: async () => {} });
    assert(first.state.deviceChanges.some((change) => change.oldValue === "1" && change.newValue === "3"));
    const late = await api.processPollingImportBatches(first.state, { files: [
      { name: "10.40.0.1.json", relativePath: "root/2026-07-02_09-00-00/10.40.0.1.json", lastModified: Date.UTC(2026, 6, 2, 9), text: payload("2") }
    ], context: first.context, yieldControl: async () => {} });
    assert(!late.state.deviceChanges.some((change) => change.oldValue === "1" && change.newValue === "3"));
    assert(late.state.deviceChanges.some((change) => change.oldValue === "1" && change.newValue === "2"));
    assert(late.state.deviceChanges.some((change) => change.oldValue === "2" && change.newValue === "3"));
    assertEqual(late.metrics.diffPairs, 2);
  });

  test("DB-first соседний контекст сохраняет изменения между партиями и при поздней вставке", async () => {
    const files=scalablePollingFiles(4,{devices:1});
    const initial=await api.processPollingImportBatches(scalablePollingState(1),{files:[files[0],files[2]],yieldControl:async()=>{}});
    for(const batchSize of [1,32]) {
      const stored=new Map(initial.state.pollingResults.map((row)=>[row.id,api.deepClone(row)]));
      let changes=api.deepClone(initial.state.deviceChanges);
      const state=scalablePollingState(1);
      state.pollingRuns=api.deepClone(initial.state.pollingRuns);
      let maximum=0;
      let batchMetadata=new Map();
      const ordered=(a,b)=>Date.parse(a.capturedAt)-Date.parse(b.capturedAt)||a.id.localeCompare(b.id);
      await api.processPollingImportBatches(state,{files:[files[1],files[3]],batchSize,yieldControl:async()=>{},
        async seedBatch(metadata){batchMetadata=new Map(metadata.map((row)=>[row.id,row]));},
        async seedHistory(result) {
          assertEqual(batchMetadata.get(result.id)?.rawSha256,result.rawSha256);
          assertEqual(batchMetadata.get(result.id)?.capturedAt,result.capturedAt);
          const all=[...stored.values()].filter((row)=>row.deviceId===result.deviceId&&row.parseStatus==="parsed").sort(ordered);
          const before=all.filter((row)=>ordered(row,result)<0).at(-1);
          const after=all.find((row)=>ordered(row,result)>0);
          return {duplicate:false,rows:[before,after].filter(Boolean)};
        },
        async onBatch(current,context) {
          maximum=Math.max(maximum,current.pollingResults.length);
          for(const [,from,to] of context.removedPairs.values())changes=changes.filter((row)=>row.fromPollingResultId!==from||row.toPollingResultId!==to);
          changes.push(...current.deviceChanges);
          for(const row of current.pollingResults)stored.set(row.id,api.deepClone(row));
          current.pollingResults=[];current.deviceChanges=[];current.inventoryIssues=[];current.history=[];
          return true;
        }});
      assert(maximum<=batchSize);
      assert(!changes.some((row)=>row.oldValue==="0.0"&&row.newValue==="2.0"));
      assert(changes.some((row)=>row.oldValue==="0.0"&&row.newValue==="1.0"));
      assert(changes.some((row)=>row.oldValue==="1.0"&&row.newValue==="2.0"));
      assert(changes.some((row)=>row.oldValue==="2.0"&&row.newValue==="3.0"));
    }
  });

  test("Одинаковое и отсутствующее время результата обрабатывается детерминированно без folder fallback", async () => {
    const state = scalablePollingState(1);
    const sameTime = Date.UTC(2026, 6, 1, 9, 0, 0);
    const payload = (version) => JSON.stringify({ ok: true, ping: { ok: true }, webBlocks: { Firmware: { version } } });
    const imported = await api.processPollingImportBatches(state, { files: [
      { name: "10.40.0.1.json", relativePath: "root/2026-07-01_09-00-00/10.40.0.1.json", lastModified: sameTime, text: payload("1") },
      { name: "10.40.0.1.json", relativePath: "root/2026-07-02_09-00-00/10.40.0.1.json", lastModified: sameTime, text: payload("2") },
      { name: "10.40.0.1.json", relativePath: "root/2026-07-03_09-00-00/10.40.0.1.json", text: payload("3") }
    ], yieldControl: async () => {} });
    const unknown = imported.state.pollingResults.find((result) => result.capturedAtSource === "unavailable");
    assertEqual(unknown.capturedAt, null);
    const history = imported.context.historyByDevice.get("scalable-device-0");
    assertEqual(history.length, 2);
    assert(history[0].id.localeCompare(history[1].id) < 0, "Tie-break должен быть стабильным по id");
    assert(!imported.state.deviceChanges.some((change) => change.toPollingResultId === unknown.id || change.fromPollingResultId === unknown.id));
  });

  test("Ежедневный импорт 1000 результатов переиспользует индекс истории 50000", async () => {
    const state = scalablePollingState(1000);
    for (let runIndex = 0; runIndex < 50; runIndex += 1) {
      const capturedAt = new Date(Date.UTC(2026, 0, runIndex + 1, 9, 0, 0)).toISOString();
      const runId = `daily-history-run-${runIndex}`;
      state.pollingRuns.push({ id: runId, identityKey: `${capturedAt}|history-${runIndex}`, capturedAt, fileCount: 1000, successCount: 1000, errorCount: 0 });
      for (let deviceIndex = 0; deviceIndex < 1000; deviceIndex += 1) {
        state.pollingResults.push({
          id: `daily-history-result-${runIndex}-${deviceIndex}`, runId, deviceId: `scalable-device-${deviceIndex}`,
          filename: `history-${deviceIndex}.json`, rawSha256: `history-${runIndex}-${deviceIndex}`, capturedAt,
          parseStatus: "parsed", normalizedData: { version: runIndex }, pollStatus: "success", pingStatus: "ok", matchStatus: "matched"
        });
      }
    }
    const context = api.createPollingImportContext(state);
    const files = Array.from({ length: 1000 }, (_, deviceIndex) => {
      const ip = `10.40.${Math.floor(deviceIndex / 250)}.${(deviceIndex % 250) + 1}`;
      return { name: `${ip}.json`, relativePath: `root/2026-09-01_09-00-00/${ip}.json`, text: JSON.stringify({ ok: true, ping: { ok: true }, version: 50 }) };
    });
    const result = await api.processPollingImportBatches(state, { files, context, yieldControl: async () => {} });
    assertEqual(result.metrics.srLookups, 1000);
    assertEqual(result.metrics.parses, 1000);
    assert(result.metrics.diffPairs <= 2000);
    assertEqual(result.state.pollingResults.length, 51000);
  });

  test("Polling adapter registry объявляет Extron CLI без сетевого poll в browser", () => {
    const capability = api.resolvePollingCapability({ category: "controller", manufacturerRaw: "Extron" });
    assertEqual(capability.support, "implemented");
    assertEqual(capability.transport, "extron_web_dynamic_resources_v1");
    assert(!Object.prototype.hasOwnProperty.call(capability, "poll"));
  });

  test("SR import отклоняет файл без обязательной колонки атомарно", () => {
    const before = api.createDemoState();
    const result = api.importSrRows(before, { filename: "broken.xlsx", headers: srHeaders().filter((item) => item !== "IP"), rows: [srRow()] });
    assert(!result.ok);
    assertEqual(result.state.srImports.length, 0);
    assert(result.errors[0].includes("IP"));
  });

  test("Некорректный IP не блокирует строку с inventory identity", () => {
    const result = api.importSrRows(api.createDemoState(), { filename: "bad-ip.xlsx", headers: srHeaders(), rows: [srRow({ IP: "999.10.1.1" })] });
    assert(result.ok);
    assertEqual(result.state.inventoryDevices.length, 1);
    assertEqual(result.state.inventoryDevices[0].ipNormalized, null);
    assert(result.state.inventoryIssues.some((item) => item.kind === "invalid_ip"));
    assertEqual(result.outcome, "processed", "Диагностика без отклонённых строк не должна давать частичный статус");
  });

  test("Одинаковый IP с разными strong IDs не сливает устройства", () => {
    const result = api.importSrRows(api.createDemoState(), { filename: "duplicate-ip.xlsx", headers: srHeaders(), rows: [srRow(), srRow({ "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-66" })] });
    assertEqual(result.state.inventoryDevices.length, 2);
  });

  test("Повтор polling файла в одном run идемпотентен", async () => {
    const first = await api.ingestPollingRunFiles(api.createDemoState(), { folderName: "2026-06-01_09-41-28", files: [{ name: "10.10.20.30.json", text: "{}" }] });
    const runId = first.runId;
    const repeated = await api.ingestPollingResultText(first.state, { runId, capturedAt: "2026-06-01T06:41:28.000Z", name: "10.10.20.30.json", text: "{}" });
    assertEqual(repeated.outcome, "duplicate");
    assertEqual(repeated.state.pollingResults.length, 1);
  });

  test("Extron classification conflict фиксируется отдельно", async () => {
    const sr = api.importSrRows(api.createDemoState(), { filename: "sr.xlsx", headers: srHeaders(), rows: [srRow({ "Тип модели": "Панель управления", "Производитель": "Extron" })] });
    const payload = { ok: true, ping: { ok: true }, webBlocks: { "Project Info": { "Controller Type": "Primary Controller" } } };
    const result = await api.ingestPollingRunFiles(sr.state, { folderName: "2026-06-01_09-41-28", files: [{ name: "10.10.20.30.json", text: JSON.stringify(payload) }] });
    assertEqual(result.state.pollingResults[0].classificationConflict, true);
    assertEqual(result.state.pollingResults[0].deviceId, null);
    assertEqual(result.state.pollingResults[0].matchStatus, "category_conflict");
    assert(result.state.inventoryIssues.some((item) => item.kind === "classification_conflict"));
  });

  test("Каскад автоматического плана строится из актуальной SR и очищает дочерние значения", () => {
    const sr = api.importSrRows(api.createDemoState(), { filename: "plan.xlsx", headers: srHeaders(), rows: [srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron" }), srRow({ "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-77", "IP": "10.10.20.77", "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Crestron" })] });
    const all = api.deriveAutomaticPollingPlan(sr.state, { categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL] });
    assertEqual(all.selectedDevices.length, 2);
    assertEqual(all.supportedDevices.length, 1);
    const extron = api.deriveAutomaticPollingPlan(sr.state, { categories: ["controller"], manufacturers: ["extron"], models: [api.POLLING_ALL] });
    assertEqual(extron.selectedDevices.length, 1);
    assertEqual(extron.availableModels.length, 1);
    const changed = api.deriveAutomaticPollingPlan(sr.state, { categories: ["controller"], manufacturers: ["missing-vendor"], models: ["missing-model"] });
    assertEqual(changed.selection.manufacturers.length, 0);
    assertEqual(changed.selection.models.length, 0);
    assertEqual(changed.selectedDevices.length, 0);
  });

  test("Адресный режим выбирает только один точный current-SR IP и не сохраняет строку поиска", () => {
    const imported = api.importSrRows(api.createDemoState(), {
      filename: "single-ip.xlsx", headers: srHeaders(), rows: [
        srRow({ "Инвентарный номер": "IP-1", "Серийный номер": "IP-SN-1", MAC: "02-00-00-00-10-01", IP: "192.0.2.10", "Тип модели": "Video Conference", Производитель: "Huawei", Модель: "TE40" }),
        srRow({ "Инвентарный номер": "IP-2", "Серийный номер": "IP-SN-2", MAC: "02-00-00-00-10-02", IP: "192.0.2.20", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron", Модель: "IPCP Pro 255" })
      ]
    });
    assertEqual(api.resolvePollingIpTarget(imported.state, "").status, "empty");
    assertEqual(api.resolvePollingIpTarget(imported.state, "not-an-ip").status, "invalid");
    assertEqual(api.resolvePollingIpTarget(imported.state, "192.0.2.99").status, "not_found");
    const found = api.resolvePollingIpTarget(imported.state, " 192.000.002.010 ");
    assertEqual(found.status, "found");
    assertEqual(found.device.inventoryNumber, "IP-1");
    const projection = api.deriveAutomaticPollingPlan(imported.state, { mode: "single_ip", ipAddress: "192.0.2.10" });
    assertEqual(projection.selectedDevices.length, 1);
    assertEqual(projection.selectedDevices[0].inventoryNumber, "IP-1");
    const plan = api.createPollingPlan(imported.state, { mode: "single_ip", ipAddress: "192.0.2.10", scheduledAt: "2026-09-05T10:00:00", intervalSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64), actorId: "user-administrator" });
    assert(plan.ok, plan.errors?.join("; "));
    assertEqual(plan.plan.deviceIds.length, 1);
    assertEqual(plan.plan.selection.mode, "single_ip");
    assert(!Object.prototype.hasOwnProperty.call(plan.plan.selection, "ipAddress"));
    const exported = api.buildPollingPlanExport(plan.state, plan.plan.id);
    assert(exported.ok);
    assertEqual(exported.payload.schemaVersion, 3);
    assertEqual(exported.payload.devices.length, 1);
    assertEqual(exported.payload.devices[0].ip, "192.0.2.10");
    assert(!Object.prototype.hasOwnProperty.call(exported.payload.selection, "ipAddress"));
    assert(!/password|login|credential/i.test(JSON.stringify(exported.payload)));
  });

  test("Адресный режим безопасно блокирует historical, duplicate и неподдерживаемую цель", () => {
    const imported = api.importSrRows(api.createDemoState(), {
      filename: "single-ip-errors.xlsx", headers: srHeaders(), rows: [
        srRow({ "Инвентарный номер": "DUP-1", "Серийный номер": "DUP-SN-1", MAC: "02-00-00-00-11-01", IP: "192.0.2.30", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron" }),
        srRow({ "Инвентарный номер": "DUP-2", "Серийный номер": "DUP-SN-2", MAC: "02-00-00-00-11-02", IP: "192.0.2.30", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron" }),
        srRow({ "Инвентарный номер": "UNSUPPORTED-1", "Серийный номер": "UNSUPPORTED-SN-1", MAC: "02-00-00-00-11-03", IP: "192.0.2.40", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Crestron", Модель: "CP4" })
      ]
    });
    const historical = { ...imported.state.inventoryDevices[0], id: "historical-only", ipNormalized: "192.0.2.50", inCurrentSr: false };
    imported.state.inventoryDevices.push(historical);
    assertEqual(api.resolvePollingIpTarget(imported.state, "192.0.2.30").status, "ambiguous");
    assertEqual(api.resolvePollingIpTarget(imported.state, "192.0.2.50").status, "not_found");
    const unsupported = api.deriveAutomaticPollingPlan(imported.state, { mode: "single_ip", ipAddress: "192.0.2.40" });
    assertEqual(unsupported.selectedDevices.length, 1);
    assertEqual(unsupported.supportedDevices.length, 0);
    const blocked = api.createPollingPlan(imported.state, { mode: "single_ip", ipAddress: "192.0.2.40", scheduledAt: "2026-09-05T10:00:00", intervalSeconds: 0, credentialsReady: true, credentialSourceSha256: "c".repeat(64) });
    assert(!blocked.ok);
    assert(blocked.errors.some((item) => item.includes("поддерживаемым автоматическим опросом")));
  });

  test("Порты по умолчанию не меняются, а retired bulk не создаёт план", () => {
    const state=api.createDemoState(),rows=["TE20","TE30","TE40","TE50","TE60","Bar 310","Box 310","Box 610"].map((model,i)=>srRow({IP:"192.0.2."+(130+i),"Тип модели":"Video Conference",Производитель:"Huawei",Модель:model}));
    const targets=api.parseManagementTargetRows({headers:srHeaders(),rows});assert(targets.ok);
    const base={explicitActions:true,targetSource:"device_list",managementTargetDevices:targets.devices,managementTargetSourceSha256:"e".repeat(64),managementTargetSheets:["Devices"],categories:["vcs"],manufacturers:["huawei"],models:[api.POLLING_ALL],scheduledAt:"2026-09-06T10:00:00",intervalMinSeconds:0,intervalMaxSeconds:1,credentialsReady:true,credentialSourceSha256:"d".repeat(64),collectJson:true,collectLogs:false};
    const normal=api.createPollingPlan(state,base);assert(normal.ok,normal.errors?.join("; "));assertEqual(normal.plan.managementTasks.length,0);
    assert(!Object.hasOwn(normal.plan.selectionSummary,"managementSkipped"));
    for(const model of [api.POLLING_ALL,"te20","te40","bar 310","box 310","box 610"]){
      const denied=api.createPollingPlan(state,{...base,models:[model],disableInsecureManagementServices:true});
      assert(!denied.ok);assert(denied.errors.some(message=>message.includes("Комплексное закрытие")));assertEqual(JSON.stringify(denied.state),JSON.stringify(state));
    }
    if(typeof require==="function"){const source=require("fs").readFileSync(require("path").join(__dirname,"app.js"),"utf8");assert(!source.includes('name="disableInsecureManagementServices"'));assert(!source.includes("Закрытие портов будет пропущено"));}
  });

  test("Отдельный список закрытия портов валидируется атомарно и не изменяет SR", () => {
    const headers = srHeaders();
    const valid = api.parseManagementTargetRows({ headers, rows: [srRow({ IP: "192.0.2.201", "Тип модели": "Video Conference", Производитель: "Huawei", Модель: "TE40" })] });
    assert(valid.ok, valid.errors?.join("; "));
    assertEqual(valid.devices.length, 1);
    assert(!Object.prototype.hasOwnProperty.call(valid.devices[0], "rawRow"));

    const duplicate = api.parseManagementTargetRows({ headers, rows: [srRow({ IP: "192.0.2.202" }), srRow({ IP: "192.0.2.202" })] });
    assert(!duplicate.ok);
    assertEqual(duplicate.devices.length, 0);
    assert(duplicate.errors.some((item) => item.includes("повторяется IP-адрес")));
    const invalid = api.parseManagementTargetRows({ headers, rows: [srRow({ IP: "" })] });
    assert(!invalid.ok);
    assert(invalid.errors.some((item) => item.includes("корректный IPv4")));
    const withSecret = api.parseManagementTargetRows({ headers: [...headers, "Пароль"], rows: [srRow({ IP: "192.0.2.203", Пароль: "SYNTHETIC" })] });
    assert(!withSecret.ok);
    assert(withSecret.errors.some((item) => item.includes("учётными данными")));

    const blocked = api.createPollingPlan(api.createDemoState(), { disableInsecureManagementServices: true, categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL], scheduledAt: "2026-09-06T10:00:00", intervalSeconds: 0, credentialsReady: true, credentialSourceSha256: "f".repeat(64) });
    assert(!blocked.ok);
    assert(blocked.errors.some((item) => item.includes("Комплексное закрытие")));
  });

  test("Сверка настроек сохраняет исходные колонки и показывает только подтверждённый факт", () => {
    const headers = [...srHeaders(), "Telnet/HTTP", "Локальная камера", "Работы проведены", "SNMP v2", "Автообновление", "Автодозвон", "NTP", "Wi-Fi"];
    const row = srRow({ IP: "192.0.2.40", Производитель: "Huawei", Модель: "TE20", "Telnet/HTTP": "Отключено", "Локальная камера": "Да", "Работы проведены": "Нет", "SNMP v2": "Отключено", Автообновление: "Отключено", Автодозвон: "Отключено", NTP: "Включено", "Wi-Fi": "Отключено" });
    const parsed = api.parseManagementTargetRows({ headers, rows: [row] });
    assert(parsed.ok, parsed.errors?.join("; "));
    const list = { ...parsed, headers, rows: [row] };
    const candidate = api.createDemoState();
    candidate.pollingResults = [];
    const emptyReport = api.buildDeviceSettingsAuditRows(list, candidate);
    assert(emptyReport.ok);
    assertEqual(emptyReport.rows[0][emptyReport.headers.indexOf("HTTP, факт")], "Нет данных");
    const payload = { ok: true, adapterKey: "vcs/huawei/te20-legacy", webBlocks: { "Device Info": { Model: "Huawei TE20" } }, deviceSettings: { fields: { telnet: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:enabletelnet" }, http: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:enable_http" }, snmpV2: { status: "not_exposed", value: null, reason: "version_not_supported" }, wifi: { status: "not_exposed", value: null, reason: "capability_absent" }, autoUpdate: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:isenableautoupgrade" }, autoAnswer: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:autoreply" }, ntp: { status: "read", value: { enabled: true, modeCode: 1, server: "ntp.example.test" }, source: "WEB_GetCfgParamAPI:synSerTime,ntpGetMode,timeServer" } } } };
    candidate.pollingResults = [{ id: "audit-1", filename: "192.0.2.40.json", filenameIp: "192.0.2.40", internalIp: "192.0.2.40", matchStatus: "unmatched", capturedAt: "2026-10-01T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection(payload) }];
    const report = api.buildDeviceSettingsAuditRows(list, candidate);
    assert(report.ok, report.errors?.join("; "));
    assertEqual(report.headers[headers.indexOf("Telnet/HTTP") + 1], "Telnet, факт");
    assertEqual(report.headers[headers.indexOf("Telnet/HTTP") + 2], "HTTP, факт");
    assertEqual(report.rows[0][report.headers.indexOf("Telnet, факт")], "Отключено");
    assertEqual(report.rows[0][report.headers.indexOf("HTTP, факт")], "Включено");
    assertEqual(report.rows[0][report.headers.indexOf("SNMP v2, факт")], "Не поддерживается (не используется)");
    assertEqual(report.rows[0][report.headers.indexOf("Wi-Fi, факт")], "Отсутствует (отключено)");
    assertEqual(report.rows[0][report.headers.indexOf("Автообновление, факт")], "Отключено");
    assertEqual(report.rows[0][report.headers.indexOf("Автодозвон, факт")], "Отключено");
    assert(report.rows[0][report.headers.indexOf("NTP, факт")].includes("ntp.example.test"));
    assert(report.rows[0][report.headers.indexOf("NTP, факт")].includes("Вручную"));
    const powerProjection = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/te20-legacy", webBlocks: { "Device Info": { Model: "Huawei TE20" } }, deviceSettings: { fields: { powerManagement: { status: "read", source: "WEB_GetCfgParamAPI:sleepTime,enableTimeReboot,suppotReboot,rebootHour,rebootMinute", value: { sleepMode: "never", sleepTimeCode: 0, scheduledRestartCode: 0, shutdownRestartEnabled: false, restartHour: 4, restartMinute: 0 } } } } });
    assertEqual(powerProjection.deviceSettings.fields.powerManagement.value.shutdownRestartEnabled, false);
    assertEqual(report.rows[0][report.headers.indexOf("Локальная камера")], "Да");
    assertEqual(report.rows[0][report.headers.indexOf("Работы проведены")], "Нет");
    const exported = api.buildDeviceSettingsAuditXlsx(list, candidate);
    assert(exported.ok, exported.errors?.join("; "));
    const sheet = global.XLSX.read(exported.bytes, { type: "array" }).Sheets["Фактические настройки"];
    assertEqual(global.XLSX.utils.sheet_to_json(sheet, { header: 1 })[1][report.headers.indexOf("HTTP, факт")], "Включено");
    const forged = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { http: { status: "read", value: "disabled", source: "unapproved-endpoint" } } } });
    assert(!forged.deviceSettings?.fields?.http);
    candidate.pollingResults[0].normalizedData.adapterKey = "vcs/huawei/te-family";
    assertEqual(api.buildDeviceSettingsAuditRows(list, candidate).rows[0][report.headers.indexOf("HTTP, факт")], "Нет данных");
    candidate.pollingResults[0].normalizedData.adapterKey = "vcs/huawei/te20-legacy";
    candidate.pollingResults.push({ id: "audit-2", filename: "192.0.2.40.json", filenameIp: "192.0.2.40", internalIp: "192.0.2.40", matchStatus: "unmatched", capturedAt: "2026-10-02T10:00:00Z", parseStatus: "parsed", operationalStatus: "authorization_error", normalizedData: api.pollingPayloadProjection(payload) });
    assertEqual(api.buildDeviceSettingsAuditRows(list, candidate).rows[0][report.headers.indexOf("HTTP, факт")], "Нет данных");
    candidate.pollingResults[1].operationalStatus = "success";
    candidate.pollingResults[1].internalIp = "192.0.2.41";
    assertEqual(api.buildDeviceSettingsAuditRows(list, candidate).rows[0][report.headers.indexOf("HTTP, факт")], "Нет данных");
    const legacy = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/te-family", managementActions: [{ id: "disable_insecure_management_services", status: "applied", after: { httpPort80: "disabled", telnetPort23: "disabled" } }] });
    assertEqual(legacy.deviceSettings.fields.http.value, "disabled");
    assertEqual(legacy.deviceSettings.fields.telnet.value, "disabled");
    const unverified = api.pollingPayloadProjection({ ok: false, adapterKey: "vcs/huawei/te-family", managementActions: [{ id: "disable_insecure_management_services", status: "failed", after: { httpPort80: "disabled" } }] });
    assert(!unverified.deviceSettings);
  });

  test("Polycom Group: точная проекция настроек сохраняет раздельные факты без секретов", () => {
    const model = "RealPresence Group 310";
    const adapterKey = "vcs/polycom/group310";
    const validationStatus = "confirmed_user_validation";
    const source = (names) => `POST /rest/config:${names}`;
    const fields = {
      telnet: { status: "read", value: "disabled", source: source("security.remoteaccess.telnet.enabled"), validationStatus },
      http: { status: "read", value: "enabled", source: source("security.remoteaccess.web.enabled,security.remoteaccess.web.httpsonly,security.remoteaccess.web.httpport"), webAccessEnabled: true, httpsOnly: false, configuredPort: 80, meaning: "web_http_allowed", validationStatus },
      snmpV2: { status: "read", value: "disabled", source: source("management.snmp.enabled,management.snmp.versiontwo"), serviceEnabled: false, configuredEnabled: true, validationStatus },
      autoUpdate: { status: "read", value: "disabled", source: source("softupdate.pollingenabled"), validationStatus },
      autoAnswer: { status: "read", value: { pointToPoint: "enabled", multipoint: "disabled" }, source: source("comm.callsetting.callfeatures.autoanswer.answersinglecall,comm.callsetting.callfeatures.autoanswer.answermultipointcall"), validationStatus },
      ntp: { status: "read", value: { enabled: true, mode: "manual", modeCode: "Manual", primaryServer: "ntp1.example.test", secondaryServer: "" }, source: source("time.timeserver.mode,time.timeserver.address,time.timeserver.address1"), validationStatus },
      wifi: { status: "not_exposed", value: null },
      ssh: { status: "read", value: { legacyApiOverSshEnabled: true, sshServiceEnabled: null }, source: source("security.remoteaccess.ssh.enabled"), meaning: "legacy_api_over_ssh_only", unconfirmedFields: ["sshServiceEnabled"], validationStatus },
      powerManagement: { status: "read", value: { hangupLongPressAction: "power_off", actionCode: "Power_Off", sleepMode: null }, source: source("system.remote.hangupkeylongpressfunc"), meaning: "remote_hangup_long_press", unconfirmedFields: ["sleepMode"], validationStatus },
      extraSecret: { status: "read", value: "SYNTHETIC-PASSWORD", source: "unknown" }
    };
    const payload = { ok: true, adapterKey, vendorPolling: { contract: "polycom-group310-web-v1", model, evidenceStatus: "confirmed_user_validation" }, webBlocks: { "Device Info": { Model: model, "System Name": "Synthetic Room" } }, siteName: { status: "read", value: "Synthetic Room", source: "polycom_system_name" }, deviceSettings: { model, validationStatus, fields } };
    const projected = api.pollingPayloadProjection(payload);
    assertEqual(projected.siteName.value, "Synthetic Room");
    assertEqual(Object.keys(projected.deviceSettings.fields).length, 9);
    assertEqual(projected.deviceSettings.fields.http.value, "enabled");
    assertEqual(projected.deviceSettings.fields.autoAnswer.value.multipoint, "disabled");
    assertEqual(projected.deviceSettings.fields.ssh.value.sshServiceEnabled, null);
    assert(!JSON.stringify(projected.deviceSettings).includes("SYNTHETIC-PASSWORD"), "secret neighbor leaked");
    assert(!api.pollingPayloadProjection({ ...payload, adapterKey: "vcs/polycom/group500" }).deviceSettings?.fields?.telnet, "wrong adapter accepted");
    assert(!api.pollingPayloadProjection({ ...payload, webBlocks: { "Device Info": { Model: "RealPresence Group 500" } } }).deviceSettings?.fields?.telnet, "wrong model accepted");
    assert(!api.pollingPayloadProjection({ ...payload, deviceSettings: { ...payload.deviceSettings, fields: { ...fields, http: { ...fields.http, source: "unapproved" } } } }).deviceSettings?.fields?.http, "unapproved source accepted");
    const forgedAction = api.pollingPayloadProjection({ ...payload, deviceSettings: { model, validationStatus, fields: {} }, managementActions: [{ id: "disable_insecure_management_services", status: "applied", after: { telnetPort23: "enabled", httpPort80: "disabled" } }] });
    assert(!forgedAction.deviceSettings?.fields?.telnet && !forgedAction.deviceSettings?.fields?.http, "Polycom must not inherit Huawei management action evidence");
    const group500Payload = { ...payload, adapterKey: "vcs/polycom/group500", vendorPolling: { contract: "polycom-group500-web-v1", model: "RealPresence Group 500", evidenceStatus: "confirmed_user_validation" }, webBlocks: { "Device Info": { Model: "RealPresence Group 500" } }, deviceSettings: { model: "RealPresence Group 500", validationStatus: "confirmed_user_validation", fields } };
    const confirmed500 = api.pollingPayloadProjection(group500Payload);
    assertEqual(confirmed500.deviceSettings.fields.telnet.validationStatus, "confirmed_user_validation");
    for (const number of [300, 700]) {
      const exactModel = `RealPresence Group ${number}`;
      const exact = api.pollingPayloadProjection({ ...payload, adapterKey: `vcs/polycom/group${number}`,
        vendorPolling: { contract: `polycom-group${number}-web-v1`, model: exactModel, evidenceStatus: "confirmed_user_validation" },
        webBlocks: { "Device Info": { Model: exactModel } }, deviceSettings: { model: exactModel, validationStatus: "confirmed_user_validation", fields } });
      assertEqual(exact.deviceSettings.fields.telnet.validationStatus, "confirmed_user_validation");
    }
    const historicalFields = Object.fromEntries(Object.entries(fields).map(([key, item]) => [key, { ...item, validationStatus: "provisional_user_validation" }]));
    const historical = api.pollingPayloadProjection({ ...group500Payload, deviceSettings: { model: "RealPresence Group 500", validationStatus: "provisional_user_validation", fields: historicalFields } });
    assertEqual(historical.deviceSettings.fields.telnet.validationStatus, "provisional_user_validation");
    const old300Payload = { ...payload, adapterKey: "vcs/polycom/group300",
      vendorPolling: { contract: "polycom-group300-web-v1", model: "RealPresence Group 300", evidenceStatus: "provisional_user_validation" },
      webBlocks: { "Device Info": { Model: "RealPresence Group 300" } },
      deviceSettings: { model: "RealPresence Group 300", validationStatus: "provisional_user_validation", fields: historicalFields } };
    const old300 = api.pollingPayloadProjection(old300Payload);
    assertEqual(old300.deviceSettings.fields.telnet.validationStatus, "provisional_user_validation");
    assert(!api.pollingPayloadProjection({ ...old300Payload, deviceSettings: { model: "RealPresence Group 300", validationStatus: "confirmed_user_validation", fields } }).deviceSettings?.fields?.telnet,
      "historical provisional Group 300 transport must not promote settings");

    const headers = [...srHeaders(), "Telnet/HTTP", "SNMP v2", "Автообновление", "Автодозвон", "NTP", "Wi-Fi"];
    const row = srRow({ IP: "192.0.2.31", Производитель: "Polycom", Модель: model, "Telnet/HTTP": "Отключено", "SNMP v2": "Отключено", Автообновление: "Отключено", Автодозвон: "Включено", NTP: "Включено", "Wi-Fi": "Отсутствует" });
    const parsed = api.parseManagementTargetRows({ headers, rows: [row] });
    assert(parsed.ok, parsed.errors?.join("; "));
    const state = api.createDemoState();
    state.pollingResults = [{ id: "polycom-settings-1", filename: "192.0.2.31.json", filenameIp: "192.0.2.31", internalIp: "192.0.2.31", matchStatus: "unmatched", capturedAt: "2026-11-15T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: projected }];
    const report = api.buildDeviceSettingsAuditRows({ ...parsed, headers, rows: [row] }, state);
    assert(report.ok, report.errors?.join("; "));
    assertEqual(report.rows[0][report.headers.indexOf("Telnet, факт")], "Отключено");
    assertEqual(report.rows[0][report.headers.indexOf("HTTP, факт")], "Включено");
    assertEqual(report.rows[0][report.headers.indexOf("SNMP v2, факт")], "Отключено");
    assert(report.rows[0][report.headers.indexOf("Автодозвон, факт")].includes("Одноточечные: включено"), "point-to-point answer missing");
    assert(report.rows[0][report.headers.indexOf("Автодозвон, факт")].includes("многоточечные: отключено"), "multipoint answer missing");
    assert(report.rows[0][report.headers.indexOf("NTP, факт")].includes("ntp1.example.test"), "NTP server missing");
    const exported = api.buildDeviceSettingsAuditXlsx({ ...parsed, headers, rows: [row] }, state);
    assert(exported.ok);
    const sheet = global.XLSX.read(exported.bytes, { type: "array" }).Sheets["Фактические настройки"];
    assertEqual(global.XLSX.utils.sheet_to_json(sheet, { header: 1 })[1][report.headers.indexOf("SNMP v2, факт")], "Отключено");
    const ntpCell = sheet[global.XLSX.utils.encode_cell({ r: 1, c: report.headers.indexOf("NTP, факт") })];
    assertEqual(ntpCell.t, "s");
    assert(!ntpCell.f, "NTP server text must not become an Excel formula");
    const row500 = srRow({ IP: "192.0.2.31", Производитель: "Polycom", Модель: "RealPresence Group 500", "Telnet/HTTP": "Отключено" });
    const list500 = api.parseManagementTargetRows({ headers, rows: [row500] });
    assert(list500.ok, list500.errors?.join("; "));
    const state500 = api.createDemoState();
    state500.pollingResults = [{ ...state.pollingResults[0], normalizedData: confirmed500 }];
    const report500 = api.buildDeviceSettingsAuditRows({ ...list500, headers, rows: [row500] }, state500);
    assertEqual(report500.rows[0][report500.headers.indexOf("Telnet, факт")], "Отключено");
    state500.pollingResults[0].normalizedData = historical;
    assertEqual(api.buildDeviceSettingsAuditRows({ ...list500, headers, rows: [row500] }, state500).rows[0][report500.headers.indexOf("Telnet, факт")], "Требует проверки");
  });

  test("Polycom SSH предпочитает службу и явно помечает резервный Legacy API", () => {
    const model = "RealPresence Group 310";
    const base = { ok: true, adapterKey: "vcs/polycom/group310",
      vendorPolling: { contract: "polycom-group310-web-v1", model, evidenceStatus: "confirmed_user_validation" },
      webBlocks: { "Device Info": { Model: model } } };
    const fallbackField = { status: "read", value: "enabled", source: "POST /rest/config:security.remoteaccess.ssh.enabled",
      basis: "legacy_api_fallback", meaning: "ssh_audit_proxy", ruleVersion: "polycom-ssh-source-priority-v1",
      validationStatus: "confirmed_user_validation" };
    const fallback = api.pollingPayloadProjection({ ...base, deviceSettings: { model, validationStatus: "confirmed_user_validation", fields: { ssh: fallbackField } } });
    assertEqual(fallback.deviceSettings.fields.ssh.value, "enabled");
    assertEqual(fallback.deviceSettings.fields.ssh.basis, "legacy_api_fallback");
    const headers = [...srHeaders(), "Telnet/HTTP", "SSH"];
    const row = srRow({ IP: "192.0.2.31", Производитель: "Polycom", Модель: model, SSH: "Включено" });
    const list = api.parseManagementTargetRows({ headers, rows: [row] });
    assert(list.ok, list.errors?.join("; "));
    const state = api.createDemoState();
    state.pollingResults = [{ id: "polycom-ssh-1", filename: "192.0.2.31.json", filenameIp: "192.0.2.31",
      internalIp: "192.0.2.31", matchStatus: "unmatched", capturedAt: "2026-11-15T10:00:00Z",
      parseStatus: "parsed", operationalStatus: "success", normalizedData: fallback }];
    const report = api.buildDeviceSettingsAuditRows({ ...list, headers, rows: [row] }, state);
    assert(report.ok);
    assertEqual(report.rows[0][report.headers.indexOf("SSH, факт")], "Включено (по Legacy API over SSH)");

    const directField = { ...fallbackField, value: "disabled", source: "POST /rest/config:security.synthetic.sshservice.enabled",
      basis: "ssh_service_direct", meaning: "ssh_service_setting", validationStatus: "provisional_user_validation" };
    const direct = api.pollingPayloadProjection({ ...base, deviceSettings: { model, validationStatus: "confirmed_user_validation", fields: { ssh: directField } } });
    assertEqual(direct.deviceSettings.fields.ssh.value, "disabled");
    assertEqual(direct.deviceSettings.fields.ssh.basis, "ssh_service_direct");
    assertEqual(direct.deviceSettings.fields.ssh.validationStatus, "provisional_user_validation");
    state.pollingResults[0].normalizedData = direct;
    assertEqual(api.buildDeviceSettingsAuditRows({ ...list, headers, rows: [row] }, state).rows[0][report.headers.indexOf("SSH, факт")], "Требует проверки");
    const forged = api.pollingPayloadProjection({ ...base, deviceSettings: { model, validationStatus: "confirmed_user_validation",
      fields: { ssh: { ...directField, source: "POST /rest/config:security.ssh.password", validationStatus: "confirmed_user_validation" } } } });
    assert(!forged.deviceSettings?.fields?.ssh, "unconfirmed SSH key must be rejected");
    const historical = api.pollingPayloadProjection({ ...base, deviceSettings: { model, validationStatus: "confirmed_user_validation",
      fields: { ssh: { status: "read", value: { legacyApiOverSshEnabled: true, sshServiceEnabled: null },
        source: "POST /rest/config:security.remoteaccess.ssh.enabled", meaning: "legacy_api_over_ssh_only",
        unconfirmedFields: ["sshServiceEnabled"], validationStatus: "confirmed_user_validation" } } } });
    assertEqual(historical.deviceSettings.fields.ssh.value.sshServiceEnabled, null);
  });

  test("HTTP, Telnet, SSH, автоответ, NTP и Wi-Fi Bar 300 сохраняются только при точной модели и источнике", () => {
    const payload = { ok: true, adapterKey: "vcs/huawei/bar300", webBlocks: { "Device Info": { Model: "Bar 300" } }, deviceSettings: { fields: { http: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:enable_http" }, telnet: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:enabletelnet" }, ssh: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:enable_ssh" }, autoAnswer: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:autoreply" }, ntp: { status: "read", value: { enabled: true, modeCode: 1, server: "ntp.example.test" }, source: "WEB_GetCfgParamAPI:synSerTime,ntpGetMode,timeServer" }, wifi: { status: "read", value: { modeCode: 0, clientEnabled: false, accessPointEnabled: false }, source: "WEB_GetWifiStatModeAPI:ucWifiMode" }, snmpV2: { status: "not_exposed", value: null, reason: "version_not_supported" }, autoUpdate: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:cloudType", serverTypeCode: 7, basis: "server_type_audit_rule", ruleVersion: "bar300-cloud-type-audit-v1", meaning: "firmware_update_capability" }, powerManagement: { status: "read", value: { sleepTimeCode: 10, sleepMode: "interval", networkWakeEnabled: false }, source: "WEB_GetCfgParamAPI:sleepTime,enable_wol", unconfirmedFields: ["faceWake", "clearMemoryInSleep", "automaticRestart"] } } } };
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.http.value, "disabled");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.telnet.value, "disabled");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.ssh.value, "enabled");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.autoAnswer.value, "enabled");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.ntp.value.mode, "manual");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.wifi.value.modeCode, 0);
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.snmpV2.reason, "version_not_supported");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.autoUpdate.value, "disabled");
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.powerManagement.value.sleepTimeCode, 10);
    assertEqual(api.pollingPayloadProjection(payload).deviceSettings.fields.powerManagement.value.networkWakeEnabled, false);
    const wrongModel = api.pollingPayloadProjection({ ...payload, webBlocks: { "Device Info": { Model: "Box 300" } } });
    assert(!wrongModel.deviceSettings?.fields?.http);
    assert(!wrongModel.deviceSettings?.fields?.telnet);
    assert(!wrongModel.deviceSettings?.fields?.ssh);
    assert(!wrongModel.deviceSettings?.fields?.autoAnswer);
    assert(!wrongModel.deviceSettings?.fields?.ntp);
    assert(!wrongModel.deviceSettings?.fields?.wifi);
    assert(!wrongModel.deviceSettings?.fields?.snmpV2?.reason);
    assert(!wrongModel.deviceSettings?.fields?.autoUpdate);
    assert(!wrongModel.deviceSettings?.fields?.powerManagement);
    const wrongAdapter = api.pollingPayloadProjection({ ...payload, adapterKey: "vcs/huawei/box300" });
    assert(!wrongAdapter.deviceSettings?.fields?.http);
    assert(!wrongAdapter.deviceSettings?.fields?.telnet);
    assert(!wrongAdapter.deviceSettings?.fields?.ssh);
    assert(!wrongAdapter.deviceSettings?.fields?.autoAnswer);
    assert(!wrongAdapter.deviceSettings?.fields?.ntp);
    assert(!wrongAdapter.deviceSettings?.fields?.wifi);
    assert(!wrongAdapter.deviceSettings?.fields?.snmpV2?.reason);
    assert(!wrongAdapter.deviceSettings?.fields?.autoUpdate);
    assert(!wrongAdapter.deviceSettings?.fields?.powerManagement);
    const wrongSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { http: { status: "read", value: "disabled", source: "unconfirmed" } } } });
    assert(!wrongSource.deviceSettings?.fields?.http);
    const wrongTelnetSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { telnet: { status: "read", value: "disabled", source: "unconfirmed" } } } });
    assert(!wrongTelnetSource.deviceSettings?.fields?.telnet);
    const wrongSshSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { ssh: { status: "read", value: "enabled", source: "unconfirmed" } } } });
    assert(!wrongSshSource.deviceSettings?.fields?.ssh);
    const wrongAnswerSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { autoAnswer: { status: "read", value: "enabled", source: "unconfirmed" } } } });
    assert(!wrongAnswerSource.deviceSettings?.fields?.autoAnswer);
    const wrongNtpSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { ntp: { status: "read", value: { enabled: true, modeCode: 1, server: "ntp.example.test" }, source: "unconfirmed" } } } });
    assert(!wrongNtpSource.deviceSettings?.fields?.ntp);
    const wrongWifi = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { wifi: { status: "read", value: { modeCode: 0, clientEnabled: true, accessPointEnabled: false }, source: "WEB_GetWifiStatModeAPI:ucWifiMode" } } } });
    assert(!wrongWifi.deviceSettings?.fields?.wifi);
    const wrongWifiSource = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { wifi: { status: "read", value: { modeCode: 0, clientEnabled: false, accessPointEnabled: false }, source: "WEB_GetWifiCfgAPI:ucMode" } } } });
    assert(!wrongWifiSource.deviceSettings?.fields?.wifi);
    const wrongServerType = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { autoUpdate: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:cloudType", serverTypeCode: 7, basis: "server_type_audit_rule", ruleVersion: "bar300-cloud-type-audit-v1", meaning: "firmware_update_capability" } } } });
    assert(!wrongServerType.deviceSettings?.fields?.autoUpdate);
    const wrongSleep = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { powerManagement: { status: "read", value: { sleepTimeCode: 10, sleepMode: "never" }, source: "WEB_GetCfgParamAPI:sleepTime" } } } });
    assert(!wrongSleep.deviceSettings?.fields?.powerManagement);
    const wrongWol = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { powerManagement: { status: "read", value: { sleepTimeCode: 10, sleepMode: "interval", networkWakeEnabled: 0 }, source: "WEB_GetCfgParamAPI:sleepTime,enable_wol" } } } });
    assert(!wrongWol.deviceSettings?.fields?.powerManagement);
  });

  test("Питание Bar 300 сохраняет только подтверждённые отдельные переключатели", () => {
    const source = "WEB_GetCfgParamAPI:sleepTime,enable_wol,faceWakeUp,sleepCloseAPP,autoReboot";
    const value = { sleepTimeCode: 10, sleepMode: "interval", networkWakeEnabled: false,
      faceWakeEnabled: false, clearMemoryInSleepEnabled: false, automaticRestartEnabled: false };
    const payload = { ok: true, adapterKey: "vcs/huawei/bar300", webBlocks: { "Device Info": { Model: "Bar 300" } },
      deviceSettings: { fields: { powerManagement: { status: "read", source, value, password: "SYNTHETIC-SECRET" } } } };
    const projected = api.pollingPayloadProjection(payload);
    for (const [name, expected] of Object.entries(value)) {
      assertEqual(projected.deviceSettings.fields.powerManagement.value[name], expected);
    }
    assertEqual(JSON.stringify(projected.deviceSettings.fields.powerManagement.unconfirmedFields), "[]");
    assert(!JSON.stringify(projected).includes("SYNTHETIC-SECRET"));
    const enabledRestart = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { powerManagement: {
      status: "read", source, value: { ...value, automaticRestartEnabled: true } } } } });
    assertEqual(JSON.stringify(enabledRestart.deviceSettings.fields.powerManagement.unconfirmedFields), '["automaticRestartIntervalDays"]');
    const malformed = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { powerManagement: {
      status: "read", source, value: { ...value, faceWakeEnabled: 0 } } } } });
    assert(!malformed.deviceSettings?.fields?.powerManagement);
    const box = api.pollingPayloadProjection({ ...payload, adapterKey: "vcs/huawei/box300" });
    assert(!box.deviceSettings?.fields?.powerManagement);
  });

  test("Box 300 и Box 600 сохраняют подтверждённые настройки и прежний предварительный статус файлов", () => {
    for (const [adapterKey, model] of [["vcs/huawei/box300", "Box 300"], ["vcs/huawei/box600", "Box 600"]]) {
      const validationStatus = "confirmed_user_validation";
      const fields = {
        http: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:enable_http", validationStatus },
        wifi: { status: "read", value: { modeCode: 0, clientEnabled: false, accessPointEnabled: false }, source: "WEB_GetWifiStatModeAPI:ucWifiMode", validationStatus },
        autoUpdate: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:cloudType", serverTypeCode: 7,
          basis: "server_type_audit_rule", ruleVersion: "bar300-cloud-type-audit-v1", meaning: "firmware_update_capability", validationStatus },
        powerManagement: { status: "read", value: { sleepTimeCode: 10, sleepMode: "interval", networkWakeEnabled: false },
          source: "WEB_GetCfgParamAPI:sleepTime,enable_wol", validationStatus },
        snmpV2: { status: "not_exposed", value: null, reason: "version_not_supported" }
      };
      const payload = { ok: true, adapterKey, webBlocks: { "Device Info": { Model: model } },
        deviceSettings: { validationStatus, fields } };
      const projected = api.pollingPayloadProjection(payload);
      for (const key of ["http", "wifi", "autoUpdate", "powerManagement"]) {
        assertEqual(projected.deviceSettings.fields[key].status, "read");
        assertEqual(projected.deviceSettings.fields[key].validationStatus, validationStatus);
      }
      assertEqual(projected.deviceSettings.fields.snmpV2.reason, "version_not_supported");
      const noFieldMark = api.pollingPayloadProjection({ ...payload, deviceSettings: {
        validationStatus, fields: { http: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:enable_http" } } } });
      assert(!noFieldMark.deviceSettings?.fields?.http);
      const historicalProvisional = api.pollingPayloadProjection({ ...payload, deviceSettings: {
        validationStatus: "provisional_user_validation", fields: {
          http: { ...fields.http, validationStatus: "provisional_user_validation" } } } });
      assertEqual(historicalProvisional.deviceSettings.fields.http.validationStatus, "provisional_user_validation");
      const mismatchedMarker = api.pollingPayloadProjection({ ...payload, deviceSettings: {
        validationStatus, fields: { http: { ...fields.http, validationStatus: "provisional_user_validation" } } } });
      assert(!mismatchedMarker.deviceSettings?.fields?.http);
      const wrongModel = api.pollingPayloadProjection({ ...payload, webBlocks: { "Device Info": { Model: "Bar 300" } } });
      assert(!wrongModel.deviceSettings?.fields?.http);
      const wrongRule = api.pollingPayloadProjection({ ...payload, deviceSettings: { validationStatus,
        fields: { autoUpdate: { ...fields.autoUpdate, ruleVersion: "bar310-server-type-audit-v1" } } } });
      assert(!wrongRule.deviceSettings?.fields?.autoUpdate);
    }
  });

  test("Новые настройки Bar 310 проходят только при точном контракте и без секретов", () => {
    const fields = {
      autoUpdate: { status: "read", value: "disabled", source: "GET /v1/om/config/service+auto-config:serverType", basis: "server_type_audit_rule", ruleVersion: "bar310-server-type-audit-v1" },
      autoAnswer: { status: "read", value: "enabled", source: "POST /v1/om/config:autoreply" },
      ntp: { status: "read", value: { enabled: true, modeCode: 1, server: "ntp.example.test" }, source: "POST /v1/om/config:synSerTime,ntpGetMode,ntpServerAddr" },
      wifi: { status: "read", value: { clientEnabled: false, accessPointEnabled: false, preferredNetworkEnabled: false }, source: "POST /v1/om/config:enableWifi,apEnable,isWifiPriority", password: "SYNTHETIC-SECRET" },
      ssh: { status: "read", value: "enabled", source: "POST /v1/om/config:enable_ssh" },
      powerManagement: { status: "read", value: { shutdownRestartEnabled: true, sleepMode: "interval", sleepTimeCode: 10, automaticRestartEnabled: false, automaticRestartIntervalDays: 1, clearMemoryInSleepEnabled: false, energySavingEnabled: false }, source: "POST /v1/om/config:suppotReboot,sleepTime,autoReboot,sleepCloseAPP,autoRebootVal,savePowerMode" }
    };
    const payload = { ok: true, adapterKey: "vcs/huawei/bar310", webBlocks: { "Device Info": { Model: "Bar 310" } }, deviceSettings: { fields }, siteName: { status: "read", value: "Synthetic site" } };
    const projected = api.pollingPayloadProjection(payload);
    assertEqual(projected.deviceSettings.fields.autoAnswer.value, "enabled");
    assertEqual(projected.deviceSettings.fields.autoUpdate.value, "disabled");
    assertEqual(projected.deviceSettings.fields.autoUpdate.basis, "server_type_audit_rule");
    assertEqual(projected.deviceSettings.fields.autoUpdate.meaning, "firmware_update_capability");
    assertEqual(projected.deviceSettings.fields.ntp.value.mode, "manual");
    assertEqual(projected.deviceSettings.fields.wifi.value.preferredNetworkEnabled, false);
    assertEqual(projected.deviceSettings.fields.ssh.value, "enabled");
    assertEqual(projected.deviceSettings.fields.powerManagement.value.sleepTimeCode, 10);
    assertEqual(projected.siteName.value, "Synthetic site");
    assert(!JSON.stringify(projected).includes("SYNTHETIC-SECRET"));
    for (const wrong of [{ ...payload, adapterKey: "vcs/huawei/box310" }, { ...payload, webBlocks: { "Device Info": { Model: "Box 310" } } }]) {
      const excluded = api.pollingPayloadProjection(wrong);
      assert(!excluded.deviceSettings?.fields?.autoAnswer);
      assert(!excluded.deviceSettings?.fields?.autoUpdate);
      assert(!excluded.deviceSettings?.fields?.ntp);
    }
    const invalid = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { wifi: { ...fields.wifi, value: { clientEnabled: true, accessPointEnabled: false, preferredNetworkEnabled: "yes" } } } } });
    assert(!invalid.deviceSettings?.fields?.wifi);
    const unproven = api.pollingPayloadProjection({ ...payload, deviceSettings: { fields: { autoUpdate: { ...fields.autoUpdate, basis: "firmware_update" } } } });
    assert(!unproven.deviceSettings?.fields?.autoUpdate);
  });

  test("Новые настройки Box 310/610 сохраняют предварительный статус и не становятся фактами Site name", () => {
    const fields = {
      http: { status: "read", value: "disabled", source: "POST /v1/om/config:enable_http" },
      autoAnswer: { status: "read", value: "enabled", source: "POST /v1/om/config:autoreply", validationStatus: "provisional_user_validation" },
      autoUpdate: { status: "read", value: "disabled", source: "GET /v1/om/config/service+auto-config:serverType", basis: "server_type_audit_rule", ruleVersion: "bar310-server-type-audit-v1", meaning: "firmware_update_capability", validationStatus: "provisional_user_validation" },
      ntp: { status: "read", value: { enabled: true, modeCode: 1, server: "ntp.example.test" }, source: "POST /v1/om/config:synSerTime,ntpGetMode,ntpServerAddr", validationStatus: "provisional_user_validation" },
      wifi: { status: "read", value: { clientEnabled: false, accessPointEnabled: false, preferredNetworkEnabled: false }, source: "POST /v1/om/config:enableWifi,apEnable,isWifiPriority", validationStatus: "provisional_user_validation" },
      ssh: { status: "read", value: "enabled", source: "POST /v1/om/config:enable_ssh", validationStatus: "provisional_user_validation" },
      powerManagement: { status: "read", value: { shutdownRestartEnabled: true, sleepMode: "interval", sleepTimeCode: 10, automaticRestartEnabled: false, automaticRestartIntervalDays: 1, clearMemoryInSleepEnabled: false, energySavingEnabled: false }, source: "POST /v1/om/config:suppotReboot,sleepTime,autoReboot,sleepCloseAPP,autoRebootVal,savePowerMode", validationStatus: "provisional_user_validation" }
    };
    for (const [model, adapterKey] of [["Box 310", "vcs/huawei/box310"], ["Box 610", "vcs/huawei/box610"]]) {
      const payload = { ok: true, adapterKey, webBlocks: { "Device Info": { Model: model, "Site Name": "SYNTHETIC-SITE" } }, siteName: { status: "read", value: "SYNTHETIC-SITE", validationStatus: "provisional_user_validation" }, deviceSettings: { validationStatus: "provisional_user_validation", fields } };
      const result = api.pollingPayloadProjection(payload);
      assertEqual(result.siteName.status, "provisional");
      assertEqual(result.deviceSettings.fields.autoAnswer.validationStatus, "provisional_user_validation");
      assertEqual(result.deviceSettings.fields.autoUpdate.meaning, "firmware_update_capability");
      assertEqual(result.deviceSettings.fields.autoUpdate.validationStatus, "provisional_user_validation");
      assertEqual(result.deviceSettings.fields.ntp.value.mode, "manual");
      assertEqual(result.deviceSettings.fields.wifi.value.preferredNetworkEnabled, false);
      assertEqual(result.deviceSettings.fields.powerManagement.value.sleepTimeCode, 10);
      assert(!result.deviceSettings.fields.http.validationStatus);
      const confirmedFields = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, key === "http" ? field : { ...field, validationStatus: "confirmed_user_validation" }]));
      const confirmedPayload = { ...payload, siteName: { ...payload.siteName, validationStatus: "confirmed_user_validation" }, deviceSettings: { validationStatus: "confirmed_user_validation", fields: confirmedFields } };
      const confirmed = api.pollingPayloadProjection(confirmedPayload);
      assertEqual(confirmed.siteName.status, "read");
      assertEqual(confirmed.deviceSettings.fields.autoUpdate.validationStatus, "confirmed_user_validation");
      assertEqual(confirmed.deviceSettings.fields.ntp.value.mode, "manual");
      const withoutMarker = api.pollingPayloadProjection({ ...payload, siteName: undefined, deviceSettings: { fields } });
      assertEqual(withoutMarker.siteName.status, "unavailable");
      assert(!withoutMarker.deviceSettings?.fields?.autoAnswer);
      assert(!withoutMarker.deviceSettings?.fields?.autoUpdate);
    }
    const wrongModel = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/box310", webBlocks: { "Device Info": { Model: "Box 610" } }, deviceSettings: { validationStatus: "provisional_user_validation", fields } });
    assert(!wrongModel.deviceSettings?.fields?.autoAnswer);
    const headers = [...srHeaders(), "Автообновление"];
    const row = srRow({ IP: "192.0.2.31", Производитель: "Huawei", Модель: "Box 310", Автообновление: "Отключено" });
    const parsed = api.parseManagementTargetRows({ headers, rows: [row] });
    assert(parsed.ok, parsed.errors?.join("; "));
    const candidate = api.createDemoState();
    candidate.pollingResults = [{ id: "box-provisional", filename: "192.0.2.31.json", filenameIp: "192.0.2.31", internalIp: "192.0.2.31", matchStatus: "unmatched", capturedAt: "2026-10-01T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/box310", webBlocks: { "Device Info": { Model: "Box 310" } }, deviceSettings: { validationStatus: "provisional_user_validation", fields } }) }];
    const report = api.buildDeviceSettingsAuditRows({ ...parsed, headers, rows: [row] }, candidate);
    assert(report.ok);
    assertEqual(report.rows[0][report.headers.indexOf("Автообновление, факт")], "Требует проверки");
    assertEqual(report.withFacts, 0);
    const confirmedFields = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, key === "http" ? field : { ...field, validationStatus: "confirmed_user_validation" }]));
    candidate.pollingResults[0].normalizedData = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/box310", webBlocks: { "Device Info": { Model: "Box 310" } }, deviceSettings: { validationStatus: "confirmed_user_validation", fields: confirmedFields } });
    const confirmedReport = api.buildDeviceSettingsAuditRows({ ...parsed, headers, rows: [row] }, candidate);
    assertEqual(confirmedReport.rows[0][confirmedReport.headers.indexOf("Автообновление, факт")], "Отключено");
    assertEqual(confirmedReport.withFacts, 1);
  });

  test("Единый Huawei 310 transport не переписывает модельные ключи старых JSON", () => {
    for (const [model, adapterKey, oldContract] of [
      ["Bar 310", "vcs/huawei/bar310", "huawei-bar310-rest-v1"],
      ["Box 310", "vcs/huawei/box310", "huawei-box310-rest-v1"],
      ["Box 610", "vcs/huawei/box610", "huawei-box610-rest-v1"]
    ]) {
      const oldPayload = { ok: true, adapterKey, vendorPolling: { contract: oldContract, model }, webBlocks: { "Device Info": { Model: model } }, deviceSettings: { fields: { http: { status: "read", value: "disabled", source: "POST /v1/om/config:enable_http" } } } };
      const projected = api.pollingPayloadProjection(oldPayload);
      assertEqual(projected.adapterKey, adapterKey);
      assertEqual(projected.deviceSettings.fields.http.value, "disabled");
      assertEqual(api.resolvePollingCapability({ category: "vcs", manufacturerRaw: "Huawei", modelRaw: model }).transport, "huawei_310_rest_v1");
    }
  });

  test("Автоответ TE20 допускает один IP и совместимую группу фильтров", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const input = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-10-30T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64), te20AnswerMode: "automatic" };
    const accepted = api.createPollingPlan(state, input);
    assert(accepted.ok, accepted.errors?.join("; "));
    assertEqual(accepted.plan.managementTasks.join(","), "set_te20_auto_answer_automatic");
    assertEqual(accepted.plan.targetSource, "sr");
    const manual = api.createPollingPlan(state, { ...input, te20AnswerMode: "manual" });
    assert(manual.ok, manual.errors?.join("; "));
    assertEqual(manual.plan.managementTasks.join(","), "set_te20_auto_answer_manual");
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "te20-second", ipNormalized: "192.0.2.21" });
    const bulk = api.createPollingPlan(state, { ...input, mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 });
    assert(bulk.ok, bulk.errors?.join("; "));
    assertEqual(bulk.plan.deviceIds.length, 2);
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "mixed-te40", modelRaw: "TE40", modelNormalized: "te40", ipNormalized: "192.0.2.22" });
    assert(!api.createPollingPlan(state, { ...input, mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 }).ok);
    assert(!api.createPollingPlan(state, { ...input, disableInsecureManagementServices: true }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, input).ok);
  });

  test("Настройки TE30/40/50/60 читаются из проверенных источников без секретов", () => {
    const fields = {
      snmpV2: { status: "read", value: "disabled", configuredEnabled: false, serviceEnabled: true, source: "WEB_GetSnmpCfgAPI:snmpv2,IsEnableSnmp", GetCommunity: "SYNTHETIC-SECRET" },
      autoUpdate: { status: "read", value: "disabled", source: "WEB_GetCfgParamAPI:isenableautoupgrade" },
      autoAnswer: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:autoreply" },
      ntp: { status: "read", value: { enabled: false, modeCode: 1, server: "" }, source: "WEB_GetCfgParamAPI:synSerTime,ntpGetMode,timeServer" },
      wifi: { status: "read", value: { modeCode: 3, clientEnabled: true, accessPointEnabled: true }, source: "WEB_GetWifiStatModeAPI:ucWifiMode" },
      ssh: { status: "read", value: "enabled", source: "WEB_GetCfgParamAPI:enable_ssh" },
      powerManagement: { status: "read", value: { sleepMode: "interval", sleepTimeCode: 10, scheduledRestartCode: 1, shutDownEnabled: true, scheduledPowerOn: { enabled: true, time: "06:25" }, scheduledPowerOff: { enabled: false, time: null } }, source: "WEB_GetCfgParamAPI:sleepTime" }
    };
    for (const model of ["TE30", "TE40", "TE50", "TE60"]) {
      const payload = { ok: true, adapterKey: "vcs/huawei/te-family", webBlocks: { "Device Info": { Model: `Huawei ${model}` } }, deviceSettings: { fields } };
      const result = api.pollingPayloadProjection(payload);
      assertEqual(result.deviceSettings.fields.snmpV2.value, "disabled");
      assertEqual(result.deviceSettings.fields.wifi.value.modeCode, 3);
      assertEqual(result.deviceSettings.fields.powerManagement.value.sleepTimeCode, 10);
      assertEqual(result.deviceSettings.fields.powerManagement.value.shutDownEnabled, true);
      assertEqual(result.deviceSettings.fields.powerManagement.value.scheduledPowerOn.time, "06:25");
      assertEqual(result.deviceSettings.fields.powerManagement.value.scheduledPowerOff.enabled, false);
      assert(!Object.hasOwn(result.deviceSettings.fields.powerManagement.value, "scheduledRestartCode"));
      assert(!JSON.stringify(result).includes("SYNTHETIC-SECRET"));
    }
    const wrong = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/te-family", webBlocks: { "Device Info": { Model: "Huawei TE20" } }, deviceSettings: { fields } });
    assert(!wrong.deviceSettings?.fields?.snmpV2);
    const bad = api.pollingPayloadProjection({ ok: true, adapterKey: "vcs/huawei/te-family", webBlocks: { "Device Info": { Model: "Huawei TE40" } }, deviceSettings: { fields: { wifi: { status: "read", value: { modeCode: 9, clientEnabled: true, accessPointEnabled: true }, source: "WEB_GetWifiStatModeAPI:ucWifiMode" } } } });
    assert(!bad.deviceSettings?.fields?.wifi);
  });

  test("Answer Mode TE30/TE40/TE50/TE60 допускает совместимую группу SR", () => {
    for (const model of ["TE30", "TE40", "TE50", "TE60"]) {
      const state = api.createDemoState();
      state.inventoryDevices = [{ id: "te-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: model, modelNormalized: model.toLowerCase(), ipNormalized: "192.0.2.40", inCurrentSr: true }];
      state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
      const base = { mode: "single_ip", ipAddress: "192.0.2.40", scheduledAt: "2026-11-06T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
      assertEqual(api.createPollingPlan(state, { ...base, teFamilyAnswerMode: "" }).plan.managementTasks.length, 0);
      for (const mode of ["automatic", "manual"]) {
        const result = api.createPollingPlan(state, { ...base, teFamilyAnswerMode: mode });
        assert(result.ok, result.errors?.join("; "));
        assertEqual(result.plan.managementTasks.join(","), `set_te_family_auto_answer_${mode}`);
      }
      assert(!api.createPollingPlan(state, { ...base, teFamilyAnswerMode: "automatic", disableInsecureManagementServices: true }).ok);
      state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "te-second", ipNormalized: "192.0.2.41" });
      const bulk = api.createPollingPlan(state, { ...base, teFamilyAnswerMode: "automatic", mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 });
      assert(bulk.ok, bulk.errors?.join("; "));
      assertEqual(bulk.plan.deviceIds.length, 2);
      state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "mixed-te20", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.42" });
      assert(!api.createPollingPlan(state, { ...base, teFamilyAnswerMode: "automatic", mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 }).ok);
    }
  });

  test("Answer Mode Bar 310/Box 310/Box 610 допускает совместимую группу SR", () => {
    for (const model of ["Bar 310", "Box 310", "Box 610"]) {
      const state = api.createDemoState();
      state.inventoryDevices = [{ id: "310-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: model, modelNormalized: model.toLowerCase(), ipNormalized: "192.0.2.31", inCurrentSr: true }];
      state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
      const base = { mode: "single_ip", ipAddress: "192.0.2.31", scheduledAt: "2026-11-10T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
      assertEqual(api.createPollingPlan(state, { ...base, huawei310AnswerMode: "" }).plan.managementTasks.length, 0);
      for (const mode of ["automatic", "manual"]) {
        const result = api.createPollingPlan(state, { ...base, huawei310AnswerMode: mode });
        assert(result.ok, result.errors?.join("; "));
        assertEqual(result.plan.managementTasks.join(","), `set_huawei_310_auto_answer_${mode}`);
        state.inventoryDevices = [{ ...state.inventoryDevices[0] }, { ...state.inventoryDevices[0], id: "310-second", ipNormalized: "192.0.2.32" }];
        const bulk = api.createPollingPlan(state, { ...base, huawei310AnswerMode: mode, mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 });
        assert(bulk.ok, bulk.errors?.join("; "));
        assertEqual(bulk.plan.deviceIds.length, 2);
        state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "mixed-te", modelRaw: "TE40", modelNormalized: "te40", ipNormalized: "192.0.2.33" });
        assert(!api.createPollingPlan(state, { ...base, huawei310AnswerMode: mode, mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"], models: [api.POLLING_ALL], intervalMaxSeconds: 1 }).ok);
        state.inventoryDevices = state.inventoryDevices.slice(0, 1);
        assert(!api.createPollingPlan(state, { ...base, huawei310AnswerMode: mode, disableInsecureManagementServices: true }).ok);
      }
      assert(!api.createPollingPlan(state, { ...base, huawei310AnswerMode: "invalid" }).ok);
    }
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ id: "wrong", category: "vcs", manufacturerRaw: "Huawei", modelRaw: "Box 610-S", ipNormalized: "192.0.2.31", inCurrentSr: true }];
    wrong.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    assert(!api.createPollingPlan(wrong, { mode: "single_ip", ipAddress: "192.0.2.31", scheduledAt: "2026-11-10T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64), huawei310AnswerMode: "manual" }).ok);
  });

  test("Answer Mode Bar 300/Box 300/Box 600 допускает один IP и совместимую группу", () => {
    const models = ["Bar 300", "Box 300", "Box 600"];
    for (const model of models) {
      const state = api.createDemoState();
      state.inventoryDevices = [{ id: "300-test", category: "vcs", manufacturerRaw: "Huawei",
        manufacturerNormalized: "huawei", modelRaw: model, modelNormalized: model.toLowerCase(),
        ipNormalized: "192.0.2.31", inCurrentSr: true }];
      state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
      const base = { mode: "single_ip", ipAddress: "192.0.2.31", scheduledAt: "2026-11-15T12:00:00Z",
        intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true,
        credentialSourceSha256: "b".repeat(64) };
      assertEqual(api.createPollingPlan(state, { ...base, huawei300AnswerMode: "" }).plan.managementTasks.length, 0);
      for (const target of ["automatic", "manual"]) {
        const single = api.createPollingPlan(state, { ...base, huawei300AnswerMode: target });
        assert(single.ok, single.errors?.join("; "));
        assertEqual(single.plan.managementTasks.join(","), `set_huawei_300_auto_answer_${target}`);
      }
      assert(!api.createPollingPlan(state, { ...base, huawei300AnswerMode: "invalid" }).ok);
      assert(!api.createPollingPlan(state, { ...base, huawei300AnswerMode: "manual", huawei310AnswerMode: "manual" }).ok);
    }
    const state = api.createDemoState();
    state.inventoryDevices = models.map((model, index) => ({ id: `300-${index}`, category: "vcs",
      manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: model,
      modelNormalized: model.toLowerCase(), ipNormalized: `192.0.2.${31 + index}`, inCurrentSr: true }));
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["huawei"],
      models: [api.POLLING_ALL], scheduledAt: "2026-11-15T12:00:00Z", intervalMinSeconds: 0,
      intervalMaxSeconds: 1, credentialsReady: true, credentialSourceSha256: "b".repeat(64),
      huawei300AnswerMode: "manual" };
    const bulk = api.createPollingPlan(state, base);
    assert(bulk.ok, bulk.errors?.join("; "));
    assertEqual(bulk.plan.deviceIds.length, 3);
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "mixed-te", modelRaw: "TE40",
      modelNormalized: "te40", ipNormalized: "192.0.2.34" });
    assert(!api.createPollingPlan(state, base).ok);
    state.inventoryDevices.pop();
    state.srImports = [];
    assert(!api.createPollingPlan(state, base).ok);
  });

  test("Answer mode Polycom Group имеет два независимых выбора и один write-action", () => {
    const models = [300, 310, 500, 700];
    const state = api.createDemoState();
    state.inventoryDevices = models.map((number, index) => ({ id: `poly-${number}`, category: "vcs",
      manufacturerRaw: "Polycom", manufacturerNormalized: "polycom",
      modelRaw: `RealPresence Group ${number}`, modelNormalized: `realpresence group ${number}`,
      ipNormalized: `192.0.2.${31 + index}`, inCurrentSr: true }));
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.32", scheduledAt: "2026-11-16T12:00:00Z",
      intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true,
      credentialSourceSha256: "b".repeat(64) };
    const ordinary = api.createPollingPlan(state, base);
    assert(ordinary.ok, ordinary.errors?.join("; "));
    assertEqual(ordinary.plan.managementTasks.length, 0);
    for (const [point, multi] of [["manual", ""], ["", "automatic"], ["manual", "automatic"]]) {
      const selected = api.createPollingPlan(state, { ...base, polycomPointToPointAnswerMode: point, polycomMultipointAnswerMode: multi });
      assert(selected.ok, selected.errors?.join("; "));
      assertEqual(selected.plan.managementTasks.join(","), "set_polycom_group_auto_answer");
      assertEqual(selected.plan.polycomAnswerChanges.pointToPoint, point || null);
      assertEqual(selected.plan.polycomAnswerChanges.multipoint, multi || null);
      assertEqual(api.buildPollingPlanExport(selected.state, selected.plan.id).payload.polycomAnswerChanges.pointToPoint, point || null);
    }
    assert(!api.createPollingPlan(state, { ...base, polycomPointToPointAnswerMode: "dnd" }).ok);
    assert(!api.createPollingPlan(state, { ...base, polycomPointToPointAnswerMode: "manual", huawei300AnswerMode: "manual" }).ok);
    const group = { ...base, mode: "filters", ipAddress: "", categories: ["vcs"], manufacturers: ["polycom"],
      models: [api.POLLING_ALL], intervalMaxSeconds: 1, polycomPointToPointAnswerMode: "manual", polycomMultipointAnswerMode: "automatic" };
    const bulk = api.createPollingPlan(state, group);
    assert(bulk.ok, bulk.errors?.join("; "));
    assertEqual(bulk.plan.deviceIds.length, 4);
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "poly-550", modelRaw: "RealPresence Group 550",
      modelNormalized: "realpresence group 550", ipNormalized: "192.0.2.35" });
    assert(!api.createPollingPlan(state, group).ok);
  });

  test("HTTP и Telnet TE20 имеют независимые открыть, закрыть и не менять", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-02T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    const expected = { http: { open: "set_te20_http_open", close: "set_te20_http_closed" }, telnet: { open: "set_te20_telnet_open", close: "set_te20_telnet_closed" } };
    for (const http of ["", "open", "close"]) for (const telnet of ["", "open", "close"]) {
      const result = api.createPollingPlan(state, { ...base, te20HttpMode: http, te20TelnetMode: telnet });
      assert(result.ok, result.errors?.join("; "));
      assertEqual(result.plan.managementTasks.join(","), [expected.http[http], expected.telnet[telnet]].filter(Boolean).join(","));
    }
    assert(!api.createPollingPlan(state, { ...base, te20HttpMode: "open", mode: "filters" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20HttpMode: "open", te20AnswerMode: "manual" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20TelnetMode: "close", disableInsecureManagementServices: true }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, { ...base, te20HttpMode: "open" }).ok);
  });

  test("Автообновление TE20 по умолчанию не меняется и отключается отдельной задачей", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-02T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    const unchanged = api.createPollingPlan(state, { ...base, te20AutoUpdateMode: "" });
    assert(unchanged.ok, unchanged.errors?.join("; "));
    assertEqual(unchanged.plan.managementTasks.join(","), "");
    const disable = api.createPollingPlan(state, { ...base, te20AutoUpdateMode: "disable" });
    assert(disable.ok, disable.errors?.join("; "));
    assertEqual(disable.plan.managementTasks.join(","), "disable_te20_auto_update");
    assert(!api.createPollingPlan(state, { ...base, te20AutoUpdateMode: "disable", mode: "filters" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20AutoUpdateMode: "disable", te20HttpMode: "close" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20AutoUpdateMode: "disable", te20AnswerMode: "manual" }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, { ...base, te20AutoUpdateMode: "disable" }).ok);
  });

  test("SSH TE20 выбирается отдельно: не менять, включить или отключить", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-02T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    for (const [mode, expected] of [["", ""], ["enable", "set_te20_ssh_enabled"], ["disable", "set_te20_ssh_disabled"]]) {
      const result = api.createPollingPlan(state, { ...base, te20SshMode: mode });
      assert(result.ok, result.errors?.join("; "));
      assertEqual(result.plan.managementTasks.join(","), expected);
    }
    assert(!api.createPollingPlan(state, { ...base, te20SshMode: "enable", mode: "filters" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20SshMode: "disable", te20AutoUpdateMode: "disable" }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, { ...base, te20SshMode: "disable" }).ok);
  });

  test("NTP TE20 выбирает синхронизацию, режим и сервер без лишних записей", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-05T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    const unchanged = api.createPollingPlan(state, base);
    assert(unchanged.ok, unchanged.errors?.join("; "));
    assertEqual(unchanged.plan.managementTasks.join(","), "");
    const selected = api.createPollingPlan(state, { ...base, te20NtpEnabled: "enable", te20NtpMode: "manual", te20NtpServerMode: "set", te20NtpServerValue: "ntp.example.test" });
    assert(selected.ok, selected.errors?.join("; "));
    assertEqual(selected.plan.managementTasks.join(","), "set_te20_ntp_settings");
    assertEqual(JSON.stringify(selected.plan.ntpChanges), JSON.stringify({ enabled: true, mode: "manual", server: "ntp.example.test" }));
    assertEqual(api.buildPollingPlanExport(selected.state, selected.plan.id).payload.ntpChanges.server, "ntp.example.test");
    assert(!api.createPollingPlan(state, { ...base, te20NtpEnabled: "disable", te20NtpMode: "manual" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20NtpMode: "automatic", te20NtpServerMode: "set", te20NtpServerValue: "ntp.example.test" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20NtpServerMode: "set", te20NtpServerValue: "bad value" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20NtpEnabled: "enable", te20SshMode: "disable" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20NtpEnabled: "enable", mode: "filters" }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, { ...base, te20NtpEnabled: "enable" }).ok);
  });

  test("Питание TE20 выбирает только подтверждённые интервалы и явное время перезапуска", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", modelNormalized: "te20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-05T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    assertEqual(api.createPollingPlan(state, base).plan.managementTasks.join(","), "");
    const selected = api.createPollingPlan(state, { ...base, te20ShutdownRestart: "disable", te20SleepMinutes: "0", te20ScheduledRestart: "enable", te20RestartTime: "03:15" });
    assert(selected.ok, selected.errors?.join("; "));
    assertEqual(selected.plan.managementTasks.join(","), "set_te20_power_settings");
    assertEqual(JSON.stringify(selected.plan.powerChanges), JSON.stringify({ shutdownRestart: false, sleepMinutes: 0, scheduledRestart: true, restartHour: 3, restartMinute: 15 }));
    assertEqual(api.buildPollingPlanExport(selected.state, selected.plan.id).payload.powerChanges.restartHour, 3);
    for (const sleep of ["0", "1", "5", "10", "15", "30", "60"]) assert(api.createPollingPlan(state, { ...base, te20SleepMinutes: sleep }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20SleepMinutes: "7" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20ScheduledRestart: "enable" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20ScheduledRestart: "disable", te20RestartTime: "03:15" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20SleepMinutes: "0", te20SshMode: "disable" }).ok);
    assert(!api.createPollingPlan(state, { ...base, te20SleepMinutes: "0", mode: "filters" }).ok);
    const wrong = api.createDemoState();
    wrong.inventoryDevices = [{ ...state.inventoryDevices[0], modelRaw: "TE40", modelNormalized: "te40" }];
    wrong.srImports = state.srImports;
    assert(!api.createPollingPlan(wrong, { ...base, te20SleepMinutes: "0" }).ok);
  });

  test("Сбор логов выключен по умолчанию и метаданные импортируются без разбора содержимого", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE20", ipNormalized: "192.0.2.20", nameRaw: "Synthetic TE20", inCurrentSr: true }];
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    const base = { mode: "single_ip", ipAddress: "192.0.2.20", scheduledAt: "2026-11-05T12:00:00Z", intervalMinSeconds: 0, intervalMaxSeconds: 0, credentialsReady: true, credentialSourceSha256: "b".repeat(64) };
    const ordinary = api.createPollingPlan(state, base);
    assert(ordinary.ok, ordinary.errors?.join("; "));
    assertEqual(api.buildPollingPlanExport(ordinary.state, ordinary.plan.id).payload.collectLogs, false);
    const withLogs = api.createPollingPlan(state, { ...base, collectLogs: true });
    assert(withLogs.ok, withLogs.errors?.join("; "));
    assertEqual(api.buildPollingPlanExport(withLogs.state, withLogs.plan.id).payload.collectLogs, true);
    const logsOnly = api.createPollingPlan(state, { ...base, collectJson: false, collectLogs: true });
    assert(logsOnly.ok, logsOnly.errors?.join("; "));
    assertEqual(api.buildPollingPlanExport(logsOnly.state, logsOnly.plan.id).payload.collectJson, false);
    assert(!api.createPollingPlan(state, { ...base, collectJson: false, collectLogs: false }).ok);
    const xml = new TextEncoder().encode("<?xml version='1.0'?><LogModule><item>synthetic</item></LogModule>");
    const rows = api.buildDeviceLogImportRows([
      { name: "192.0.2.20.xml", relativePath: "logs/2026-11-05_12-00-00/192.0.2.20.xml", size: 9999999, lastModified: Date.UTC(2026, 10, 5), prefix: xml },
      { name: "archive.zip", relativePath: "logs/2026-11-05_12-00-00/archive.zip", size: 100, prefix: new Uint8Array([0x50, 0x4b, 3, 4]) },
      { name: "unknown.bin", relativePath: "logs/unknown.bin", size: 10, prefix: new Uint8Array([0, 1, 2]) }
    ], state);
    assertEqual(rows.summary.files, 3);
    assertEqual(rows.summary.bytes, 10000109);
    assertEqual(rows.rows[0].format, "Huawei TE XML");
    assertEqual(rows.rows[0].matchStatus, "Сопоставлено");
    assertEqual(rows.rows[0].runFolder, "2026-11-05_12-00-00");
    assertEqual(rows.rows[1].format, "ZIP (без распаковки)");
    assertEqual(rows.rows[2].format, "Неизвестный формат");
    const many = Array.from({ length: 1000 }, (_, index) => ({ name: "192.0.2.20.xml", relativePath: `logs/2026-11-05_12-00-00/run-${index}/192.0.2.20.xml`, size: 20, prefix: xml }));
    const started = Date.now();
    const bulk = api.buildDeviceLogImportRows(many, state);
    assertEqual(bulk.summary.files, 1000);
    assertEqual(bulk.summary.matched, 1000);
    assert(Date.now() - started < 2000, "Метаданные 1000 логов должны обрабатываться быстро");
    const ambiguous = api.createDemoState();
    ambiguous.inventoryDevices = [state.inventoryDevices[0], { ...state.inventoryDevices[0], id: "duplicate" }];
    assertEqual(api.buildDeviceLogImportRows([{ name: "192.0.2.20.xml", prefix: xml }], ambiguous).rows[0].matchStatus, "Неоднозначный IP");
    const recovery = pollingRecovery.create(api.buildPollingPlanExport(logsOnly.state, logsOnly.plan.id).payload, false, "2026-11-05T12:00:00Z");
    recovery.logFolderName = "2026-11-05_12-00-00";
    assertEqual(pollingRecovery.validate(recovery).plan.collectJson, false);
  });

  if(typeof require==="function")test("Shut down: инициатор не ограничивает известные форматы, а перепроверка возобновляется по версии правил",async()=>{
    await require("./scripts/test-vcs-shutdown").run({quiet:true});
  });

  test("Архив Polycom TGZ импортируется как метаданные точной модели без разбора событий", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [300, 310, 500, 700].map((number, index) => ({ id: `polycom-${number}`, inCurrentSr: true,
      category: "vcs", manufacturerRaw: "Polycom", manufacturerNormalized: "polycom",
      modelRaw: `RealPresence Group ${number}`, ipNormalized: `192.0.2.${index + 30}`, nameRaw: `Synthetic Group ${number}` }));
    const gzip = new Uint8Array([0x1f, 0x8b, 0x08, 0, 1, 2]);
    const entries = state.inventoryDevices.map((device) => ({ name: `${device.ipNormalized}.tgz`,
      relativePath: `logs/2026-11-15_10-00-00/${device.ipNormalized}.tgz`, size: 100,
      lastModified: Date.UTC(2026, 10, 15), prefix: gzip }));
    const rows = api.buildDeviceLogImportRows(entries, state);
    assertEqual(rows.summary.matched, 4);
    assert(rows.rows.every((row) => row.format === "Polycom Group TGZ" && row.matchStatus === "Сопоставлено"));
    assertEqual(rows.rows[0].runFolder, "2026-11-15_10-00-00");
    assertEqual(api.classifyDeviceLogPrefix(gzip, "sample.tgz"), "TGZ (без распаковки)");
    const bad = api.buildDeviceLogImportRows([{ ...entries[0], prefix: new Uint8Array([0, 1, 2]) }], state);
    assertEqual(bad.rows[0].format, "Неизвестный формат");
    const wrongName = api.buildDeviceLogImportRows([{ ...entries[0], name: "192.0.2.30-extra.tgz" }], state);
    assertEqual(wrongName.rows[0].matchStatus, "IP не указан");
    const ambiguous = { ...state, inventoryDevices: [state.inventoryDevices[0], { ...state.inventoryDevices[0], id: "duplicate" }] };
    assertEqual(api.buildDeviceLogImportRows([entries[0]], ambiguous).rows[0].matchStatus, "Неоднозначный IP");
    const wrongModel = { ...state, inventoryDevices: [{ ...state.inventoryDevices[0], modelRaw: "HDX 7000" }] };
    assertEqual(api.buildDeviceLogImportRows([entries[0]], wrongModel).rows[0].format, "TGZ (без распаковки)");
    assertEqual(api.buildHuaweiTeLogEventIndex([{ row: rows.rows[0], scan: { ok: true, markers: [] } }], state).events.length, 0);
    assertEqual(api.buildHuawei310LogEventIndex([{ row: rows.rows[0], scan: { ok: true, markers: [] } }], state).events.length, 0);
    assertEqual(api.buildHuawei300LogEventIndex([{ row: rows.rows[0], scan: { ok: true, markers: [] } }], state).events.length, 0);
  });

  test("Лог Huawei TE различает подтверждённый reboot, выключение и неизвестный запуск", async () => {
    const log = [
      "<?xml version='1.0' encoding='UTF-8'?>", "<LogModule>",
      "[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 101 Synthetic System start: boot time",
      "[Debug][Main] 2026-01-01 10:00:02 LOG_MOD_MC 102 Is normal terminal reboot",
      "[Debug][Main] 2026-01-01 10:00:02 LOG_MOD_MC 103 Is normal terminal reboot",
      "[Debug][Main] 2026-01-02 11:00:00 LOG_MOD_BSP 104 Terminal powered off",
      "[Debug][Main] 2026-01-03 12:00:00 LOG_MOD_MC 105 Synthetic System start: boot time",
      "[Debug][Main] 2026-01-03 12:00:00 LOG_MOD_RC 106 Terminal power status changed",
      "bad <tag & invalid XML", "</LogModule>"
    ].join("\n");
    const scanned = teLogEvents.scanText(log);
    assert(scanned.ok);
    const events = teLogEvents.deriveEvents(scanned.markers);
    assertEqual(events.filter((event) => event.kind === "confirmed_reboot").length, 1);
    assertEqual(events.filter((event) => event.kind === "power_off").length, 1);
    assertEqual(events.filter((event) => event.kind === "unknown_start").length, 0);
    assertEqual(events.filter((event) => event.kind === "start_after_shutdown").length, 1);
    assertEqual(events.find((event) => event.kind === "confirmed_reboot").markerLineNumbers.length, 2);
    assertEqual(teLogEvents.parseEventLine("[Debug][Main] 2026-02-30 10:00:00 LOG_MOD_MC 9 System start", 1), null);
    const file = typeof Blob === "function" ? new Blob([log]) : { size: log.length, slice: (start, end) => ({ arrayBuffer: async () => new TextEncoder().encode(log.slice(start, end)).buffer }) };
    assertEqual(teLogEvents.deriveEvents((await teLogEvents.scanFile(file)).markers).length, 3);
  });

  test("CloudLink 300: запуск и часовая пауза не становятся подтверждённой перезагрузкой", async () => {
    const header = "<?xml version='1.0'?><LogModule>\n";
    const line = (at, module, message) => `[${at}.000+03:00][Info][System] ${module} 7 ${message}\n`;
    const xml = header + line("2026-01-01 09:00:00", "LOG_MOD_MC", "Other activity")
      + line("2026-01-01 10:05:00", "LOG_MOD_MC", "System:System boot; component restart; reboot")
      + "</LogModule>";
    const scan = huawei300LogEvents.scanText(xml);
    assert(scan.ok);
    assertEqual(scan.markers.length, 1);
    assertEqual(scan.bootGaps[0].gapSeconds, 65 * 60);
    assertEqual(huawei300LogEvents.deriveEvents(scan.markers)[0].kind, "unknown_start");
    assertEqual((await huawei300LogEvents.scanFile(new Blob([xml]))).markers.length, 1);
    assertEqual(huawei300LogEvents.scanText(xml.replace("</LogModule>", "")).reason, "incomplete_log");
    assertEqual(huawei300LogEvents.scanText(header + line("2026-02-30 10:00:00", "LOG_MOD_MC", "System boot") + "</LogModule>").markers.length, 0);
    assertEqual(huawei300LogEvents.scanText(header + line("2026-01-01 10:00:00", "LOG_MOD_WEB", "System boot") + "</LogModule>").markers.length, 0);
    assertEqual(huawei300LogEvents.scanText("<?xml version='1.0'?><Other/> ").ok, false);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [
      { id: "bar300-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Bar 300", ipNormalized: "192.0.2.30", inCurrentSr: true },
      { id: "box300-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 300", ipNormalized: "192.0.2.32", inCurrentSr: true },
      { id: "box600-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 600", ipNormalized: "192.0.2.60", inCurrentSr: true }
    ];
    const row = (id, ip, path) => ({ path, ip, format: "Huawei 300 XML", matchStatus: "Сопоставлено", deviceId: id });
    const entries = [
      { row: row("bar300-test", "192.0.2.30", "run1/192.0.2.30.xml"), scan },
      { row: row("bar300-test", "192.0.2.30", "run2/192.0.2.30.xml"), scan },
      { row: row("box300-test", "192.0.2.32", "run/192.0.2.32.xml"), scan },
      { row: row("box600-test", "192.0.2.60", "run/192.0.2.60.xml"), scan }
    ];
    const bar = api.buildHuawei300LogEventIndex(entries, state, "bar");
    const box = api.buildHuawei300LogEventIndex(entries, state, "box");
    assertEqual(bar.events.length, 1);
    assertEqual(bar.events[0].sources.length, 2);
    assertEqual(bar.coverage.confirmedReboots, 0);
    assertEqual(bar.coverage.powerOffs, 0);
    assertEqual(box.events.length, 2);
    assertEqual(box.validationStatus, "confirmed_user_validation");
    assert(box.events.every((event) => event.validationStatus === "confirmed_user_validation"), "Box event validation status must be confirmed");
    assert(box.events.some((event) => event.ruleVersion === "huawei-box300-log-v3"), "Box 300 rule version must remain model-specific");
    assert(box.events.some((event) => event.ruleVersion === "huawei-box600-log-v3"), "Box 600 rule version must remain model-specific");
    assert(!JSON.stringify(bar).includes("Other activity"));
    const barAnalytics = api.getHuaweiTeLogAnalytics(bar, state, { period: "all", logSilenceMinutes: "60" });
    const boxAnalytics = api.getHuaweiTeLogAnalytics(box, state, { period: "all", logSilenceMinutes: "60" });
    assertEqual(barAnalytics.groups.suspected_power_loss.count, 1);
    assertEqual(barAnalytics.groups.confirmed_reboot.count, 0);
    assertEqual(boxAnalytics.groups.suspected_power_loss.count, 2);
    assertEqual(api.getPowerDurationAnalytics(null, null, state, {}, barAnalytics).observedDevices, 1);
    assertEqual(api.getPowerHeatmapAnalytics(null, null, "suspected", barAnalytics).totalEvents, 1);
    assertEqual(api.getPowerDurationAnalytics(null, null, state, {}, barAnalytics, boxAnalytics).observedDevices, 3);
    assertEqual(api.getPowerHeatmapAnalytics(null, null, "suspected", barAnalytics, boxAnalytics).totalEvents, 3);
    const wrongIp = api.buildHuawei300LogEventIndex([{ row: row("bar300-test", "192.0.2.31", "run/wrong.xml"), scan }], state);
    assertEqual(wrongIp.events.length, 0);
    const ambiguous = api.buildHuawei300LogEventIndex([{ row: { ...row("bar300-test", "192.0.2.30", "run/ambiguous.xml"), matchStatus: "Неоднозначный IP" }, scan }], state);
    assertEqual(ambiguous.events.length, 0);
    const imported = api.buildDeviceLogImportRows([{ name: "192.0.2.30.xml", relativePath: "run/192.0.2.30.xml", size: xml.length, prefix: new TextEncoder().encode(xml.slice(0, 2048)) }], state);
    assertEqual(imported.rows[0].format, "Huawei 300 XML");
  });

  test("Bar 300: отдельная web-команда выключения отделена от перезагрузки", () => {
    const line = (at, module, message) => `[${at}.000+03:00][Info][System] ${module} 7 ${message}\n`;
    const xml = "<?xml version='1.0'?><LogModule>\n"
      + line("2026-11-15 14:52:23", "LOG_MOD_MC", "System:System boot success")
      + line("2026-11-15 14:57:45", "LOG_MOD_WEB", "User web user shut down terminal")
      + line("2026-11-15 14:59:23", "LOG_MOD_MC", "System reboot")
      + line("2026-11-15 14:59:24", "LOG_MOD_MC", "System:System boot success")
      + "</LogModule>";
    const scan = huawei300LogEvents.scanText(xml);
    assert(scan.ok);
    assertEqual(scan.markers.filter((item) => item.kind === "web_shutdown_command").length, 1);
    const derived = huawei300LogEvents.deriveEvents(scan.markers);
    assertEqual(derived.filter((item) => item.kind === "power_off").length, 1);
    assertEqual(derived.filter((item) => item.kind === "start_after_shutdown").length, 1);
    assertEqual(derived.filter((item) => item.kind === "confirmed_reboot").length, 0);
    assertEqual(derived.filter((item) => item.kind === "unknown_start").length, 1);
    const failed = huawei300LogEvents.scanText(xml.replace("shut down terminal", "shut down terminal failed"));
    assertEqual(huawei300LogEvents.deriveEvents(failed.markers).filter((item) => item.kind === "power_off").length, 0);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [
      { id: "bar300-action", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Bar 300", ipNormalized: "192.0.2.30", inCurrentSr: true },
      { id: "box300-action", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 300", ipNormalized: "192.0.2.32", inCurrentSr: true },
      { id: "box600-action", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 600", ipNormalized: "192.0.2.60", inCurrentSr: true }
    ];
    const rows = [
      { row: { path: "first/192.0.2.30.xml", ip: "192.0.2.30", format: "Huawei 300 XML", matchStatus: "Сопоставлено", deviceId: "bar300-action" }, scan },
      { row: { path: "second/192.0.2.30.xml", ip: "192.0.2.30", format: "Huawei 300 XML", matchStatus: "Сопоставлено", deviceId: "bar300-action" }, scan },
      { row: { path: "first/192.0.2.32.xml", ip: "192.0.2.32", format: "Huawei 300 XML", matchStatus: "Сопоставлено", deviceId: "box300-action" }, scan },
      { row: { path: "first/192.0.2.60.xml", ip: "192.0.2.60", format: "Huawei 300 XML", matchStatus: "Сопоставлено", deviceId: "box600-action" }, scan }
    ];
    const bar = api.buildHuawei300LogEventIndex(rows, state, "bar");
    const box = api.buildHuawei300LogEventIndex(rows, state, "box");
    assertEqual(bar.coverage.powerOffs, 1);
    assertEqual(bar.coverage.startsAfterShutdown, 1);
    assertEqual(bar.coverage.confirmedReboots, 0);
    assertEqual(bar.events.find((item) => item.kind === "power_off").sources.length, 2);
    assert(!JSON.stringify(bar).includes("User web user"));
    const barAnalytics = api.getHuaweiTeLogAnalytics(bar, state, { period: "all" });
    const boxAnalytics = api.getHuaweiTeLogAnalytics(box, state, { period: "all" });
    assertEqual(barAnalytics.groups.power_off.count, 1);
    assertEqual(barAnalytics.groups.start_after_shutdown.count, 1);
    assertEqual(barAnalytics.groups.suspected_power_loss.count, 0);
    assertEqual(api.getPowerHeatmapAnalytics(null, null, "confirmed", barAnalytics).totalEvents, 1);
    assertEqual(api.getPowerDurationAnalytics(null, null, state, {}, barAnalytics).observedDevices, 1);
    assertEqual(box.coverage.powerOffs, 2);
    assert(box.events.filter((item) => item.kind === "power_off").every((item) => item.validationStatus === "confirmed_user_validation"));
    assertEqual(api.getPowerDurationAnalytics(null, null, state, {}, barAnalytics, boxAnalytics).observedDevices, 3);
    assertEqual(api.getPowerHeatmapAnalytics(null, null, "confirmed", barAnalytics, boxAnalytics).totalEvents, 3);
  });

  test("Bar 310 считает только подтверждённую web-перезагрузку", async () => {
    const xml = ["<?xml version='1.0'?><LogModule>",
      "2026-01-01 10:00:00 Web user reboot terminal success; user restart",
      "2026-01-01 10:00:10 Component restart success",
      "2026-01-01 10:01:10 System boot",
      "2026-01-02 12:00:00 System boot",
      "2026-01-02 12:00:01 Component restart success",
      "2026-01-03 14:00:00 Web user shut down terminal",
      "</LogModule>"].join("\n");
    const scan = huawei310LogEvents.scanText(xml);
    assert(scan.ok);
    const events = huawei310LogEvents.deriveEvents(scan.markers);
    assertEqual(events.filter((item) => item.kind === "confirmed_reboot").length, 1);
    assertEqual(events.filter((item) => item.kind === "unknown_start").length, 1);
    assertEqual(events.filter((item) => item.kind === "power_off").length, 1);
    assertEqual(huawei310LogEvents.deriveEvents(huawei310LogEvents.scanText(xml.replace("success;", "failed;")).markers).filter((item) => item.kind === "confirmed_reboot").length, 0);
    const file = new Blob([xml]);
    assertEqual(huawei310LogEvents.deriveEvents((await huawei310LogEvents.scanFile(file)).markers).length, 3);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "bar310-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Bar 310", ipNormalized: "192.0.2.31", inCurrentSr: true }];
    const row = (path) => ({ path, ip: "192.0.2.31", format: "Huawei 310 XML", matchStatus: "Сопоставлено", deviceId: "bar310-test" });
    const index = api.buildHuawei310LogEventIndex([{ row: row("first.xml"), scan }, { row: row("second.xml"), scan }], state);
    assertEqual(index.coverage.confirmedReboots, 1);
    assertEqual(index.coverage.unknownStarts, 1);
    assertEqual(index.coverage.powerOffs, 1);
    assertEqual(index.coverage.startsAfterShutdown, 0);
    assertEqual(index.events.find((item) => item.kind === "confirmed_reboot").sources.length, 2);
    assert(!JSON.stringify(index).includes("Web user"), "Сырые сообщения не должны попадать в индекс");
    const imported = api.buildDeviceLogImportRows([{ name: "192.0.2.31.xml", relativePath: "run/192.0.2.31.xml", size: file.size, prefix: new TextEncoder().encode(xml.slice(0, 2048)) }], state);
    assertEqual(imported.rows[0].format, "Huawei 310 XML");
    state.inventoryDevices[0].modelRaw = "Box 310";
    assertEqual(api.buildHuawei310LogEventIndex([{ row: row("box.xml"), scan }], state).coverage.boxFiles, 1);
  });

  test("Bar 310 разделяет перезагрузку и выключение с пульта ДУ", () => {
    const head = "<?xml version='1.0'?><LogModule>\n";
    const remote = (at) => `${at} Remote control power button\n`;
    const boot = (at) => `${at} System boot\n`;
    const shutdown = (at) => `${at} User shut down terminal\n`;
    const log = head + remote("2026-01-01 10:00:00") + remote("2026-01-01 10:00:14") + boot("2026-01-01 10:01:00")
      + remote("2026-01-02 11:00:00") + shutdown("2026-01-02 11:00:04") + boot("2026-01-02 11:01:20") + "</LogModule>";
    const events = huawei310LogEvents.deriveEvents(huawei310LogEvents.scanText(log).markers);
    assertEqual(events.filter((item) => item.kind === "confirmed_reboot" && item.method === "remote_control").length, 1);
    assertEqual(events.filter((item) => item.kind === "power_off" && item.method === "remote_control").length, 1);
    assertEqual(events.filter((item) => item.kind === "start_after_shutdown").length, 1);
    assertEqual(events.find((item) => item.kind === "confirmed_reboot").markerLineNumbers.length, 2);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "remote-bar", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Bar 310", ipNormalized: "192.0.2.31", inCurrentSr: true }];
    const index = api.buildHuawei310LogEventIndex([{ row: { path: "run/192.0.2.31.xml", ip: "192.0.2.31", format: "Huawei 310 XML", matchStatus: "Сопоставлено", deviceId: "remote-bar" }, scan: huawei310LogEvents.scanText(log) }], state);
    assertEqual(index.events.find((item) => item.kind === "confirmed_reboot").actionMethod, "remote_control");
    assertEqual(index.events.find((item) => item.kind === "power_off").actionMethod, "remote_control");
    assertEqual(index.coverage.confirmedReboots, 1);
    assertEqual(index.coverage.powerOffs, 1);
    assertEqual(index.coverage.startsAfterShutdown, 1);
    const single = huawei310LogEvents.deriveEvents(huawei310LogEvents.scanText(head + remote("2026-01-03 12:00:00") + boot("2026-01-03 12:01:00")).markers);
    assertEqual(single.filter((item) => item.kind === "confirmed_reboot").length, 0);
    const tooFar = huawei310LogEvents.deriveEvents(huawei310LogEvents.scanText(head + remote("2026-01-04 12:00:00") + remote("2026-01-04 12:01:00") + boot("2026-01-04 12:02:00")).markers);
    assertEqual(tooFar.filter((item) => item.kind === "confirmed_reboot").length, 0);
    const notRemote = huawei310LogEvents.deriveEvents(huawei310LogEvents.scanText(head + shutdown("2026-01-05 12:00:00") + boot("2026-01-05 12:01:00")).markers);
    assertEqual(notRemote.filter((item) => item.kind === "power_off").length, 1);
    assertEqual(notRemote.find((item) => item.kind === "power_off").method,"unknown");
  });

  test("Box 310/610 после пользовательского подтверждения входят в модельную аналитику", () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [
      { id: "box310-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 310", ipNormalized: "192.0.2.31", inCurrentSr: true },
      { id: "box610-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Box 610", ipNormalized: "192.0.2.61", inCurrentSr: true }
    ];
    const xml = "<?xml version='1.0'?><LogModule>\n2026-01-01 10:00:00 Web user reboot terminal success\n2026-01-01 10:01:00 System boot\n2026-01-02 11:00:00 Web user shut down terminal\n2026-01-02 12:00:00 System boot\n</LogModule>";
    const scan = huawei310LogEvents.scanText(xml);
    const rows = state.inventoryDevices.map((device) => ({ row: { path: `run/${device.ipNormalized}.xml`, ip: device.ipNormalized, format: "Huawei 310 XML", matchStatus: "Сопоставлено", deviceId: device.id }, scan }));
    const main = api.buildHuawei310LogEventIndex(rows, state);
    assertEqual(main.events.filter((item) => item.kind === "confirmed_reboot").length, 2);
    assertEqual(main.events.filter((item) => item.kind === "power_off").length, 2);
    assertEqual(main.coverage.boxFiles, 2);
    assert(main.events.every((item) => item.validationStatus === "confirmed_user_validation"));
    assert(main.events.some((item) => item.ruleVersion === "huawei-box310-log-v2"));
    assert(main.events.some((item) => item.ruleVersion === "huawei-box610-log-v2"));
    assert(!JSON.stringify(main).includes("Web user"));
    const boxAnalytics = api.getHuaweiTeLogAnalytics(main, state, { period: "all" });
    assertEqual(api.getPowerHeatmapAnalytics(null, boxAnalytics, "confirmed").totalEvents, 2);
    assertEqual(api.getPowerDurationAnalytics(null, boxAnalytics, state, {}).observedDevices, 2);
    const repeated = api.buildHuawei310LogEventIndex([...rows, { row: { ...rows[0].row, path: "second/192.0.2.31.xml" }, scan }], state);
    assertEqual(repeated.events.length, main.events.length);
    assertEqual(repeated.events.find((item) => item.deviceId === "box310-test" && item.kind === "confirmed_reboot").sources.length, 2);
    const wrongIp = api.buildHuawei310LogEventIndex([{ row: { ...rows[0].row, ip: "192.0.2.99" }, scan }], state);
    assertEqual(wrongIp.events.length, 0);
  });

  test("Bar 310: пауза перед неизвестным запуском остаётся низкодостоверной", () => {
    const header = "<?xml version='1.0'?><LogModule>\n";
    const log = header + "2026-01-01 09:00:00 Activity\n2026-01-01 09:01:00 Activity\n2026-01-01 10:05:00 Activity\n2026-01-01 10:06:00 System boot\n";
    const scan = huawei310LogEvents.scanText(log);
    assertEqual(scan.bootGaps.length, 1);
    assertEqual(scan.bootGaps[0].gapSeconds, 64 * 60);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "bar-gap", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "Bar 310", ipNormalized: "192.0.2.31", inCurrentSr: true }];
    const index = api.buildHuawei310LogEventIndex([{ row: { path: "run/192.0.2.31.xml", ip: "192.0.2.31", format: "Huawei 310 XML", matchStatus: "Сопоставлено", deviceId: "bar-gap" }, scan }], state);
    const analytics = api.getHuaweiTeLogAnalytics(index, state, { period: "all", logSilenceMinutes: "60" });
    assertEqual(analytics.groups.suspected_power_loss.count, 1);
    assertEqual(analytics.groups.confirmed_reboot.count, 0);
    assertEqual(api.getHuaweiTeLogAnalytics(index, state, { period: "all", logSilenceMinutes: "120" }).groups.suspected_power_loss.count, 0);
  });

  test("Диаграмма питания использует 100% выбранных устройств и непересекающиеся интервалы", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [
      { id: "a", inCurrentSr: true, category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE20" },
      { id: "b", inCurrentSr: true, category: "vcs", manufacturerRaw: "Huawei", modelRaw: "Bar 310" },
      { id: "c", inCurrentSr: true, category: "controller", manufacturerRaw: "Extron", modelRaw: "IPCP Pro 250" },
      { id: "d", inCurrentSr: true, category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE40" }
    ];
    const suspected = (deviceId, seconds) => ({ kind: "suspected_power_loss", deviceId, seconds, silenceGap: { seconds }, estimatedAt: "2026-01-02T00:00:00.000Z", deviceName: deviceId, model: "TE20", ip: "192.0.2.31" });
    const te = { valid: true, stale: false, groups: { suspected_power_loss: { events: [suspected("a", 3600), suspected("a", 4000)] }, power_off: { events: [{ kind: "power_off", deviceId: "d", estimatedAt: "2026-01-01T00:00:00.000Z", deviceName: "d", model: "TE40", ip: "192.0.2.40" }] }, unknown_start: { events: [{ kind: "unknown_start", deviceId: "d", estimatedAt: "2026-01-01T02:00:00.000Z" }] } } };
    const bar = { valid: true, stale: false, groups: { suspected_power_loss: { events: [suspected("b", 366 * 86400)] } } };
    const all = api.getPowerDurationAnalytics(te, bar, state, {});
    assertEqual(all.totalDevices, 4);
    assertEqual(all.observedDevices, 3);
    assertEqual(all.withoutMeasuredGap, 1);
    assertEqual(all.buckets.reduce((sum, item) => sum + item.count, 0), 3);
    assertEqual(all.buckets.find((item) => item.id === "over_year").count, 1);
    assertEqual(all.buckets.find((item) => item.id === "day").count, 2);
    assertEqual(api.getPowerDurationAnalytics(te, bar, state, { manufacturer: "Huawei" }).totalDevices, 3);
  });

  test("Диаграмма питания на большом журнале не ищет следующий запуск квадратично", () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "many-events", inCurrentSr: true, category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE40" }];
    const count = 5000;
    const startAt = Date.UTC(2026, 0, 1);
    const event = (kind, index, offset) => ({ kind, deviceId: "many-events",
      estimatedAt: new Date(startAt + index * 120000 + offset).toISOString(), deviceName: "Synthetic TE40",
      model: "TE40", ip: "192.0.2.40" });
    const analytics = { valid: true, stale: false, groups: {
      power_off: { events: Array.from({ length: count }, (_, index) => event("power_off", index, 0)) },
      unknown_start: { events: Array.from({ length: count }, (_, index) => event("unknown_start", index, 60000)) }
    } };
    const started = performance.now();
    const result = api.getPowerDurationAnalytics(analytics, null, state, {});
    const elapsed = performance.now() - started;
    assertEqual(result.observedDevices, 1);
    assertEqual(result.buckets.find((bucket) => bucket.id === "hour").count, 1);
    assert(elapsed < 650, `Поиск 10 000 событий занял ${Math.round(elapsed)} мс`);
  });

  test("Восемь интервалов питания имеют непересекающиеся границы и стартуют с более года", () => {
    const state = api.createDemoState();
    const seconds = [1800, 4000, 90000, 700000, 3000000, 8000000, 16000000, 32000000];
    state.inventoryDevices = seconds.map((_, number) => ({ id: `duration-${number}`, inCurrentSr: true, category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE40" }));
    const events = seconds.map((value, number) => ({ kind: "suspected_power_loss", deviceId: `duration-${number}`, silenceGap: { seconds: value }, estimatedAt: "2026-01-01T00:00:00.000Z", deviceName: `Synthetic ${number}`, model: "TE40", ip: `192.0.2.${number + 10}` }));
    const data = api.getPowerDurationAnalytics({ valid: true, stale: false, groups: { suspected_power_loss: { events } } }, null, state, {});
    assertEqual(data.totalDevices, 8);
    assertEqual(data.buckets.length, 8);
    assert(data.buckets.every((item) => item.count === 1));
    assertEqual(data.buckets.at(-1).id, "over_year");
    if (typeof require === "function") assert(require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8").includes('powerDurationBucket: "over_year"'));
  });

  test("Тепловая карта считает уникальные устройства по дням и часам и разделяет достоверность", () => {
    const event = (deviceId, at, kind, path) => ({ kind, deviceId, deviceName: `Synthetic ${deviceId}`, model: "TE40", ip: "192.0.2.40", locationName: "Synthetic location", address: "Synthetic address", deviceLocalTime: at, sources: [{ path, line: 7 }] });
    const te = { valid: true, stale: false, groups: { power_off: { events: [
      event("a", "2026-01-05 10:01:00", "power_off", "one.xml"),
      event("a", "2026-01-05 10:01:00", "power_off", "duplicate.xml"),
      event("a", "2026-01-05 10:42:00", "power_off", "two.xml"),
      event("b", "2026-01-05 10:05:00", "power_off", "three.xml")
    ] }, suspected_power_loss: { events: [event("c", "2026-01-06 11:00:00", "suspected_power_loss", "four.xml")] } } };
    const bar = { valid: true, stale: false, groups: { power_off: { events: [event("d", "2026-01-05 10:15:00", "power_off", "bar.xml")] } } };
    const confirmed = api.getPowerHeatmapAnalytics(te, bar, "confirmed");
    const monday10 = confirmed.cells[10];
    assertEqual(monday10.day, 0);
    assertEqual(monday10.hour, 10);
    assertEqual(monday10.count, 3);
    assertEqual(monday10.eventCount, 4);
    assertEqual(monday10.devices.get("a").count, 2);
    assertEqual(monday10.devices.get("a").sources.length, 3);
    assertEqual(confirmed.totalEvents, 4);
    assertEqual(confirmed.affectedDevices, 3);
    assertEqual(confirmed.maxCount, 3);
    const suspected = api.getPowerHeatmapAnalytics(te, bar, "suspected");
    assertEqual(suspected.cells[24 + 11].count, 1);
    assertEqual(suspected.totalEvents, 1);
    assertEqual(suspected.cells[10].count, 0);
    const stale = api.getPowerHeatmapAnalytics({ ...te, stale: true }, null, "confirmed");
    assertEqual(stale.totalEvents, 0);
  });

  test("Длинная пауза перед запуском остаётся лишь кандидатом отключения питания", () => {
    const header = "<?xml version='1.0'?><LogModule>\n";
    const activity = (time) => `[Debug][Main] ${time} LOG_MOD_AUDIO 9 Synthetic activity\n`;
    const boot = "[Debug][Main] 2026-01-01 10:06:00 LOG_MOD_MC 10 Synthetic System start: boot time\n";
    const scanned = teLogEvents.scanText(header + activity("2026-01-01 09:00:00") + activity("2026-01-01 09:01:00") + activity("2026-01-01 10:05:00") + boot);
    assert(scanned.ok);
    assertEqual(scanned.bootGaps.length, 1);
    assertEqual(scanned.bootGaps[0].gapSeconds, 64 * 60);
    assertEqual(scanned.bootGaps[0].knownAction, false);
    const withOff = teLogEvents.scanText(header + activity("2026-01-01 09:00:00") + "[Debug][Main] 2026-01-01 09:01:00 LOG_MOD_BSP 11 Terminal powered off\n" + activity("2026-01-01 10:05:00") + boot);
    assertEqual(withOff.bootGaps[0].knownAction, true);
    const withClockJump = teLogEvents.scanText(header + activity("2000-01-01 09:00:00") + activity("2026-01-01 10:05:00") + boot);
    assertEqual(withClockJump.bootGaps[0].clockAnomalyOrLongGap, true);
    const yearly = teLogEvents.scanText(header + activity("2025-01-01 09:00:00") + activity("2026-01-01 10:05:00") + boot);
    assert(yearly.bootGaps[0].gapSeconds > 365 * 86400);
    assertEqual(yearly.bootGaps[0].clockAnomalyOrLongGap, false);
  });

  test("Предполагаемое отключение питания отделено от подтверждённых событий и зависит от порога", () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "te40-gap", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE40", ipNormalized: "192.0.2.40", inCurrentSr: true }];
    const header = "<?xml version='1.0'?><LogModule>\n";
    const activity = (time) => `[Debug][Main] ${time} LOG_MOD_AUDIO 9 Synthetic activity\n`;
    const boot = "[Debug][Main] 2026-01-01 10:06:00 LOG_MOD_MC 10 Synthetic System start: boot time\n";
    const row = (path) => ({ path, ip: "192.0.2.40", format: "Huawei TE XML", matchStatus: "Сопоставлено", deviceId: "te40-gap" });
    const scan = teLogEvents.scanText(header + activity("2026-01-01 09:01:00") + activity("2026-01-01 10:05:00") + boot);
    const index = api.buildHuaweiTeLogEventIndex([{ row: row("first.xml"), scan }, { row: row("second.xml"), scan }], state);
    const result = api.getHuaweiTeLogAnalytics(index, state, { period: "all", logSilenceMinutes: "60" });
    assertEqual(result.groups.suspected_power_loss.count, 1);
    assertEqual(result.groups.suspected_power_loss.events[0].confidence, "low");
    assertEqual(result.groups.confirmed_reboot.count, 0);
    assertEqual(result.groups.power_off.count, 0);
    assertEqual(api.getHuaweiTeLogAnalytics(index, state, { period: "all", logSilenceMinutes: "120" }).groups.unknown_start.count, 1);
    assertEqual(api.getHuaweiTeLogAnalytics(index, state, { period: "all", logSilenceMinutes: "120" }).groups.suspected_power_loss.count, 0);
    const withOff = teLogEvents.scanText(header + "[Debug][Main] 2026-01-01 09:01:00 LOG_MOD_BSP 11 Terminal powered off\n" + activity("2026-01-01 10:05:00") + boot);
    const offIndex = api.buildHuaweiTeLogEventIndex([{ row: row("off.xml"), scan: withOff }], state);
    assertEqual(api.getHuaweiTeLogAnalytics(offIndex, state, { period: "all" }).groups.suspected_power_loss.count, 0);
    const noBoot = api.buildHuaweiTeLogEventIndex([{ row: row("idle.xml"), scan: teLogEvents.scanText(header + activity("2026-01-01 09:01:00") + activity("2026-01-01 10:05:00")) }], state);
    assertEqual(api.getHuaweiTeLogAnalytics(noBoot, state, { period: "all" }).groups.suspected_power_loss.count, 0);
  });

  test("TE20 имеет отдельную схему строк и не объявляет загрузку перезагрузкой", async () => {
    const log = [
      "<?xml version='1.0' encoding='UTF-8'?>", "<LogModule>",
      "[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 101 2048[A:111 B:222] Synthetic:System is boot successful",
      "[Info][Main] 2026-01-01 09:59:00 LOG_MOD_MC 102 2048[A:111 B:222] User command: reboot terminal",
      "[Debug][Main] 2026-01-02 12:00:00 LOG_MOD_MC 103 2048[A:111 B:222] Synthetic:System is boot successful",
      "</LogModule>"
    ].join("\n");
    const scanned = teLogEvents.scanText(log, { model: "te20" });
    assert(scanned.ok);
    assertEqual(scanned.markers.length, 2);
    assertEqual(teLogEvents.deriveEvents(scanned.markers).filter((item) => item.kind === "unknown_start").length, 2);
    assertEqual(teLogEvents.deriveEvents(scanned.markers).filter((item) => item.kind === "confirmed_reboot").length, 0);
    assertEqual(teLogEvents.scanText(log).markers.length, 0);
    const file = new Blob([log]);
    assertEqual((await teLogEvents.scanFile(file, { model: "te20" })).markers.length, 2);
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "te20-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE20", ipNormalized: "192.0.2.20", inCurrentSr: true }];
    const index = api.buildHuaweiTeLogEventIndex([{ row: { path: "run/192.0.2.20.xml", ip: "192.0.2.20", format: "Huawei TE XML", matchStatus: "Сопоставлено", deviceId: "te20-test" }, scan: scanned }], state);
    assertEqual(index.coverage.te20Files, 1);
    assertEqual(index.coverage.confirmedReboots, 0);
    assertEqual(index.coverage.powerOffs, 0);
    assertEqual(index.coverage.unknownStarts, 2);
    assertEqual(index.events[0].ruleVersion, teLogEvents.TE20_RULE_VERSION);
    const confirmedLog = log.replace("[Info][Main] 2026-01-01 09:59:00 LOG_MOD_MC 102 2048[A:111 B:222] User command: reboot terminal", "[Info][Main] 2026-01-01 09:59:32 LOG_MOD_WEB 102 2048[A:111 B:222] Web user reboots terminal");
    const confirmed = teLogEvents.deriveEvents(teLogEvents.scanText(confirmedLog, { model: "te20" }).markers);
    assertEqual(confirmed.filter((item) => item.kind === "confirmed_reboot").length, 1);
    assertEqual(confirmed.filter((item) => item.kind === "unknown_start").length, 1);
    assertEqual(confirmed.filter((item) => item.kind === "power_off").length, 0);
    const shutDown = "[Info][Main] 2026-01-03 11:58:00 LOG_MOD_WEB 104 2048[A:111 B:222] Web user shut down terminal";
    const powerOn = "[Debug][Main] 2026-01-03 12:00:00 LOG_MOD_MC 105 2048[A:111 B:222] Synthetic:System is boot successful";
    const offline = "[Info][Main] 2026-01-03 11:59:00 LOG_MOD_WEB 106 2048[A:111 B:222] Terminal OFFLINE";
    const powerCycle = confirmedLog.replace("</LogModule>", `${shutDown}\n${offline}\n${powerOn}\n</LogModule>`);
    const powerEvents = teLogEvents.deriveEvents(teLogEvents.scanText(powerCycle, { model: "te20" }).markers);
    assertEqual(powerEvents.filter((item) => item.kind === "power_off").length, 1);
    assertEqual(powerEvents.filter((item) => item.kind === "confirmed_reboot").length, 1);
    assertEqual(powerEvents.filter((item) => item.kind === "unknown_start").length, 1);
    assertEqual(powerEvents.filter((item) => item.kind === "start_after_shutdown").length, 1);
    const remoteShut = "[Info][Main] 2026-01-04 11:58:34 LOG_MOD_RC 107 2048[A:111 B:222] User shut down terminal via remote";
    const remoteBoot = "[Debug][Main] 2026-01-04 12:00:00 LOG_MOD_MC 108 2048[A:111 B:222] Synthetic:System is boot successful";
    const remoteLog = powerCycle.replace("</LogModule>", `${remoteShut}\n${remoteBoot}\n</LogModule>`);
    const remoteEvents = teLogEvents.deriveEvents(teLogEvents.scanText(remoteLog, { model: "te20" }).markers);
    assertEqual(remoteEvents.filter((item) => item.kind === "power_off").length, 2);
    assert(remoteEvents.some((item) => item.kind === "power_off" && item.method === "remote_control"));
    assertEqual(remoteEvents.filter((item) => item.kind === "confirmed_reboot").length, 1);
  });

  test("Импорт логов Huawei TE не смешивает IP и не удваивает события повторных выгрузок", () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.locations = [{ id: "location-test", name: "Synthetic room", address: "Synthetic address" }];
    state.inventoryDevices = [{ id: "te40-test", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE40", ipNormalized: "192.0.2.40", locationId: "location-test", inCurrentSr: true }];
    const head = "<?xml version='1.0'?><LogModule>\n";
    const start = "[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 101 Synthetic System start: boot time\n";
    const reboot = "[Debug][Main] 2026-01-01 10:00:02 LOG_MOD_MC 102 Is normal terminal reboot\n";
    const off = "[Debug][Main] 2026-01-02 11:00:00 LOG_MOD_BSP 103 Terminal powered off\n";
    const row = (path) => ({ path, ip: "192.0.2.40", format: "Huawei TE XML", matchStatus: "Сопоставлено", deviceId: "te40-test" });
    const index = api.buildHuaweiTeLogEventIndex([
      { row: row("run1/192.0.2.40.xml"), scan: teLogEvents.scanText(head + start + off) },
      { row: row("run2/192.0.2.40.xml"), scan: teLogEvents.scanText(head + start + reboot + off) },
      { row: { ...row("other.xml"), matchStatus: "Неоднозначный IP" }, scan: teLogEvents.scanText(head + start + reboot) }
    ], state);
    assertEqual(index.coverage.confirmedReboots, 1);
    assertEqual(index.coverage.powerOffs, 1);
    assertEqual(index.coverage.unknownStarts, 0);
    assertEqual(index.coverage.ambiguousFiles, 1);
    assertEqual(index.events.find((event) => event.kind === "confirmed_reboot").sources.length, 2);
    const analysis = api.getHuaweiTeLogAnalytics(index, state, { period: "all", model: "TE40" });
    assertEqual(analysis.groups.confirmed_reboot.count, 1);
    assertEqual(analysis.groups.power_off.byDate[0].label, "2026-01-02");
    assertEqual(analysis.groups.confirmed_reboot.topLocations[0].label, "Synthetic room");
    assert(api.getHuaweiTeLogAnalytics(index, { ...state, srImports: [{ rawSha256: "b".repeat(64) }] }, { period: "all" }).stale);
    assert(!JSON.stringify(index.events).includes("Synthetic System start"));
    const repeated = teLogEvents.scanText(head + start + reboot + off);
    const started = Date.now();
    const bulk = api.buildHuaweiTeLogEventIndex(Array.from({ length: 1000 }, (_, number) => ({ row: row(`run-${number}/192.0.2.40.xml`), scan: repeated })), state);
    assertEqual(bulk.coverage.confirmedReboots, 1);
    assertEqual(bulk.coverage.powerOffs, 1);
    assertEqual(bulk.events[0].sourceCount, 1000);
    assert(bulk.events.every((event) => event.sources.length <= 16), "Повторные источники должны иметь ограниченное число примеров");
    assert(Date.now() - started < 2000, "Повторные выгрузки не должны замедлять дедупликацию");
  });

  test("Повторные логи CloudLink 310/300 не раздувают доказательства события", () => {
    const variants = [
      { model: "Bar 310", format: "Huawei 310 XML", kind: "system_boot", build: (rows, state) => api.buildHuawei310LogEventIndex(rows, state) },
      { model: "Bar 300", format: "Huawei 300 XML", kind: "system_boot", build: (rows, state) => api.buildHuawei300LogEventIndex(rows, state, "bar") }
    ];
    for (const variant of variants) {
      const state = api.createDemoState();
      state.inventoryDevices = [{ id: "codec", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
        modelRaw: variant.model, ipNormalized: "192.0.2.31", inCurrentSr: true }];
      const scan = { ok: true, markers: [{ kind: variant.kind, localAt: "2026-01-01 10:00:00",
        timeMs: Date.UTC(2026, 0, 1, 10), lineNumber: 11 }], bootGaps: [] };
      const rows = Array.from({ length: 1000 }, (_, number) => ({ row: { path: `run-${number}/192.0.2.31.xml`,
        ip: "192.0.2.31", format: variant.format, matchStatus: "Сопоставлено", deviceId: "codec" }, scan }));
      const result = variant.build(rows, state);
      assertEqual(result.events.length, 1);
      assertEqual(result.events[0].sourceCount, 1000);
      assert(result.events[0].sources.length <= 16);
    }
  });

  test("Порционные Huawei scanner сообщают прогресс и допускают безопасную отмену", async () => {
    const body = "[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_AUDIO 9 Synthetic activity\n".repeat(40000);
    const file = new Blob(["<?xml version='1.0'?><LogModule>\n", body, "</LogModule>"]);
    for (const [parser, options] of [[teLogEvents, { model: "te40" }], [huawei310LogEvents, {}], [huawei300LogEvents, {}]]) {
      const progress = [];
      const scan = await parser.scanFile(file, { ...options, onProgress: (bytes, total) => progress.push([bytes, total]) });
      assert(scan.ok);
      assert(progress.length > 1);
      assertEqual(progress.at(-1)[0], file.size);
      assertEqual(progress.at(-1)[1], file.size);
      let cancelled = false;
      try {
        await parser.scanFile(file, { ...options, shouldCancel: () => true });
      } catch (error) { cancelled = error?.message === "log_scan_cancelled"; }
      assert(cancelled, "Отмена не должна возвращать частичный результат");
    }
  });

  if (typeof require === "function") test("Фоновый scanner возвращает те же события, что прямой разбор", async () => {
    const worker = require("./runtime/log-scan-worker.js");
    const log = "<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>";
    const file = new Blob([log]);
    const expected = await teLogEvents.scanFile(file, { model: "te40" });
    const progress = [];
    const actual = await worker.scanLogFile(file, "te", "te40", (done, total) => progress.push([done, total]));
    assertEqual(JSON.stringify(actual.markers), JSON.stringify(expected.markers));
    assertEqual(JSON.stringify(actual.coverage), JSON.stringify(expected.coverage));
    assertEqual(JSON.stringify(actual.bootGaps), JSON.stringify(expected.bootGaps));
    if (global.crypto?.subtle) {
      assert(/^[0-9a-f]{64}$/.test(actual.contentDigest));
      const changed = await worker.scanLogFile(new Blob([log.replace("Synthetic", "Changed  ")]), "te", "te40");
      assert(changed.contentDigest !== actual.contentDigest);
    }
    assertEqual(progress.at(-1)[0], file.size);
    assertEqual(progress.at(-1)[1], file.size);
    let rejected = false;
    try { await worker.scanLogFile(file, "unknown", "te40"); } catch { rejected = true; }
    assert(rejected);
  });

  if (typeof require === "function") test("Клиент логов использует Worker, отменяет его и сохраняет безопасный fallback", async () => {
    const clientApi = require("./runtime/log-scan-client.js");
    const workers = [];
    class FakeWorker {
      constructor() { this.terminated = false; workers.push(this); }
      postMessage(message) {
        queueMicrotask(() => {
          this.onmessage({ data: { type: "progress", taskId: message.taskId, done: message.file.size, total: message.file.size } });
          this.onmessage({ data: { type: "result", taskId: message.taskId, scan: { ok: true, markers: [] } } });
        });
      }
      terminate() { this.terminated = true; }
    }
    const progress = [];
    const client = clientApi.createLogScanClient({ WorkerCtor: FakeWorker, recycleAfter: 2,
      onProgress: (done, total) => progress.push([done, total]) });
    const file = new Blob(["synthetic"]);
    assert((await client.scan(file, "te", "te40")).ok);
    assert((await client.scan(file, "te", "te40")).ok);
    assertEqual(workers.length, 1);
    assert(workers[0].terminated);
    assertEqual(progress.at(-1)[0], file.size);
    client.close();

    const fallback = clientApi.createLogScanClient({ WorkerCtor: class { constructor() { throw new Error("blocked"); } },
      parsers: { te: { scanFile: async (_file, options) => { await options.onProgress(9, 9); return { ok: true, markers: [] }; } } },
      onProgress: (done) => progress.push([done]) });
    assert((await fallback.scan(file, "te", "te40")).ok);
    fallback.cancel();
    let cancelled = false;
    try { await fallback.scan(file, "te", "te40"); } catch (error) { cancelled = error?.message === "log_scan_cancelled"; }
    assert(cancelled);
  });

  test("Импорт логов готовит новый индекс атомарно и отмена не меняет старый", async () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "te40", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
      modelRaw: "TE40", ipNormalized: "192.0.2.40", inCurrentSr: true }];
    const file = new Blob(["<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>"]);
    file.name = "192.0.2.40.xml";
    file.webkitRelativePath = "run/192.0.2.40.xml";
    file.lastModified = Date.UTC(2026, 0, 1);
    const oldIndex = { events: [{ id: "old-event" }], coverage: { files: 1 } };
    const progress = [];
    const ready = await api.prepareDeviceLogImport([file], state, {
      scanClient: { scan: (_file, kind) => { assertEqual(kind, "te"); return teLogEvents.scanFile(file, { model: "te40" }); }, close: () => {} },
      onProgress: (value) => progress.push(value)
    });
    assertEqual(ready.rows.length, 1);
    assertEqual(ready.indexes.te.events.length, 1);
    assert(progress.at(-1).processed === 1);
    assertEqual(oldIndex.events[0].id, "old-event");
    if (global.crypto?.subtle) {
      const hashed = await api.prepareDeviceLogImport([file], state);
      assert(/^[0-9a-f]{64}$/.test(hashed.registry[0].contentDigest));
      assertEqual(hashed.registry[0].digestAlgorithm, "sha256-chunk-merkle-v1");
    }
    let cancelled = false;
    try { await api.prepareDeviceLogImport([file], state, { shouldCancel: () => true }); }
    catch (error) { cancelled = error?.message === "log_import_cancelled"; }
    assert(cancelled);
    assertEqual(oldIndex.events[0].id, "old-event");
  });

  test("DB-first поток логов отдаёт индексы по файлу, не накапливая все события в UI", async () => {
    const state=api.createDemoState();
    state.srImports=[{rawSha256:"a".repeat(64)}];
    state.inventoryDevices=[{id:"te",category:"vcs",manufacturerRaw:"Huawei",modelRaw:"TE40",ipNormalized:"192.0.2.40"}];
    const files=["10","11","12"].map((hour)=>{
      const file=new Blob([`<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 ${hour}:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>`]);
      file.name="192.0.2.40.xml";file.webkitRelativePath=`run-${hour}/192.0.2.40.xml`;file.lastModified=Number(hour);return file;
    });
    let count=0;
    const result=await api.prepareDeviceLogImport(files,state,{
      scanClient:{scan:(file)=>teLogEvents.scanFile(file,{model:"te40"})},
      onEntry:async({indexes})=>{assertEqual(indexes.te.events.length,1);count+=indexes.te.events.length;}});
    assertEqual(count,3);
    assertEqual(result.indexes.te.events.length,0);
    assertEqual(result.rows.length,3);
  });

  test("Дозагрузка логов пропускает прежние файлы и добавляет только новые события", async () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64), status: "processed" }];
    state.inventoryDevices = [{ id: "te40", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
      modelRaw: "TE40", ipNormalized: "192.0.2.40", inCurrentSr: true }];
    const makeFile = (run, hour) => {
      const file = new Blob([`<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 ${hour}:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>`]);
      file.name = "192.0.2.40.xml";
      file.webkitRelativePath = `${run}/192.0.2.40.xml`;
      file.lastModified = Date.UTC(2026, 0, 1, Number(hour));
      return file;
    };
    const oldFile = makeFile("run-one", "10");
    const newFile = makeFile("run-two", "11");
    let scans = 0;
    const client = { scan: (file) => { scans += 1; return teLogEvents.scanFile(file, { model: "te40" }); }, close: () => {} };
    const first = await api.prepareDeviceLogImport([oldFile], state, { scanClient: client });
    assertEqual(first.indexes.te.events.length, 1);
    assertEqual(first.registry.length, 1);
    scans = 0;
    const added = await api.prepareDeviceLogImport([oldFile, newFile], state, { scanClient: client, existing: first });
    assertEqual(scans, 1);
    assertEqual(added.rows.length, 2);
    assertEqual(added.indexes.te.events.length, 2);
    assertEqual(added.registry.length, 2);
    scans = 0;
    const repeated = await api.prepareDeviceLogImport([oldFile, newFile], state, { scanClient: client, existing: added });
    assertEqual(scans, 0);
    assertEqual(repeated.indexes.te.events.length, 2);
    const changed = makeFile("run-one", "12");
    let incompleteRecheck = false;
    try { await api.prepareDeviceLogImport([changed], state, { scanClient: client, existing: added }); }
    catch (error) { incompleteRecheck = error?.message === "log_full_reimport_required"; }
    assert(incompleteRecheck, "Изменённый старый файл нельзя добавить поверх прежнего события без полной проверки");
    scans = 0;
    const rebuilt = await api.prepareDeviceLogImport([changed, newFile], state, { scanClient: client, existing: added });
    assertEqual(scans, 2);
    assertEqual(rebuilt.indexes.te.events.length, 2);
    assert(!rebuilt.indexes.te.events.some((event) => event.deviceLocalTime === "2026-01-01 10:00:00"));
    let preserved = false;
    try {
      await api.prepareDeviceLogImport([changed, newFile], state, { existing: added,
        scanClient: { scan: (file) => file.webkitRelativePath.startsWith("run-one")
          ? Promise.reject(new Error("synthetic read error")) : teLogEvents.scanFile(file, { model: "te40" }), close: () => {} } });
    } catch (error) { preserved = error?.message === "log_recheck_incomplete"; }
    assert(preserved, "Ошибка полного переанализа не должна удалять прежнее доказательство");
  });

  test("Продолжение импорта логов не читает тело уже записанного файла и сохраняет те же события", async () => {
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64) }];
    state.inventoryDevices = [{ id: "te40", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
      modelRaw: "TE40", ipNormalized: "192.0.2.40", inCurrentSr: true }];
    const files = ["10", "11", "12"].map((hour) => {
      const file = new Blob([ `<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 ${hour}:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>` ]);
      file.name = "192.0.2.40.xml"; file.webkitRelativePath = `data/${hour}/192.0.2.40.xml`; file.lastModified = Number(hour);
      return file;
    });
    const saved = new Map();
    const reads = [];
    let cancel = false;
    const checkpoint = {
      async list(scope) { return [...(saved.get(scope) || new Map()).keys()]; },
      async read(scope, number) { return saved.get(scope).get(number); },
      async write(scope, number, result) {
        if (!saved.has(scope)) saved.set(scope, new Map());
        saved.get(scope).set(number, JSON.parse(JSON.stringify(result)));
        cancel = true;
      }
    };
    const scanClient = { scan(file) { reads.push(file.lastModified); return teLogEvents.scanFile(file, { model: "te40" }); } };
    try {
      await api.prepareDeviceLogImport(files, state, { checkpoint, scanClient, shouldCancel: () => cancel });
      assert(false, "Ожидалась отмена");
    } catch (error) { assertEqual(error.message, "log_import_cancelled"); }
    assertEqual(JSON.stringify(reads), "[10]");
    reads.length = 0;
    const resume = await api.prepareDeviceLogImport(files, state, { checkpoint, scanClient });
    assertEqual(JSON.stringify(reads), "[11,12]");
    assertEqual(resume.recoveredFiles, 1);
    const clean = await api.prepareDeviceLogImport(files, state, { scanClient });
    assertEqual(JSON.stringify(resume.indexes), JSON.stringify(clean.indexes));
    assertEqual(JSON.stringify(resume.registry), JSON.stringify(clean.registry));
    reads.length = 0;
    files[0].lastModified = 99;
    const changed = await api.prepareDeviceLogImport(files, state, { checkpoint, scanClient });
    assertEqual(changed.recoveredFiles, 2);
    assert(reads.includes(99));
  });

  if (typeof require === "function") test("Два Worker сканируют ограниченно параллельно, прогресс считает реальные байты", async () => {
    const nav = Object.getOwnPropertyDescriptor(global, "navigator");
    const previousWorker = global.Worker;
    let active = 0, maximum = 0;
    const state = api.createDemoState();
    state.srImports = [{ rawSha256: "a".repeat(64) }];
    state.inventoryDevices = [{ id: "te", category: "vcs", manufacturerRaw: "Huawei", modelRaw: "TE40", ipNormalized: "192.0.2.40" }];
    const files = [0, 1, 2].map((id) => {
      const file = new Blob(["<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>"]);
      file.name = "192.0.2.40.xml"; file.webkitRelativePath = `run-${id}/192.0.2.40.xml`; file.lastModified = id;
      return file;
    });
    const progress = [];
    try {
      Object.defineProperty(global, "navigator", { value: { hardwareConcurrency: 4 }, configurable: true });
      global.Worker = class {
        postMessage(task) {
          active += 1; maximum = Math.max(maximum, active);
          setTimeout(async () => {
            const scan = await teLogEvents.scanFile(task.file, { model: task.model });
            this.onmessage({ data: { type: "progress", taskId: task.taskId, done: task.file.size, total: task.file.size } });
            active -= 1;
            this.onmessage({ data: { type: "result", taskId: task.taskId, scan } });
          }, 5);
        }
        terminate() {}
      };
      const result = await api.prepareDeviceLogImport(files, state, { onProgress: (value) => progress.push(value) });
      assertEqual(maximum, 2);
      assertEqual(result.rows.length, 3);
      assertEqual(progress.at(-1).physicalBytes, files.reduce((sum, file) => sum + file.size, 0));
      assert(progress.every((value) => value.bytesRead <= value.totalBytes));
    } finally {
      global.Worker = previousWorker;
      if (nav) Object.defineProperty(global, "navigator", nav); else delete global.navigator;
    }
  });

  test("Лог с ошибкой разбора повторно читается при следующей дозагрузке", async () => {
    const state = api.createDemoState();
    state.inventoryDevices = [{ id: "te40", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
      modelRaw: "TE40", ipNormalized: "192.0.2.40", inCurrentSr: true }];
    const file = new Blob(["<?xml version='1.0'?><LogModule>\n[Debug][Main] 2026-01-01 10:00:00 LOG_MOD_MC 10 Synthetic System start\n</LogModule>"]);
    file.name = "192.0.2.40.xml";
    file.webkitRelativePath = "run/192.0.2.40.xml";
    file.lastModified = Date.UTC(2026, 0, 1);
    const failed = await api.prepareDeviceLogImport([file], state, { scanClient: {
      scan: () => Promise.reject(new Error("synthetic read failure")), close: () => {} } });
    assertEqual(failed.rows[0].analysisStatus, "Ошибка разбора");
    let reads = 0;
    const retried = await api.prepareDeviceLogImport([file], state, { existing: failed, scanClient: {
      scan: () => { reads += 1; return teLogEvents.scanFile(file, { model: "te40" }); }, close: () => {} } });
    assertEqual(reads, 1);
    assertEqual(retried.indexes.te.events.length, 1);
    assertEqual(retried.indexes.te.coverage.files, 1);
    assertEqual(retried.indexes.te.coverage.invalidFiles, 0);
  });

  test("Импорт 5000 крупных файлов метаданных не удерживает полные тела", async () => {
    const state = api.createDemoState();
    const prefix = new Uint8Array([0x1f, 0x8b, 0x08]);
    let prefixReads = 0;
    const files = Array.from({ length: 5000 }, (_, index) => ({
      name: `${String(index).padStart(5, "0")}.tgz`,
      webkitRelativePath: `synthetic-run/${String(index).padStart(5, "0")}.tgz`,
      size: 80 * 1024 * 1024, lastModified: Date.UTC(2026, 0, 1),
      slice(start, end) {
        assertEqual(start, 0);
        assertEqual(end, 2048);
        prefixReads += 1;
        return { arrayBuffer: async () => Uint8Array.from(prefix).buffer };
      }
    }));
    const started = performance.now();
    const imported = await api.prepareDeviceLogImport(files, state, {
      scanClient: { scan: () => { throw new Error("Полное чтение TGZ не должно выполняться"); }, close: () => {} }
    });
    assertEqual(imported.summary.files, 5000);
    assertEqual(imported.registry.length, 5000);
    assertEqual(prefixReads, 5000);
    assertEqual(imported.indexes.te.events.length, 0);
    assert(performance.now() - started < 15000, "Метаданные 5000 файлов должны обрабатываться без полного чтения");
  });

  test("Новые JSON-опросы отбираются без чтения тела уже принятого файла", async () => {
    const prior = [{ sourceRelativePath: "run/192.0.2.31.json", sourceFileSize: 42,
      sourceFileLastModified: 1000, sourcePrefixSha256: "a".repeat(64) }];
    const files = [
      { relativePath: "run/192.0.2.31.json", size: 42, lastModified: 1000 },
      { relativePath: "run/192.0.2.32.json", size: 44, lastModified: 2000 }
    ];
    let prefixes = 0;
    const selected = await api.selectNewPollingFiles(files, prior, async (file) => {
      prefixes += 1;
      return file.relativePath.endsWith("31.json") ? "a".repeat(64) : "b".repeat(64);
    });
    assertEqual(selected.skipped.length, 1);
    assertEqual(selected.pending.length, 1);
    assertEqual(selected.pending[0].relativePath, "run/192.0.2.32.json");
    assertEqual(prefixes, 2);
  });

  test("Потоковые накопители событий эквивалентны пакетному построению индекса", () => {
    const cases = [
      { model: "TE40", format: "Huawei TE XML", marker: "system_start", make: api.createHuaweiTeLogEventIndex, build: api.buildHuaweiTeLogEventIndex },
      { model: "Bar 310", format: "Huawei 310 XML", marker: "system_boot", make: api.createHuawei310LogEventIndex, build: api.buildHuawei310LogEventIndex },
      { model: "Bar 300", format: "Huawei 300 XML", marker: "system_boot", make: (state) => api.createHuawei300LogEventIndex(state, "bar"), build: (entries, state) => api.buildHuawei300LogEventIndex(entries, state, "bar") }
    ];
    for (const item of cases) {
      const state = api.createDemoState();
      state.srImports = [{ rawSha256: "a".repeat(64) }];
      state.inventoryDevices = [{ id: "codec", category: "vcs", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei",
        modelRaw: item.model, ipNormalized: "192.0.2.31", inCurrentSr: true }];
      const scan = { ok: true, markers: [{ kind: item.marker, localAt: "2026-01-01 10:00:00",
        timeMs: Date.UTC(2026, 0, 1, 10), lineNumber: 7 }], bootGaps: [] };
      const entries = ["one", "two"].map((name) => ({ row: { path: `${name}/192.0.2.31.xml`, ip: "192.0.2.31",
        format: item.format, matchStatus: "Сопоставлено", deviceId: "codec" }, scan }));
      const expected = item.build(entries, state);
      const accumulator = item.make(state);
      for (const entry of entries) accumulator.add(entry);
      assertEqual(JSON.stringify(accumulator.finish()), JSON.stringify(expected));
    }
  });

  test("Кеш аналитики повторно использует неизменённые данные и сбрасывается по фильтру", () => {
    const state = api.createDemoState();
    const empty = { events: [], coverage: { files: 0 }, sourceSrSha256: null };
    const indexes = { te: empty, huawei310: empty, huawei300Bar: empty, huawei300Box: empty };
    const cache = api.createRebootAnalyticsCache();
    const first = cache.get(state, indexes, { period: "all" }, "power", "confirmed");
    const same = cache.get(state, indexes, { period: "all" }, "power", "confirmed");
    assert(first === same, "Неизменённая выборка не должна пересчитываться при открытии карточки");
    const switched = cache.get(state, indexes, { period: "all" }, "reboots", "confirmed");
    assert(switched.te === first.te && switched.main === first.main);
    const filtered = cache.get(state, indexes, { period: "all", model: "TE40" }, "power", "confirmed");
    assert(filtered !== first);
    const changedIndex = cache.get(state, { ...indexes, te: { ...empty } }, { period: "all" }, "power", "confirmed");
    assert(changedIndex !== first);
  });

  test("Терминалы ВКС «Учёт» сравниваются с событиями без смешения достоверности", () => {
    const state = api.createDemoState();
    state.locations = [{ id: "loc", name: "Synthetic room", address: "Synthetic address", vip: false }];
    state.inventoryDevices = [
      { id: "te", category: "vcs", modelRaw: "TE40", manufacturerRaw: "Huawei", nameRaw: "=Synthetic TE", domain: "A", equipmentOverallStatus: "Учёт", inCurrentSr: true, locationId: "loc", ipNormalized: "192.0.2.40" },
      { id: "box", category: "vcs", modelRaw: "Box 310", manufacturerRaw: "Huawei", nameRaw: "Synthetic Box", domain: "B", equipmentOverallStatus: "Учёт", inCurrentSr: true, locationId: "loc", ipNormalized: "192.0.2.41" },
      { id: "norm", category: "vcs", modelRaw: "TE20", manufacturerRaw: "Huawei", domain: "A", equipmentOverallStatus: "Норма", inCurrentSr: true, locationId: "loc" },
      { id: "poly", category: "vcs", modelRaw: "RealPresence Group 310", manufacturerRaw: "Polycom", domain: "A", equipmentOverallStatus: "Учёт", inCurrentSr: true, locationId: "loc" }
    ];
    const event = (deviceId, kind, time) => ({ id: `${deviceId}-${kind}-${time}`, deviceId, kind, deviceLocalTime: time,
      estimatedAt: time.replace(" ", "T") + ".000Z", sources: [{ path: "synthetic.xml", line: 7 }] });
    const source = { valid: true, stale: false, groups: {
      confirmed_reboot: { events: [event("te", "confirmed_reboot", "2026-01-01 10:00:00"), event("te", "confirmed_reboot", "2026-01-02 10:00:00"), event("norm", "confirmed_reboot", "2026-01-01 10:00:00")] },
      power_off: { events: [event("te", "power_off", "2026-01-03 11:00:00"), event("box", "power_off", "2026-01-04 11:00:00")] },
      suspected_power_loss: { events: [event("te", "suspected_power_loss", "2026-01-05 12:00:00")] }
    } };
    const result = api.getAccountedVcsAnalytics(state, [source], {});
    assertEqual(result.totalDevices, 3);
    assertEqual(result.rebootDevices, 1);
    assertEqual(result.rebootEvents, 2);
    assertEqual(result.powerConfirmedDevices, 2);
    assertEqual(result.powerSuspectedDevices, 1);
    assertEqual(result.rows.find((row) => row.deviceId === "poly").rebootCount, 0);
    assertEqual(result.topReboots[0].deviceId, "te");
    assertEqual(result.topPowerConfirmed.length, 2);
    assert(result.topPowerConfirmed.some((row) => row.deviceId === "box"));
    assertEqual(result.topPowerSuspected[0].deviceId, "te");
    assertEqual(result.topPowerSuspected[0].powerSuspectedCount, 1);
    const byDomain = api.getAccountedVcsAnalytics(state, [source], { domain: "A" });
    assertEqual(byDomain.totalDevices, 2);
    assertEqual(byDomain.powerConfirmedDevices, 1);
    const byModel = api.getAccountedVcsAnalytics(state, [source], { model: "TE40" });
    assertEqual(byModel.totalDevices, 1);
    assertEqual(byModel.powerConfirmedEvents, 1);
  });

  test("Отдельные XLSX по ВКС «Учёт» содержат числа и буквальный текст", () => {
    const row = { deviceId: "te", deviceName: "=1+1", model: "TE40", manufacturer: "Huawei", ip: "192.0.2.40",
      mac: "02:00:00:00:00:40", domain: "@example", vip: false, locationName: "Synthetic room", address: "Synthetic address",
      rebootCount: 2, powerConfirmedCount: 1, powerSuspectedCount: 1,
      firstReboot: "2026-01-01 10:00:00", lastReboot: "2026-01-02 10:00:00",
      firstPowerConfirmed: "2026-01-03 11:00:00", lastPowerConfirmed: "2026-01-03 11:00:00",
      firstPowerSuspected: "2026-01-04 12:00:00", lastPowerSuspected: "2026-01-04 12:00:00" };
    for (const kind of ["reboot", "power"]) {
      const output = api.buildAccountedVcsXlsx({ rows: [row, { ...row, deviceId: "none", rebootCount: 0, powerConfirmedCount: 0, powerSuspectedCount: 0 }] }, kind);
      assert(output.ok, output.errors?.join("; "));
      const workbook = global.XLSX.read(output.bytes, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      assertEqual(sheet.A2.v, "=1+1");
      assertEqual(sheet.A2.t, "s");
      assert(!sheet.A2.f);
      assertEqual(sheet.E2.t, "s");
      assert(sheet["!ref"]?.startsWith("A1:"));
      assert(!sheet.A3, "Устройства без события не должны попадать в выгрузку");
      const table = global.XLSX.utils.sheet_to_json(sheet, { header: 1 });
      assert(table[0].includes(kind === "reboot" ? "Основание" : "Достоверность"));
      assertEqual(table[0].includes("Перезагрузки"),kind==="reboot");
      assertEqual(table[0].includes("Штатные выключения"),kind==="power");
      assertEqual(table[0].includes("Предполагаемые паузы"),kind==="power");
      assert(String(table[1][kind === "reboot" ? 11 : 14]).includes(kind === "reboot" ? "Подтверждено" : "предположение"));
      assert(Object.values(sheet).some((cell) => cell?.t === "n" && cell.v === (kind === "reboot" ? 2 : 1)));
    }
  });

  test("Срез ВКС «Учёт» обрабатывает 5000 устройств и 100000 событий без квадратичного обхода", () => {
    const state = api.createDemoState();
    state.locations = [{ id: "loc", name: "Synthetic", address: "Synthetic address" }];
    state.inventoryDevices = Array.from({ length: 5000 }, (_, index) => ({ id: `device-${index}`, category: "vcs",
      equipmentOverallStatus: "Учёт", inCurrentSr: true, locationId: "loc", domain: index % 2 ? "B" : "A",
      nameRaw: `Device ${index}`, modelRaw: "TE40", manufacturerRaw: "Huawei" }));
    const events = Array.from({ length: 100000 }, (_, index) => ({ id: `event-${index}`, kind: "confirmed_reboot",
      deviceId: `device-${index % 5000}`, deviceLocalTime: `2026-01-${String(1 + Math.floor(index / 5000)).padStart(2, "0")} 10:00:00` }));
    const source = { valid: true, stale: false, groups: { confirmed_reboot: { events } } };
    const started = Date.now();
    const result = api.getAccountedVcsAnalytics(state, [source], { domain: "A" });
    assertEqual(result.totalDevices, 2500);
    assertEqual(result.rebootEvents, 50000);
    assertEqual(result.topReboots[0].rebootCount, 20);
    const map = api.getAccountedVcsHeatmap(result, "confirmed_reboot");
    assertEqual(map.cells.reduce((count, cell) => count + cell.events.length, 0), 50000);
    assert(Date.now() - started < 2000, "Срез и карта 100000 событий должны укладываться в 2 секунды");
  });

  if (typeof require === "function") test("Кольца, тепловая карта и XLSX ВКС «Учёт» имеют обработчики кликов", () => {
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    for (const marker of ["data-accounted-view", "data-accounted-device", "data-accounted-heatmap-cell",
      "data-accounted-heatmap-kind", "data-download-accounted", "currentAccountedAnalytics()"])
      assert(source.includes(marker), `Отсутствует обработчик ${marker}`);
  });

  test("Карта ВКС «Учёт» показывает уникальные устройства и отдельные события", () => {
    const event = (deviceId, time) => ({ deviceId, deviceLocalTime: time });
    const analytics = { eventsByKind: { confirmed_reboot: [event("a", "2026-01-05 10:01:00"), event("a", "2026-01-05 10:10:00"), event("b", "2026-01-05 10:20:00")], power_off: [], suspected_power_loss: [] } };
    const map = api.getAccountedVcsHeatmap(analytics, "confirmed_reboot");
    assertEqual(map.cells[10].devices.size, 2);
    assertEqual(map.cells[10].events.length, 3);
    assertEqual(api.getAccountedVcsHeatmap(analytics, "power_off").cells[10].events.length, 0);
  });

  test("Рабочая база получает только безопасную проекцию без rawText и секретов", () => {
    const state = api.createDemoState();
    state.pollingResults = [{ id: "synthetic-result", rawText: "SYNTHETIC-SECRET", rawSha256: "a".repeat(64),
      normalizedData: { webBlocks: { "Device Info": { Model: "TE40", Password: "SYNTHETIC-SECRET" } } } }];
    state.pollingRuns = [{ id: "synthetic-run", authenticationInputSha256: "b".repeat(64) }];
    state.currentUserId = "local-user";
    const projection = api.buildWorkspaceProjection(state, { rows: [], summary: { files: 0 }, indexes: {}, registry: [] });
    const encoded = JSON.stringify(projection);
    assertEqual(projection.schemaVersion, 1);
    assertEqual(projection.state.pollingResults[0].normalizedData.webBlocks["Device Info"].Model, "TE40");
    assertEqual(projection.state.currentUserId, null);
    for (const forbidden of ["rawText", "SYNTHETIC-SECRET", "Password", "authenticationInputSha256", "local-user"]) assert(!encoded.includes(forbidden));
    const clean = api.createDemoState();
    clean.settings.rawText = "SYNTHETIC-SECRET";
    assert(api.validateState(api.buildWorkspaceProjection(clean).state).ok);
  });

  test("Порции рабочей базы восстанавливают историю и не содержат исходный текст", () => {
    const state = api.createDemoState();
    state.pollingResults = Array.from({ length: 7 }, (_, id) => ({ id, normalizedData: { model: "Тест" }, rawText: "SYNTHETIC-SECRET" }));
    const log = { rows: [{ path: "archive/example.xml" }], registry: [], indexes: { te: { events: [{ id: "synthetic" }], coverage: { files: 1 } } } };
    let restored = null;
    let count = 0;
    for (const body of api.workspaceParts(state, log, 64)) {
      count += 1;
      assert(!body.includes("SYNTHETIC-SECRET"));
      restored = api.restoreWorkspacePart(restored, JSON.parse(body));
    }
    assert(count > 7, "История должна быть разделена на несколько страниц");
    assertEqual(JSON.stringify(restored), JSON.stringify(api.buildWorkspaceProjection(state, log)));
    assertEqual(state.pollingResults[0].rawText, "SYNTHETIC-SECRET");
  });

  if (typeof require === "function") test("Экран рабочей базы предлагает обзор и восстанавливает после входа", () => {
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    assert(source.includes("data-workspace-choose"));
    assert(source.includes("/api/workspace/choose"));
    assert(source.includes("/api/workspace/snapshot"));
    assert(source.includes("await restoreWorkspaceAfterLogin()"));
    assert(source.includes("workspaceParts(state"));
    assert(source.includes("transfer/finish"));
    assert(source.includes("data-log-import-speed"));
  });

  test("Импорт явно блокируется до завершения записи, а 100% доступно только после подтверждения", () => {
    const ready={adminAccess:{adminUnlocked:true},workspaceStatus:{status:"ready"},dbMode:true,dbOperationalRevision:"1:0"};
    assertEqual(api.logImportBlockReason(ready,"local","1:0"),null);
    assert(api.logImportBlockReason({...ready,inventoryBusy:true,pollingProgress:{status:"saving",processed:3192,total:3192}},"local","1:0").includes("сохранения"));
    assert(api.logImportBlockReason({...ready,dbOperationLoading:true},"local","1:0").includes("Подготавливается"));
    assert(api.logImportBlockReason({...ready,adminAccess:{adminUnlocked:false}},"local","1:0").includes("войдите"));
    assert(api.logImportBlockReason(ready,"local","2:0").includes("Контекст"));
    assert(api.importProgressDisplay({processed:3192,total:3192,status:"saving"}).indeterminate);
    assertEqual(api.importProgressDisplay({processed:3192,total:3192,status:"running"}).percent,99);
    assertEqual(api.importProgressDisplay({processed:3192,total:3192,status:"failed"}).percent,99);
    assertEqual(api.importProgressDisplay({processed:3192,total:3192,status:"completed"}).percent,100);
  });

  test("Общий прогресс импорта растёт только по выполненной работе, ETA приблизительный, не по таймеру", () => {
    for(const kind of ["sr","json","logs"]){
      let activity=api.createImportActivity(kind,0);
      assertEqual(api.importActivityView(activity,10000).percent,0);
      activity=api.advanceImportActivity(activity,{phase:"analyzing",done:50,total:100},1000);
      const half=api.importActivityView(activity,1000);
      assert(half.percent>0&&half.percent<80);
      assert(half.etaSeconds>0);
      assertEqual(api.importActivityView(activity,60000).percent,half.percent);
      assertEqual(api.importActivityView(activity,60000).etaSeconds,null);
      activity=api.advanceImportActivity(activity,{phase:"publishing",done:90,total:100},2000);
      assert(api.importActivityView(activity,2000).percent<100);
      assert(api.importActivityView(activity,2000).percent>half.percent);
      assertEqual(api.importActivityView({...activity,status:"completed"},2001).percent,100);
      assert(api.importActivityView({...activity,status:"failed"},2001).percent<100);
      assert(api.importActivityView({...activity,status:"cancelled"},2001).percent<100);
      assertEqual(api.advanceImportActivity({...activity,status:"failed"},{phase:"publishing",done:100,total:100},5000).status,"failed");
      assert(Number.isFinite(api.advanceImportActivity(activity,{phase:"publishing",done:NaN,total:100},3000).percent));
    }
  });

  if (typeof require === "function") test("DB-first открывает миллион событий через bounded запросы, не скачивая snapshot", async () => {
    const vm=require("vm"), fs=require("fs"), path=require("path");
    const handlers={}, calls=[];
    const appNode={innerHTML:"",querySelector(){return null;}};
    const counts={inventoryDevices:5000,pollingResults:25000,logRows:5000,"events:te":1000000};
    const context={module:{exports:{}},require,TextEncoder,TextDecoder,Blob,URL,AbortController,setTimeout,clearTimeout,
      location:{protocol:"http:"},__MVP_SECURE_RUNTIME__:true,__MVP_CSRF__:"synthetic-csrf",
      MVP_PRODUCT_CATALOG:api.PRODUCT_CATALOG,MVP_DB_VIEWS:require("./runtime/db-views.js"),
      document:{getElementById:()=>appNode,addEventListener:(name,handler)=>{handlers[name]=handler;}},
      async fetch(url,options={}){
        calls.push(url);
        let body={};
        if(url==="/api/session")body={adminConfigured:true,adminUnlocked:true};
        else if(url==="/api/workspace/status")body={status:"ready",workspaceId:"a".repeat(32),revision:1,partCount:1000,hasSnapshot:true};
        else if(url==="/api/workspace/db"){
          const data=JSON.parse(options.body);calls.push(data.action+":"+(data.name||""));
          if(data.action==="prepare")body={ready:true,processed:1000,total:1000,revision:"1:0"};
          else if(data.action==="bootstrap")body={revision:"1:0",counts,settings:{}};
          else if(data.name==="dashboard")body={revision:"1:0",counts,categories:[],devices:5000};
          else if(data.name==="summary")body={groups:[{kind:"confirmed_reboot",events:1000000,devices:100}],denominator:5000};
          else if(data.name==="accounted")body={counts:{denominator:5000,reboots:100,confirmed:0,suspected:0}};
          else if(data.name==="heatmap")body={cells:[]};
          else if(data.name==="tops")body={devices:[],locations:[],dates:[],hours:[]};
          else body={rows:[],hasNext:false};
        }else throw new Error("Unexpected request "+url);
        return {ok:true,status:200,json:async()=>body};
      }};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,"app.js"),"utf8"),context);
    await new Promise((resolve)=>setTimeout(resolve,80));
    assert(appNode.innerHTML.includes("db-workspace"),"Ожидался рабочий DB-first экран");
    const target={dataset:{route:"reboots"},closest(selector){return selector==="[data-route]"?this:null;}};
    await handlers.click({target});
    assert(appNode.innerHTML.includes("Анализ перезагрузок устройств"));
    await new Promise((resolve)=>setTimeout(resolve,80));
    assert(appNode.innerHTML.includes("db-heatmap"));
    assert(calls.includes("view:summary"));
    assert(!calls.some((item)=>item.includes("/snapshot")||item.includes("/part/")));
  });

  if (typeof require === "function") test("DB-first Excel выгружает все страницы, сохраняя строки без формул", async () => {
    const db=require("./runtime/db-views.js");
    let downloaded=null, requests=0;
    const controller=db.createController({render(){},download(bytes){downloaded=bytes;},
      async request(action,data){
        requests+=1;
        return {rows:Array.from({length:data.page===0?100:50},(_,index)=>({name:index===0?"=2+2":"Synthetic",
          ip:"192.0.2.40",mac:"02:00:00:00:00:40",locationName:"Synthetic",address:"Synthetic",reboots:1,confirmed:0,suspected:0})),
          hasNext:data.page===0};
      }});
    controller.setRevision({revision:"1:0"});
    controller.render({route:"reboots",title:"Анализ",renderer:"reboots"});
    const button={dataset:{dbExport:"reboot"}};
    controller.handleClick({closest:()=>button});
    for(let wait=0;!downloaded&&wait<30;wait++)await new Promise((resolve)=>setTimeout(resolve,10));
    assert(downloaded,"Экспорт должен завершиться");
    const book=global.XLSX.read(downloaded,{type:"array"}), sheet=book.Sheets[book.SheetNames[0]];
    assertEqual(global.XLSX.utils.sheet_to_json(sheet,{header:1}).length,151);
    assertEqual(sheet.A2.t,"s");assert(!sheet.A2.f);
    assert(requests>=2);
  });

  if(typeof require==="function")test("DB-first XLSX разделяет показатели reboot/power и фиксирует фильтры на старте",async()=>{
    const db=require("./runtime/db-views.js");
    for(const kind of ["reboot","power"]){
      let downloaded,filename,controller;const calls=[];
      const row={name:"=2+2",model:"TE40",ip:"192.0.2.40",mac:"02:00:00:00:00:40",domain:"A",vip:true,locationName:"Synthetic room",address:"Synthetic address",
        reboots:2,confirmed:3,suspected:4,firstReboot:"2026-01-01 10:00:00",lastReboot:"2026-01-02 10:00:00",firstPower:"2026-02-01 10:00:00",lastPower:"2026-02-02 10:00:00",firstSuspected:"2026-03-01 10:00:00",lastSuspected:"2026-03-02 10:00:00"};
      controller=db.createController({render(){},update(){return true},download(bytes,name){downloaded=bytes;filename=name;return true;},request:async(_a,data)=>{
        if(data.name!=="export-devices")return data.name==="facets"?{domains:[],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}}:data.name==="summary"?{groups:[]}:data.name==="accounted"?{counts:{}}:data.name==="heatmap"?{cells:[]}:data.name==="tops"?{}:{rows:[],hasNext:false};
        calls.push({...data.filters});if(data.page===0)controller.stateFor("reboots").filters.domain="changed-during-export";
        return {rows:[row],hasNext:data.page===0};
      }});
      controller.setRevision({revision:"1:0"});controller.stateFor("reboots").filters.domain="selected-at-start";
      controller.render({route:"reboots",title:"События",renderer:"reboots"});
      controller.handleClick({closest:()=>({dataset:{dbExport:kind}})});
      for(let n=0;!downloaded&&n<100;n++)await new Promise(resolve=>setTimeout(resolve,10));
      assert(downloaded);assertEqual(filename,`vcs-${kind}.xlsx`);
      const book=global.XLSX.read(downloaded,{type:"array"}),sheet=book.Sheets[book.SheetNames[0]],table=global.XLSX.utils.sheet_to_json(sheet,{header:1});
      assertEqual(book.SheetNames[0],kind==="reboot"?"Перезагрузки":"Питание");
      assertEqual(table.length,3);assertEqual(sheet.A2.t,"s");assert(!sheet.A2.f);assertEqual(sheet.I2.t,"n");
      assertEqual(table[0].includes("Перезагрузки"),kind==="reboot");
      assertEqual(table[0].includes("Штатные выключения"),kind==="power");
      assertEqual(table[0].includes("Предполагаемые паузы"),kind==="power");
      assertEqual(table[1][8],kind==="reboot"?2:3);
      assert(calls.length===2&&calls.every(call=>call.domain==="selected-at-start"&&call.accounted===true));
    }
  });

  if(typeof require==="function")test("ВКС Учёт: нерабочее время использует отдельный DB срез, пять групп и восстанавливает обычные фильтры",async()=>{
    const db=require("./runtime/db-views.js"),calls=[];let controller,markup="";
    const descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const outside={denominator:5,groups:Object.keys(db.OFFHOURS_LABELS).map(group=>({group,devices:1})),rows:[],cells:[],tops:[],matchedDevices:0,
      period:{from:"2026-09-23 00:00:00",toExclusive:"2026-11-23 10:00:00"}};
    const render=()=>{markup=controller.render(descriptor);};
    controller=db.createController({render,request:async(_a,q)=>{calls.push(q);return q.name==="facets"?{domains:[],categories:[{value:"vcs",label:"Терминалы ВКС"}],manufacturers:[],models:[],locations:[],addresses:[],selected:{category:"vcs"}}
      :q.name==="offhours"?outside:q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false};}});
    controller.setRevision({revision:"1:0"});controller.stateFor("reboots").filters.period="7d";render();
    controller.handleClick({closest:()=>({dataset:{dbOffhours:""}})});
    await new Promise(resolve=>setTimeout(resolve,40));
    const state=controller.stateFor("reboots");assert(state.offhours);assertEqual(state.filters.period,"2m");assert(state.filters.accounted);
    assertEqual(state.filters.category,"vcs");assertEqual(state.filters.source,"logs");assertEqual(state.filters.offhoursGroup,"none");
    assert(markup.includes("Одно штатное выключение"));assert(markup.includes("Терминалы ВКС в статусе «Учёт», не отвечающие условиям фильтров"));assert(markup.includes("не доказывает"));
    assert(markup.includes('data-db-export="offhours"'));assertEqual((markup.match(/data-db-offhours-group=/g)||[]).length,5);
    const from=calls.length;controller.handleClick({closest:()=>({dataset:{dbOffhoursGroup:"once"}})});
    await new Promise(resolve=>setTimeout(resolve,30));assertEqual(state.filters.offhoursGroup,"once");
    assert(calls.slice(from).filter(q=>q.name!=="facets").every(q=>q.name==="offhours"));
    controller.handleClick({closest:()=>({dataset:{dbCell:"0:18"}})});
    assertEqual(state.filters.day,0);assertEqual(state.filters.hour,18);
    controller.handleClick({closest:()=>({dataset:{dbKind:"confirmed_reboot"}})});
    assert(!state.offhours);assertEqual(state.filters.period,"7d");
    controller.deactivate();
  });

  if(typeof require==="function")test("Старая версия логов предупреждает о перепроверке, не скрывая опубликованную аналитику",async()=>{
    const db=require("./runtime/db-views.js"),controller=db.createController({logRuleset:"new",render(){},request:async()=>({rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0",logRulesets:[{ruleset:null,files:1}]});
    const descriptor={route:"reboots",renderer:"reboots",title:"Анализ"};let html=controller.render(descriptor);
    assert(html.includes("перепроверка по новым правилам Shut down"));assert(html.includes('data-route="upload"'));assert(html.includes("data-db-filters"));
    controller.setRevision({revision:"1:1",logRulesets:[{ruleset:"new",files:1}]});html=controller.render(descriptor);
    assert(!html.includes("перепроверка по новым правилам Shut down"));controller.deactivate();
  });

  if(typeof require==="function")test("Ошибка календаря не скрывает навигацию по разделам и фильтры",async()=>{
    const db=require("./runtime/db-views.js");let controller,markup="";const descriptor={route:"reboots",renderer:"reboots",title:"Анализ"};
    controller=db.createController({render(){markup=controller.render(descriptor)},request:async(_a,q)=>{
      if(q.name==="offhours")throw Object.assign(new Error("not-visible-private-data"),{safeCode:"calendar_year_unsupported"});
      return {domains:[],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}};
    }});
    controller.setRevision({revision:"1:0"});controller.stateFor("reboots").offhours=true;markup=controller.render(descriptor);
    await new Promise(resolve=>setTimeout(resolve,30));assert(markup.includes("2024–2027"));assert(markup.includes('data-db-kind="confirmed_reboot"'));
    assert(markup.includes("data-db-filters"));assert(!markup.includes("not-visible-private-data"));controller.deactivate();
  });

  if(typeof require==="function")test("XLSX нерабочего времени фиксирует период, группу, все страницы и буквальный текст",async()=>{
    const db=require("./runtime/db-views.js");let downloaded,filename;const queries=[];
    const info={denominator:2,matchedDevices:2,groups:[],cells:[],tops:[],calendarVersion:"synthetic-rf",calendarSource:"https://www.cbr.ru/other/holidays/",
      period:{from:"2026-09-23 00:00:00",toExclusive:"2026-11-23 10:00:00"},rows:[{device:"test",name:"=2+2",model:"TE40",ip:"192.0.2.40",cohort:"once",confirmed:1,suspected:2,reboots:3,observedEvents:6}]};
    const controller=db.createController({render(){},update(){return true},download(bytes,name){downloaded=bytes;filename=name},request:async(_a,q)=>{
      if(q.name==="offhours"){queries.push(JSON.parse(JSON.stringify(q)));return {...info,hasNext:q.page===0};}
      return q.name==="facets"?{domains:[],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}}:{rows:[],hasNext:false};
    }});
    controller.setRevision({revision:"1:0"});const state=controller.stateFor("reboots");state.offhours=true;state.filters={period:"2m",source:"logs",accounted:true,category:"vcs",offhoursGroup:"once"};
    controller.render({route:"reboots",title:"События",renderer:"reboots"});
    controller.handleClick({closest:()=>({dataset:{dbExport:"offhours"}})});
    for(let n=0;!downloaded&&n<100;n++)await new Promise(resolve=>setTimeout(resolve,10));
    assert(downloaded);assertEqual(filename,"vcs-offhours-once.xlsx");
    const book=global.XLSX.read(downloaded,{type:"array"}),sheet=book.Sheets["Нерабочее время"],matrix=global.XLSX.utils.sheet_to_json(sheet,{header:1});
    assertEqual(book.SheetNames.join("|"),"Нерабочее время|Условия");assertEqual(matrix.length,3);
    assertEqual(sheet.A2.v,"=2+2");assertEqual(sheet.A2.t,"s");assert(!sheet.A2.f);
    assertEqual(sheet.K2.v,1);assertEqual(sheet.K2.t,"n");assertEqual(sheet.L2.v,2);assertEqual(sheet.M2.v,3);
    assert(queries.some(q=>q.page===1&&q.filters.offhoursUntil===info.period.toExclusive));
    assert(queries.every(q=>q.filters.offhoursGroup==="once"&&q.filters.accounted===true));controller.deactivate();
  });

  if(typeof require==="function")test("Экспорт не смешивает разные рабочие БД с одинаковой revision",async()=>{
    const db=require("./runtime/db-views.js");let source="first",downloaded=false,message="";
    const controller=db.createController({render(){},update(){return true},sourceIdentity:()=>source,download(){downloaded=true},message(value){message=value},request:async(_a,q)=>{
      if(q.name==="export-devices"){source="second";return {rows:[],hasNext:false};}
      return q.name==="facets"?{domains:[],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}}:q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false};
    }});
    controller.setRevision({revision:"1:0"});controller.render({route:"reboots",title:"События",renderer:"reboots"});
    controller.handleClick({closest:()=>({dataset:{dbExport:"reboot"}})});
    await new Promise(resolve=>setTimeout(resolve,20));assert(!downloaded);assert(message.includes("не завершён"));
  });

  if (typeof require === "function") test("Старый ответ DB-first после Повторить не удаляет новый запрос", async () => {
    const db=require("./runtime/db-views.js"), waves=[];
    let controller, renderCount=0;
    const descriptor={route:"reboots",title:"Анализ",renderer:"reboots"};
    const render=()=>{renderCount+=1;controller.render(descriptor);};
    controller=db.createController({render,request:(_action,data)=>data.name==="facets"?Promise.resolve({domains:[],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}}):new Promise((resolve)=>waves.push({name:data.name,resolve}))});
    controller.setRevision({revision:"1:0"});
    controller.render(descriptor);
    await new Promise((resolve)=>setTimeout(resolve,10));
    assertEqual(waves.length,2);
    controller.handleClick({closest:()=>({dataset:{dbRetry:""}})});
    await new Promise((resolve)=>setTimeout(resolve,10));
    assertEqual(waves.length,4);
    const reply=(name)=>name==="summary"?{groups:[],denominator:0}:name==="accounted"?{counts:{denominator:0}}:name==="heatmap"?{cells:[]}:name==="tops"?{devices:[],locations:[],addresses:[],dates:[],hours:[]}:{rows:[],hasNext:false};
    waves.slice(0,2).forEach(({name,resolve})=>resolve(reply(name)));
    await new Promise((resolve)=>setTimeout(resolve,10));
    assertEqual(waves.length,4,"Старые lanes не должны запускать оставшиеся запросы");
    for(let first=2;first<7;){const end=waves.length;waves.slice(first,end).forEach(({name,resolve})=>resolve(reply(name)));first=end;await new Promise((resolve)=>setTimeout(resolve,10));}
    assertEqual(waves.length,7,"Должны остаться только два старых и пять новых запросов");
    assert(renderCount<20);
  });

  if(typeof require==="function")test("Общий pending facets обновляет текущий модуль после перехода, а не только первый маршрут",async()=>{
    const db=require("./runtime/db-views.js");let resolveFacets,notifications=0,controller;
    let current={route:"dashboard",title:"Главный",renderer:"dashboard"};
    const data={domains:[{value:"synthetic",label:"Synthetic"}],categories:[{value:"vcs",label:"ВКС"}],manufacturers:[],models:[],locations:[],addresses:[],selected:{}};
    controller=db.createController({render(){notifications++;controller.render(current);},update(){return true;},
      request:(_a,q)=>q.name==="facets"?new Promise(resolve=>{resolveFacets=resolve;}):Promise.resolve(q.name==="dashboard"?{counts:{},categories:[],devices:0}:q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0"});controller.render(current);
    current={route:"reboots",title:"События",renderer:"reboots"};controller.render(current);
    const before=notifications;resolveFacets(data);await new Promise(resolve=>setTimeout(resolve,10));
    assert(notifications>before,"Метаданные должны обновить форму текущего маршрута даже при partial table updates");
    assert(controller.render(current).includes('value="synthetic"'));
  });

  if(typeof require==="function")test("Период применяется без ожидания недоступных списков БД",()=>{
    const vm=require("vm"),fs=require("fs");
    class FakeFormData{constructor(form){this.values=Object.entries(form.values)}[Symbol.iterator](){return this.values[Symbol.iterator]()}}
    const context={module:{exports:{}},setTimeout,clearTimeout,AbortController,FormData:FakeFormData};
    vm.runInNewContext(fs.readFileSync(require("path").join(__dirname,"runtime/db-views.js"),"utf8"),context);
    const controller=context.module.exports.createController({render(){},request:()=>new Promise(()=>{})});
    controller.setRevision({revision:"1:0"});
    const html=controller.render({route:"reboots",title:"События",renderer:"reboots"});
    assert(!/<button type="submit"[^>]*disabled/.test(html),"Apply не должен блокироваться загрузкой списков");
    controller.handleSubmit({matches:()=>true,values:{period:"7d",source:"logs",search:"synthetic"},querySelector:()=>({checked:false})});
    assertEqual(controller.stateFor("reboots").filters.period,"7d");
    assertEqual(controller.stateFor("reboots").filters.search,"synthetic");
    assert(!controller.stateFor("reboots").applyingFilters);
  });

  if(typeof require==="function")test("Старые metadata другой ревизии не заменяют актуальные списки",async()=>{
    const db=require("./runtime/db-views.js"),pending=[];let updates=0;
    const descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const controller=db.createController({render(){updates++},update(){return true},
      request:(_a,q)=>q.name==="facets"?new Promise(resolve=>pending.push(resolve)):Promise.resolve(q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0"});controller.render(descriptor);
    controller.setRevision({revision:"2:0"});controller.render(descriptor);
    const response=value=>({domains:[{value,label:value}],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}});
    pending[0](response("obsolete"));await new Promise(resolve=>setTimeout(resolve,10));
    assertEqual(updates,0);
    pending[1](response("current"));await new Promise(resolve=>setTimeout(resolve,10));
    assertEqual(updates,1);
    const html=controller.render(descriptor);assert(html.includes('value="current"'));assert(!html.includes('value="obsolete"'));
  });

  if(typeof require==="function")test("Зависшее чтение списков превращается в явную ошибку без блокировки фильтров",async()=>{
    const db=require("./runtime/db-views.js");let renders=0;
    const descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const controller=db.createController({facetTimeoutMs:20,render(){renders++},update(){return true},
      request:(_a,q,options)=>q.name==="facets"?new Promise((_resolve,reject)=>options.signal.addEventListener("abort",()=>reject(Object.assign(new Error("synthetic"),{name:"AbortError"}))))
        :Promise.resolve(q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0"});controller.render(descriptor);
    await new Promise(resolve=>setTimeout(resolve,40));
    const html=controller.render(descriptor);
    assert(renders>0);assert(html.includes("Списки недоступны"));assert(html.includes("Поиск и период остаются доступны"));
    assert(html.includes("metadata_timeout"));assert(!html.includes("metadata_cancelled"));
    assert(!/<button type="submit"[^>]*disabled/.test(html));
  });

  if(typeof require==="function")test("Запрос списков содержит только SR metadata и показывает безопасный код отказа",async()=>{
    const db=require("./runtime/db-views.js");let requestBody;
    const descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const controller=db.createController({render(){},update(){return true},request:(_a,q)=>{
      if(q.name==="facets"){requestBody=q;return Promise.reject(Object.assign(new Error("sensitive-untrusted-message"),{safeCode:"db_query_timeout"}));}
      return Promise.resolve(q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false});
    }});
    controller.setRevision({revision:"1:0"});Object.assign(controller.stateFor("reboots").filters,{period:"custom",dateFrom:"2026-01-01",dateTo:"2026-12-31",source:"json",day:3,hour:7});
    controller.render(descriptor);await new Promise(resolve=>setTimeout(resolve,10));
    assert(!("period" in requestBody.filters));assert(!("source" in requestBody.filters));assert(!("day" in requestBody.filters));
    const html=controller.render(descriptor);assert(html.includes("db_query_timeout"));assert(!html.includes("sensitive-untrusted-message"));
  });

  if(typeof require==="function")test("Ошибка частичного обновления не превращает прочитанные списки в ошибку БД",async()=>{
    const db=require("./runtime/db-views.js");let renders=0;
    const descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const controller=db.createController({render(){renders++},update(){return true},updateFilters(){throw new Error("synthetic DOM error")},
      request:(_a,q)=>Promise.resolve(q.name==="facets"?{domains:[{value:"known",label:"Known"}],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}}
        :q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0"});controller.render(descriptor);await new Promise(resolve=>setTimeout(resolve,10));
    const html=controller.render(descriptor);assert(renders>0);assert(html.includes('value="known"'));assert(!html.includes("metadata_read_failed"));
  });

  if(typeof require==="function")test("Поздний ответ отменённого запроса той же revision не отключает уже полученные списки",async()=>{
    const db=require("./runtime/db-views.js");
    for(const late of ["abort","server_error","success"]){
      const pending=[];let last="";
      const descriptor={route:"reboots",title:"События",renderer:"reboots"};
      const response=value=>({domains:[{value,label:value}],categories:[],manufacturers:[],models:[],locations:[],addresses:[],selected:{}});
      const controller=db.createController({render(){},update(){return true},updateFilters(html){last=html;return true;},
        request:(_a,q)=>q.name==="facets"?new Promise((resolve,reject)=>pending.push({resolve,reject})):Promise.resolve(q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
      controller.setRevision({revision:"1:0"});controller.render(descriptor);
      controller.setRevision({revision:"1:0"});controller.render(descriptor);
      pending[1].resolve(response("current"));await new Promise(resolve=>setTimeout(resolve,10));
      assert(last.includes('value="current"'));
      if(late==="success")pending[0].resolve(response("obsolete"));
      else pending[0].reject(late==="abort"?Object.assign(new Error("synthetic abort"),{name:"AbortError"}):Object.assign(new Error("synthetic error"),{safeCode:"db_query_timeout"}));
      await new Promise(resolve=>setTimeout(resolve,10));
      assert(last.includes('value="current"'),"Старый ответ не должен затереть актуальные поля: "+late);
      assert(!last.includes("metadata_timeout"));assert(!last.includes('value="obsolete"'));
    }
  });

  if(typeof require==="function")test("Отмена без срабатывания deadline не называется metadata_timeout",async()=>{
    const db=require("./runtime/db-views.js"),descriptor={route:"reboots",title:"События",renderer:"reboots"};
    const controller=db.createController({render(){},update(){return true},request:(_a,q)=>q.name==="facets"?Promise.reject(Object.assign(new Error("synthetic cancellation"),{name:"AbortError"}))
      :Promise.resolve(q.name==="summary"?{groups:[]}:q.name==="accounted"?{counts:{}}:q.name==="heatmap"?{cells:[]}:q.name==="tops"?{}:{rows:[],hasNext:false})});
    controller.setRevision({revision:"1:0"});controller.render(descriptor);await new Promise(resolve=>setTimeout(resolve,10));
    const html=controller.render(descriptor);assert(html.includes("metadata_cancelled"));assert(!html.includes("metadata_timeout"));
  });

  test("Поток лога пишется в выбранную папку без JSON/base64", async () => {
    const originalFetch = global.fetch;
    const chunks = [new TextEncoder().encode("<?xml version='1.0'?>"), new TextEncoder().encode("<LogModule/>")];
    const written = [];
    let readIndex = 0;
    let closed = false;
    let filename = null;
    global.fetch = async () => ({ ok: true, headers: { get: () => "application/xml" }, body: { getReader: () => ({ read: async () => readIndex < chunks.length ? { done: false, value: chunks[readIndex++] } : { done: true }, cancel: async () => {} }) } });
    const runDirectory = { handle: { getFileHandle: async (name) => { filename = name; return { createWritable: async () => ({ write: async (bytes) => written.push(bytes), close: async () => { closed = true; }, abort: async () => {} }) }; } } };
    try {
      await api.writeDeviceLogFile(runDirectory, "synthetic-job", { filename: "192.0.2.20.xml", ip: "192.0.2.20", logId: "synthetic-log" });
      assertEqual(filename, "192.0.2.20.xml");
      assertEqual(written.length, 2);
      assert(closed);
      let rejected = false;
      try { await api.writeDeviceLogFile(runDirectory, "synthetic-job", { filename: "../bad.xml", ip: "192.0.2.20", logId: "synthetic-log" }); }
      catch { rejected = true; }
      assert(rejected);
    } finally { global.fetch = originalFetch; }
  });

  test("Архив лога Polycom сохраняется как .tgz с точным MIME без распаковки", async () => {
    const originalFetch = global.fetch;
    const gzipBytes = new Uint8Array([0x1f, 0x8b, 0x08, 0, 1, 2, 3, 4]);
    const written = [];
    let fetchAccept = null;
    let fileRequests = 0;
    let mime = "application/gzip";
    global.fetch = async (_path, options) => {
      fetchAccept = options.headers.Accept;
      let sent = false;
      return { ok: true, headers: { get: () => mime }, body: { getReader: () => ({ read: async () => sent ? { done: true } : (sent = true, { done: false, value: gzipBytes }), cancel: async () => {} }) } };
    };
    const runDirectory = { handle: { getFileHandle: async () => { fileRequests += 1; return { createWritable: async () => ({ write: async (bytes) => written.push(bytes), close: async () => {}, abort: async () => {} }) }; } } };
    const pending = { filename: "192.0.2.31.tgz", ip: "192.0.2.31", format: "polycom_syslog_tgz_v1", logId: "synthetic-log" };
    try {
      await api.writeDeviceLogFile(runDirectory, "synthetic-job", pending);
      assertEqual(fetchAccept, "application/gzip");
      assertEqual(fileRequests, 1);
      assertEqual(written.length, 1);
      assertEqual(written[0][0], 0x1f);
      let rejected = false;
      try { await api.writeDeviceLogFile(runDirectory, "synthetic-job", { ...pending, format: "xml" }); } catch { rejected = true; }
      assert(rejected, "mismatched tgz format must be rejected");
      mime = "text/html";
      rejected = false;
      try { await api.writeDeviceLogFile(runDirectory, "synthetic-job", pending); } catch { rejected = true; }
      assert(rejected, "HTML response must not be saved as tgz");
      assertEqual(fileRequests, 1);
    } finally { global.fetch = originalFetch; }
  });

  test("Источник списка выбирается явно, без deprecated портовой галочки", () => {
    const headers = [...srHeaders(), "Домен"];
    const sr = api.importSrRows(api.createDemoState(), { headers, rows: [srRow({ IP: "192.0.2.211", Домен: "SR-Domain", "Тип модели": "Video Conference", Производитель: "Huawei", Модель: "TE40" })] });
    const targetList = api.parseManagementTargetRows({ headers, rows: [
      srRow({ IP: "192.0.2.212", Домен: "Closure-A", "Тип модели": "Video Conference", Производитель: "Huawei", Модель: "TE40" }),
      srRow({ IP: "192.0.2.213", Домен: "Closure-B", "Тип модели": "Video Conference", Производитель: "Huawei", Модель: "TE50" })
    ] });
    assert(targetList.ok, targetList.errors?.join("; "));

    const ordinary = api.deriveAutomaticPollingPlan(sr.state, { domains: [api.POLLING_ALL], categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL], managementTargetDevices: targetList.devices });
    assertEqual(ordinary.targetSource, "sr");
    assertEqual(ordinary.selectedDevices.map((item) => item.ipNormalized).join(","), "192.0.2.211");
    assertEqual(ordinary.availableDomains.map((item) => item.value).join(","), "sr-domain");
    const ignored=api.deriveAutomaticPollingPlan(sr.state,{disableInsecureManagementServices:true,managementTargetDevices:targetList.devices,domains:[api.POLLING_ALL],categories:[api.POLLING_ALL],manufacturers:[api.POLLING_ALL],models:[api.POLLING_ALL]});
    assertEqual(ignored.targetSource,"sr");assertEqual(ignored.selectedDevices[0].ipNormalized,"192.0.2.211");

    const hardened = api.deriveAutomaticPollingPlan(sr.state, { targetSource: "device_list", managementTargetDevices: targetList.devices, domains: ["closure-a"], categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL] });
    assertEqual(hardened.targetSource, "device_list");
    assertEqual(hardened.selectedDevices.map((item) => item.ipNormalized).join(","), "192.0.2.212");
    assertEqual(hardened.availableDomains.map((item) => item.value).sort().join(","), "closure-a,closure-b");

    const byListIp = api.deriveAutomaticPollingPlan(sr.state, { mode: "single_ip", ipAddress: "192.0.2.212", targetSource: "device_list", managementTargetDevices: targetList.devices });
    assertEqual(byListIp.ipResolution.status, "found");
    assertEqual(byListIp.selectedDevices[0].domain, "Closure-A");
    const srIpExcluded = api.deriveAutomaticPollingPlan(sr.state, { mode: "single_ip", ipAddress: "192.0.2.211", targetSource: "device_list", managementTargetDevices: targetList.devices });
    assertEqual(srIpExcluded.ipResolution.status, "not_found");
  });

  test("Домен дополняет каскад: нормализация, один, несколько, все и не указано", () => {
    const headers = [...srHeaders(), "Домен"];
    const rows = [
      srRow({ "Инвентарный номер": "DOM-1", "Серийный номер": "DOM-SN-1", MAC: "02-00-00-00-12-01", IP: "192.0.2.61", "Домен": " Domain-A ", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron", Модель: "Model A" }),
      srRow({ "Инвентарный номер": "DOM-2", "Серийный номер": "DOM-SN-2", MAC: "02-00-00-00-12-02", IP: "192.0.2.62", "Домен": "domain-a", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron", Модель: "Model B" }),
      srRow({ "Инвентарный номер": "DOM-3", "Серийный номер": "DOM-SN-3", MAC: "02-00-00-00-12-03", IP: "192.0.2.63", "Домен": "Domain-B", "Тип модели": "Панель управления", Производитель: "Extron", Модель: "Panel A" }),
      srRow({ "Инвентарный номер": "DOM-4", "Серийный номер": "DOM-SN-4", MAC: "02-00-00-00-12-04", IP: "192.0.2.64", "Домен": "", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Crestron", Модель: "Model C" })
    ];
    const imported = api.importSrRows(api.createDemoState(), { filename: "domains.xlsx", headers, rows });
    const base = { categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL] };
    const allImplicit = api.deriveAutomaticPollingPlan(imported.state, base);
    const allExplicit = api.deriveAutomaticPollingPlan(imported.state, { ...base, domains: [api.POLLING_ALL, "domain-a"] });
    assertEqual(allImplicit.selectedDevices.length, 4);
    assertEqual(allExplicit.selectedDevices.length, 4);
    assertEqual(allExplicit.selection.domains.join(","), api.POLLING_ALL);
    assertEqual(allExplicit.availableDomains.length, 3);
    assertEqual(allExplicit.availableDomains.filter((item) => item.value === "domain-a").length, 1);
    assertEqual(api.deriveAutomaticPollingPlan(imported.state, { ...base, domains: ["domain-a"] }).selectedDevices.length, 2);
    assertEqual(api.deriveAutomaticPollingPlan(imported.state, { ...base, domains: ["domain-a", "domain-b"] }).selectedDevices.length, 3);
    assertEqual(api.deriveAutomaticPollingPlan(imported.state, { ...base, domains: [api.POLLING_MISSING] }).selectedDevices.length, 1);
    const reset = api.deriveAutomaticPollingPlan(imported.state, { domains: ["domain-b"], categories: ["controller"], manufacturers: ["extron"], models: ["model a"] });
    assertEqual(reset.selection.categories.length, 0);
    assertEqual(reset.selection.manufacturers.length, 0);
    assertEqual(reset.selection.models.length, 0);
    assertEqual(reset.selectedDevices.length, 0);
    const intersection = api.deriveAutomaticPollingPlan(imported.state, { domains: ["domain-a"], categories: ["controller"], manufacturers: ["extron"], models: ["model b"] });
    assertEqual(intersection.selectedDevices.length, 1);
    assertEqual(intersection.selectedDevices[0].inventoryNumber, "DOM-2");
  });

  test("Повторная загрузка SR немедленно пересчитывает адресную цель", () => {
    const headers = [...srHeaders(), "Домен"];
    const first = api.importSrRows(api.createDemoState(), { filename: "before.xlsx", headers, rows: [srRow({ "Инвентарный номер": "MOVE-1", "Серийный номер": "MOVE-SN-1", MAC: "02-00-00-00-13-01", IP: "192.0.2.70", "Домен": "Domain-A", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron" })] });
    assertEqual(api.resolvePollingIpTarget(first.state, "192.0.2.70").status, "found");
    const second = api.importSrRows(first.state, { filename: "after.xlsx", headers, rows: [srRow({ "Инвентарный номер": "MOVE-1", "Серийный номер": "MOVE-SN-1", MAC: "02-00-00-00-13-01", IP: "192.0.2.71", "Домен": "Domain-B", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron" })] });
    assertEqual(api.resolvePollingIpTarget(second.state, "192.0.2.70").status, "not_found");
    assertEqual(api.resolvePollingIpTarget(second.state, "192.0.2.71").status, "found");
  });

  test("Адресный поиск и доменный каскад обрабатывают 25000 устройств быстрее 2 секунд", () => {
    const state = api.createDemoState();
    state.inventoryDevices = Array.from({ length: 25000 }, (_, index) => ({
      id: `polling-device-${index}`,
      inCurrentSr: true,
      category: index % 2 ? "controller" : "panel",
      domain: index % 11 ? `Domain-${index % 10}` : null,
      manufacturerRaw: "Extron",
      manufacturerNormalized: "extron",
      modelRaw: `Model ${index % 100}`,
      modelNormalized: `model ${index % 100}`,
      ipNormalized: index === 24999 ? "192.0.2.80" : null,
      pollingCapability: { support: "implemented", transport: "synthetic-test" }
    }));
    const startedAt = Date.now();
    const byIp = api.deriveAutomaticPollingPlan(state, { mode: "single_ip", ipAddress: "192.0.2.80" });
    const byFilters = api.deriveAutomaticPollingPlan(state, { domains: [api.POLLING_ALL], categories: [api.POLLING_ALL], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL] });
    const elapsed = Date.now() - startedAt;
    assertEqual(byIp.selectedDevices.length, 1);
    assertEqual(byFilters.selectedDevices.length, 25000);
    assert(elapsed < 2000, `Selection занял ${elapsed} мс`);
  });

  test("Каскад покрывает один, несколько и все значения каждого уровня", () => {
    const rows = [
      srRow({ "Инвентарный номер": "C-1", "Серийный номер": "CS-1", MAC: "02-00-00-00-01-01", IP: "10.30.0.1", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron", Модель: "Model A" }),
      srRow({ "Инвентарный номер": "C-2", "Серийный номер": "CS-2", MAC: "02-00-00-00-01-02", IP: "10.30.0.2", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Extron", Модель: "Model B" }),
      srRow({ "Инвентарный номер": "C-3", "Серийный номер": "CS-3", MAC: "02-00-00-00-01-03", IP: "10.30.0.3", "Тип оборудования": "controller", "Тип модели": "Контроллер", Производитель: "Crestron", Модель: "Model C" }),
      srRow({ "Инвентарный номер": "P-1", "Серийный номер": "PS-1", MAC: "02-00-00-00-01-04", IP: "10.30.0.4", "Тип оборудования": "panel", "Тип модели": "Панель управления", Производитель: "Extron", Модель: "Panel A" })
    ];
    const imported = api.importSrRows(api.createDemoState(), { filename: "cascade.xlsx", headers: srHeaders(), rows });
    const select = (categories, manufacturers, models) => api.deriveAutomaticPollingPlan(imported.state, { categories, manufacturers, models });
    assertEqual(select(["controller"], [api.POLLING_ALL], [api.POLLING_ALL]).selectedDevices.length, 3);
    assertEqual(select(["controller", "panel"], [api.POLLING_ALL], [api.POLLING_ALL]).selectedDevices.length, 4);
    assertEqual(select([api.POLLING_ALL], [api.POLLING_ALL], [api.POLLING_ALL]).selectedDevices.length, 4);
    assertEqual(select([api.POLLING_ALL], ["extron"], [api.POLLING_ALL]).selectedDevices.length, 3);
    assertEqual(select([api.POLLING_ALL], ["extron", "crestron"], [api.POLLING_ALL]).selectedDevices.length, 4);
    assertEqual(select(["controller"], [api.POLLING_ALL], [api.POLLING_ALL]).availableManufacturers.length, 2);
    assertEqual(select([api.POLLING_ALL], [api.POLLING_ALL], ["model a"]).selectedDevices.length, 1);
    assertEqual(select([api.POLLING_ALL], [api.POLLING_ALL], ["model a", "model b"]).selectedDevices.length, 2);
    assertEqual(select([api.POLLING_ALL], ["extron"], [api.POLLING_ALL]).availableModels.length, 3);
    const intersection = select(["controller"], ["extron"], ["model b"]);
    assertEqual(intersection.selectedDevices.length, 1);
    assertEqual(intersection.selectedDevices[0].inventoryNumber, "C-2");
    assertEqual(intersection.selectedDevices.length, intersection.supportedDevices.length + intersection.unsupportedDevices.length);
  });

  test("Экран загрузки сохраняет итог импорта и показывает SR и папку рядом", () => {
    if (typeof require !== "function") return;
    const fs = require("fs");
    const source = fs.readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    const css = fs.readFileSync(require("path").join(__dirname, "styles.css"), "utf8");
    assertEqual(api.MODULE_CATALOG.find((item) => item.route === "upload")?.title, "Загрузка данных и опрос устройств");
    assert(source.includes('ui.pollingImportSummary = { title: result.cancelled'));
    assert(source.includes('ui.pollingImportSummary && !ui.inventoryBusy'));
    assert(!source.includes('<header class="topbar">'));
    assert(css.includes('.upload-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)'));
    assert(css.includes('.upload-folder-card { grid-column: auto; }'));
    assert(!source.includes('>Рабочее пространство</p>'));
    assert(!source.includes('class="polling-choice-tags"'));
    assert(/\.polling-cascade\s*\{\s*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/.test(css));
    assert(css.includes('.polling-choice input {'));
    assert(css.includes('flex: 0 0 17px;'));
    assert(source.includes('data-toggle-password aria-label="Показать пароль"'));
    assert(source.includes('visibilityToggle.setAttribute("aria-pressed", String(reveal))'));
    assert(source.includes('row.querySelector(\'[name="password"]\').type = "password"'));
    assert(source.includes('class="polling-choice-heading"'));
    assert(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr));'));
    assert(fs.readFileSync(require("path").join(__dirname, "index.html"), "utf8").includes('runtime/sphere.js'));
    assertEqual(typeof require("./runtime/sphere").mount, "function");
    ["1. Выгрузка SR", "2. Общая папка результатов опросов", "3. Учётные данные оборудования", "4. План автоматического опроса", "Список устройств для выбранных действий", "Класс оборудования", "Дата и время начала опроса", "Интервал", "name=\"intervalMinSeconds\"", "name=\"intervalMaxSeconds\"", "HTTP Huawei TE20 (один IP)", "Telnet Huawei TE20 (один IP)", "Автообновление Huawei TE20 (один IP)", "SSH Huawei TE20 (один IP)", "NTP Huawei TE20 (один IP)", "Имя сервера NTP", "Управление питанием Huawei TE20 (один IP)"].forEach((text) => assert(source.includes(text), `Нет подписи: ${text}`));
    assert(source.includes("Открытие включает соответствующий сетевой сервис."));
    assert(source.includes("На одном выбранном Huawei TE20 будет отключено автообновление"));
    assert(source.includes("Интервал между опросами устройств"));
    assert(/intervalMinSeconds:\s*"0",\s*intervalMaxSeconds:\s*"0"/.test(source));
    assert(source.includes('name="intervalMinSeconds" aria-label="Интервал от, секунд" type="number" min="0"'));
    assert(source.includes('name="intervalMaxSeconds" aria-label="Интервал до, секунд" type="number" min="0"'));
    assert(source.includes("START_MVP_SPHERE_SR.py"));
    assert(!source.includes("start.ps1"));
    assert(!source.includes("START_MVP_SPHERE_SR.cmd"));
    assert(!source.includes('data-fill-login="admin"'));
    assert(source.includes("data-start-local-session"));
    assert(!source.includes("Первый непустой лист; «Домен» необязателен"));
    assert(!source.includes("План локального опроса"));
    assert(!source.includes("Производитель, необязательно"));
  });

  test("Экран Загрузка содержит адресный режим, IP-поле и локальную карточку цели", () => {
    if (typeof require !== "function") return;
    const fs = require("fs");
    const source = fs.readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    ["По фильтрам", "По IP-адресу", "IP-адрес", "Карточка выбранного устройства", "Домен", "Локация / адрес", "Инвентарный / серийный"].forEach((text) => assert(source.includes(text), `Нет элемента адресного плана: ${text}`));
    assert(source.includes("data-polling-ip-result"));
  });

  test("Polling plan v3 включает supported, unsupported и задачи без credentials", () => {
    const sr = api.importSrRows(api.createDemoState(), { filename: "plan.xlsx", headers: srHeaders(), rows: [srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron" }), srRow({ "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-77", "IP": "10.10.20.77", "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Crestron" })] });
    const result = api.createPollingPlan(sr.state, { categories: ["controller"], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL], scheduledAt: "2026-06-10T10:00:00", intervalSeconds: 10, credentialsReady: true, credentialSourceSha256: "a".repeat(64), actorId: "user-administrator" });
    assert(result.ok, result.errors?.join("; "));
    assertEqual(result.plan.selectionSummary.total, 2);
    assertEqual(result.plan.selectionSummary.implemented, 1);
    assertEqual(result.plan.status, "ready_for_local_cli");
    assert(!JSON.stringify(result.plan).toLowerCase().includes("password"));
    const exported = api.buildPollingPlanExport(result.state, result.plan.id);
    assert(exported.ok);
    assertEqual(exported.payload.schemaVersion, 3);
    assertEqual(exported.payload.managementTasks.length, 0);
    assertEqual(exported.payload.intervalSeconds, 10);
    assertEqual(exported.payload.authenticationInputSha256, "a".repeat(64));
    assertEqual(exported.payload.devices.length, 2);
    assert(exported.payload.devices.some((device) => device.manufacturer === "Extron" && device.pollingSupported));
    assert(exported.payload.devices.some((device) => device.manufacturer === "Crestron" && !device.pollingSupported));
    assert(!/password|login|credential/i.test(JSON.stringify(exported.payload)));
  });

  test("План передаёт включительные границы случайного интервала", () => {
    const sr = api.importSrRows(api.createDemoState(), { filename: "plan.xlsx", headers: srHeaders(), rows: [srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron" })] });
    const input = { categories: ["controller"], manufacturers: [api.POLLING_ALL], models: [api.POLLING_ALL], scheduledAt: "2026-06-10T10:00:00", intervalMinSeconds: "5", intervalMaxSeconds: "10", credentialsReady: true, credentialSourceSha256: "a".repeat(64) };
    const result = api.createPollingPlan(sr.state, input);
    assert(result.ok, result.errors?.join("; "));
    const exported = api.buildPollingPlanExport(result.state, result.plan.id);
    assertEqual(exported.payload.intervalMinSeconds, 5);
    assertEqual(exported.payload.intervalMaxSeconds, 10);
    assert(!Object.hasOwn(exported.payload, "intervalSeconds"));
    assert(!api.createPollingPlan(sr.state, { ...input, intervalMinSeconds: "11" }).ok);
    assert(!api.createPollingPlan(sr.state, { ...input, intervalMaxSeconds: "" }).ok);
    assert(!api.createPollingPlan(sr.state, { ...input, intervalMinSeconds: "1.5" }).ok);
    const immediate = api.createPollingPlan(sr.state, { ...input, intervalMinSeconds: "0", intervalMaxSeconds: "0" });
    assert(immediate.ok, immediate.errors?.join("; "));
    assertEqual(api.buildPollingPlanExport(immediate.state, immediate.plan.id).payload.intervalMinSeconds, 0);
    assertEqual(api.buildPollingPlanExport(immediate.state, immediate.plan.id).payload.intervalMaxSeconds, 0);
    const multipleRows = [10, 20, 30].map((number) => srRow({ "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", "Инвентарный номер": `INV-${number}`, "Серийный номер": `SER-${number}`, MAC: `02-00-00-00-00-${number}`, IP: `192.0.2.${number}` }));
    const multiple = api.importSrRows(api.createDemoState(), { filename: "multiple.xlsx", headers: srHeaders(), rows: multipleRows });
    const noPause = api.createPollingPlan(multiple.state, { ...input, intervalMinSeconds: "0", intervalMaxSeconds: "0" });
    assert(noPause.ok, noPause.errors?.join("; "));
    assertEqual(api.buildPollingPlanExport(noPause.state, noPause.plan.id).payload.intervalMaxSeconds, 0);
    const repeated = api.createPollingPlan(multiple.state, { ...input, intervalMinSeconds: "5", intervalMaxSeconds: "5" });
    assert(!repeated.ok);
    assert(repeated.errors.some((error) => error.includes("соседние интервалы")));
    assert(api.createPollingPlan(multiple.state, { ...input, intervalMinSeconds: "0", intervalMaxSeconds: "1" }).ok);
  });

  test("Режим 0–0 требует отдельного подтверждения перед запуском", () => {
    const zero = { intervalMinSeconds: "0", intervalMaxSeconds: "0" };
    assert(api.isZeroIntervalRange(zero));
    assert(api.isZeroIntervalRange({ intervalMinSeconds: 0, intervalMaxSeconds: 0 }));
    assert(!api.isZeroIntervalRange({ intervalMinSeconds: "", intervalMaxSeconds: "0" }));
    assert(!api.isZeroIntervalRange({ intervalMinSeconds: "0", intervalMaxSeconds: "1" }));
    assert(!api.pollingStartEnabled(zero, false, false));
    assert(api.pollingStartEnabled(zero, true, false));
    assert(api.pollingStartEnabled({ intervalMinSeconds: "0", intervalMaxSeconds: "1" }, false, false));
    assert(!api.pollingStartEnabled(zero, true, true));
    if (typeof require !== "function") return;
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    assert(source.includes("При диапазоне 0–0 между опросами устройств не будет пауз"));
    assert(source.includes("data-zero-interval-warning role=\"alert\""));
    assert(source.includes("data-confirm-zero-interval"));
    assert(source.includes("data-start-automatic-polling"));
    assert(source.includes('formData.get("confirmNoInterval") === "on"'));
    assert(source.includes('if (ui.pollingPlanSelection[event.target.name] !== value) ui.zeroIntervalAcknowledged = false'));
  });

  function dashboardFixture() {
    const imported = api.importSrRows(api.createDemoState(), {
      filename: "dashboard-sr.xlsx", importedAt: "2026-08-10T08:00:00.000Z", headers: srHeaders(), rawSha256: "dashboard-sr",
      rows: [
        srRow({ "Название комнаты": "VIP Зал", "VIP комната": "Да", "VIP оборудование": "Да", "Инвентарный номер": "D-1", "Серийный номер": "DS-1", MAC: "02-00-00-00-00-01", IP: "10.20.0.1", "Производитель": "Cisco", "Модель": "Webex Room Kit" }),
        srRow({ "Название комнаты": "VIP Зал", "VIP комната": "Да", "Инвентарный номер": "D-2", "Серийный номер": "DS-2", MAC: "02-00-00-00-00-02", IP: "10.20.0.2", "Тип оборудования": "controller", "Тип модели": "Контроллер", "Производитель": "Extron", "Модель": "IPCP Pro 255" }),
        srRow({ "Название комнаты": "Обычный зал", "Адрес комнаты": "Казань", "VIP комната": "Нет", "Инвентарный номер": "D-3", "Серийный номер": "DS-3", MAC: "02-00-00-00-00-03", IP: "10.20.0.3", "Тип модели": "Панель управления", "Производитель": "Crestron", "Модель": "TS-1070" })
      ]
    });
    const state = imported.state;
    const [vcs, controller, panel] = state.inventoryDevices;
    vcs.pollingCapability = { support: "implemented", transport: "synthetic-test" };
    controller.pollingCapability = { support: "implemented", transport: "synthetic-test" };
    panel.pollingCapability = { support: "not_implemented", transport: null };
    state.pollingRuns.push({ id: "run-old", kind: "import", capturedAt: "2026-08-08T10:00:00.000Z", importedAt: "2026-08-08T10:05:00.000Z", deviceIds: [vcs.id], fileCount: 1, successCount: 1, errorCount: 0 });
    state.pollingRuns.push({ id: "run-latest", kind: "import", capturedAt: "2026-08-10T10:00:00.000Z", importedAt: "2026-08-10T10:05:00.000Z", deviceIds: [vcs.id, controller.id], fileCount: 3, successCount: 1, errorCount: 2 });
    state.pollingResults.push(
      { id: "r-old", runId: "run-old", deviceId: vcs.id, filename: "10.20.0.1.json", capturedAt: "2026-08-08T10:00:00.000Z", importedAt: "2026-08-08T10:05:00.000Z", pollStatus: "error", pingStatus: "failed", matchStatus: "matched", parseStatus: "parsed" },
      { id: "r-vcs", runId: "run-latest", deviceId: vcs.id, filename: "10.20.0.1.json", capturedAt: "2026-08-10T10:00:00.000Z", importedAt: "2026-08-10T10:05:00.000Z", pollStatus: "success", pingStatus: "ok", matchStatus: "matched", parseStatus: "parsed" },
      { id: "r-controller", runId: "run-latest", deviceId: controller.id, filename: "10.20.0.2.json", capturedAt: "2026-08-10T10:00:00.000Z", importedAt: "2026-08-10T10:05:00.000Z", pollStatus: "error", pingStatus: "failed", matchStatus: "matched", parseStatus: "parsed" },
      { id: "r-unmatched", runId: "run-latest", deviceId: null, filename: "10.20.9.9.json", filenameIp: "10.20.9.9", capturedAt: "2026-08-10T10:00:00.000Z", importedAt: "2026-08-10T10:05:00.000Z", pollStatus: "error", pingStatus: "unknown", matchStatus: "unmatched", parseStatus: "parsed" }
    );
    state.deviceChanges.push({ id: "change-1", deviceId: controller.id, fromPollingResultId: "r-old-controller", toPollingResultId: "r-controller", detectedAt: "2026-08-10T10:01:00.000Z", status: "active", path: "$.Firmware.version", oldValue: "1", newValue: "2" });
    state.inventoryIssues.push({ id: "issue-1", kind: "unmatched_ip", sourceType: "polling_result", sourceId: "r-unmatched", timestamp: "2026-08-10T10:02:00.000Z", createdAt: "2026-08-10T10:02:00.000Z", status: "open", message: "IP не сопоставлен" });
    return { state, vcs, controller, panel };
  }

  test("Dashboard summary корректно обрабатывает пустой inventory", () => {
    const summary = api.getDashboardSummary(api.createDemoState(), {}, { now: "2026-08-10T12:00:00.000Z" });
    assert(summary.valid);
    assertEqual(summary.inventory.total, 0);
    assertEqual(summary.context.sr, null);
    assertEqual(summary.emptyState, "no_sr");
  });

  test("Dashboard current state не дублирует device из-за нескольких snapshots", () => {
    const { state } = dashboardFixture();
    const summary = api.getDashboardSummary(state, { period: "7d" }, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.inventory.total, 3);
    assertEqual(summary.coverage.everPolled, 2);
    assertEqual(summary.coverage.success, 1);
    assertEqual(summary.coverage.failed, 1);
    assertEqual(summary.problems.currentPingFailures, 1);
    assertEqual(summary.periodMetrics.pingFailures, 2, "period включает старый и текущий ping failure");
  });

  test("Dashboard отличает unsupported от supported not-polled и failed", () => {
    const { state, vcs } = dashboardFixture();
    state.pollingResults = state.pollingResults.filter((result) => result.deviceId !== vcs.id);
    const summary = api.getDashboardSummary(state, {}, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.coverage.notPolled, 1);
    assertEqual(summary.coverage.unsupported, 1);
    assertEqual(summary.coverage.failed, 1);
  });

  test("Dashboard latest-state использует новый успешный snapshot, period сохраняет старую ошибку", () => {
    const { state } = dashboardFixture();
    const summary = api.getDashboardSummary(state, { period: "7d" }, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.coverage.success, 1);
    assertEqual(summary.problems.currentPingFailures, 1);
    assertEqual(summary.periodMetrics.failedResults, 3);
  });

  test("Dashboard фильтрует category, manufacturer, model, location, VIP и status", () => {
    const { state, controller } = dashboardFixture();
    const summary = api.getDashboardSummary(state, { category: "controller", manufacturer: "Extron", model: "IPCP Pro 255", locationId: controller.locationId, vip: "true", pollStatus: "failed" }, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.inventory.total, 1);
    assertEqual(summary.coverage.failed, 1);
  });

  test("Dashboard invalid custom range возвращает safe validation result", () => {
    const summary = api.getDashboardSummary(dashboardFixture().state, { period: "custom", dateFrom: "2026-08-11", dateTo: "2026-08-10" });
    assert(!summary.valid);
    assert(summary.errors[0].includes("диапазон"));
  });

  test("Dashboard агрегирует VIP и проблемные локации без двойного счёта", () => {
    const { state } = dashboardFixture();
    const summary = api.getDashboardSummary(state, {}, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.vip.locations, 1);
    assertEqual(summary.vip.devices, 2);
    assertEqual(summary.vip.problems, 1);
    assertEqual(summary.locations[0].name, "VIP Зал");
    assertEqual(summary.locations[0].problemDevices, 1);
  });

  test("Dashboard разделяет unmatched/data issues и equipment failures", () => {
    const summary = api.getDashboardSummary(dashboardFixture().state, {}, { now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.problems.currentFailures, 1);
    assertEqual(summary.problems.unmatched, 1);
    assert(summary.problems.dataErrors >= 1);
    assert(summary.latestProblems.some((item) => item.scope === "data"));
    assert(summary.latestProblems.some((item) => item.scope === "equipment"));
  });

  test("Dashboard changes различает устройства и записи", () => {
    const { state, controller } = dashboardFixture();
    state.deviceChanges.push({ id: "change-2", deviceId: controller.id, fromPollingResultId: "r-old-controller", toPollingResultId: "r-controller", detectedAt: "2026-08-10T10:03:00.000Z", status: "active", path: "$.Name", oldValue: "A", newValue: "B" });
    const summary = api.getDashboardSummary(state, {}, { limit: 1, now: "2026-08-10T12:00:00.000Z" });
    assertEqual(summary.changes.changedDevices, 1);
    assertEqual(summary.changes.total, 2);
    assertEqual(summary.recentChanges.length, 1);
  });

  test("Dashboard blocked analytics не подменяются нулями", () => {
    const blocked = api.getDashboardSummary(dashboardFixture().state, {}).blockedAnalytics;
    assertEqual(blocked.authorization, null);
    assertEqual(blocked.reboots, "available");
    assertEqual(blocked.gcPlus, null);
    assertEqual(blocked.freshnessThreshold, null);
  });

  function rebootResult(id, deviceId, observedAt, uptimeValue, overrides = {}) {
    const deviceDate = new Date(observedAt).toUTCString().replace(" GMT", "");
    return {
      id,
      deviceId,
      parseStatus: "parsed",
      matchStatus: "matched",
      capturedAt: observedAt,
      capturedAtSource: "file_last_modified",
      observationAt: observedAt,
      observationAtSource: "payload_captured_at",
      normalizedData: { webBlocks: { "Device Status": { Date: deviceDate, "Uptime Seconds": uptimeValue } } },
      ...overrides
    };
  }

  function rebootFixture(results) {
    const state = api.createDemoState();
    state.locations.push({ id: "reboot-location", name: "Локация А", address: "Адрес А", inCurrentSr: true, vip: false });
    state.inventoryDevices.push({
      id: "reboot-device", name: "Контроллер А", category: "controller", manufacturerRaw: "Производитель А",
      manufacturerNormalized: "производитель а", modelRaw: "Модель А", ip: "198.51.100.10", locationId: "reboot-location", inCurrentSr: true
    });
    state.pollingResults.push(...results);
    return state;
  }

  test("Модуль перезагрузок расположен между Главным экраном и Оборудованием", () => {
    const topRoutes = api.PRODUCT_CATALOG.buildNavigation(api.MODULE_CATALOG).map((item) => item.route);
    assertEqual(topRoutes.slice(0, 7).join(","), "dashboard,reboots,project-versions,firmware-versions,poll-sr-comparison,connection-errors,equipment");
  });

  test("Uptime извлекается только из поддерживаемого числа или строгой строки", () => {
    const numeric = api.extractRebootObservation(rebootResult("r1", "reboot-device", "2026-08-10T10:00:00.000Z", 61));
    assert(numeric.eligible);
    assertEqual(numeric.observation.uptimeSeconds, 61);
    const formatted = api.extractRebootObservation(rebootResult("r2", "reboot-device", "2026-08-10T11:00:00.000Z", undefined, { normalizedData: { webBlocks: { "Device Status": { Date: "Mon, 10 Aug 2026 11:00:00", Uptime: "1d 2h 3m 4s" } } } }));
    assert(formatted.eligible);
    assertEqual(formatted.observation.uptimeSeconds, 93784);
    const conflict = api.extractRebootObservation(rebootResult("r3", "reboot-device", "2026-08-10T12:00:00.000Z", 10, { normalizedData: { webBlocks: { "Device Status": { Date: "Mon, 10 Aug 2026 12:00:00", "Uptime Seconds": 10, Uptime: "0h 0m 11s" } } } }));
    assertEqual(conflict.reason, "conflicting_uptime");
    const invalidDate = api.extractRebootObservation(rebootResult("r4", "reboot-device", "2026-08-10T12:00:00.000Z", 10, { normalizedData: { webBlocks: { "Device Status": { Date: "неизвестная дата", Uptime: "0h 0m 10s" } } } }));
    assertEqual(invalidDate.reason, "invalid_device_date");
  });

  test("Extron Date минус Uptime вычисляет и объединяет перезагрузки", () => {
    const example = rebootFixture([rebootResult("example", "reboot-device", "2027-01-01T00:00:00.000Z", undefined, {
      normalizedData: { webBlocks: { "Device Status": { Date: "Mon, 01 Jun 2026 09:56:35", Time: "Mon, 01 Jun 2026 09:56:35", "Time Zone": { error: "" }, Uptime: "2d 23h 5m 58s" } } }
    })]);
    const exampleAnalytics = api.getRebootAnalytics(example, { period: "all" }, { timeZone: "UTC" });
    assertEqual(exampleAnalytics.events.length, 1);
    assertEqual(exampleAnalytics.events[0].estimatedAt, "2026-05-29T10:50:37.000Z");
    assertEqual(exampleAnalytics.events[0].observedAtSource, "device_status_date");

    const continuous = rebootFixture([
      rebootResult("r1", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("r2", "reboot-device", "2026-08-10T11:00:00.000Z", 7200)
    ]);
    assertEqual(api.getRebootAnalytics(continuous, { period: "all" }).events.length, 1);
    const rebooted = rebootFixture([
      rebootResult("r1", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("r2", "reboot-device", "2026-08-10T12:00:00.000Z", 600)
    ]);
    const analytics = api.getRebootAnalytics(rebooted, { period: "all" });
    assertEqual(analytics.events.length, 2);
    assertEqual(analytics.summary.minimumReboots, 2);
    assertEqual(analytics.events[0].minimumCount, 1);
    assertEqual(analytics.events[0].ruleVersion, "extron-reboot-v2");
    const longGap = rebootFixture([
      rebootResult("r1", "reboot-device", "2026-08-01T10:00:00.000Z", 60),
      rebootResult("r2", "reboot-device", "2026-08-10T10:00:00.000Z", 86400)
    ]);
    assertEqual(api.getRebootAnalytics(longGap, { period: "all" }).events.length, 2, "Reboot после первого опроса определяется даже при большем втором uptime");
  });

  test("Legacy файл использует timestamp файла с ограниченной достоверностью", () => {
    const timestamp = api.resolvePollingResultTimestamp({ lastModified: Date.UTC(2026, 7, 10, 10, 0, 0) });
    const observation = api.resolvePollingObservationTimestamp({}, timestamp);
    assertEqual(observation.source, "file_last_modified");
    assertEqual(observation.confidence, "limited");
    const extracted = api.extractRebootObservation(rebootResult("legacy", "reboot-device", observation.observationAt, undefined, {
      observationAtSource: observation.source,
      observationConfidence: observation.confidence,
      normalizedData: { webBlocks: { "Device Status": { Uptime: "2d 3h 4m 5s" } } }
    }));
    assert(extracted.eligible);
    assertEqual(extracted.observation.confidence, "limited");
    const automatic = api.resolvePollingObservationTimestamp({ uptimeObservedAt: "2026-08-10T10:00:05.000Z", capturedAt: "2026-08-10T10:00:00.000Z" }, timestamp);
    assertEqual(automatic.observationAt, "2026-08-10T10:00:05.000Z");
    assertEqual(automatic.source, "payload_uptime_observed_at");
    assertEqual(automatic.confidence, "confirmed");
  });

  test("Поздние данные и одинаковые timestamps пересобирают историю без ложных дублей", () => {
    const state = rebootFixture([
      rebootResult("late", "reboot-device", "2026-08-10T12:00:00.000Z", 600),
      rebootResult("first", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("same-time", "reboot-device", "2026-08-10T12:00:00.000Z", 700)
    ]);
    const analytics = api.getRebootAnalytics(state, { period: "all" });
    assertEqual(analytics.events.length, 1);
    assert(analytics.coverage.unknownPairs >= 1);
  });

  test("Фильтры перезагрузок используют единый набор для итогов и распределений", () => {
    const state = rebootFixture([
      rebootResult("r1", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("r2", "reboot-device", "2026-08-10T12:00:00.000Z", 600)
    ]);
    const included = api.getRebootAnalytics(state, { period: "all", address: "Адрес А" }, { timeZone: "UTC" });
    assertEqual(included.summary.minimumReboots, included.events.length);
    assertEqual(included.byDate.reduce((sum, item) => sum + item.count, 0), included.events.length);
    assertEqual(included.byHour.reduce((sum, item) => sum + item.count, 0), included.events.length);
    assertEqual(api.getRebootAnalytics(state, { period: "all", address: "Другой адрес" }).events.length, 0);
  });

  test("Раскрываемые рейтинги не смешивают одноимённые устройства и считают адрес один раз за дату", () => {
    const state = rebootFixture([
      rebootResult("one", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("two", "reboot-device", "2026-08-10T12:00:00.000Z", 600),
      rebootResult("three", "reboot-device-2", "2026-08-10T13:00:00.000Z", 1800)
    ]);
    state.inventoryDevices[0].macNormalized = "02:00:00:00:00:01";
    state.locations.find((item) => item.id === "reboot-location").vip = true;
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "reboot-device-2", ip: "198.51.100.11", macNormalized: "02:00:00:00:00:02" });
    const analysis = api.getRebootAnalytics(state, { period: "all" }, { timeZone: "UTC" });
    assertEqual(analysis.summary.minimumReboots, 3);
    assertEqual(analysis.summary.affectedDevices, 2);
    assertEqual(analysis.summary.affectedLocations, 1);
    assertEqual(analysis.details.devices.length, 2);
    assertEqual(analysis.details.devices[0].count, 2);
    assertEqual(analysis.details.devices[1].count, 1);
    assertEqual(analysis.details.devices[0].mac, "02:00:00:00:00:01");
    assertEqual(analysis.details.devices[0].vip, true);
    assertEqual(analysis.details.topDates[0].count, 3);
    assertEqual(analysis.details.topDates[0].addresses.length, 1);
    assertEqual(analysis.details.topDates[0].addresses[0].count, 3);
    assertEqual(analysis.details.topDevices[0].rebootDates[0].date, "2026-08-10");
    assertEqual(analysis.details.topDevices[0].rebootDates[0].count, 2);
    assertEqual(analysis.details.topLocationsByDevices[0].uniqueDeviceCount, 2);
    assertEqual(analysis.details.topLocationsByDevices[0].count, 3);
    assertEqual(analysis.details.topLocationsByDevices[0].deviceNames.length, 2);
  });

  test("TOP 5 часов раскрывает локации, адреса и устройства без повторного счёта", () => {
    const state = rebootFixture([
      rebootResult("a1", "reboot-device", "2026-08-10T10:00:00.000Z", 3600),
      rebootResult("a2", "reboot-device", "2026-08-10T10:30:00.000Z", 4500),
      rebootResult("b1", "reboot-device-2", "2026-08-10T10:20:00.000Z", 3600),
      rebootResult("c1", "reboot-device-3", "2026-08-10T10:15:00.000Z", 3600)
    ]);
    state.locations.push({ id: "reboot-location-2", name: "Локация Б", address: "Адрес Б", inCurrentSr: true });
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "reboot-device-2", name: "Контроллер Б", ip: "198.51.100.11" });
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "reboot-device-3", name: "Контроллер В", ip: "198.51.100.12", locationId: "reboot-location-2" });
    const details = api.getRebootAnalytics(state, { period: "all" }, { timeZone: "UTC" }).details;
    assertEqual(details.topHours[0].hour, "09");
    assertEqual(details.topHours[0].count, 4);
    assertEqual(details.topHours[0].locations.length, 2);
    assertEqual(details.topHours[0].locations[0].locationName, "Локация А");
    assertEqual(details.topHours[0].locations[0].address, "Адрес А");
    assertEqual(details.topHours[0].locations[0].count, 3);
    assertEqual(details.topHours[0].locations[0].devices.length, 2);
    assertEqual(details.topHours[0].locations[0].devices[0].count, 2);
    assertEqual(details.topHours[0].locations[1].address, "Адрес Б");
    assertEqual(details.topHours[0].locations[1].count, 1);
    assertEqual(details.topDevices[0].rebootDates[0].count, 2);
  });

  test("Обзор перезагрузок содержит 13 раскрываемых карточек без постоянной таблицы событий", () => {
    if (typeof require !== "function") return;
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    const view = source.slice(source.indexOf("  function renderReboots()"), source.indexOf("  function renderAnalyticsPage("));
    assertEqual((view.match(/renderRebootCard\(/g) || []).length, 13);
    assert(view.includes("renderRebootDetail(analytics)"));
    assert(!view.includes("reboot-events"));
    assert(source.includes('data-reboot-view="${view}"'));
    assert(source.includes('<span class="reboot-top-list" role="list">'));
    assert(view.includes('analytics.details.topDates.map((item) => ({ label: item.date, count: item.count }))'));
    assert(view.includes('analytics.details.topLocationsByDevices.map((item) => ({ label: item.locationName, count: item.uniqueDeviceCount, detail: item.deviceNames.join(", ") }))'));
    assert(source.includes('"Даты перезагрузок"'));
    assert(source.includes('"Перезагрузки в локации"'));
  });

  test("TOP 5 ограничивает число дат и часов, сохраняя полную динамику", () => {
    const results = Array.from({ length: 6 }, (_, index) => rebootResult(`day-${index}`, "reboot-device", new Date(Date.UTC(2026, 7, 10 + index, index, 0, 0)).toISOString(), 60));
    const analytics = api.getRebootAnalytics(rebootFixture(results), { period: "all" }, { timeZone: "UTC" });
    assertEqual(analytics.events.length, 6);
    assertEqual(analytics.details.topDates.length, 5);
    assertEqual(analytics.details.topHours.length, 5);
    assertEqual(analytics.byDate.length, 6);
    assertEqual(analytics.byHour.reduce((sum, item) => sum + item.count, 0), 6);
  });

  test("Версии сравниваются по времени только внутри своего устройства", () => {
    const state = rebootFixture([]);
    state.inventoryDevices.push({ ...state.inventoryDevices[0], id: "reboot-device-2", nameRaw: "Контроллер Б", ip: "198.51.100.11" });
    const result = (id, deviceId, date, project, firmware, status = "success") => ({
      id, deviceId, capturedAt: date, parseStatus: "parsed", matchStatus: "matched", pollStatus: status,
      normalizedData: { webBlocks: { "Project Info": project === null ? {} : { Version: project }, Firmware: firmware === null ? {} : { Version: firmware } } }
    });
    state.pollingResults.push(
      result("late", "reboot-device", "2026-08-12T10:00:00.000Z", "2.0", "5.0"),
      result("first", "reboot-device", "2026-08-10T10:00:00.000Z", "1.0", "4.0"),
      result("other", "reboot-device-2", "2026-08-11T10:00:00.000Z", "9.0", "9.0"),
      result("missing", "reboot-device", "2026-08-13T10:00:00.000Z", null, null),
      result("failed", "reboot-device", "2026-08-14T10:00:00.000Z", "3.0", "6.0", "processing_error"),
      { ...result("ambiguous", "reboot-device", "2026-08-15T10:00:00.000Z", "4.0", "7.0"), matchStatus: "ambiguous" }
    );
    const projects = api.getVersionAnalysis(state, "project");
    const firmware = api.getVersionAnalysis(state, "firmware");
    assertEqual(projects.rows.length, 3);
    assertEqual(projects.changes, 1);
    assertEqual(projects.rows.find((item) => item.resultId === "late").previousVersion, "1.0");
    assertEqual(projects.rows.find((item) => item.resultId === "other").comparison, "first");
    assertEqual(firmware.rows.find((item) => item.resultId === "late").previousVersion, "4.0");
  });

  test("Ошибки авторизации и сети выводятся раздельно без ошибок обработки", () => {
    const state = rebootFixture([]);
    state.pollingResults.push(
      { id: "auth-1", deviceId: "reboot-device", matchStatus: "matched", pollStatus: "authorization_error", capturedAt: "2026-08-10T10:00:00.000Z" },
      { id: "auth-2", deviceId: "reboot-device", matchStatus: "matched", pollStatus: "authorization_error", capturedAt: "2026-08-11T10:00:00.000Z" },
      { id: "network", deviceId: "reboot-device", matchStatus: "matched", pollStatus: "network_unreachable", capturedAt: "2026-08-12T10:00:00.000Z" },
      { id: "other", deviceId: "reboot-device", matchStatus: "matched", pollStatus: "processing_error", capturedAt: "2026-08-13T10:00:00.000Z" }
    );
    const analysis = api.getConnectionErrorAnalysis(state);
    assertEqual(analysis.authorization.length, 1);
    assertEqual(analysis.authorization[0].count, 2);
    assertEqual(analysis.network.length, 1);
    assertEqual(analysis.network[0].count, 1);
  });

  test("Аналитика перезагрузок обрабатывает 5000 устройств и 25000 результатов быстрее 2 секунд", () => {
    const state = api.createDemoState();
    state.locations.push({ id: "reboot-large-location", name: "Synthetic", address: "Synthetic", inCurrentSr: true });
    for (let deviceIndex = 0; deviceIndex < 5000; deviceIndex += 1) {
      const deviceId = `reboot-large-${deviceIndex}`;
      state.inventoryDevices.push({ id: deviceId, nameRaw: `Device ${deviceIndex}`, category: "controller", manufacturerRaw: "Synthetic", modelRaw: "Synthetic", ipNormalized: `198.51.${Math.floor(deviceIndex / 250) % 250}.${deviceIndex % 250 + 1}`, locationId: "reboot-large-location", inCurrentSr: true });
      for (let resultIndex = 0; resultIndex < 5; resultIndex += 1) {
        state.pollingResults.push(rebootResult(`${deviceId}-${resultIndex}`, deviceId, new Date(Date.UTC(2026, 7, 1, resultIndex, 0, 0)).toISOString(), 3600 + resultIndex * 3600));
      }
    }
    const started = Date.now();
    const analytics = api.getRebootAnalytics(state, { period: "all" }, { timeZone: "UTC" });
    const elapsed = Date.now() - started;
    assertEqual(analytics.events.length, 5000);
    assert(elapsed < 2000, `Расчёт занял ${elapsed} мс`);
  });

  test("Inventory drill-down filters поддерживают ping/change/support/model/location", () => {
    const { state, controller, panel } = dashboardFixture();
    assertEqual(api.filterInventoryDevices(state, "controller", { ping: "failed", changed: "true", model: "IPCP Pro 255", locationId: controller.locationId }).length, 1);
    assertEqual(api.filterInventoryDevices(state, "panel", { support: "unsupported" }).length, 1);
    assertEqual(api.filterInventoryDevices(state, "panel", { support: "supported" }).length, 0);
    assert(panel);
  });

  test("Таблица Site name использует фильтры и только последнее актуальное чтение устройства", () => {
    const candidate = api.createDemoState();
    candidate.locations = [
      { id: "site-location-a", name: "Локация А", address: "Адрес А", vip: false },
      { id: "site-location-b", name: "Локация Б", address: "Адрес Б", vip: false }
    ];
    candidate.inventoryDevices = [
      { id: "site-vcs-a", category: "vcs", nameRaw: "Кодек А", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE40", ipNormalized: "192.0.2.11", macNormalized: "00:11:22:33:44:11", locationId: "site-location-a", domain: "Домен А", inCurrentSr: true },
      { id: "site-vcs-b", category: "vcs", nameRaw: "Кодек Б", manufacturerRaw: "Huawei", manufacturerNormalized: "huawei", modelRaw: "TE40", ipNormalized: "192.0.2.12", macNormalized: "00:11:22:33:44:12", locationId: "site-location-a", domain: "Домен А", inCurrentSr: true },
      { id: "site-vcs-c", category: "vcs", nameRaw: "Кодек В", manufacturerRaw: "Polycom", manufacturerNormalized: "polycom", modelRaw: "RealPresence Group 500", ipNormalized: "192.0.2.13", locationId: "site-location-b", domain: "Домен Б", inCurrentSr: false },
      { id: "site-controller", category: "controller", nameRaw: "Контроллер", manufacturerRaw: "Extron", manufacturerNormalized: "extron", modelRaw: "IPCP Pro 250", ipNormalized: "192.0.2.14", locationId: "site-location-a", inCurrentSr: true }
    ];
    candidate.pollingResults = [
      { id: "site-old-a", deviceId: "site-vcs-a", capturedAt: "2026-09-01T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, siteName: { status: "read", value: "Старое имя" } }) },
      { id: "site-new-a", deviceId: "site-vcs-a", capturedAt: "2026-10-01T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, siteName: { status: "read", value: "Новое имя" } }) },
      { id: "site-old-b", deviceId: "site-vcs-b", capturedAt: "2026-09-01T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, siteName: { status: "read", value: "Не подставлять" } }) },
      { id: "site-new-b", deviceId: "site-vcs-b", capturedAt: "2026-10-02T10:00:00Z", parseStatus: "parsed", operationalStatus: "processing_error", normalizedData: {} },
      { id: "site-new-c", deviceId: "site-vcs-c", capturedAt: "2026-10-03T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, webBlocks: { "Device Info": { Model: "RealPresence Group 500", "System Name": "Polycom имя системы" } } }) }
    ];
    const currentRows = api.buildVcsSiteNameRows(candidate, { current: "yes" });
    assertEqual(currentRows.length, 2);
    assertEqual(currentRows[0].siteName, "Новое имя");
    assertEqual(currentRows[0].deviceName, "Кодек А");
    assertEqual(currentRows[0].address, "Адрес А");
    assertEqual(currentRows[0].domain, "Домен А");
    assertEqual(currentRows[1].siteName, null);
    candidate.pollingResults.push({ id: "site-unavailable-b", deviceId: "site-vcs-b", capturedAt: "2026-10-04T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, siteName: { status: "unavailable", value: null }, webBlocks: { "Device Info": { "Site Name": "Не подставлять" } } }) });
    assertEqual(api.buildVcsSiteNameRows(candidate, { current: "yes" })[1].siteName, null);
    const filtered = api.buildVcsSiteNameRows(candidate, { current: "all", manufacturer: "Polycom", model: "RealPresence Group 500", locationId: "site-location-b" });
    assertEqual(filtered.length, 1);
    assertEqual(filtered[0].siteName, "Polycom имя системы");
    const exported = api.buildVcsSiteNameXlsx(filtered);
    assert(exported.ok);
    const exportedSheet = global.XLSX.read(exported.bytes, { type: "array" }).Sheets["Site name"];
    assertEqual(global.XLSX.utils.sheet_to_json(exportedSheet, { header: 1 })[1][1], "Polycom имя системы");
    candidate.inventoryDevices[2].modelRaw = "Polycom RealPresence Group 500";
    assertEqual(api.buildVcsSiteNameRows(candidate, { current: "all", manufacturer: "Polycom" })[0].siteName, "Polycom имя системы");
    candidate.pollingResults[4].normalizedData.webBlocks["Device Info"].Model = "RealPresence Group 700";
    assertEqual(api.buildVcsSiteNameRows(candidate, { current: "all", manufacturer: "Polycom" })[0].siteName, null);
    candidate.pollingResults.push({ id: "site-huawei-system-name", deviceId: "site-vcs-b", capturedAt: "2026-10-05T10:00:00Z", parseStatus: "parsed", operationalStatus: "success", normalizedData: api.pollingPayloadProjection({ ok: true, webBlocks: { "Device Info": { Model: "TE40", "System Name": "Не приравнивать" } } }) });
    assertEqual(api.buildVcsSiteNameRows(candidate, { current: "yes" })[1].siteName, null);
    assertEqual(api.buildVcsSiteNameRows(candidate, { current: "yes", manufacturer: "Polycom" }).length, 0);
  });

  test("Site name XLSX содержит семь нужных столбцов и буквальный текст, не формулу", () => {
    const formulaText = '=HYPERLINK("https://example.invalid", "test")';
    const created = api.buildVcsSiteNameXlsx([{ deviceName: "Кодек", siteName: formulaText, ip: "192.0.2.10", mac: "00:11:22:33:44:55", address: "Адрес", locationName: "Локация", domain: "Домен" }]);
    assert(created.ok, created.errors?.join("; "));
    const workbook = global.XLSX.read(created.bytes, { type: "array" });
    assertEqual(workbook.SheetNames.length, 1);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const matrix = global.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    assertEqual(JSON.stringify(matrix[0]), JSON.stringify(["Наименование устройства", "Site name", "IP", "MAC", "Адрес", "Наименование локации", "Домен"]));
    assertEqual(matrix[1][1], formulaText);
    assertEqual(sheet.B2.t, "s");
    assert(!sheet.B2.f);
    assertEqual(sheet.C2.t, "s");
    assertEqual(sheet.D2.t, "s");
  });

  test("Экран Терминалов ВКС переключает таблицу Site name и предлагает локальное скачивание", () => {
    if (typeof require !== "function") return;
    const source = require("fs").readFileSync(require("path").join(__dirname, "app.js"), "utf8");
    assert(source.includes('data-vcs-table-view="siteName"'));
    assert(source.includes('data-download-site-name'));
    assert(source.includes('buildVcsSiteNameRows(state, ui.inventoryFilters, devices)'));
    assert(source.includes('downloadBlob(file.bytes'));
    assert(!source.includes('fetch("/api/site-name'));
  });

  test("Пользовательский словарь закрепляет обязательные названия категорий", () => {
    assertEqual(api.UI_TERMS.categories.vcs, "Терминалы ВКС");
    assertEqual(api.UI_TERMS.categories.controller, "Главные контроллеры");
    assertEqual(api.UI_TERMS.categories.panel, "Панели управления");
    assertEqual(api.formatCategoryLabel("vcs"), "Терминалы ВКС");
    assertEqual(api.formatCategoryLabel("unknown"), "Данные отсутствуют");
  });

  test("Внутренние статусы опроса преобразуются в русские подписи", () => {
    assertEqual(api.formatPollStatus("success"), "Успешно");
    assertEqual(api.formatPollStatus("FAILED"), "Ошибка");
    assertEqual(api.formatPollStatus("not_polled"), "Не опрашивалось");
    assertEqual(api.formatPollStatus("unsupported"), "Автоматический опрос не поддерживается");
    assertEqual(api.formatPollStatus("unexpected_internal_code"), "Данные отсутствуют");
    assertEqual(api.formatPingStatus("failed"), "Нет ответа по сети");
    assertEqual(api.formatCapabilityStatus("supported"), "Автоматический опрос поддерживается");
  });

  test("Справочник содержит десять пользовательских разделов и неопределённые термины", () => {
    assertEqual(api.HELP_SECTIONS.length, 10);
    const entries = api.HELP_SECTIONS.flatMap((section) => section.entries);
    assert(entries.length >= 35, `Ожидалось не менее 35 карточек, получено ${entries.length}`);
    assertEqual(entries.find((entry) => entry.id === "term-sr")?.status, "needs_clarification");
    assertEqual(entries.find((entry) => entry.id === "abbr-gcplus")?.status, "needs_clarification");
    assertEqual(entries.find((entry) => entry.id === "logic-reboots")?.status, undefined);
  });

  test("Поиск Справочника находит термины, сокращения, определения и синонимы", () => {
    const ids = (query) => api.searchReferenceEntries(query).map((item) => item.id);
    assert(ids("ping").includes("status-no-network"));
    assert(ids("ВКС").includes("abbr-vks"));
    assert(ids("SR").includes("term-sr"));
    assert(ids("изменения").includes("term-change"));
    assert(ids("GCPlus").includes("abbr-gcplus"));
    assertEqual(api.searchReferenceEntries("   ").length, api.HELP_SECTIONS.flatMap((section) => section.entries).length);
    assertEqual(api.searchReferenceEntries("несуществующий-запрос").length, 0);
  });

  test("Контекстные подсказки используют единый русский источник", () => {
    assertEqual(api.UI_TERMS.tooltips.noNetwork, "Количество устройств, которые не ответили на проверку сетевой доступности.");
    assertEqual(api.UI_TERMS.tooltips.notPolled, "Устройство есть в выгрузке SR, но результаты его опросов отсутствуют.");
    assertEqual(api.UI_TERMS.tooltips.changedDevices, "Количество устройств, данные которых отличаются от предыдущего результата опроса.");
    assertEqual(api.HELP_TOPIC_BY_ROUTE.dashboard, "module-dashboard");
    assertEqual(api.HELP_TOPIC_BY_ROUTE.vcs, "module-vcs");
    assertEqual(api.HELP_TOPIC_BY_ROUTE.controllers, "module-controllers");
    assertEqual(api.HELP_TOPIC_BY_ROUTE.panels, "module-panels");
  });

  test("Русификация не изменяет исходные технические значения SR и JSON", async () => {
    const imported = api.importSrRows(api.createDemoState(), { filename: "raw-compatible.xlsx", headers: srHeaders(), rows: [srRow({ "Тип модели": "Video Conference" })] });
    assertEqual(imported.state.inventoryDevices[0].modelTypeRaw, "Video Conference");
    assertEqual(imported.state.inventoryDevices[0].category, "vcs");
    const polled = await api.ingestPollingResultText(imported.state, { folderName: "2026-08-10_12-00-00", name: "10.10.20.30.json", text: JSON.stringify({ ok: false, failedStage: "ping", ping: { ok: false }, "Controller Type": "TLP" }) });
    assertEqual(JSON.parse(polled.state.pollingResults[0].rawText)["Controller Type"], "TLP");
    assertEqual(polled.state.pollingResults[0].pingStatus, "failed");
  });

  test("Единый каталог синхронно добавляет, переименовывает и удаляет модуль", () => {
    const catalog = api.PRODUCT_CATALOG;
    const modules = api.deepClone(api.MODULE_CATALOG);
    const synthetic = {
      route: "synthetic-help", renderer: "reference", title: "Тестовый модуль", order: 80,
      helpId: "module-synthetic-help", contextHelp: false,
      summary: "Проверяет автоматическое обновление пользовательской навигации.",
      details: "Используется только как синтетическая запись модульного теста.",
      keywords: ["синтетический", "проверка"]
    };
    const added = [...modules, synthetic];
    assert(catalog.validateProductCatalog({ modules: added }).ok);
    assertEqual(catalog.buildNavigation(added).at(-1).title, "Тестовый модуль");
    assertEqual(catalog.buildModuleHelpSection(added).entries.at(-1).title, "Тестовый модуль");

    const renamed = added.map((item) => item.route === synthetic.route ? { ...item, title: "Обновлённый модуль" } : item);
    assertEqual(catalog.buildNavigation(renamed).at(-1).title, "Обновлённый модуль");
    assertEqual(catalog.buildModuleHelpSection(renamed).entries.at(-1).title, "Обновлённый модуль");

    const removed = renamed.filter((item) => item.route !== synthetic.route);
    assert(!catalog.buildNavigation(removed).some((item) => item.route === synthetic.route));
    assert(!catalog.buildModuleHelpSection(removed).entries.some((item) => item.id === synthetic.helpId));
  });

  test("Проверка каталога блокирует рассинхронизацию и статусы следуют словарю", () => {
    const catalog = api.PRODUCT_CATALOG;
    const modules = api.deepClone(api.MODULE_CATALOG);
    const duplicate = [...modules, { ...modules[0], order: 999 }];
    const missingRussian = modules.map((item, index) => index === 0 ? { ...item, title: "" } : item);
    const unknownRenderer = modules.map((item, index) => index === 0 ? { ...item, renderer: "missing-renderer" } : item);
    assert(!catalog.validateProductCatalog({ modules: duplicate }).ok);
    assert(!catalog.validateProductCatalog({ modules: missingRussian }).ok);
    assert(!catalog.validateProductCatalog({ modules: unknownRenderer }).ok);

    const terms = api.deepClone(api.UI_TERMS);
    terms.pingStatuses.failed = "Сеть недоступна";
    const statuses = catalog.buildStatusHelpSection(terms).entries;
    assertEqual(statuses.find((item) => item.id === "status-no-network").title, "Сеть недоступна");
    terms.pollStatuses.success = "";
    assert(!catalog.validateProductCatalog({ uiTerms: terms }).ok);
  });

  test("Dashboard selector обрабатывает 5000 devices и 25000 results быстрее 2 секунд", () => {
    const state = api.createDemoState();
    state.srImports.push({ id: "large-sr", importedAt: "2026-08-10T00:00:00.000Z", filename: "synthetic-large.xlsx" });
    state.locations.push({ id: "large-location", name: "Synthetic", address: "Test", vip: false, inCurrentSr: true });
    for (let index = 0; index < 5000; index += 1) {
      state.inventoryDevices.push({ id: `large-device-${index}`, category: ["vcs", "controller", "panel"][index % 3], manufacturerNormalized: `maker-${index % 20}`, manufacturerRaw: `Maker ${index % 20}`, modelRaw: `Model ${index % 100}`, locationId: "large-location", inCurrentSr: true, deviceVip: false, pollingCapability: { support: "implemented", transport: "synthetic-test" } });
      for (let resultIndex = 0; resultIndex < 5; resultIndex += 1) state.pollingResults.push({ id: `large-result-${index}-${resultIndex}`, runId: "large-run", deviceId: `large-device-${index}`, capturedAt: `2026-08-0${resultIndex + 1}T00:00:00.000Z`, pollStatus: resultIndex === 4 ? "success" : "error", pingStatus: resultIndex === 4 ? "ok" : "failed", matchStatus: "matched", parseStatus: "parsed" });
    }
    state.pollingRuns.push({ id: "large-run", kind: "import", capturedAt: "2026-08-05T00:00:00.000Z", fileCount: 25000, successCount: 5000, errorCount: 20000 });
    const started = Date.now();
    const summary = api.getDashboardSummary(state, { period: "30d" }, { now: "2026-08-10T00:00:00.000Z" });
    const elapsed = Date.now() - started;
    assertEqual(summary.inventory.total, 5000);
    assertEqual(summary.coverage.success, 5000);
    assert(elapsed < 2000, `Dashboard summary занял ${elapsed} ms`);
  });

  test("Dashboard analytics считает latest-result метрики без догадок", async () => {
    const sr = api.importSrRows(api.createDemoState(), { filename: "analytics.xlsx", headers: srHeaders(), rows: [srRow(), srRow({ "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-88", "IP": "10.10.20.88" })] });
    const polled = await api.ingestPollingRunFiles(sr.state, { folderName: "2026-06-01_09-41-28", files: [{ name: "10.10.20.30.json", text: JSON.stringify({ ok: false, failedStage: "ping", ping: { ok: false } }) }] });
    const metrics = api.getInventoryAnalytics(polled.state, "vcs");
    assertEqual(metrics.total, 2);
    assertEqual(metrics.polled, 1);
    assertEqual(metrics.unpolled, 1);
    assertEqual(metrics.errors, 1);
    assertEqual(metrics.pingFailures, 1);
    assertEqual(metrics.authorizationFailures, null);
  });

  test("Inventory selector фильтрует SR context и не скрывает неопрошенные устройства", () => {
    const imported = api.importSrRows(api.createDemoState(), { filename: "filters.xlsx", headers: srHeaders(), rows: [srRow(), srRow({ "Название комнаты": "Зал 202", "Адрес комнаты": "Санкт-Петербург", "Инвентарный номер": "INV-2", "Серийный номер": "SER-2", "MAC": "00-11-22-33-44-89", "IP": "10.10.20.89", "Производитель": "Huawei" })] });
    assertEqual(api.filterInventoryDevices(imported.state, "vcs", {}).length, 2);
    assertEqual(api.filterInventoryDevices(imported.state, "vcs", { search: "Зал 202", manufacturer: "Huawei", pollStatus: "never" }).length, 1);
  });

  test("Performance control: 10 snapshots по 100 devices обрабатываются быстрее 10 секунд", async () => {
    let state = api.createDemoState();
    let combinedRawBytes = 0;
    const startedAt = Date.now();
    for (let snapshotIndex = 0; snapshotIndex < 10; snapshotIndex += 1) {
      const payload = fixtures.snapshots.baseline();
      payload.snapshotId = `90000000-0000-4000-8000-${String(snapshotIndex + 1).padStart(12, "0")}`;
      payload.capturedAt = `2026-05-${String(snapshotIndex + 1).padStart(2, "0")}T06:00:00Z`;
      payload.webBlocks["Project Info"].Version = `1.${snapshotIndex}`;
      const devices = Array.from({ length: 100 }, (_, deviceIndex) => ({
        inventoryId: `synthetic-device-${deviceIndex}`,
        serialNumber: `SYN-${String(deviceIndex).padStart(4, "0")}`,
        addr: `10.50.${Math.floor(deviceIndex / 250)}.${(deviceIndex % 250) + 1}`,
        macAddress: `02:00:00:${String(snapshotIndex).padStart(2, "0")}:${String(Math.floor(deviceIndex / 100)).padStart(2, "0")}:${String(deviceIndex % 100).padStart(2, "0")}`,
        modelname: "Synthetic Panel",
        name: `Synthetic Device ${deviceIndex}`,
        partnum: "SYNTHETIC-ONLY",
        vtlpweb: []
      }));
      payload.webBlocks["Project Info"]["Connected Devices"] = devices;
      payload.webBlocks["Project Info"]["TLP Project"].systemdevs = devices.map((item) => api.deepClone(item));
      const text = JSON.stringify(payload);
      combinedRawBytes += new TextEncoder().encode(text).byteLength;
      const ingested = await api.ingestSnapshotText(state, {
        name: `performance-${snapshotIndex + 1}.json`,
        text,
        uploadedById: "user-av-engineer"
      });
      assert(["processed", "partial"].includes(ingested.outcome), ingested.errors?.join("; "));
      state = ingested.state;
    }
    const elapsedMs = Date.now() - startedAt;
    assert(combinedRawBytes <= api.DEFAULT_MAX_RAW_INPUT_BYTES, `Combined raw input ${combinedRawBytes} превышает 3 MiB control`);
    assert(elapsedMs < 10000, `Обработка заняла ${elapsedMs} ms`);
    assertEqual(state.snapshots.length, 10);
    assertEqual(state.assets.length, 101);
  });

  async function run() {
    const results = [];
    for (const item of tests) {
      try {
        await item.fn();
        results.push({ name: item.name, ok: true });
      } catch (error) {
        results.push({ name: item.name, ok: false, error: String(error.stack || error.message || error) });
      }
    }

    const failed = results.filter((item) => !item.ok);
    if (typeof document !== "undefined") {
      const summary = document.getElementById("test-summary");
      const list = document.getElementById("test-results");
      if (summary) {
        summary.className = failed.length ? "error-panel" : "success-panel";
        summary.textContent = failed.length
          ? `FAIL: ${failed.length} из ${results.length} проверок`
          : `PASS: ${results.length} из ${results.length} проверок`;
      }
      if (list) {
        list.innerHTML = results
          .map((item) => `<li><span>${api.escapeHtml(item.name)}</span><strong class="badge ${item.ok ? "success" : "critical"}">${item.ok ? "PASS" : "FAIL"}</strong>${item.error ? `<pre>${api.escapeHtml(item.error)}</pre>` : ""}</li>`)
          .join("");
      }
    } else {
      results.forEach((item) => {
        const status = item.ok ? "PASS" : "FAIL";
        console.log(`${status} ${item.name}${item.error ? `\n${item.error}` : ""}`);
      });
      console.log(`\n${failed.length ? "FAIL" : "PASS"}: ${results.length - failed.length}/${results.length}`);
      if (failed.length && typeof process !== "undefined") process.exitCode = 1;
    }

    global.MvpSphereSRTestResults = results;
  }

  run();
})(globalThis);
