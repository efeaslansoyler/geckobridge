export function instanceSocket({
  socketOverride,
  runtime,
  app,
  localFile,
  writeTextFile,
  logError,
  setTimeout,
  clearTimeout,
  lifetime,
}) {
  const isWindows = Services.appinfo?.OS === "WINNT";
  const sep = isWindows ? "\\" : "/";
  const windows = new Set();
  let file;
  let metadataFile;
  let metadata;
  let endpoint;
  let timer;
  let lastWrite = 0;

  function randomHex(bytes = 32) {
    try {
      const rng = Cc["@mozilla.org/security/random-generator;1"].getService(Ci.nsIRandomGenerator);
      return Array.from(rng.generateRandomBytes(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return (
        Services.uuid
          .generateUUID()
          .toString()
          .replace(/[^a-f0-9]/g, "") +
        Services.uuid
          .generateUUID()
          .toString()
          .replace(/[^a-f0-9]/g, "")
      ).slice(0, bytes * 2);
    }
  }

  function write() {
    writeTextFile(metadataFile, JSON.stringify({ ...metadata, focusedAt: lifetime.focusedAt }) + "\n", {
      atomic: true,
    });
    lastWrite = Date.now();
  }

  function activate() {
    lifetime.focusedAt = Date.now();
    if (!metadata || timer) return;
    timer = setTimeout(
      () => {
        timer = null;
        try {
          write();
        } catch (error) {
          logError("instance focus", error);
        }
      },
      Math.max(0, 500 - (Date.now() - lastWrite)),
    );
  }

  function detach(event) {
    const win = event.currentTarget;
    win.removeEventListener("activate", activate);
    windows.delete(win);
  }

  return {
    attach(win) {
      if (socketOverride || windows.has(win)) return;
      windows.add(win);
      win.addEventListener("activate", activate);
      win.addEventListener("unload", detach, { once: true });
      if (Services.focus.activeWindow === win && !lifetime.focusedAt) activate();
    },

    prepare() {
      file = null;
      metadataFile = null;
      endpoint = null;
      if (isWindows) {
        if (socketOverride) {
          const match = /^tcp:\/\/127\.0\.0\.1:(\d+)(?:#([a-f0-9]{16,128}))?$/i.exec(socketOverride);
          if (match) {
            endpoint = { kind: "tcp", port: Number(match[1]) || -1, token: match[2] || randomHex(32) };
            return endpoint;
          }
          file = localFile(socketOverride);
          if (!file.parent.exists()) file.parent.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
          endpoint = { kind: "tcp", port: -1, token: randomHex(32), file };
          return endpoint;
        }
        const directory = localFile(`${runtime}${sep}${app}`);
        if (!directory.exists()) {
          try {
            directory.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
          } catch (error) {
            if (!directory.exists()) throw error;
          }
        }
        if (directory.isSymlink() || !directory.isDirectory())
          throw new Error(`Instance directory must be a directory: ${directory.path}`);
        const id = randomHex(8);
        metadataFile = localFile(`${directory.path}${sep}${id}.json`);
        endpoint = { kind: "tcp", port: -1, token: randomHex(32) };
        return endpoint;
      }
      let socket = socketOverride;
      let directory;
      if (!socket) {
        const suffix = /\/(?:var\/)?tmp\/?$/.test(runtime)
          ? "-" +
            [...Services.env.get("HOME")]
              .reduce((hash, c) => (Math.imul(hash, 31) + c.codePointAt(0)) >>> 0, 0)
              .toString(16)
          : "";
        directory = localFile(`${runtime}/${app}${suffix}`);
        const id = Services.uuid
          .generateUUID()
          .toString()
          .replace(/[^a-f0-9]/g, "")
          .slice(0, 16);
        socket = `${directory.path}/${id}.sock`;
        metadataFile = localFile(`${directory.path}/${id}.json`);
      }
      const max = Services.appinfo.OS === "Linux" ? 107 : 103;
      if (unescape(encodeURIComponent(socket)).length > max)
        throw new Error(
          `Unix socket path exceeds ${max} bytes: ${socket}. Use a shorter XDG_RUNTIME_DIR or GECKOBRIDGE_SOCKET.`,
        );
      if (directory) {
        if (!directory.exists()) {
          try {
            directory.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
          } catch (error) {
            if (!directory.exists()) throw error;
          }
        }
        if (directory.isSymlink() || !directory.isDirectory() || directory.permissions & 0o077)
          throw new Error(`Instance directory must be private (0700): ${directory.path}`);
      }
      file = localFile(socket);
      if (file.exists()) throw new Error(`Browser socket path already exists: ${socket}`);
      endpoint = { kind: "unix", file };
      return endpoint;
    },

    publish(bridgeVersion, bridgeGeneration, identity, boundPort) {
      if (socketOverride) {
        if (endpoint?.kind === "tcp" && endpoint.file && boundPort) {
          writeTextFile(endpoint.file, JSON.stringify({ port: boundPort, token: endpoint.token }) + "\n", {
            atomic: true,
          });
        }
        return;
      }
      const profile = Services.dirsvc.get("ProfD", Ci.nsIFile);
      const installation = Services.dirsvc.get("GreD", Ci.nsIFile);
      let profileName;
      try {
        const profiles = Cc["@mozilla.org/toolkit/profile-service;1"].getService(Ci.nsIToolkitProfileService);
        profileName = [...profiles.profiles].find((entry) => entry.rootDir.equals(profile))?.name;
      } catch {}
      metadata = {
        ...identity,
        browser: Services.appinfo.name,
        installationDir: installation.path,
        profileDir: profile.path,
        ...(profileName ? { profileName } : {}),
        ...(endpoint?.kind === "tcp" ? { port: boundPort, token: endpoint.token } : {}),
        pid: Services.appinfo.processID,
        bridgeVersion,
        bridgeGeneration,
        startedAt: lifetime.startedAt,
      };
      write();
    },

    stop(owned) {
      clearTimeout(timer);
      timer = null;
      for (const win of windows) {
        win.removeEventListener("activate", activate);
        win.removeEventListener("unload", detach);
      }
      windows.clear();
      if (owned) {
        for (const entry of [metadataFile, file]) {
          try {
            entry?.remove(false);
          } catch {}
        }
      }
      metadata = null;
      endpoint = null;
    },
  };
}

// why: Only a matching launch identity may enable unattended permissions or managed shutdown.
export function browserIdentity(profilesDir, localFile) {
  const profile = Services.dirsvc.get("ProfD", Ci.nsIFile).path;
  const root = localFile(profilesDir);
  if (root.exists()) root.normalize();
  const normalize = (value) => value.replace(/\\/g, "/");
  const normProfile = normalize(profile);
  const normRoot = normalize(root.path).replace(/\/$/, "");
  const isWindows = Services.appinfo?.OS === "WINNT";
  const starts = isWindows
    ? normProfile.toLowerCase().startsWith(normRoot.toLowerCase() + "/")
    : normProfile.startsWith(normRoot + "/");
  const relative = starts ? normProfile.slice(normRoot.length + 1) : "";
  const [group, name, ...rest] = relative.split("/");
  const persistent = !rest.length && group && group !== "temporary" && name === "agent";
  const temporary = !rest.length && group === "temporary" && !!name;
  const mode = Services.env.get("GECKOBRIDGE_BROWSER_MODE");
  const owner = Services.env.get("GECKOBRIDGE_PROFILE_OWNER");
  const launched = Services.env.get("GECKOBRIDGE_LAUNCHED") === "1";
  if (launched && Services.env.get("GECKOBRIDGE_LAUNCHED_PROFILE") === profile) {
    if (persistent && (mode === "agent" || mode === "autonomous-agent"))
      return { browserMode: mode, launchedByMcp: true };
    if (temporary && owner && (mode === "scratch" || mode === "autonomous"))
      return { browserMode: mode, launchedByMcp: true, profileOwner: owner };
  }
  if (persistent || temporary) return { browserMode: persistent ? "agent" : "scratch", launchedByMcp: false };
  return { browserMode: "together", launchedByMcp: launched && mode === "together" };
}
