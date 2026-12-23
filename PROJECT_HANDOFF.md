# Connect Marks Entry project handoff

## Resume here

Open the project root in Codex. The original Windows folder is D:\Projects\Connect Marks Entry. The private GitHub repository is https://github.com/parthosutradhor/connect-marks-entry on main. The last verified source snapshot was 0de21e3, version 2.0. Check for newer commits before restoring. The snapshot ZIP is a working copy without the .git directory. Clone the repository for commit history and copy missing local assets separately. Avoid overwriting newer work.

Suggested first message for any assistant

> Read AGENTS.md, PROJECT_HANDOFF.md and README.md. Inspect the current source, version and any local changes. Summarize the two workflows and open issues. Preserve existing edits. Ask what I want to change next. Keep the handoff updated as we work.

## What exists

Partho Sutra Dhor developed this Chrome Manifest V3 extension for BRAC University Connect. Version 1.5.0 established numeric import, 1.5.1 fixed first navigation, and 2.0 added non-numeric grades. GitHub source, Chrome's unpacked installation and the Web Store release are independent. Check installed and published versions separately. Store approval for 2.0 has not been verified.

- extension/manifest.json loads bundled scripts on the Connect origin to catch navigation from the home page. extension/connect.js restricts the inline importer to /app/exam-controller/mark-entry/final/*/* and /app/exam-controller/mark-entry/non-numeric/*/*. It watches Angular navigation, waits for the roster and mounts below app-toolbar in app-final or app-non-numeric.
- extension/formats.js handles Excel, ODS and delimited files using bundled ExcelJS and SheetJS. extension/mapping.js finds headers and student rows, picks Gradesheet then Grade then Final by sheet name, and plans updates by exact ID. Formula cells use saved results. Do not evaluate uploaded formulas. Preserve manual column overrides and the first matching Total column.
- Numeric mode imports Total, sets the form maximum to 100, rounds to two decimals and supports 100.0. Explicit Absent in the final exam column sets Absent and appends “Absent from final exam” without entering a score.
- Non-numeric mode detects Grade or Grades. Pass/P and Fail/F map to P and F regardless of case. An explicit final absence takes priority, sets Pending and appends the same remark. Grade and Status are separate dropdowns. Never infer absence from a blank or zero.
- Both modes protect existing entries by default. Preview before updating. Report unmatched IDs on both sides, unchanged entries and issues. Users save manually in Connect.

## Testing and distribution

Version 2.0.1 adds extension/background.js to recover missing scripts in open Connect forms on install, startup and tab navigation. It uses scripting with Connect-only host access and document targeting (Chrome 106+). Run node navigation.test.cjs for simulated worker recovery. Local Chrome navigation from a dummy list to final, non-numeric and final passed without reloading. Live installation and worker recovery still need confirmation in Chrome. The older v2 backup predates this change.

Run node test.cjs and node --check extension/connect.js from the project root. Use fictional IDs for UI checks. Test first navigation, switching courses, manual overrides, duplicates, existing marks, absence precedence and the summary. The previous session tested both modes on dummy forms. Live submission was never part of testing.

Load the extension directory in Chrome with Developer mode and Load unpacked. After edits reload the extension and refresh any already open Connect tab. For a store build zip only the contents of extension with manifest.json at the root. Follow README.md and STORE-SUBMISSION-CHECKLIST.md. Keep PRIVACY-POLICY.md and STORE-LISTING.md aligned with behavior. Store screenshots and their generator are under store-assets.

## Local tutorial materials and known issue

The MP4 and SRT teach both modes with simulated screens and fictional students. The two practice workbooks in outputs/connect-v2-tutorial use B for ID, I for Final, J for Total and K for Grades, starting at row 11. The tutorial's non-credit formula gives PASS for zero or higher and FAIL below zero. Credit thresholds in descending order are 97 A+, 90 A, 85 A-, 80 B+, 75 B, 70 B-, 65 C+, 60 C, 57 C-, 55 D+, 52 D, 50 D-, otherwise F. These calculations belong to the examples. The extension imports supplied results.

The generated XLSX examples reopened in the authoring tool but the bundled ExcelJS reader failed with a sheets error. Practice-CSV.zip was verified for import. A possible future fix is to test a SheetJS fallback for valid XLSX files while preserving formula errors and missing-result safeguards. No fix has been applied.

The tutorial-build folder contains voice.py (English Ava neural narration), film.py (Pillow and FFmpeg animation) and practice.mjs (Artifact Tool workbook generator). Run from that folder on Windows. The snapshot includes generated voice clips. Dependencies, runtime junctions and private video references are excluded. The film script expects Segoe UI fonts and the FFmpeg executable under lib/imageio_ffmpeg/binaries. Local production used Python 3.15, Pillow 13.0.0, imageio-ffmpeg 0.8.2 and edge-tts 7.4.2.

Keep this document updated. Store the backup privately outside this computer and refresh it after releases. Never upload an entire private chat export just to explain the project.
