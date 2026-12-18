const tokens = ["surface", "text", "fill", "fill-hover", "line", "radius"];

function valid(win, name, value) {
  if (name === "radius") return /^(?:[0-9]|1[0-9]|2[0-4])px$/.test(value);
  return /^(?:#[\da-f]+|(?:rgb|hsl)a?\([\d.% ,/+-]+\))$/i.test(value) && win.CSS.supports("color", value);
}

export function userStyle(ctx, path) {
  let stamp;
  let css = "";

  function apply(win) {
    // why: Never attach user selectors or resource URLs to privileged browser chrome.
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync(css);
    const rules = Array.from(sheet.cssRules).filter((rule) => rule.selectorText === ":root");
    const roots = win.document.querySelectorAll("#geckobridge-island, #geckobridge-pip");
    for (const name of tokens) {
      const token = "--geckobridge-" + name;
      const rule = rules.findLast((rule) => rule.style.getPropertyValue(token));
      const value = rule?.style.getPropertyValue(token).trim() ?? "";
      const override = valid(win, name, value) ? value : "";
      for (const el of roots) el.style.setProperty(token, override);
    }
  }

  function refresh() {
    try {
      const file = ctx.localFile(path);
      const next = file.exists() && file.isFile() ? `${file.lastModifiedTime}:${file.fileSize}` : null;
      if (next === stamp) return;
      css = next && file.fileSize ? ctx.readTextFile(file) : "";
      stamp = next;
      for (const win of ctx.browserWindows()) apply(win);
    } catch (error) {
      ctx.logError("user.css", error);
    }
  }

  return { apply, refresh };
}
