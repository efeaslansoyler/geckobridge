# Versions, changelog and releases

The package has one version, in `package.json`: the MCP server, the CLI, the browser bridge
and the agent skill ship and change together.

The version also updates users' browsers. `install` copies `browser/` into the data
directory with a `.version` file, and when an MCP client starts the server, it copies the
package's `browser/` if the package is newer and requests an idle reload in the selected browser
(`syncBrowserFiles` in `src/install.ts`). Older bridges require a one-time restart
(see [Update](../wiki/help/maintenance.md#update)). A release that changes `browser/` without a new
version leaves every existing installation on the old bridge.

## Changelog

[CHANGELOG.md](../../CHANGELOG.md) follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

- A commit that changes what users or agents see adds its line under `## [Unreleased]` in the
  same commit. Use the headings `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed` and
  `Security`, in that order, and create a heading only when it gets a line.
- Visible means tools, their parameters, results and descriptions, server instructions,
  permission operations and templates, config keys, CLI commands and flags, environment
  variables, hooks, the island and menus, the skill, install steps and supported browsers.
- Write for the user: what changed and what they must do, if anything. One line per change,
  not per commit; extend an existing Unreleased line when a later commit changes the same
  feature. Start a breaking change with **Breaking:** and say how to adapt.
- No entry for tests, CI, refactors without visible effect, dev scripts or docs-only edits.
- Released sections are history: change them only to correct a mistake.

## Choosing the version

During 0.x, GeckoBridge follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
with a minor release for each completed feature milestone. A single pull request never
triggers a minor bump.

| Unreleased contains | Next version |
|---|---|
| Only backward-compatible bug, security or browser compatibility fixes | patch (0.5.0 → 0.5.1) |
| A completed feature milestone, including any breaking changes | minor (0.5.x → 0.6.0, then 0.7.0) |

A change is breaking when something that worked stops working or means something else:
a removed or renamed tool, parameter, result field, permission operation, config key, CLI
command or flag, environment variable; a parameter that becomes required; a default that
asks less than before; a step users must repeat, such as running `install` again.

npm reads 0.x the same way: `^0.2.0` accepts 0.2.x but not 0.3.0, so a minor version is
the only safe place for a breaking change.

1.0.0 is the owner's decision. The usual signal is that people depend on the tool names,
parameters and config in daily use and the last few minor versions needed no **Breaking:**
line. From then on breaking changes need a major version.

## When to release

Review `## [Unreleased]` against these triggers. A patch must meet the criteria above.

| Unreleased contains | Release |
|---|---|
| A `Security` line | a patch as soon as the fix is on `main` and the checks in step 1 pass |
| A `Fixed` line for something that worked in the last release and broke | a patch within a few days |
| Other `Fixed` lines | with the next release, or a patch within two weeks |
| Feature work | a minor once the milestone is complete, tested and documented |
| Nothing | no release |

A release ships everything in Unreleased. When a trigger above is met or notable changes
have waited two weeks, an agent flags them for review and proposes a version when ready.
The owner approves each version bump, tag and publication.

## Release draft

On each push to `main`, [Release Drafter](../../.github/workflows/release-drafter.yml)
updates a draft GitHub release with merged pull requests since the last release, grouped
by [PR labels](../../.github/release-drafter.yml). It suggests the next patch even for
`enhancement` PRs. Override that suggestion for a completed milestone in step 5 below.
The workflow leaves the package version, Git tags and npm publishing to the release steps.

## Nightly

On a main push, `publish.yml` runs the same Linux and Windows CI matrix as a pull request
through `ci.yml`. After all jobs pass, `scripts/nightly.ts` compares the whole push with its
previous tip. Changes to src, browser, skills, the config schema, compiler settings, runtime dependencies or
build inputs qualify. Docs, site, tests, CI and a stable version bump alone do not.

To seed the channel, manually run **Publish** on main after approval. Manual runs on other
refs are skipped. A manual run on main still requires green CI and bypasses the change filter.

The runner sets the next minor prerelease version (for example `0.5.0-nightly.20261217.42` after
`0.4.0`) with the Publish run’s UTC creation date and run number, then publishes with
`--tag nightly`. It creates
no commit, Git tag or GitHub release. Main runs queue separately from stable tags. Rerunning
a successful publish skips the existing version. See [Nightly](../wiki/help/maintenance.md#nightly) for
manual updates and switching back.

## Releasing

1. Check the candidate on `main`, pushed and clean:
   - CI is green for that commit.
   - `npm test`, `npm run typecheck`, `npm run lint` and `npm run format:check` pass.
   - In `node scripts/sandbox.ts up`: `check-compat.ts`, `check-permissions.ts`,
     `check-tab-access.ts` and `check-cancellation.ts`, plus the checks for areas the release
     changes (see [Testing](testing.md#live-checks)).
   - A clean source install works: `git archive HEAD` into an empty directory, then
     `npm ci`, `npm run build` and `node dist/cli.js --version`.
   - `npm pack --dry-run` lists only the expected files, and installing that tarball in an
     empty folder gives a working `geckobridge --version`.
2. Compare the draft with `## [Unreleased]` in [CHANGELOG.md](../../CHANGELOG.md). Add any
   missing user-visible changes to the changelog and leave out internal work. Follow
   [Choosing the version](#choosing-the-version) and rename `## [Unreleased]` to
   `## [X.Y.Z] - YYYY-MM-DD`, add a new empty `## [Unreleased]` above it and update the
   compare links at the bottom.
3. Run `npm version X.Y.Z --no-git-tag-version` (updates `package.json` and
   `package-lock.json`), then commit everything as `Release X.Y.Z`.
4. Tag that commit and push both:
   `git tag -a vX.Y.Z -m "X.Y.Z"`, `git push origin main vX.Y.Z`. The tag starts
   `.github/workflows/publish.yml`, which checks that the tag matches `package.json`, runs
   the CI matrix and publishes to npm through trusted publishing (OIDC, no token), with
   provenance.
5. Once Publish and Release Drafter are green, verify `npm view geckobridge version` shows
   `X.Y.Z`. Edit the draft in GitHub Releases, select the existing `vX.Y.Z` tag from step 4,
   set the title to `X.Y.Z` and replace the draft notes with the version's changelog section.
   Publish the reviewed draft.

The very first version of the package (0.2.0) was published by hand: npm only accepts a
trusted publisher for a package that already exists. After `npm login` and `npm publish` from
the release commit, the package's npm settings got a GitHub Actions trusted publisher for
`efeaslansoyler/geckobridge` and `publish.yml` with direct publishing allowed, and only
then was the tag pushed; the workflow saw the version on npm and skipped publishing. CI
covers the Node checks only; the Gecko, archive and tarball checks in step 1 stay manual.

A failed publish leaves nothing on npm: fix the cause on `main` and release the next patch
version, since tags are protected and can't be moved. Fixes for a released version go to
`main` and ship as the next patch; there are no release branches.

A published version is never unpublished or republished. If it is broken, release the fix
as the next patch and mark the bad one with
`npm deprecate geckobridge@X.Y.Z "<what is wrong>; use X.Y.Z+1"`. A breaking change
released by mistake in a patch is reverted in the next patch and comes back in a minor.
