# Developer guides

Start with [contributing](../../CONTRIBUTING.md) for the edit loop and pull requests.

- [Architecture](architecture.md) and [decision records](../adr/) describe how the bridge fits together.
- [Security model](security-model.md) covers local trust, tab authorization and network access.
- [Codex integration](integrations/codex.md) explains thread identity, delivery and sandbox access.
- [Gecko pitfalls](../gecko-pitfalls.md) collects browser-specific constraints and workarounds.
- [Testing and debugging](testing.md) covers unit tests, the sandbox and live checks.
- [Compatibility checks](compatibility.md) describe the browser matrix and publication workflow.
- [Releasing](releasing.md) covers version selection, changelog entries and publishing.

## From source

To run your own checkout, for example to try a change:

```sh
git clone https://github.com/efeaslansoyler/geckobridge.git
cd geckobridge
npm ci
npm run build
npm link                      # makes the geckobridge command run this checkout
geckobridge install
```

To go back to the published version, run `npm install -g geckobridge@latest`; unlinking
alone leaves no command behind. [Contributing](../../CONTRIBUTING.md) covers
the development loop.
