# Element picker

Use a **pick** to show your agent exactly which part of a page you mean.
You can send a button, compare two headings or draw a rectangle around a
layout problem. Sending a pick gives the agent a snapshot without granting
live access to the tab.

## Send your first pick

1. Open a web page and press **Ctrl+Shift+F**, or right-click the page and
   choose **Show to agent…**.
2. Point at a button. Check the highlight, then click to add it. A numbered
   badge on the island matches the color on the page.
3. Open **Note / Send** or press **Enter**. Try a specific question:

   > Why is the text in this button off-center? Identify the CSS rule
   > responsible before suggesting a change.

4. Check the destination conversation and choose **Send**. The destination
   menu tells you when the pick will arrive. If it says the next message,
   send a follow-up in that conversation.

If your conversation is missing, choose **Clipboard** and paste the pick
into the chat yourself. See [delivery by client](../../browser-workflows.md#send-an-element-or-a-recipe)
for hooks and other delivery options.

## Pick the right area

If the highlight covers only the icon inside a button, press **↑** to move
to its parent. Follow the breadcrumb at the bottom of the page until the
highlight covers the whole button.

For a spacing problem, drag a rectangle around both elements and the gap
between them. A region includes a cropped image and details about elements
inside it.

| While picking | Action |
|---|---|
| Click an element | Add it or remove it from the pick. |
| ↑ / ↓ | Move to the parent or a child. |
| ← / → | Move between siblings. |
| R | Toggle region mode, then drag to mark the area. |
| Backspace | Remove the last item. |
| Enter | Open the note field. |
| Esc | Leave region mode or cancel the pick. |

You can include up to eight items from one page. Use the pencil next to an
item to add its own note. For example, mark one button “Keep this style”
and another “Match this one to the first.” Use the main note for the
request that applies to both.

## What the agent receives

An element pick can include the page URL, a cropped screenshot, HTML,
selectors, CSS rules and component details. On development builds it may
also include a source file, line number and nearby code. The available
[source details depend on the framework](../../browser-workflows.md#send-an-element-or-a-recipe).

Check the highlighted area and the destination before sending. A small crop
can still include private text, and the URL can contain account details.
Choose **Cancel** to leave without sending.

To let the agent interact with the page, [share the tab](../getting-started/first-session.md#take-back-or-share-a-tab)
separately.
