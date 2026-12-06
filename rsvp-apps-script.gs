// Setup (one time):
// 1. Create a Google Sheet. Go to Extensions > Apps Script and paste this file in.
// 2. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone.
// 3. Copy the Web app URL into RSVP_ENDPOINT in script.js.
// The "RSVPs" tab lists each reply. Cell H2 shows the total attending guests.

const SHEET_NAME = "RSVPs";

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Submitted", "Name", "Attending", "Guests", "Functions", "Note"]);
      sheet.getRange("H1").setValue("Total guests attending");
      sheet.getRange("H2").setFormula('=SUMIF(C:C,"Yes",D:D)');
    }

    const key = normalizeName(data.name);
    const names = sheet.getLastRow() > 1 ? sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues() : [];
    if (names.some((row) => normalizeName(String(row[0])) === key)) {
      return respond({ ok: false, error: "duplicate" });
    }

    sheet.appendRow([
      data.submittedAt,
      data.name,
      data.attending ? "Yes" : "No",
      data.attending ? data.guests : 0,
      (data.functions || []).join(", "),
      data.note || "",
    ]);
    return respond({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function normalizeName(value) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
