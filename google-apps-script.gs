// Create a Google Sheet, then paste this into Extensions > Apps Script.
// Deploy as Web app: Execute as Me; Who has access: Anyone.
function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("RSVPs") || ss.insertSheet("RSVPs");
    if (sheet.getLastRow() === 0) sheet.appendRow([
      "Timestamp","Event","Event Date","Attendance","Contact Name","Contact Number",
      "Guest Count","Guest Names","Food Allergies / Dietary Restrictions","Additional Notes"
    ]);
    var d = JSON.parse(e.postData.contents || "{}");
    sheet.appendRow([
      new Date(), d.eventName || "Tita S. Salazar - 60th Birthday",
      d.eventDate || "January 3, 2027", d.attendance || "Yes",
      d.contactName || "", d.phone || "", d.guestCount || "",
      d.guestNames || "", d.allergies || "", d.notes || ""
    ]);
    return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({success:false,error:String(err)})).setMimeType(ContentService.MimeType.JSON);
  }
}
