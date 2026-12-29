# Connect Marks Entry

A Chrome extension for faculty entering final marks in BRAC University Connect. It matches spreadsheet rows to the current roster by student ID and lets you review proposed changes before filling the form.

![Match preview with fictional student data](store-assets/screenshots/02-preview.png)

## Install from source

1. Clone this repository or extract the source archive.
2. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**.
3. Select the **extension** directory. For an existing unpacked installation, click **Reload** on the extension after source changes. Allow site access on Connect and open a marks form from the course list.

## Import a section

On **Non-Numeric Mark Entry**, check the auto-selected **Grade** or **Grades** column. **Update Grades** converts Pass/P to P and Fail/F to F regardless of capitalization. An explicit absence in the selected final exam column takes priority. Both modes accept `Absent`, `A`, `Abs`, `Abs.`, `AB` and `AB.` regardless of capitalization or surrounding spaces. It sets Pending and appends “Absent from final exam” without entering a grade. Review the preview and save manually in Connect.

### Numeric final marks

Choose a spreadsheet and verify the worksheet, first student row, ID, final exam or status, and total marks columns. The importer prefers worksheet names containing Gradesheet, Grade, then Final. When multiple totals exist, it selects the first. Check the selected column before proceeding.

Expand **Preview matches** and review the values. **Update Marks** sets Total marks to 100 and fills eligible rows. It rounds numeric marks to two decimal places. An explicit Absent flag updates status and remarks. Both forms start with replacement checked. Uncheck it to protect existing marks or grades. Review unmatched students and flagged rows in the summary, then save manually in Connect.

Supported formats include XLSX, XLS, XLSM, XLSB, ODS, CSV, TSV and delimited TXT. Recalculate and save formula workbooks before importing so their stored results are current.

## Project files

- [Privacy policy](PRIVACY-POLICY.md)
- [Store listing](STORE-LISTING.md) and [publishing checklist](STORE-SUBMISSION-CHECKLIST.md)
- [Store screenshots](store-assets/screenshots) from the local demo with fictional records
- `test.cjs` covers import and matching behavior. Run it with Node.js from the project root.
- Run `node navigation.test.cjs` to check first entry, worker recovery and switching between forms. Chrome 106 or later is required for document-specific recovery.
- `extension/` includes ExcelJS and SheetJS with their license files. To package the extension, zip the contents of this folder with manifest.json at the archive root. Exclude the two large design originals icon-master.png and icon-source.png.

Keep real gradebooks, student records and account credentials out of version control.
