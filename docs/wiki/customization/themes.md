# Customize the island

For a different position, right-click a tab and choose **UI layout**.
[Island, Corner and Sidebar](../usage/island.md#move-the-island) share one
theme with the pop-out.

## Change one color

1. Run `geckobridge config path` and open **user.css** in the same folder.
   Install creates a [commented starter](../../../user.css). If it's missing,
   create a plain text file named `user.css`.
2. Inside the existing `:root` block, uncomment the surface line or add
   `--geckobridge-surface: #192338;`.
3. Save and check an active island. Changes reach all windows within about
   two seconds. Comment out the line to restore the default.

## Theme examples

Choose one block. Replace earlier declarations for the same tokens so it's
clear which values are active. Check that you can read requests and see
buttons in both their normal and hovered states.

### Slate

```css
:root {
  --geckobridge-surface: #182231;
  --geckobridge-text: #f1f5ff;
  --geckobridge-fill: #31415a;
  --geckobridge-fill-hover: #425779;
  --geckobridge-line: #667894;
  --geckobridge-radius: 8px;
}
```

### Plum

```css
:root {
  --geckobridge-surface: #291d30;
  --geckobridge-text: #fff1fc;
  --geckobridge-fill: #493350;
  --geckobridge-fill-hover: #604369;
  --geckobridge-line: #89618a;
  --geckobridge-radius: 18px;
}
```

### High contrast

Use a black surface, white text and square corners. The lighter hover
color makes it easier to see which control is under the pointer.

```css
:root {
  --geckobridge-surface: #000000;
  --geckobridge-text: #ffffff;
  --geckobridge-fill: #242424;
  --geckobridge-fill-hover: #505050;
  --geckobridge-line: #ffffff;
  --geckobridge-radius: 0px;
}
```

## Supported tokens

| Token | Controls |
|---|---|
| `--geckobridge-surface` | Backgrounds |
| `--geckobridge-text` | Main text and pop-out controls |
| `--geckobridge-fill` | Buttons, the recording name field and thumbnails |
| `--geckobridge-fill-hover` | Hovered controls and recording steps |
| `--geckobridge-line` | Dividers |
| `--geckobridge-radius` | Outer corners, from `0px` to `24px` in whole pixels |

GeckoBridge reads these tokens only in top-level `:root` rules. Use hex
colors or numeric `rgb()`, `rgba()`, `hsl()` or `hsla()` values. Other
selectors, URLs and `var()` references are ignored. The file doesn't style
web pages or the rest of your browser.

[Back to the wiki](../README.md)
