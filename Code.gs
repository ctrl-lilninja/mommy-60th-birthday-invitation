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
    "Decline Reason"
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
    if (currentHeaders.indexOf("Decline Reason") === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue("Decline Reason");
    }
  }

  return sheet;
}

function appendRsvp(sheet, values) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  sheet.appendRow(headers.map(function(header) {
    return Object.prototype.hasOwnProperty.call(values, header) ? values[header] : "";
  }));
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function normalizeStoredPhone(phone) {
  var digits = normalizePhone(phone);
  if (/^9\d{9}$/.test(digits)) return "0" + digits;
  if (/^639\d{9}$/.test(digits)) return "0" + digits.substring(2);
  return digits;
}

function isValidPhone(phone) {
  return /^09\d{9}$/.test(String(phone || ""));
}

function doGet(e) {
  var callback = String((e && e.parameter && e.parameter.callback) || "");
  var phone = normalizePhone(e && e.parameter ? e.parameter.phone : "");
  var result;

  if (!/^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(callback)) {
    return ContentService.createTextOutput("Invalid callback");
  }

  if (!isValidPhone(phone)) {
    result = { success: false, duplicate: false, error: "Please put a valid number." };
  } else {
    var sheet = getSheet();
    var lastRow = sheet.getLastRow();
    var existing = lastRow > 1
      ? sheet.getRange(2, 6, lastRow - 1, 1).getDisplayValues()
      : [];

    var duplicate = existing.some(function(row) {
      return normalizeStoredPhone(row[0]) === phone;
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
    var attendance = String(d.attendance || "Yes");
    var contactName = String(d.contactName || "").trim();

    if (!contactName) throw new Error("A name is required.");

    var sheet = getSheet();
    if (attendance.toLowerCase() === "no") {
      var reason = String(d.reason || "").trim();
      if (!reason) throw new Error("A reason is required for a declined RSVP.");

      appendRsvp(sheet, {
        "Timestamp": new Date(),
        "Event": d.eventName || "Tita S. Salazar - 60th Birthday",
        "Event Date": d.eventDate || "January 3, 2027",
        "Attendance": "No",
        "Contact Name": contactName,
        "Decline Reason": reason
      });

      return ContentService
        .createTextOutput(JSON.stringify({ success: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var phone = normalizePhone(d.phone);
    var guestCount = Number(d.guestCount || 1);
    var secondAttendee = String(d.guestNames || "").trim();

    if (!isValidPhone(phone)) throw new Error("Please put a valid number.");
    if (guestCount !== 1 && guestCount !== 2) throw new Error("Guest count must be 1 or 2.");
    if (guestCount === 2 && !secondAttendee) throw new Error("The second attendee's name is required.");
    if (guestCount === 1) secondAttendee = "";

    var lastRow = sheet.getLastRow();
    var existing = lastRow > 1
      ? sheet.getRange(2, 6, lastRow - 1, 1).getDisplayValues()
      : [];

    var duplicate = existing.some(function(row) {
      return normalizeStoredPhone(row[0]) === phone;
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

    appendRsvp(sheet, {
      "Timestamp": new Date(),
      "Event": d.eventName || "Tita S. Salazar - 60th Birthday",
      "Event Date": d.eventDate || "January 3, 2027",
      "Attendance": attendance,
      "Contact Name": contactName,
      "Contact Number": phone,
      "Guest Count": guestCount,
      "Second Attendee": secondAttendee,
      "Food Allergies / Dietary Restrictions": d.allergies || "",
      "Additional Notes": d.notes || ""
    });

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
