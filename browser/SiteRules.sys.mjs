export function normalizeDomain(value) {
  let input = String(value).trim().replace(/^\*\./, "");
  const url = new URL(input.includes("://") ? input : `https://${input}`);
  if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password)
    throw new Error(`Invalid site domain: ${value}`);
  return url.hostname.toLowerCase().replace(/\.$/, "");
}

export const BROWSER_MODES = ["together", "agent", "scratch", "autonomous", "autonomous-agent"];
export const isTemporaryMode = (mode) => mode === "scratch" || mode === "autonomous";
export const isAutonomousMode = (mode) => mode === "autonomous" || mode === "autonomous-agent";

export function parseBrowserMode(mode) {
  if (!BROWSER_MODES.includes(mode)) throw new Error(`browserMode must be one of: ${BROWSER_MODES.join(", ")}.`);
  return mode;
}

const choice = (description, values) => ({ description, enum: values, default: values[0] });
const name = (description) => ({ description, type: ["string", "null"], default: null });
const group = (description, properties) => ({ description, type: "object", properties, additionalProperties: false });
const domains = (description) => ({ description, type: "array", items: { type: "string" }, default: [] });
const enabled = (description) => ({ description, type: "boolean", default: true });
const shortcut = (description, initial) => ({ ...name(description), default: initial });

export const configSchema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  ...group("GeckoBridge settings", {
    $schema: { type: "string", description: "Local schema for editor suggestions." },
    mode: choice("Ask for risky actions (auto), every action (ask), or use permissions.jsonc (custom).", [
      "auto",
      "ask",
      "custom",
    ]),
    browser: name("Browser name or installation directory. null selects automatically."),
    profile: name("Profile name or directory in together mode. null selects automatically."),
    browserMode: choice("Profile and interaction mode for new MCP sessions.", BROWSER_MODES),
    launch: choice("May the MCP client start a missing browser?", ["ask", "allow", "deny"]),
    workspace: name("Zen space name for new agent tabs. null uses the current space."),
    container: name("Clean container name in together mode. null uses your logins."),
    sites: group("Domain rules include subdomains. Site access takes priority over overrides.", {
      mode: choice("Use the blocklist or restrict access to the allowlist.", ["blocklist", "allowlist"]),
      blocklist: domains("Domains agents cannot use in blocklist mode."),
      allowlist: domains("Domains agents can use in allowlist mode."),
      overrides: {
        description:
          'Map domains to "ask" or "auto". The closest match replaces the global template, including custom rules.',
        type: "object",
        additionalProperties: { enum: ["ask", "auto"] },
        default: {},
      },
    }),
    language: choice("UI language. auto follows the browser or CLI locale.", ["auto", "en", "tr"]),
    ui: group("Browser overlay for agent activity and requests.", {
      layout: choice("Use the top-center island, bottom-right corner or right sidebar.", [
        "island",
        "corner",
        "sidebar",
      ]),
    }),
    notifications: group("Desktop alerts for approval requests.", {
      enabled: enabled("Show alerts (true or false)."),
      when: choice("Notify when unfocused or even while focused.", ["background", "always"]),
    }),
    shortcuts: group("Use Ctrl, Shift, Alt or Meta plus a key. null or an empty string disables a shortcut.", {
      stop: shortcut("Stop all agents.", "Ctrl+Shift+Escape"),
      pick: shortcut("Start or cancel a pick.", "Ctrl+Shift+F"),
    }),
    timeouts: group("Waiting for the user.", {
      approvalSeconds: {
        description: "Seconds to wait for approval.",
        type: "integer",
        minimum: 15,
        maximum: 600,
        default: 120,
      },
    }),
    activity: group("Local agent history.", {
      enabled: enabled("Write activity.jsonl (true or false)."),
      maxSizeMB: {
        description: "Rotate the activity log at this size in MB.",
        type: "integer",
        minimum: 1,
        maximum: 50,
        default: 5,
      },
    }),
  }),
};

const modifiers = {
  ctrl: "ctrlKey",
  control: "ctrlKey",
  alt: "altKey",
  option: "altKey",
  shift: "shiftKey",
  meta: "metaKey",
  cmd: "metaKey",
  super: "metaKey",
};
const keyName = (key) => (key === "esc" ? "escape" : key === "space" ? " " : key);

export function parseShortcut(combo, path = "shortcut") {
  if (combo === null || combo === "") return null;
  const parts =
    typeof combo === "string"
      ? combo
          .toLowerCase()
          .split("+")
          .map((s) => s.trim())
      : [];
  const key = parts.pop();
  const keys = parts.map((part) => (Object.hasOwn(modifiers, part) ? modifiers[part] : null));
  if (
    !keys.length ||
    keys.includes(null) ||
    new Set(keys).size !== keys.length ||
    !key ||
    !/^(?:[^\s+]|f(?:[1-9]|1\d|2[0-4])|esc(?:ape)?|enter|tab|space|backspace|delete|insert|home|end|pageup|pagedown|arrow(?:left|right|up|down))$/u.test(
      key,
    )
  )
    throw new Error(`${path} must be a shortcut like Ctrl+Shift+F, or null to disable it.`);
  return { key: keyName(key), keys };
}

export function matchesShortcut(event, combo) {
  const shortcut = parseShortcut(combo);
  return (
    !!shortcut &&
    shortcut.key === keyName(event.key?.toLowerCase()) &&
    ["ctrlKey", "altKey", "shiftKey", "metaKey"].every((k) => !!event[k] === shortcut.keys.includes(k))
  );
}

function object(value, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${path} must be an object.`);
  return value;
}

function setting(value, field, path) {
  if (value === undefined) value = field.default;
  if (field.enum) {
    if (!field.enum.includes(value)) throw new Error(`${path} must be one of: ${field.enum.join(", ")}.`);
  } else if (field.type === "integer") {
    if (!Number.isInteger(value) || value < field.minimum || value > field.maximum)
      throw new Error(`${path} must be an integer from ${field.minimum} to ${field.maximum}.`);
  } else if (field.type === "boolean") {
    if (typeof value !== "boolean") throw new Error(`${path} must be true or false.`);
  } else if (field.type === "array") {
    if (!Array.isArray(value) || value.some((v) => typeof v !== "string"))
      throw new Error(`${path} must be a list of domains.`);
    return [...new Set(value.map(normalizeDomain))];
  } else if (path === "sites.overrides") {
    return Object.fromEntries(
      Object.entries(object(value, path)).map(([domain, mode]) => [
        normalizeDomain(domain),
        setting(mode, field.additionalProperties, `${path}.${domain}`),
      ]),
    );
  } else if (path.startsWith("shortcuts.")) {
    return parseShortcut(value, path) ? value.trim() : null;
  } else if (value !== null) {
    if (typeof value !== "string") throw new Error(`${path} must be a string or null.`);
    value = value.trim() || null;
    if (value && ["workspace", "container"].includes(path)) value = value.slice(0, 80);
  }
  return value;
}

function normalizeGroup(raw = {}, schema, prefix = "") {
  object(raw, prefix || "config");
  const result = {};
  for (const [key, field] of Object.entries(schema.properties)) {
    if (key === "$schema") continue;
    const path = prefix ? `${prefix}.${key}` : key;
    result[key] = field.properties ? normalizeGroup(raw[key], field, path) : setting(raw[key], field, path);
  }
  return result;
}

export const normalizeConfig = (raw) => normalizeGroup(raw, configSchema);
export const normalizeSites = (raw) => normalizeGroup(raw, configSchema.properties.sites, "sites");

export function unknownConfigKeys(raw, schema = configSchema, prefix = "") {
  return Object.keys(raw).flatMap((key) => {
    if (key === "$schema") return [];
    const path = prefix + key;
    if (!Object.hasOwn(schema.properties, key)) return [path];
    const field = schema.properties[key];
    return field.properties && raw[key] ? unknownConfigKeys(raw[key], field, path + ".") : [];
  });
}

function comment(field) {
  const range = field.enum
    ? ` Values: ${field.enum.join(", ")}.`
    : field.type === "integer"
      ? ` Integer: ${field.minimum}–${field.maximum}.`
      : "";
  return field.description + range + (field.default === undefined ? "" : ` Default: ${JSON.stringify(field.default)}.`);
}

export function renderConfig(config, original = config) {
  const lines = ["{"];
  function write(values, raw, schema, indent) {
    const entries = Object.entries({
      ...values,
      ...Object.fromEntries(Object.entries(raw).filter(([key]) => !Object.hasOwn(schema.properties, key))),
    });
    for (const [index, [key, value]] of entries.entries()) {
      const field = Object.hasOwn(schema.properties, key) ? schema.properties[key] : null;
      const comma = index < entries.length - 1 ? "," : "";
      if (field) lines.push(indent + "// " + comment(field));
      const label = `${indent}${JSON.stringify(key)}: `;
      if (field?.properties) {
        lines.push(label + "{");
        write(value, raw[key] ?? {}, field, indent + "  ");
        lines.push(indent + "}" + comma);
      } else lines.push(label + JSON.stringify(value) + comma);
    }
  }
  write({ $schema: "./config.schema.json", ...normalizeConfig(config) }, original, configSchema, "  ");
  return [...lines, "}", ""].join("\n");
}

export function siteOverride(host, sites) {
  let domain = host?.toLowerCase().replace(/\.$/, "");
  while (domain) {
    if (Object.hasOwn(sites.overrides ?? {}, domain)) return { domain, mode: sites.overrides[domain] };
    const dot = domain.indexOf(".");
    if (dot < 0) break;
    domain = domain.slice(dot + 1);
  }
  return null;
}

export function siteEntry(host, sites) {
  host = String(host).toLowerCase().replace(/\.$/, "");
  return sites[sites.mode].find((domain) => host === domain || host.endsWith(`.${domain}`)) ?? null;
}

// why: Hostless pages do not identify a site to match against domain rules.
export function siteAllowed(host, sites) {
  if (!host) return true;
  const listed = siteEntry(host, sites) !== null;
  return sites.mode === "allowlist" ? listed : !listed;
}
