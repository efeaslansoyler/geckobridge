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
   menu tells you when the pick will arrive. If it says **when you write**,
   send a follow-up in that conversation.

If your conversation is missing, choose **Clipboard** and paste the pick
into the chat yourself. See [delivery by client](../integrations/clients.md)
for hooks and other delivery options.

If you need to add another item after writing a note, fold the drawer
with its arrow. The island keeps your draft while you continue picking.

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
[source details depend on the framework](#source-locations).

If a queued pick expires when the session ends or its inbox overflows,
GeckoBridge can copy it to the system clipboard. Other apps can then
read it.

Check the highlighted area and the destination before sending. A small crop
can still include private text, and the URL can contain account details.
Choose **Cancel** to leave without sending.

To let the agent interact with the page, [share the tab](../usage/tabs.md)
separately.

## Source locations

On a development page of a React 19 app (for example Vite, or the Next.js app
router with server and client components), each element also
carries its **source location**: the file and line of its JSX, the call sites
of up to three components above it (code in `node_modules` is skipped), and a
few lines of the original source from the page's source maps (for Next.js
server components, from its dev server's `/__nextjs_source-map` endpoint). The
HTML is then shortened. Source maps are read only from the page's own origin,
only when your site rules allow it, and within two seconds; otherwise the pick says
`Source: unknown` and keeps its full HTML. Production pages and stacks without such metadata
get no `Source:` line: the pick has the full HTML and the CSS rules below.

Other stacks give the location their development build records, without a
snippet. The pick names the framework and whether the location points at the
element itself or only at its component:

| Stack | Location |
| --- | --- |
| React 18 | element: the JSX file, line and column, plus component call sites |
| Svelte 5 | element: the file, line and column, plus component call sites |
| Astro (dev toolbar on) | element: the `.astro` file and line |
| Vue 3 | component: the nearest component's file, without a line |
| Angular | component: the component class's file and line |

Each element also lists up to eight CSS rules of the page that style it, most
specific first, with their stylesheet file and line; browser default styles are
left out. Vite dev styles name their original file; their lines are the
original ones only with a CSS source map (Vite's `css.devSourcemap`), and
otherwise the pick says the line is in the injected CSS. Rules from an inline
`<style>` and rules created by script are reported as such, without a file.

[Back to the wiki](../README.md)
