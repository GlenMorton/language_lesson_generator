# Lesson Generator

A single-file web app that makes printable language-practice worksheets (student sheet + teacher answer key) with a free AI. It runs entirely in your browser: no install, no server, no account except a free AI key.

Made for one-to-one tutoring of a child, with repetition-style paper exercises (translate, transform, tenses, Wh-questions, clocks, quotes...). Every question can be edited, refreshed, reordered or deleted, then printed.

## Quick start

1. Download `index.html`, `style.css` and `script.js` into the same folder and double-click `index.html` (Chrome or Edge recommended). The single file `lesson-generator.html` is the same app in one file, if you prefer that.
2. Get a free key at https://aistudio.google.com/apikey (Google Gemini). Open **Settings**, paste it into connection 1, and press **Test**.
3. Press **Refresh all**. Edit anything you like, then **Print / PDF** (or **Download Word**).

Your keys, notes and lesson are saved in your own browser only (localStorage). Nothing is sent anywhere except to the AI provider you choose.

## Make it about YOUR student

Open **Settings**. Everything personal lives in these boxes, never in the code:

| Box | What to put |
|---|---|
| **Student notes** | Who the student is. Write family members as `Name (role)`, e.g. `Anna (mum), Tom (dad), Leo (the student)`: the app reads these names. Add hobbies, town, interests. |
| **This week's theme** | Your instructions for this lesson only (a topic, "practise telling the time in about 25% of sentences", ...). Clear it afterwards. |
| **Language / prompt profile** | The standing rules sent to the AI: who the student is, language names, the list of tenses/topics (one per line, teaching order), grammar forms, and rules for each language's sentences. |

The profile boxes start with neutral defaults. Edit them freely.

### Save, share and restore a profile

- **Export profile** downloads `lesson-profile.json` (your profile boxes + Student notes).
- **Import profile** loads such a file (for example one a colleague sent you).
- **Reset to defaults** restores the neutral defaults.
- If you host the app (e.g. GitHub Pages) and put a file called `profile.json` next to the HTML, a brand-new visitor loads it automatically on first run. This does not work when opening the file straight from disk; use Import there.
- `profile.example.json` shows the format. **Keep real students' profiles private**: do not commit them (add `profile-*.json` to `.gitignore`).

### Another language pair

Set the two language names in the profile, replace the tense/topic list, grammar forms and the two rules boxes with your own. The app swaps the words "Catalan" and "English" in its AI instructions for your language names. Exercise headings (for example "Translate into English.") are editable text on the sheet.

## AI connections

Settings lists any number of connections, tried top to bottom; if one fails the next is used. Drag the handle to reorder, **Test** to check one, **Show / hide log** to see every success or failure.

- **Google Gemini:** model ID such as `gemini-3.1-flash-lite` (look up current free models at https://ai.google.dev/gemini-api/docs/pricing; free tiers may use your prompts to improve Google's products, so avoid real personal details).
- **OpenRouter:** key from https://openrouter.ai/keys and the exact model name including `:free`. Free models are rate-limited and can be busy.

Bigger models follow the rules better; small ones make more slips. The spell-check button and the teacher-copy refresh (the circular arrow next to the Teacher Copy heading) are good second passes.

## Printing

Print uses an A4 page with no browser header or footer. The document title shown to the printer is the lesson date (for example `04112026`), not the app name. Page numbers are optional (checkboxes above each sheet).

## Tips

- Undo / Redo covers AI refreshes and edits; the history is cleared when you reload.
- Clip art, text boxes and arrows float above the page without moving text. Turn on **Edit clip art** to drag, rotate or delete them (Delete key works).
- The copy buttons put a group or a page on the clipboard so you can ask a stronger AI to review it.

## Annotations: pronunciation and irregular verbs

- **Pronunciation:** select ONE word on the sheet and press the speaker button. The word is underlined and the AI adds a small floating text box with a respelling (stress in capitals) and an arrow pointing at the word.
- **Irregular verbs:** the notebook button asks the AI to find the irregular verbs on the student sheet and add a short note with an arrow for each (it replaces earlier irregular-verb notes). Tick **auto** to do this after every Refresh all.
- Both appear as floating objects: turn on **Edit clip art** to drag, resize or rotate them. Hold Shift while rotating to snap to 90 degrees (Alt for 15 degrees). Deleting one deletes its arrow too.
- **Document name:** in Settings you can type the name the printer / PDF shows. Blank means the lesson date.

## Project files

| File | What it is |
|---|---|
| `index.html` | The structure: toolbar, settings panel, the two sheets. |
| `style.css` | The design: toolbar, A4 pages, printout rules. |
| `script.js` | The behaviour. Sections are marked with banner comments (exercise types, AI prompt, providers, pagination, rendering, objects, undo/redo...). |
| `lesson-generator.html` | The same app as one self-contained file. |
| `profile.example.json` | Example profile to import (neutral). |

`style.css` and `script.js` were formatted automatically; the code's behaviour is unchanged.
