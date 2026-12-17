export const MACOS_CHILD_FILES = [
  "actors/GeckoBridgeChild.sys.mjs",
  "actors/PageReader.sys.mjs",
  "actors/ElementInfo.sys.mjs",
  "actors/Overlays.sys.mjs",
  "actors/Picker.sys.mjs",
  "actors/Recorder.sys.mjs",
  "actors/WebVitals.sys.mjs",
  "actors/InputDriver.sys.mjs",
  "Agent.sys.mjs",
  "InputMotion.sys.mjs",
  "Cancellation.sys.mjs",
  "ReactInspect.sys.mjs",
  "vendor/axe.min.js",
];

export const isChildGeneration = (name) => /^geckobridge-[a-f0-9-]{36}$/.test(name);

// why: Keep each generation immutable while another browser or a rollback can still use it.
export function macChildDirectory({ root, dir, version, localFile, readTextFile, writeTextFile }) {
  if (version === "?") throw new Error(`Cannot read bridge version in ${dir}`);
  const base = localFile(root);
  if (!base.exists()) base.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
  if (base.isSymlink() || !base.isDirectory()) throw new Error(`Invalid child directory: ${root}`);
  const sources = MACOS_CHILD_FILES.map((rel) => {
    const file = localFile(`${dir}/${rel}`);
    if (!file.isFile() || file.isSymlink()) throw new Error(`Invalid child module: ${file.path}`);
    return { rel, file, text: readTextFile(file) };
  });
  const matches = (path, text) => {
    const file = localFile(path);
    return file.exists() && file.isFile() && !file.isSymlink() && readTextFile(file) === text;
  };
  for (const entry of base.directoryEntries) {
    if (!isChildGeneration(entry.leafName) || entry.isSymlink() || !entry.isDirectory()) continue;
    if (!matches(`${entry.path}/.version`, version + "\n")) continue;
    if (
      ["actors", "vendor"].some((part) => {
        const folder = localFile(`${entry.path}/${part}`);
        return !folder.exists() || folder.isSymlink() || !folder.isDirectory();
      })
    )
      continue;
    if (sources.every(({ rel, text }) => matches(`${entry.path}/${rel}`, text))) return entry;
  }
  const id = Services.uuid.generateUUID().toString().slice(1, -1);
  const tmp = localFile(`${root}/.tmp-${id}`);
  tmp.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
  try {
    for (const { rel, file, text } of sources) {
      const dest = localFile(`${tmp.path}/${rel}`);
      if (!dest.parent.exists()) dest.parent.create(Ci.nsIFile.DIRECTORY_TYPE, 0o700);
      file.copyTo(dest.parent, dest.leafName);
      if (!matches(dest.path, text)) throw new Error(`Child module changed during staging: ${rel}`);
    }
    writeTextFile(localFile(`${tmp.path}/.version`), version + "\n");
    tmp.moveTo(base, "geckobridge-" + id);
    return tmp;
  } catch (error) {
    tmp.remove(true);
    throw error;
  }
}
