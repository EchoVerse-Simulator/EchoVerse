# ADR 0006: English and Arabic, right-to-left done properly

**Status:** accepted. English is the main language; Arabic is second, with real right-to-left (RTL) support.

**Decisions.** One typed message table per language (the compiler rejects an Arabic table with a missing key); Arabic plural forms (one/two/few/many/other); the language follows the device the first time and is then a saved choice, switchable on every screen; the whole page flips direction (`<html dir>`); styles use logical properties; **the scanner never mirrors** (image, 3D view and calipers stay left-to-right because an ultrasound image has a fixed orientation, and probe directions stay physical); numbers, ids and units stay left-to-right inside Arabic sentences using direction isolates; Western digits (0–9) are used in both languages, but Arabic-Indic digits are accepted in typed input; case content carries optional Arabic translations that the validator checks for identical ids and no empty text; scoring explains itself with codes, so feedback is worded in either language.

**Known limits.** The Arabic wording was written by the software team and must be reviewed by a native speaker (and the privacy notice and clinical terms by someone who understands them). Case content in Arabic exists only for the demo. The 3D view and a real device in RTL have not been looked at by a person yet.
