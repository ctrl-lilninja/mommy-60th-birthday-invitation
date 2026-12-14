function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("RSVPs") || ss.insertSheet("RSVPs");

  var headers = [
    "Timestamp",
    "Event",
    "Event Date",
    "Attendance",
    "Contact Name",
    "Contact Number",
    "Guest Count",
    "Second Attendee",
    "Food Allergies / Dietary Restrictions",
    "Additional Notes",
    "Ticket ID"
  ];

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    // Rename the old "Guest Names" heading without deleting existing RSVP data.
    var currentHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0];
    var oldGuestNamesIndex = currentHeaders.indexOf("Guest Names");
    if (oldGuestNamesIndex !== -1) {
      sheet.getRange(1, oldGuestNamesIndex + 1).setValue("Second Attendee");
    }
    var refreshedHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (refreshedHeaders.indexOf("Ticket ID") === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue("Ticket ID");
    }
  }

  return sheet;
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function doGet(e) {
  var callback = String((e && e.parameter && e.parameter.callback) || "");
  var phone = normalizePhone(e && e.parameter ? e.parameter.phone : "");
  var result;

  if (!/^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(callback)) {
    return ContentService.createTextOutput("Invalid callback");
  }

  if (!phone) {
    result = { success: false, duplicate: false, error: "Please enter a contact number." };
  } else {
    var sheet = getSheet();
    var lastRow = sheet.getLastRow();
    var existing = lastRow > 1
      ? sheet.getRange(2, 6, lastRow - 1, 1).getDisplayValues()
      : [];

    var duplicate = existing.some(function(row) {
      return normalizePhone(row[0]) === phone;
    });

    result = { success: true, duplicate: duplicate };
  }

  return ContentService
    .createTextOutput(callback + "(" + JSON.stringify(result) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    var d = JSON.parse(e.postData.contents || "{}");
    var phone = normalizePhone(d.phone);
    var guestCount = Number(d.guestCount || 1);
    var secondAttendee = String(d.guestNames || "").trim();

    if (!phone) throw new Error("A contact number is required.");
    if (!d.contactName) throw new Error("The first attendee's name is required.");
    if (guestCount !== 1 && guestCount !== 2) throw new Error("Guest count must be 1 or 2.");
    if (guestCount === 2 && !secondAttendee) throw new Error("The second attendee's name is required.");
    if (guestCount === 1) secondAttendee = "";

    var sheet = getSheet();
    var lastRow = sheet.getLastRow();
    var existing = lastRow > 1
      ? sheet.getRange(2, 6, lastRow - 1, 1).getDisplayValues()
      : [];

    var duplicate = existing.some(function(row) {
      return normalizePhone(row[0]) === phone;
    });

    if (duplicate) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          duplicate: true,
          message: "An RSVP has already been submitted using this contact number."
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    sheet.appendRow([
      new Date(),
      d.eventName || "Tita S. Salazar - 60th Birthday",
      d.eventDate || "January 3, 2027",
      d.attendance || "Yes",
      d.contactName || "",
      phone,
      guestCount,
      secondAttendee,
      d.allergies || "",
      d.notes || "",
      d.ticketId || ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: String(err)
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
