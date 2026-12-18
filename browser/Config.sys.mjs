export function config(ctx) {
  const DEFAULT = ctx.normalizeConfig({});
  let current = DEFAULT;
  let raw = {};
  let source;
  let modified = -1;
  let size = -1;
  let error = null;

  function apply(next) {
    const previous = current;
    current = next;
    if (current.language !== previous.language) {
      ctx.island?.localize();
      ctx.pip?.localize();
    }
    ctx.island?.setMode(current.mode);
    if (current.ui.layout !== previous.ui.layout) ctx.island?.setLayout(current.ui.layout);
    if (
      current.language !== previous.language ||
      current.shortcuts.stop !== previous.shortcuts.stop ||
      current.shortcuts.pick !== previous.shortcuts.pick
    )
      ctx.island?.refresh();
  }

  function readConfig() {
    let file = ctx.localFile(ctx.configPath);
    if (!file.exists()) file = ctx.localFile(ctx.legacyConfigPath);
    if (!file.exists()) {
      if (source) {
        source = null;
        raw = {};
        error = null;
        apply(DEFAULT);
      }
      return current;
    }
    // why: Windows NTFS timestamps can stay identical across rapid writes within one tick; check fileSize too.
    if (source === file.path && file.lastModifiedTime === modified && file.fileSize === size) {
      if (error) throw error;
      return current;
    }
    source = file.path;
    modified = file.lastModifiedTime;
    size = file.fileSize;
    let next;
    try {
      raw = ctx.policy.parseConfig(ctx.readTextFile(file));
      next = ctx.normalizeConfig(raw);
      error = null;
    } catch (e) {
      error = e;
      ctx.logError("config", e);
      throw e;
    }
    apply(next);
    return current;
  }

  function writeConfig(changes) {
    const next = ctx.normalizeConfig({ ...readConfig(), ...changes });
    const file = ctx.localFile(ctx.configPath);
    ctx.writeTextFile(file, ctx.renderConfig(next, raw), { atomic: true });
    apply(next);
    source = file.path;
    modified = file.lastModifiedTime;
    size = file.fileSize;
  }

  function showConfig() {
    const file = ctx.localFile(ctx.configPath);
    if (!file.exists()) writeConfig({});
    file.reveal();
  }

  function toggleMode() {
    const modes = ctx.localFile(ctx.permissionsPath).exists() ? ["ask", "auto", "custom"] : ["ask", "auto"];
    writeConfig({ mode: modes[(modes.indexOf(readConfig().mode) + 1) % modes.length] });
  }

  // why: Fail closed when custom permissions are missing or invalid.
  let custom = null;
  let customModified = -1;
  let customError = null;
  function readPermissions() {
    const file = ctx.localFile(ctx.permissionsPath);
    if (!file.exists()) {
      customModified = -1;
      throw new Error(
        `The permission mode is custom, but ${ctx.permissionsPath} doesn't exist. Ask the user to create it (geckobridge config permissions init) or switch the mode.`,
      );
    }
    if (file.lastModifiedTime !== customModified) {
      customModified = file.lastModifiedTime;
      try {
        custom = ctx.policy.parsePermissions(ctx.readTextFile(file));
        customError = null;
      } catch (e) {
        customError = e;
        ctx.logError("permissions", e);
      }
    }
    if (customError) throw customError;
    return custom;
  }

  function permissionMode(browser, settings = ctx.readConfig()) {
    if (!browser) return settings.mode;
    const host = ctx.hostOf(ctx.controlledSource(browser));
    return ctx.siteOverride(host, settings.sites)?.mode ?? settings.mode;
  }

  function ruleForMode(key, mode) {
    const resolved = ctx.policy.ruleOf(key, mode, mode === "custom" ? ctx.readPermissions() : null);
    return ctx.autonomous ? ctx.policy.autonomousRule(key, resolved) : resolved;
  }

  function rule(key, browser, targetHost = "") {
    const settings = ctx.readConfig();
    if (!targetHost) return ruleForMode(key, permissionMode(browser, settings));
    const currentHost = browser ? ctx.hostOf(ctx.controlledSource(browser)) : "";
    const destMode = ctx.siteOverride(targetHost, settings.sites)?.mode ?? settings.mode;
    if (!currentHost) return ruleForMode(key, destMode);
    return ctx.policy.strictest(ruleForMode(key, permissionMode(browser, settings)), ruleForMode(key, destMode));
  }

  const hostOf = (browser) => {
    try {
      return browser.currentURI.host;
    } catch {
      return "";
    }
  };
  const siteAllowed = (host) => ctx.siteAllowedIn(host, ctx.readConfig().sites);

  function assertSiteHost(host) {
    if (ctx.siteAllowed(host)) return;
    throw new Error(
      ctx.readConfig().sites.mode === "allowlist"
        ? `Site access blocked: ${host} is not on the user's allowlist`
        : `Site access blocked by user rule: ${host}`,
    );
  }

  function assertSiteURL(url) {
    let host = "";
    try {
      host = Services.io.newURI(url).host;
    } catch {}
    assertSiteHost(host);
  }

  // why: Browser-internal pages run with chrome privilege; an agent there could act as the browser.
  const AGENT_SCHEMES = new Set(["http", "https", "file", "data"]);
  function agentPage(uri) {
    if (!uri) return true;
    if (uri.scheme === "about") return ["blank", "srcdoc"].includes(uri.filePath);
    return AGENT_SCHEMES.has(uri.scheme);
  }

  function assertAgentURL(uri) {
    if (!agentPage(uri))
      throw new Error(
        `Agents can't open browser-internal pages (${uri.scheme}:). Use http, https, data or, with the user's approval, file URLs.`,
      );
  }

  function assertSiteAccess(browser) {
    const source = ctx.controlledSource(browser);
    if (!agentPage(source.currentURI) || source.contentPrincipal?.isSystemPrincipal)
      throw new Error("This tab shows a browser-internal page, which agents can't use.");
    assertSiteHost(ctx.hostOf(source));
    // why: Apply the same site checks to embedded remote content from extension UI.
    for (const root of source === browser ? [source] : [source, browser]) {
      for (const frame of ctx.framesOf(root)) {
        const uri = frame.currentWindowGlobal?.documentURI;
        if (uri) assertSiteURL(uri.spec);
      }
    }
  }

  return {
    assertAgentURL,
    readConfig,
    currentConfig: () => current,
    showConfig,
    permissionMode,
    writeConfig,
    toggleMode,
    readPermissions,
    rule,
    hostOf,
    siteAllowed,
    assertSiteHost,
    assertSiteURL,
    assertSiteAccess,
  };
}
