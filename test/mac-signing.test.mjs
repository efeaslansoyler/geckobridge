import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { filterQuarantinedBrowsers, loaderBundleFiles } from "../dist/install.js";
import { inspectMacBundle, inspectQuarantine, inspectSignature, macBundleRoot } from "../dist/mac-signing.js";

function makeBundle(t, appName = "Zen Browser.app") {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "mac-signing-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bundle = path.join(root, appName);
  const resources = path.join(bundle, "Contents", "Resources");
  fs.mkdirSync(path.join(resources, "defaults", "pref"), { recursive: true });
  fs.writeFileSync(path.join(resources, "application.ini"), "[App]\nName=Zen\n");
  return { root, bundle: fs.realpathSync(bundle), resources: fs.realpathSync(resources) };
}

function addOwnedLoader(resources) {
  fs.writeFileSync(
    path.join(resources, "defaults", "pref", "geckobridge-prefs.js"),
    'pref("general.config.filename", "geckobridge.cfg");\npref("general.config.obscure_value", 0);\npref("general.config.sandbox_enabled", false);\n',
  );
  fs.writeFileSync(
    path.join(resources, "geckobridge.cfg"),
    "// geckobridge autoconfig\n// BEGIN geckobridge\n// END geckobridge\n",
  );
}

test("macBundleRoot resolves canonical .app roots and rejects non-bundles or escaping symlinks", (t) => {
  const { root, bundle, resources } = makeBundle(t, "Zen Browser.app");
  assert.equal(macBundleRoot(resources), bundle);

  const alias = path.join(root, "linked-resources");
  fs.symlinkSync(resources, alias, process.platform === "win32" ? "junction" : "dir");
  assert.equal(macBundleRoot(alias), bundle);

  const outside = path.join(root, "outside");
  fs.mkdirSync(outside, { recursive: true });
  const escapedBundle = path.join(root, "Escaped.app", "Contents");
  fs.mkdirSync(escapedBundle, { recursive: true });
  const escapedResources = path.join(escapedBundle, "Resources");
  fs.symlinkSync(outside, escapedResources, process.platform === "win32" ? "junction" : "dir");
  assert.equal(macBundleRoot(escapedResources), null);

  const nonApp = path.join(root, "plain", "Contents", "Resources");
  fs.mkdirSync(nonApp, { recursive: true });
  assert.equal(macBundleRoot(nonApp), null);
  assert.equal(macBundleRoot(path.join(root, "missing", "Contents", "Resources")), null);
});

test("inspectQuarantine classifies missing, pending, approved, malformed and failing xattr calls", () => {
  const bundle = "/Applications/Zen Browser.app";

  assert.deepEqual(
    inspectQuarantine(bundle, () => ({
      status: 1,
      stdout: "",
      stderr: "xattr: /Applications/Zen Browser.app: No such xattr: com.apple.quarantine\n",
    })),
    { status: "none" },
  );

  let calls = 0;
  assert.deepEqual(
    inspectQuarantine(bundle, (_file, args) => {
      calls++;
      if (args[0] === "-p") return { status: 1, stdout: "", stderr: "attribute missing" };
      return { status: 0, stdout: "com.apple.provenance\n", stderr: "" };
    }),
    { status: "none" },
  );
  assert.equal(calls, 2);

  for (const [value, expected] of [
    ["0081;675f1a2b;Safari;1234", { status: "pending", flags: "0081" }],
    ["0083;675f1a2b;Chrome;1234", { status: "pending", flags: "0083" }],
    ["00c1;675f1a2b;Safari;1234", { status: "approved", flags: "00c1" }],
    ["00c3;675f1a2b;Safari;1234", { status: "approved", flags: "00c3" }],
    ["01c3;675f1a2b;Safari;1234", { status: "approved", flags: "01c3" }],
  ]) {
    assert.deepEqual(
      inspectQuarantine(bundle, () => ({ status: 0, stdout: `${value}\n`, stderr: "" })),
      expected,
    );
  }

  assert.equal(
    inspectQuarantine(bundle, () => ({ status: 0, stdout: "not-a-quarantine-value\n", stderr: "" })).status,
    "unknown",
  );
  assert.equal(inspectQuarantine(bundle, () => ({ status: 0, stdout: "0081\n", stderr: "" })).status, "unknown");
  assert.equal(
    inspectQuarantine(bundle, (_file, args) =>
      args[0] === "-p"
        ? { status: 1, stdout: "", stderr: "Permission denied" }
        : { status: 1, stdout: "", stderr: "Permission denied" },
    ).status,
    "unknown",
  );
  const enoent = Object.assign(new Error("spawn ENOENT"), { code: "ENOENT" });
  assert.deepEqual(
    inspectQuarantine(bundle, () => ({ status: null, stdout: "", stderr: "", error: enoent })),
    { status: "unknown", detail: "ENOENT" },
  );
});

test("inspectSignature separates valid, expected-loader, custom-loader, unexpected and unavailable", () => {
  const bundle = "/Applications/Zen Browser.app";
  const expected = {
    owned: ["Contents/Resources/geckobridge.cfg", "Contents/Resources/defaults/pref/geckobridge-prefs.js"],
    custom: [],
  };

  assert.deepEqual(
    inspectSignature(bundle, expected, () => ({ status: 0, stdout: "", stderr: "" })),
    { status: "valid" },
  );

  const commands = [];
  const loaderResult = inspectSignature(bundle, expected, (file, args) => {
    commands.push([file, ...args]);
    if (args.includes("--ignore-resources")) return { status: 0, stdout: "", stderr: "" };
    return {
      status: 1,
      stdout: "",
      stderr: [
        `--prepared:${bundle}/Contents/Frameworks/ChannelPrefs.framework`,
        `--validated:${bundle}/Contents/Frameworks/ChannelPrefs.framework`,
        `${bundle}: a sealed resource is missing or invalid`,
        "In architecture: arm64",
        `file added: ${bundle}/Contents/Resources/geckobridge.cfg`,
        `file added: ${bundle}/Contents/Resources/defaults/pref/geckobridge-prefs.js`,
      ].join("\n"),
    };
  });
  assert.deepEqual(loaderResult, {
    status: "expected-loader",
    files: ["Contents/Resources/geckobridge.cfg", "Contents/Resources/defaults/pref/geckobridge-prefs.js"],
  });
  assert.equal(commands.length, 2);

  const customResult = inspectSignature(
    bundle,
    { owned: [], custom: ["Contents/Resources/mozilla.cfg", "Contents/Resources/defaults/pref/autoconfig.js"] },
    (_file, args) => {
      if (args.includes("--ignore-resources")) return { status: 0, stdout: "", stderr: "" };
      return {
        status: 1,
        stdout: "",
        stderr: `${bundle}: a sealed resource is missing or invalid\nfile modified: ${bundle}/Contents/Resources/mozilla.cfg\n`,
      };
    },
  );
  assert.deepEqual(customResult, {
    status: "custom-loader",
    files: ["Contents/Resources/mozilla.cfg"],
  });

  const extraFile = inspectSignature(bundle, expected, (_file, args) => {
    assert.equal(args.includes("--ignore-resources"), false);
    return {
      status: 1,
      stdout: "",
      stderr: [
        `${bundle}: a sealed resource is missing or invalid`,
        `file added: ${bundle}/Contents/Resources/geckobridge.cfg`,
        `file added: ${bundle}/Contents/Resources/extra.txt`,
      ].join("\n"),
    };
  });
  assert.equal(extraFile.status, "unexpected");

  const missingFile = inspectSignature(bundle, expected, () => ({
    status: 1,
    stdout: "",
    stderr: [
      `${bundle}: a sealed resource is missing or invalid`,
      `file missing: ${bundle}/Contents/Resources/geckobridge.cfg`,
    ].join("\n"),
  }));
  assert.equal(missingFile.status, "unexpected");

  const subcomponent = inspectSignature(bundle, expected, () => ({
    status: 1,
    stdout: "",
    stderr: [
      `${bundle}/Contents/MacOS/updater.app: a sealed resource is missing or invalid`,
      `file added: ${bundle}/Contents/Resources/geckobridge.cfg`,
    ].join("\n"),
  }));
  assert.equal(subcomponent.status, "unexpected");

  const truncated = inspectSignature(bundle, expected, () => ({
    status: 1,
    stdout: "",
    stderr: [
      `${bundle}: a sealed resource is missing or invalid`,
      `file added: ${bundle}/Contents/Resources/geckobridge.cfg`,
      "unexpected trailing line",
    ].join("\n"),
  }));
  assert.equal(truncated.status, "unexpected");

  const brokenBinary = inspectSignature(bundle, expected, (_file, args) => {
    if (args.includes("--ignore-resources"))
      return { status: 1, stdout: "", stderr: `${bundle}: invalid signature (code or signature have been modified)\n` };
    return {
      status: 1,
      stdout: "",
      stderr: `${bundle}: a sealed resource is missing or invalid\nfile added: ${bundle}/Contents/Resources/geckobridge.cfg\n`,
    };
  });
  assert.equal(brokenBinary.status, "unexpected");
  assert.match(brokenBinary.detail, /invalid signature/);

  const timeout = Object.assign(new Error("ETIMEDOUT"), { code: "ETIMEDOUT" });
  assert.deepEqual(
    inspectSignature(bundle, expected, () => ({ status: null, stdout: "", stderr: "", error: timeout })),
    { status: "unavailable", detail: "ETIMEDOUT" },
  );
});

test("loaderBundleFiles distinguishes owned loader files from custom autoconfig", (t) => {
  const { resources, bundle } = makeBundle(t, "Firefox.app");
  assert.deepEqual(loaderBundleFiles(resources), { owned: [], custom: [] });

  addOwnedLoader(resources);
  assert.deepEqual(loaderBundleFiles(resources), {
    owned: ["Contents/Resources/geckobridge.cfg", "Contents/Resources/defaults/pref/geckobridge-prefs.js"],
    custom: [],
  });

  const inspected = inspectMacBundle(resources, loaderBundleFiles(resources), (file, args) => {
    if (file.endsWith("xattr")) return { status: 0, stdout: "00c1;675f1a2b;Safari;1234\n", stderr: "" };
    if (args.includes("--ignore-resources")) return { status: 0, stdout: "", stderr: "" };
    return {
      status: 1,
      stdout: "",
      stderr: [
        `${bundle}: a sealed resource is missing or invalid`,
        `file added: ${bundle}/Contents/Resources/geckobridge.cfg`,
        `file added: ${bundle}/Contents/Resources/defaults/pref/geckobridge-prefs.js`,
      ].join("\n"),
    };
  });
  assert.equal(inspected?.quarantine.status, "approved");
  assert.equal(inspected?.signature.status, "expected-loader");

  fs.unlinkSync(path.join(resources, "defaults", "pref", "geckobridge-prefs.js"));
  fs.unlinkSync(path.join(resources, "geckobridge.cfg"));
  fs.writeFileSync(
    path.join(resources, "defaults", "pref", "custom-prefs.js"),
    'pref("general.config.filename", "mozilla.cfg");\npref("general.config.obscure_value", 0);\npref("general.config.sandbox_enabled", false);\n',
  );
  fs.writeFileSync(path.join(resources, "mozilla.cfg"), "// custom\n// BEGIN geckobridge\n// END geckobridge\n");
  assert.deepEqual(loaderBundleFiles(resources), {
    owned: [],
    custom: ["Contents/Resources/mozilla.cfg", "Contents/Resources/defaults/pref/custom-prefs.js"],
  });
});

test("filterQuarantinedBrowsers blocks explicit or all-quarantined installs, skips partial ones, and allows updates", (t) => {
  const zen = makeBundle(t, "Zen.app");
  const firefox = makeBundle(t, "Firefox.app");
  const browsers = [
    { name: "Zen", dir: zen.resources },
    { name: "Firefox", dir: firefox.resources },
  ];

  const runner = (_file, args) => {
    const target = args[args.length - 1];
    if (target === firefox.bundle) return { status: 0, stdout: "0081;675f1a2b;Safari;1234\n", stderr: "" };
    return { status: 0, stdout: "00c1;675f1a2b;Safari;1234\n", stderr: "" };
  };

  const partial = filterQuarantinedBrowsers(browsers, { explicit: false, run: runner });
  assert.deepEqual(
    partial.ready.map((b) => b.name),
    ["Zen"],
  );
  assert.deepEqual(
    partial.skipped.map((s) => s.browser.name),
    ["Firefox"],
  );

  assert.throws(() => filterQuarantinedBrowsers([browsers[1]], { explicit: true, run: runner }), /Gatekeeper approval/);

  assert.throws(
    () =>
      filterQuarantinedBrowsers(browsers, {
        explicit: false,
        run: () => ({ status: 0, stdout: "0081;675f1a2b;Safari;1234\n", stderr: "" }),
      }),
    /Gatekeeper approval/,
  );

  addOwnedLoader(firefox.resources);
  const update = filterQuarantinedBrowsers([browsers[1]], { explicit: true, run: runner });
  assert.equal(update.ready.length, 1);
  assert.equal(update.skipped.length, 0);
});
