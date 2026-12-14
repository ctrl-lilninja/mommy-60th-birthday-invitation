/**
 * Tita S. Salazar - 60th Birthday RSVP
 * Includes JSONP phone-number checking and duplicate protection on submission.
 * The website generates the group ticket ID; this script saves that ID in Sheets.
 */

var RSVP_HEADERS = [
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

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("RSVPs") || ss.insertSheet("RSVPs");

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(RSVP_HEADERS);
    return sheet;
  }

  // Preserve existing RSVP rows and rename the previous Guest Names heading.
  var lastColumn = Math.max(sheet.getLastColumn(), 1);
  var currentHeaders = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];

  var oldNamesIndex = currentHeaders.indexOf("Guest Names");
  var secondAttendeeIndex = currentHeaders.indexOf("Second Attendee");
  if (oldNamesIndex !== -1 && secondAttendeeIndex === -1) {
    sheet.getRange(1, oldNamesIndex + 1).setValue("Second Attendee");
  }

  // Add any missing columns at the end; existing data is not deleted.
  currentHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getDisplayValues()[0];
  RSVP_HEADERS.forEach(function(header) {
    if (currentHeaders.indexOf(header) === -1) {
      var newColumn = sheet.getLastColumn() + 1;
      sheet.getRange(1, newColumn).setValue(header);
      currentHeaders.push(header);
    }
  });

  return sheet;
}

/**
 * Convert common Philippine mobile formats to a comparable value.
 * Example: 09171234567, +639171234567 and 639171234567
 * all become 09171234567.
 */
function normalizePhone(phone) {
  var digits = String(phone || "").replace(/\D/g, "");

  if (digits.indexOf("0063") === 0) {
    digits = digits.substring(2);
  }
  if (digits.indexOf("63") === 0 && digits.length === 12) {
    digits = "0" + digits.substring(2);
  } else if (digits.length === 10 && digits.charAt(0) === "9") {
    digits = "0" + digits;
  }

  return digits;
}

function findDuplicatePhone(sheet, normalizedPhone) {
  if (!normalizedPhone || sheet.getLastRow() < 2) return false;

  var phoneColumn = RSVP_HEADERS.indexOf("Contact Number") + 1;
  var values = sheet.getRange(2, phoneColumn, sheet.getLastRow() - 1, 1).getDisplayValues();

  return values.some(function(row) {
    return normalizePhone(row[0]) === normalizedPhone;
  });
}

/**
 * JSONP endpoint used by script.js before the form is submitted:
 * ?phone=0917...&callback=callbackName
 */
function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var callback = String(params.callback || "");
  var phone = normalizePhone(params.phone);

  if (!/^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(callback)) {
    return ContentService.createTextOutput("Invalid callback");
  }

  var result;
  try {
    if (!phone) {
      result = {
        success: false,
        duplicate: false,
        error: "Please enter a contact number."
      };
    } else {
      var sheet = getSheet();
      result = {
        success: true,
        duplicate: findDuplicatePhone(sheet, phone)
      };
    }
  } catch (err) {
    result = {
      success: false,
      duplicate: false,
      error: String(err)
    };
  }

  return ContentService
    .createTextOutput(callback + "(" + JSON.stringify(result) + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

/**
 * Receives the RSVP and checks the phone number again immediately before
 * saving. The lock prevents two simultaneous submissions using the same
 * number from both passing the duplicate check.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();

  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("No RSVP data was received.");
    }

    var d = JSON.parse(e.postData.contents);
    var phone = normalizePhone(d.phone);
    var guestCount = Number(d.guestCount || 1);
    var firstName = String(d.contactName || "").trim();
    var secondAttendee = String(d.guestNames || "").trim();
    var ticketId = String(d.ticketId || "").trim();

    if (!phone) throw new Error("A contact number is required.");
    if (!firstName) throw new Error("The first attendee's name is required.");
    if (guestCount !== 1 && guestCount !== 2) {
      throw new Error("Guest count must be 1 or 2.");
    }
    if (guestCount === 2 && !secondAttendee) {
      throw new Error("The second attendee's name is required.");
    }
    if (guestCount === 1) secondAttendee = "";
    if (!ticketId) throw new Error("Ticket ID is missing. Please submit the RSVP again.");

    var sheet = getSheet();

    if (findDuplicatePhone(sheet, phone)) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          duplicate: true,
          message: "An RSVP has already been submitted using this contact number."
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Locate columns by header so older sheets with added columns remain safe.
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
    var row = new Array(headers.length).fill("");

    function put(header, value) {
      var index = headers.indexOf(header);
      if (index !== -1) row[index] = value;
    }

    put("Timestamp", new Date());
    put("Event", d.eventName || "Tita S. Salazar - 60th Birthday");
    put("Event Date", d.eventDate || "January 3, 2027");
    put("Attendance", d.attendance || "Yes");
    put("Contact Name", firstName);
    put("Contact Number", phone);
    put("Guest Count", guestCount);
    put("Second Attendee", secondAttendee);
    put("Food Allergies / Dietary Restrictions", d.allergies || "");
    put("Additional Notes", d.notes || "");
    put("Ticket ID", ticketId);

    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        ticketId: ticketId
      }))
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
