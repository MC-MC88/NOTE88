# Localization

## Detection

On start the interface asks the native layer for the device locale. The first part of the tag (`ar`, `fr`, `en`) selects the language. Unknown languages fall back to English. The choice in the menu overrides detection and is saved.

## Where the text lives

| Place | Content |
| --- | --- |
| `app/src/main/assets/www/js/i18n.js` | Interface text |
| `app/src/main/res/values*/strings.xml` | App name, shortcuts, widget text |
| `site/app.js` | Download site text |

## Right-to-left

Arabic sets `dir="rtl"` on the page. The layout uses logical CSS properties so it mirrors automatically. Dates use Latin digits.

## Plurals

`I18N.left(n)` picks the right form. Arabic has zero, one, two, few, many and other.

## Adding a language

1. Add a table to `i18n.js` and the code to `SUPPORTED` and `names`.
2. Add `values-xx/strings.xml` and list the code in `res/xml/locales_config.xml`.
3. Add the code to `resourceConfigurations` in `app/build.gradle.kts`.
4. Translate the website in `site/app.js`.
