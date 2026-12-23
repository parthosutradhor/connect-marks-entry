# Privacy policy for Connect Marks Entry

Connect Marks Entry helps BRAC University faculty fill numeric final marks and non-numeric grade forms from a spreadsheet they choose.

## Data and purpose

The extension reads the selected file and the current Connect form, including student IDs, names, marks, grades, examination statuses and remarks. It uses these records to identify columns, match students, round marks, preview proposed changes and report missing or invalid entries. It reads saved formula results and processes files locally in the browser.

## Storage and sharing

The extension keeps working data in browser memory and maintains no permanent database of student records. It sends no spreadsheets, marks or personal information to the developer or unrelated services. It uses no advertising, analytics or tracking services.

Selecting **Update Marks** or **Update Grades** places the requested changes into the Connect form, where the portal can process them. Users review the changes and save them manually. Connect manages its own records and retention.

## Access and code

The extension uses Chrome’s scripting permission and site access limited to Connect to start the importer in already-open marks forms. It checks Connect tab URLs locally when the extension starts, updates or detects navigation. It does not store those URLs.

The extension loads on `https://connect.bracu.ac.bd/*` so it can detect navigation from the portal home page to marks entry without a page reload. The importer appears and reads roster fields only on final and non-numeric marks entry pages. It does not request access to unrelated sites, browsing history or passwords. Scripts and spreadsheet libraries are bundled with the extension.

## Contact and updates

For privacy questions, contact Partho Sutra Dhor through the developer contact listed in the Chrome Web Store. Please leave student information out of support requests. Changes to this policy will be posted here.
