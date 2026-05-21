/**
 * Apollo 247 Rider Grievance Form — Apps Script backend
 *
 * Paste this into a Google Apps Script project bound to your sheet
 * (Sheet → Extensions → Apps Script). Then Deploy → New deployment →
 * type: Web app → execute as: Me → who has access: Anyone.
 *
 * Copy the resulting /exec URL into config.js → apiUrl.
 *
 * Target sheet: open the spreadsheet you want to write to. By default this
 * script writes to the active spreadsheet (the one this script is bound to).
 * Worksheet/tab is created automatically if it does not exist.
 */

var SHEET_NAME = "Grievances";

var HEADERS = [
  "Timestamp",
  "Full Name",
  "Mobile",
  "City",
  "Grievance",
  "Language",
  "Page URL",
  "User Agent",
  "IP Hash"
];

function doPost(e) {
  // Serialize concurrent writes so two simultaneous insertRowBefore(2) calls
  // can't collide and produce a corrupt row.
  var lock = LockService.getDocumentLock();
  try {
    lock.waitLock(5000);

    var payload = parsePayload_(e);
    var clean = validateAndClean_(payload);

    var sheet = getOrCreateSheet_();
    var ipHash = "";
    try {
      if (e && e.parameter && e.parameter._ip) {
        ipHash = hashShort_(String(e.parameter._ip));
      }
    } catch (_) {}

    var row = [
      new Date(),
      clean.fullName,
      "'" + clean.mobile, // leading apostrophe = force text in Sheets, preserves leading digits
      clean.city,
      clean.grievance,
      clean.lang,
      clean.pageUrl,
      clean.userAgent,
      ipHash
    ];

    // Insert newest grievance directly under the header, pushing older rows down.
    sheet.insertRowBefore(2);
    sheet.getRange(2, 1, 1, row.length).setValues([row]);

    return jsonResponse_({ ok: true });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/**
 * One-time helper: re-sort the existing sheet so newest is on top.
 * Run this once manually from the Apps Script editor (select the function
 * in the toolbar dropdown → click ▶ Run) after switching to top-insert.
 * Safe to re-run; idempotent.
 */
function sortSheetByTimestampDesc() {
  var sheet = getOrCreateSheet_();
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 3) return; // header + 0 or 1 data rows → nothing to sort
  sheet
    .getRange(2, 1, lastRow - 1, lastCol)
    .sort({ column: 1, ascending: false });
}

function doGet() {
  // Simple liveness check so you can confirm the deployment in a browser.
  return jsonResponse_({ ok: true, service: "rider-grievance", time: new Date().toISOString() });
}

// ── helpers ───────────────────────────────────────────────────────────────────

function parsePayload_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error("Empty request body");
  }
  var raw = e.postData.contents;
  try {
    return JSON.parse(raw);
  } catch (parseErr) {
    // fall back to URL-encoded form bodies just in case
    if (e.parameter && Object.keys(e.parameter).length > 0) {
      return e.parameter;
    }
    throw new Error("Body is not valid JSON");
  }
}

function validateAndClean_(p) {
  var fullName = String(p.fullName || "").trim().slice(0, 120);
  var mobile = String(p.mobile || "").replace(/\D+/g, "");
  var city = String(p.city || "").trim().slice(0, 80);
  var grievance = String(p.grievance || "").trim().slice(0, 600);
  var lang = String(p.lang || "en").slice(0, 5);
  var pageUrl = String(p.pageUrl || "").slice(0, 500);
  var userAgent = String(p.userAgent || "").slice(0, 500);

  if (fullName.length < 2) throw new Error("Invalid name");
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error("Invalid mobile");
  if (!city) throw new Error("Invalid city");
  if (grievance.length < 5) throw new Error("Grievance too short");

  return {
    fullName: fullName,
    mobile: mobile,
    city: city,
    grievance: grievance,
    lang: lang,
    pageUrl: pageUrl,
    userAgent: userAgent
  };
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold").setBackground("#fef2f2");
    sheet.setColumnWidth(1, 160); // Timestamp
    sheet.setColumnWidth(5, 360); // Grievance
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function hashShort_(s) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s);
  var hex = raw
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? "0" + v : v;
    })
    .join("");
  return hex.slice(0, 12);
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
