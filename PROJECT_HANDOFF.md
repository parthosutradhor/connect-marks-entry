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
- Both modes start with replacement checked. Unchecking protects existing entries and persists across file and sheet changes in the same form. Preview before updating. Report unmatched IDs on both sides, unchanged entries and issues. Users save manually in Connect.

## Testing and distribution

The local 2.0.2 summary restores the earlier v2 layout with four full-width expandable rows at all sizes. Short screens use tighter spacing. The header and Done button stay in view while long details scroll inside the report. The entry animation still follows the roster.

Version 2.0.2 adds sequential imports targeting 100 ms per eligible student, auto-scroll, field-only #FFF4C2 background highlights. The summary follows a one-second pause. Local Chrome tests with 25 fictional rows per mode measured 105 ms average intervals, scrolling, animations and the expected 24 entries plus one absence or pending status. Live portal testing and installation remain unverified. Use the versioned 2.0.2 ZIP for this build.

Version 2.0.1 adds extension/background.js to recover missing scripts in open Connect forms on install, startup and tab navigation. It uses scripting with Connect-only host access and document targeting (Chrome 106+). Run node navigation.test.cjs for simulated worker recovery. Local Chrome navigation from a dummy list to final, non-numeric and final passed without reloading. Live installation and worker recovery still need confirmation in Chrome. The older v2 backup predates this change.

Run node test.cjs and node --check extension/connect.js from the project root. Use fictional IDs for UI checks. Test first navigation, switching courses, manual overrides, duplicates, existing marks, absence precedence and the summary. The previous session tested both modes on dummy forms. Live submission was never part of testing.

Load the extension directory in Chrome with Developer mode and Load unpacked. After edits reload the extension and refresh any already open Connect tab. For a store build zip only the contents of extension with manifest.json at the root. Follow README.md and STORE-SUBMISSION-CHECKLIST.md. Keep PRIVACY-POLICY.md and STORE-LISTING.md aligned with behavior. Store screenshots and their generator are under store-assets.

## Local tutorial materials and known issue

The MP4 and SRT teach both modes with simulated screens and fictional students. The two practice workbooks in outputs/connect-v2-tutorial use B for ID, I for Final, J for Total and K for Grades, starting at row 11. The tutorial's non-credit formula gives PASS for zero or higher and FAIL below zero. Credit thresholds in descending order are 97 A+, 90 A, 85 A-, 80 B+, 75 B, 70 B-, 65 C+, 60 C, 57 C-, 55 D+, 52 D, 50 D-, otherwise F. These calculations belong to the examples. The extension imports supplied results.

The generated XLSX examples reopened in the authoring tool but the bundled ExcelJS reader failed with a sheets error. Practice-CSV.zip was verified for import. A possible future fix is to test a SheetJS fallback for valid XLSX files while preserving formula errors and missing-result safeguards. No fix has been applied.

The tutorial-build folder contains voice.py (English Ava neural narration), film.py (Pillow and FFmpeg animation) and practice.mjs (Artifact Tool workbook generator). Run from that folder on Windows. The snapshot includes generated voice clips. Dependencies, runtime junctions and private video references are excluded. The film script expects Segoe UI fonts and the FFmpeg executable under lib/imageio_ffmpeg/binaries. Local production used Python 3.15, Pillow 13.0.0, imageio-ffmpeg 0.8.2 and edge-tts 7.4.2.

Keep this document updated. Store the backup privately outside this computer and refresh it after releases. Never upload an entire private chat export just to explain the project.

Local 2.0.2 ZIP rebuilt and verified. Absences pause on the dropdown and selected status before revealing the remark in steps from one complete write. Reduced motion skips the reveal. Syntax, test.cjs and navigation.test.cjs passed. Headless Chrome with 25 fictional students per mode confirmed yellow field backgrounds, the reveal with motion enabled and correct summaries. Live Connect and unpacked reload remain unverified. No push or publication.

Local 2.0.2 credit increased from 12px to 14px with the developer name at weight 700. Syntax and both test suites passed. ZIP rebuilt and checked. Chrome appearance and reload unverified.

Local 2.0.2 accepts A, Abs and AB (optional period on Abs and AB), any case, alongside Absent in the selected final column. Syntax, both test suites and abbreviation checks passed. ZIP verified. Live Connect and Chrome reload unverified.

Local 2.0.2 keeps changed field backgrounds yellow until form teardown, including Total when updated. No persistent storage. Syntax and both suites passed. Headless Chrome counted 27 numeric and 26 non-numeric filled backgrounds three seconds after summary dismissal with 25 fictional students per mode. ZIP verified. Live Chrome extension reload and portal save untested.

Local 2.0.2 now marks changed fields with a scoped stylesheet without inline overrides. Invalid fields yield to Connect. Unowned uploader IDs are left alone. Syntax, both suites and ZIP checks passed. Headless dummy tests in both modes confirmed 26 marked fields, invalid state suppressing yellow, inline red preserved and no markers or added stylesheets after navigation. Live portal save and installed extension unverified.

Local 2.0.2 summary lists Not found in Sheet, Not found in Connect, Absent from Final Exam and Need to Review. Includes already recorded matching absences, with failed changes under review. Syntax, both suites and ZIP checks passed. Headless Chrome verified one distinct fictional ID in each group in both modes. Live portal and installed extension reload unverified.

Local 2.0.2 removes the inner summary table height cap. Long lists scroll in the shared report area. Syntax, both suites and ZIP checks passed. Headless Chrome in both modes showed three fictional absence rows with no inner overflow and Done visible at 582px viewport height. Installed extension reload unverified.

Local Connect-Quick-Guide.mp4 and .srt are a 79-second 1080p tutorial assembled from selected source windows with fictional records and new Ava narration. Checked exported frames and audio/subtitle streams. Temporary raw captures removed. Keep video production files local. No release or Git push.
Local Connect-Walkthrough.mp4 and .srt (155.4s) use original moving windows and replacement fictional spreadsheet and scrolling form records. Checked sample frames, QR placement, full decode, audio levels and English subtitle stream. Private reference footage remains outside Git. No publication.
Local Connect-Original.mp4 and matching .srt are the latest tutorial (150.6 seconds). Original moving footage retimed with field-level fictional data replacements, source-timed outlines and narration. Verified full decode of 1506 frames and sampled entry, dropdown, remark and closing frames. Temporary private frame sheets and tracking logs removed. Recreate local features.txt with detect.py before rebuilding. Keep production assets private. No push.
Latest local Connect-Original tutorial supersedes earlier grading examples. Non-credit PASS at 70 or above and FAIL below 70, no negative marks. Verified full row 11 highlight, 70 PASS and 69 FAIL frames, captions and full 1506-frame decode. Extension logic unchanged. No push.
Local Connect-Original narration and captions now point to the Grade column K without stating a cutoff. Sample grades unchanged. Rebuilt 150.6s video locally.
Local 150.6-second Connect-Original walkthrough now calls out B Student ID, H Final exam, K Grade with separate timed narration, captions and outlines. Checked exported frames at 112.8, 114.4 and 116.1 seconds. No push.
Latest local tutorial Connect-Synced.mp4 and .srt (158.7 seconds) uses slower Ava speech and word timings for control highlights, captions and source playback. Explains variable headers and dropdown correction. Decoded all 1587 frames and checked sample frames for column mapping and both absence flows. No publication. Regenerate features.txt with detect.py if rebuilding.
Local Connect-Guide-HD.mp4 and .srt are the latest export (166s). Installation slide runs 4.8–17.4s with a reading pause. Includes 11 chapters, timed transitions and sharper encoding. Verified 1660 decoded frames, English subtitle stream, chapter metadata and sampled link frame. No publication or physical phone scan.
Local Connect-Guide-Final.mp4 and .srt reorder the free extension sentence before the pause prompt and shorten the installation slide to 10.5 seconds. 163.9 seconds total. Checked caption order and audio pause. No publication.
Local Connect-Guide-Final.mp4 and .srt updated to 160.1s. Raw Total narration and captions replace first total. Removed existing marks instruction and checkbox outline from video only. Extension unchanged. Verified captions and sampled update sequence. No push.
Local Connect-Guide-YouTube.mp4 and .srt use 1920x1080 square pixels with the recorded 36px black bars replaced by background fills. Preserved chapter timing, audio and subtitles. No upload.

Local cleanup removed generated review images, temporary WAV mixes and the byte-identical unversioned v2.0.1 ZIP. Checklist now references the verified 2.0.2 package. Versioned releases, tutorial exports and build inputs retained. No push.
