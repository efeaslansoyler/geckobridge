# Recording recipes

A recipe teaches an agent a sequence you already know. For example, show it
how to find open issues in a project once, then ask it to repeat the search
with a different label.

Use a [pick](element-picker.md) for a question about one screen. Use a recipe
when the order of clicks and field changes matters.

## Record a search

Use harmless sample data. Recording performs real actions on the site.
Removing a step from the review won't undo it. Recognized secret fields omit
their values, but other text and images can contain private information.
**Changes** keeps the original value as an example. Review it before sending.

1. Open the project's issues page. Start before applying the filters.
2. Right-click the page and choose **Record steps for an agent…**.
3. Select open issues, enter a sample label and run the search. Watch the
   step count on the island.
4. Choose **Finish**. In the review, give the recipe a name such as
   “Find open issues by label”.
5. Remove accidental steps. On the label field choose **Changes** and name
   the value `label`. Leave the open status fixed.
6. Choose **Save** to keep the recipe locally, or select a destination and
   choose **Save and send** to share it with an agent.

If the button says **Overwrite**, choose a different name to keep the original.

## Use it again

Ask the agent:

> Read my “Find open issues by label” recipe. Run it with the label
> “documentation” and tell me the first three issue titles. Stop if the
> filters have moved.

The agent reads the steps and performs them using browser tools. Normal
tab access and approval rules still apply. Check the resulting filters the
first time you use a new value.

An agent can also ask you to demonstrate a task. Follow the request on
the island, perform the steps and review them before saving.

## Manage saved recipes

Run `geckobridge recipes list` to find the ID in the first column. Replace
`<id>` with that ID in the commands below.

| Command | Result |
|---|---|
| `geckobridge recipes show <id>` | Read the steps, example values and image paths. |
| `geckobridge recipes rm <id>` | Permanently delete the local recipe and its images. |

Deleting the local copy leaves previously sent messages in the receiving
client. See [files and directories](../reference/files.md) for the recipe folder.

[Back to the wiki](../README.md)
