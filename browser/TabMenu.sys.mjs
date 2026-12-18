const MENU_ID = "geckobridge-context-give";

export class TabMenu {
  constructor(env) {
    this.env = env;
    this.builders = new WeakMap();
    this.cleanups = new Set();
  }

  // why: Accept explicit tabs so callers need not depend on a changing native contextTab.
  prepare(win, tabs) {
    const build = this.builders.get(win);
    if (!build) throw new Error("The session handoff menu is not attached to this window.");
    if (tabs.some((tab) => tab.ownerDocument.defaultView !== win))
      throw new Error("Menu tabs must belong to the same window.");
    build(tabs);
  }

  destroy() {
    for (const cleanup of this.cleanups) {
      try {
        cleanup();
      } catch {}
    }
    this.cleanups.clear();
  }

  attach(win) {
    const { L, mark: MARK } = this.env;
    const env = this.env;
    const menu = win.document.getElementById("tabContextMenu");
    if (!menu || win.document.getElementById(MENU_ID)) return;
    const item = win.document.createXULElement("menuitem");
    item.id = MENU_ID;
    item.className = "menuitem-iconic";
    env.paintIcon(item, env.menuAgent());
    const anchor = win.document.getElementById("context_aiSeparator");
    menu.insertBefore(item, anchor?.parentNode === menu ? anchor : null);
    const release = win.document.createXULElement("menuitem");
    release.id = MENU_ID + "-release";
    menu.insertBefore(release, item.nextSibling);
    const pip = win.document.createXULElement("menuitem");
    pip.id = MENU_ID + "-pip";
    menu.insertBefore(pip, release.nextSibling);
    const permissionsMenu = win.document.createXULElement("menu");
    permissionsMenu.id = MENU_ID + "-permissions";
    const permissionsPopup = win.document.createXULElement("menupopup");
    permissionsMenu.append(permissionsPopup);
    menu.insertBefore(permissionsMenu, pip.nextSibling);
    const give = win.document.createXULElement("menu");
    give.className = "menu-iconic";
    const targets = win.document.createXULElement("menupopup");
    give.append(targets);
    menu.insertBefore(give, permissionsMenu);
    const layoutMenu = win.document.createXULElement("menu");
    layoutMenu.id = MENU_ID + "-layout";
    const layoutPopup = win.document.createXULElement("menupopup");
    layoutMenu.append(layoutPopup);
    menu.insertBefore(layoutMenu, permissionsMenu.nextSibling);
    const historyMenu = win.document.createXULElement("menu");
    historyMenu.id = MENU_ID + "-history";
    const historyPopup = win.document.createXULElement("menupopup");
    historyMenu.append(historyPopup);
    menu.insertBefore(historyMenu, layoutMenu.nextSibling);
    // why: Defer reading the log until the user opens the history submenu.
    const onHistoryShowing = async (event) => {
      if (event.target !== historyPopup) return;
      const tab = shownTabs[0];
      historyPopup.replaceChildren();
      const line = (label, disabled = true) => {
        const item = win.document.createXULElement("menuitem");
        item.setAttribute("label", label);
        if (disabled) item.setAttribute("disabled", "true");
        historyPopup.append(item);
        return item;
      };
      const lines = tab && shownTabs.length === 1 ? await env.history(tab.linkedBrowser.browserId).catch(() => []) : [];
      if (!lines.length) line(L("No agent actions on this tab", "Bu sekmede ajan işlemi yok"));
      for (const text of lines) line(text);
      historyPopup.append(win.document.createXULElement("menuseparator"));
      line(L("Full history…", "Tüm geçmiş…"), false).addEventListener("command", () => env.openHistory(win));
    };
    historyPopup.addEventListener("popupshowing", onHistoryShowing);
    let shownTabs = [];
    const build = (inputTabs) => {
      const config = env.readConfig();
      permissionsMenu.setAttribute("label", L("Agent settings", "Ajan ayarları"));
      historyMenu.setAttribute("label", L("Agent history", "Ajan geçmişi"));
      layoutMenu.setAttribute("label", L("UI layout", "Arayüz düzeni"));
      layoutPopup.replaceChildren();
      for (const [layout, label] of [
        ["island", L("Island", "Ada")],
        ["corner", L("Corner", "Köşe")],
        ["sidebar", L("Sidebar", "Kenar çubuğu")],
      ]) {
        const choice = win.document.createXULElement("menuitem");
        choice.setAttribute("type", "radio");
        choice.setAttribute("name", "geckobridge-layout");
        choice.setAttribute("data-geckobridge-layout", layout);
        choice.setAttribute("label", label);
        if (config.ui.layout === layout) choice.setAttribute("checked", "true");
        choice.addEventListener("command", () => env.writeConfig({ ui: { layout } }));
        layoutPopup.append(choice);
      }
      const tabs = (shownTabs = inputTabs.filter((t) => t.isConnected && !t.hasAttribute("zen-empty-tab")));
      item.hidden = !tabs.some((t) => t.hasAttribute(MARK));
      give.hidden = !tabs.length;
      give.setAttribute(
        "label",
        tabs.some((t) => t.hasAttribute(MARK))
          ? L("Share with session…", "Oturumla paylaş…")
          : L("Give to session…", "Oturuma ver…"),
      );
      env.paintIcon(give, env.menuAgent());
      targets.replaceChildren();
      let targetCount = 0;
      for (const target of env.sessions()) {
        if (target.disconnected) continue;
        targetCount++;
        const choice = win.document.createXULElement("menuitem");
        choice.className = "menuitem-iconic";
        choice.setAttribute("label", target.name);
        choice.setAttribute("data-geckobridge-session", target.id);
        env.paintIcon(choice, target.agent);
        choice.addEventListener("command", () => {
          for (const tab of tabs) if (tab.isConnected) env.give(tab, target.id);
        });
        targets.append(choice);
      }
      if (!targetCount) {
        const empty = win.document.createXULElement("menuitem");
        empty.setAttribute("label", L("No browser session connected", "Bağlı tarayıcı oturumu yok"));
        empty.setAttribute("disabled", "true");
        targets.append(empty);
      }
      const tab = tabs[0];
      env.paintIcon(
        item,
        tab?.hasAttribute(MARK)
          ? { id: tab.getAttribute("data-geckobridge-agent"), name: tab.getAttribute("geckobridge-agent-name") }
          : env.menuAgent(),
      );
      const hold = tabs.length === 1 && tab.hasAttribute(MARK) ? env.holdLabel(tab) : null;
      release.hidden = !hold;
      if (hold) release.setAttribute("label", L("Remove hold", "Tutmayı kaldır") + ` · ${hold}`);
      const canPip = tabs.length === 1 && tab.hasAttribute(MARK) && !!env.togglePip;
      pip.hidden = !canPip;
      if (canPip)
        pip.setAttribute(
          "label",
          env.watchingPip?.(tab.linkedBrowser)
            ? L("Close agent pop-out", "Ajan pop-out'unu kapat")
            : L("Watch in pop-out", "Pop-out'ta izle"),
        );
      const members = tab && env.memberNames(tab);
      item.setAttribute("label", L("Take back from agent", "Ajandan geri al") + (members ? ` · ${members}` : ""));
      permissionsPopup.replaceChildren();
      const heading = (label) => {
        const item = win.document.createXULElement("menuitem");
        item.setAttribute("label", label);
        item.setAttribute("disabled", "true");
        permissionsPopup.append(item);
        return item;
      };
      heading(L("Permission mode", "İzin modu"));
      for (const [mode, label] of [
        ["auto", L("Automatic · asks before risky actions", "Otomatik · riskli işlemlerde sorar")],
        ["ask", L("Ask before every action", "Her işlemde sor")],
        ["custom", L("Custom · permissions.jsonc", "Özel · permissions.jsonc")],
      ]) {
        if (mode === "custom" && !env.hasCustomPermissions() && config.mode !== "custom") continue;
        const choice = win.document.createXULElement("menuitem");
        choice.setAttribute("type", "radio");
        choice.setAttribute("name", "geckobridge-general-mode");
        choice.setAttribute("data-geckobridge-mode", mode);
        choice.setAttribute("label", label);
        if (config.mode === mode) choice.setAttribute("checked", "true");
        choice.addEventListener("command", () => {
          env.writeConfig({ mode });
        });
        permissionsPopup.append(choice);
      }
      permissionsPopup.append(win.document.createXULElement("menuseparator"));
      const sites = config.sites;
      heading(L("Sites agents can use", "Ajanların kullanabileceği siteler"));
      for (const [mode, label] of [
        ["blocklist", L("Every site except blocked ones", "Engellenenler dışında her site")],
        ["allowlist", L("Only allowed sites", "Yalnızca izin verilen siteler")],
      ]) {
        const choice = win.document.createXULElement("menuitem");
        choice.setAttribute("type", "radio");
        choice.setAttribute("name", "geckobridge-site-list");
        choice.setAttribute("data-geckobridge-site-list", mode);
        choice.setAttribute("label", `${label} (${sites[mode].length})`);
        if (sites.mode === mode) choice.setAttribute("checked", "true");
        choice.addEventListener("command", () => env.writeConfig({ sites: { ...env.readConfig().sites, mode } }));
        permissionsPopup.append(choice);
      }
      const host =
        tab && ["http", "https"].includes(tab.linkedBrowser.currentURI?.scheme)
          ? env.hostOf(tab.linkedBrowser).toLowerCase().replace(/\.$/, "")
          : "";
      const hasSite = tabs.length === 1 && !!host;
      const entry = hasSite ? env.siteEntry(host) : null;
      const block = sites.mode === "blocklist";
      const site = win.document.createXULElement("menuitem");
      site.setAttribute("type", "checkbox");
      site.setAttribute("data-geckobridge-site", host || "");
      site.setAttribute(
        "label",
        !hasSite
          ? L("This site · select one web tab", "Bu site · tek bir web sekmesi seç")
          : entry && entry !== host
            ? block
              ? L(`Blocked through ${entry}`, `${entry} üzerinden engelli`)
              : L(`Allowed through ${entry}`, `${entry} üzerinden izinli`)
            : block
              ? L(`Block ${host}`, `${host} engellensin`)
              : L(`Allow ${host}`, `${host} izinli olsun`),
      );
      // why: A subdomain cannot edit a rule inherited from its parent domain.
      if (!hasSite || (entry && entry !== host)) site.setAttribute("disabled", "true");
      if (entry) site.setAttribute("checked", "true");
      site.addEventListener("command", () => {
        const current = env.readConfig().sites;
        const list = current[current.mode].filter((domain) => domain !== host);
        if (!entry) list.push(host);
        env.writeConfig({ sites: { ...current, [current.mode]: list } });
      });
      permissionsPopup.append(site);
      if (hasSite) {
        const submenu = win.document.createXULElement("menu");
        submenu.setAttribute("label", L(`Permission on ${host}`, `${host} için izin`));
        const popup = win.document.createXULElement("menupopup");
        submenu.append(popup);
        permissionsPopup.append(submenu);
        const overrides = { ...sites.overrides };
        const selected = Object.hasOwn(overrides, host) ? overrides[host] : "default";
        delete overrides[host];
        const inherited = env.siteOverride(host, { ...sites, overrides });
        for (const [value, label] of [
          [
            "default",
            inherited
              ? L(
                  `Inherited from ${inherited.domain} (${inherited.mode})`,
                  `${inherited.domain} üzerinden (${inherited.mode})`,
                )
              : L(`Default (${config.mode})`, `Varsayılan (${config.mode})`),
          ],
          ["ask", L("Ask before every action", "Her işlemde sor")],
          ["auto", L("Automatic", "Otomatik")],
        ]) {
          const choice = win.document.createXULElement("menuitem");
          choice.setAttribute("type", "radio");
          choice.setAttribute("name", "geckobridge-site-rule");
          choice.setAttribute("data-geckobridge-site-rule", value);
          choice.setAttribute("label", label);
          if (selected === value) choice.setAttribute("checked", "true");
          choice.addEventListener("command", () => {
            const current = env.readConfig().sites;
            const overrides = { ...current.overrides, [host]: value };
            if (value === "default") delete overrides[host];
            env.writeConfig({ sites: { ...current, overrides } });
          });
          popup.append(choice);
        }
      }
      if (env.browserMode() === "together") {
        const clean = win.document.createXULElement("menuitem");
        clean.setAttribute("type", "checkbox");
        clean.setAttribute(
          "label",
          L("Open agent tabs in clean container", "Ajan sekmelerini temiz container içinde aç"),
        );
        if (config.container) clean.setAttribute("checked", "true");
        clean.addEventListener("command", () => env.writeConfig({ container: config.container ? null : "Agent" }));
        permissionsPopup.append(clean);
      }
      const spaces = env.workspaces(win);
      if (spaces) {
        permissionsPopup.append(win.document.createXULElement("menuseparator"));
        heading(L("New agent tabs open in", "Yeni ajan sekmeleri şurada açılır"));
        const current = config.workspace ?? "";
        const AGENTS = L("Agents", "Ajanlar");
        const options = [["", L("The space you're in", "Bulunduğun alan")], ...spaces.map((name) => [name, name])];
        if (!spaces.includes(AGENTS)) options.push([AGENTS, L(`New space: ${AGENTS}`, `Yeni alan: ${AGENTS}`)]);
        if (current && !spaces.includes(current) && current !== AGENTS)
          options.push([current, L(`New space: ${current}`, `Yeni alan: ${current}`)]);
        for (const [value, label] of options) {
          const choice = win.document.createXULElement("menuitem");
          choice.setAttribute("type", "radio");
          choice.setAttribute("name", "geckobridge-workspace");
          choice.setAttribute("data-geckobridge-workspace", value);
          choice.setAttribute("label", label);
          if (value === current) choice.setAttribute("checked", "true");
          choice.addEventListener("command", () => env.writeConfig({ workspace: value || undefined }));
          permissionsPopup.append(choice);
        }
      }
      permissionsPopup.append(win.document.createXULElement("menuseparator"));
      const show = win.document.createXULElement("menuitem");
      show.setAttribute("label", L("Show config file…", "Ayar dosyasını göster…"));
      show.addEventListener("command", env.showConfig);
      permissionsPopup.append(show);
    };
    this.builders.set(win, build);
    const contextTabs = () => {
      const tab = win.TabContextMenu?.contextTab;
      if (!tab) return [];
      return tab.multiselected ? win.gBrowser.selectedTabs : [tab];
    };
    const onShowing = (event) => {
      if (event.target === menu) build(contextTabs());
    };
    const onCommand = () => {
      for (const tab of shownTabs) if (tab.isConnected && tab.hasAttribute(MARK)) env.takeBack(tab);
    };
    const onRelease = () => {
      for (const tab of shownTabs) if (tab.isConnected) env.releaseHold(tab);
    };
    const onPip = () => {
      const tab = shownTabs[0];
      if (tab?.isConnected && tab.hasAttribute(MARK)) env.togglePip?.(tab.linkedBrowser);
    };
    menu.addEventListener("popupshowing", onShowing);
    item.addEventListener("command", onCommand);
    release.addEventListener("command", onRelease);
    pip.addEventListener("command", onPip);
    const cleanup = () => {
      this.cleanups.delete(cleanup);
      win.removeEventListener("unload", cleanup);
      this.builders.delete(win);
      menu.removeEventListener("popupshowing", onShowing);
      item.remove();
      release.remove();
      pip.remove();
      give.remove();
      permissionsMenu.remove();
      layoutMenu.remove();
      historyMenu.remove();
    };
    this.cleanups.add(cleanup);
    win.addEventListener("unload", cleanup);
  }
}
