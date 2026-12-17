# Issue tracker: GitHub

Issues live in GitHub Issues (`efeaslansoyler/zen-browser-mcp`). Use the `gh` CLI; it infers the
repo from the clone.

- Create: `gh issue create --title "..." --body "..."` (heredoc for multi-line bodies)
- Read: `gh issue view <number> --json number,title,body,labels,comments`
- List: `gh issue list --state open --label <label>`
- Comment, label, close: `gh issue comment`, `gh issue edit --add-label/--remove-label`, `gh issue close --comment "..."`
- Sub-issue: `gh issue edit <parent> --add-sub-issue <child>`

Triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

**PRs as a triage surface: no.** A bare `#42` may be an issue or a PR: try `gh pr view 42`, then `gh issue view 42`.
