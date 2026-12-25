# Themes

NOTE88 ships eight themes. A theme restyles the writing area, the menu, the tab bar, dialogs, the system bars, the Note widget and the PDF colours.

| Theme | Mood |
| --- | --- |
| Parchment | Warm paper with ruled lines (default) |
| Vintage | Aged brown paper |
| Scroll | Golden scroll |
| Midnight | Deep navy with indigo accents |
| Amoled | Pure black with gold accents |
| Forest | Dark green with mint accents |
| Ocean | Light blue |
| Rose | Soft pink |

Choose one in the menu under Theme. The choice is saved and shared with the widgets.

The Tasks tab keeps the three TDL88 looks (list, sticky note, widget). Those looks are chosen with the three icons on the task card.

## How themes work

Each theme is a block of CSS variables in `app/src/main/assets/www/css/app.css`, selected by `data-theme` on the page root. The JavaScript table `THEMES` in `js/app.js` adds the swatch, the system bar colour and the PDF colours.

## Adding a theme

1. Add a `[data-theme="name"]` block with the same variables as the others.
2. Add an entry to `THEMES` in `app.js`.
3. Add `theme_name` to every language in `js/i18n.js`.
4. If it is a dark theme, add its id to `DARK_THEMES` in `NoteWidget.kt`.

## Added in 1.0.1

Lavender and Copper are app themes. Mint and Sunset are to-do list styles.
