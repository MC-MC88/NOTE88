# Fonts

| Font | License |
| --- | --- |
| UnifrakturMaguntia, UnifrakturCook, Pirata One, Grenze Gotisch, MedievalSharp, Cinzel Decorative, IM Fell English, Amiri, Cairo | SIL Open Font License 1.1 |

Fonts are not stored in the repository. `scripts/fetch_fonts.py` downloads them from Google Fonts into `app/src/main/assets/fonts/` before each build. Every download is retried up to four times.

If some downloads still fail, the build continues and the app falls back to system fonts for those typefaces. If none can be downloaded, the script stops the build so an APK without any typeface is never published.

To make builds independent of the network, run the script once on a computer with internet access and commit the downloaded `.ttf` files. The licence allows redistribution.
