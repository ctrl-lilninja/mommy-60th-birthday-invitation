
const INVITATION = {
  venueName: "Lola Cafe - Podium",
  venueAddress: "5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City, Kalakhang Maynila.",
  mapsUrl: "https://maps.app.goo.gl/iwV855sv4qHbb7969?g_st=ifm"
};

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzrHDljmU73ZzqDhXNd-WKdVVByH7318_vZAUOGy8lbnpQzttCgo__qgTvZMaYqulrhKA/exec";

// EVENT DETAILS
const EVENT_NAME = "Mommy Tita's - 60th Birthday";
const EVENT_DATE = "January 3, 2027";
const EVENT_TIME = "10:00 AM - 2:00 PM";

// VENUE
document.getElementById("venueName").textContent = INVITATION.venueName;
document.getElementById("venueAddress").textContent = INVITATION.venueAddress;
document.getElementById("mapsButton").href = INVITATION.mapsUrl;

// DOM ELEMENTS
const choices = document.getElementById("choices");
const form = document.getElementById("rsvpForm");
const noConfirm = document.getElementById("noConfirm");
const successConfirm = document.getElementById("successConfirm");
const status = document.getElementById("status");

const guestCount = document.getElementById("guestCount");
const guestNames = document.getElementById("guestNames");
const secondGuestGroup = document.getElementById("secondGuestGroup");
const contactName = document.getElementById("contactName");

const popup = document.getElementById("rsvpPopup");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");

const submitBtn = document.getElementById("submitBtn");
const downloadTicketBtn = document.getElementById("downloadTicket");

// STORE TICKET INFORMATION
let currentTicketData = null;

// POPUP FUNCTION
function showPopup(title, message) {
  popupTitle.textContent = title;
  popupMessage.textContent = message;
  popup.classList.remove("hidden");
}

document.getElementById("popupClose").addEventListener("click", () => {
  popup.classList.add("hidden");
});

// POPUP STYLING
const popupStyle = document.createElement("style");

popupStyle.textContent = `
  .popup-overlay {
    position: fixed;
    inset: 0;
    background: rgba(25,10,40,.7);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    z-index: 99999;
  }

  .popup-overlay.hidden {
    display: none;
  }

  .popup-box {
    width: 100%;
    max-width: 360px;
    background: #fff;
    border-radius: 22px;
    padding: 30px 24px;
    text-align: center;
    box-shadow: 0 15px 45px rgba(0,0,0,.25);
    animation: popupAppear .25s ease;
  }

  .popup-icon {
    font-size: 42px;
    margin-bottom: 12px;
  }

  .popup-box h2 {
    color: #713c91;
    margin-bottom: 12px;
  }

  .popup-box p {
    color: #62566b;
    line-height: 1.6;
    margin-bottom: 22px;
  }

  .popup-box button {
    width: 100%;
    border: none;
    border-radius: 30px;
    padding: 14px;
    background: #8050a5;
    color: white;
    font-weight: bold;
    cursor: pointer;
  }

  @keyframes popupAppear {
    from {
      opacity: 0;
      transform: scale(.9);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

document.head.appendChild(popupStyle);

// SECOND ATTENDEE FIELD
function updateGuestFields() {
  const twoGuests = Number(guestCount.value) === 2;

  secondGuestGroup.classList.toggle("hidden", !twoGuests);

  guestNames.disabled = !twoGuests;
  guestNames.required = twoGuests;

  if (!twoGuests) {
    guestNames.value = "";
  }
}

guestCount.addEventListener("change", updateGuestFields);
updateGuestFields();

// NORMALIZE PHONE
function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// DUPLICATE PHONE CHECK
function checkDuplicatePhone(phone) {
  return new Promise((resolve, reject) => {

    const callbackName =
      "rsvpCheck_" +
      Date.now() +
      "_" +
      Math.floor(Math.random() * 100000);

    const script = document.createElement("script");

    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Could not check the contact number."));
    }, 10000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = (result) => {
      cleanup();
      resolve(result);
    };

    script.src =
      GOOGLE_SCRIPT_URL +
      "?action=check&phone=" +
      encodeURIComponent(phone) +
      "&callback=" +
      callbackName;

    script.onerror = () => {
      cleanup();
      reject(new Error("Could not check the contact number."));
    };

    document.body.appendChild(script);
  });
}

// GENERATE UNIQUE TICKET ID
function generateTicketID() {
  return "MOMMY60-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).substring(2, 6).toUpperCase();
}

// YES BUTTON
document.getElementById("yesBtn").addEventListener("click", () => {

  choices.classList.add("hidden");
  noConfirm.classList.add("hidden");
  successConfirm.classList.add("hidden");

  form.classList.remove("hidden");

  form.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

});

// NO BUTTON
document.getElementById("noBtn").addEventListener("click", () => {

  choices.classList.add("hidden");
  form.classList.add("hidden");
  successConfirm.classList.add("hidden");

  noConfirm.classList.remove("hidden");

  status.textContent = "";

});

// CHANGE RESPONSE
document.getElementById("changeResponse").addEventListener("click", () => {

  noConfirm.classList.add("hidden");
  choices.classList.remove("hidden");

});

// RSVP SUBMISSION
form.addEventListener("submit", async (e) => {

  e.preventDefault();

  status.textContent = "";

  if (!GOOGLE_SCRIPT_URL) {
    showPopup(
      "Connection Error",
      "The RSVP spreadsheet connection is not configured."
    );
    return;
  }

  const count = Number(guestCount.value);
  const firstName = contactName.value.trim();
  const secondName = guestNames.value.trim();

  const phone = normalizePhone(
    form.querySelector('[name="phone"]').value
  );

  if (!firstName) {
    showPopup(
      "Name Required",
      "Please enter the name of the person submitting the RSVP."
    );

    contactName.focus();
    return;
  }

  if (!phone) {
    showPopup(
      "Contact Number Required",
      "Please enter your contact number."
    );
    return;
  }

  if (count === 2 && !secondName) {
    showPopup(
      "Second Guest Required",
      "Please enter the full name of the second attendee."
    );

    guestNames.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "CHECKING RSVP...";

  try {

    // CHECK DUPLICATE CONTACT NUMBER
    const duplicateCheck = await checkDuplicatePhone(phone);

    if (!duplicateCheck.success) {
      throw new Error("Unable to verify contact number.");
    }

    if (duplicateCheck.duplicate) {

      showPopup(
        "Already Registered! 💜",
        "We already received an RSVP using this contact number. There's no need to submit again. Thank you!"
      );

      return;
    }

    submitBtn.textContent = "SUBMITTING...";

    // GET FORM DATA
    const data = Object.fromEntries(
      new FormData(form).entries()
    );

    data.eventName = EVENT_NAME;
    data.eventDate = EVENT_DATE;
    data.attendance = "Yes";
    data.submittedAt = new Date().toISOString();

    data.contactName = firstName;
    data.phone = phone;
    data.guestCount = String(count);
    data.guestNames = count === 2 ? secondName : "";

    // SUBMIT TO GOOGLE SHEETS
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    // SAVE TICKET INFORMATION
    currentTicketData = {
      contactName: firstName,
      secondAttendee: count === 2 ? secondName : "",
      guestCount: count,
      ticketId: generateTicketID()
    };

    // RESET FORM
    form.reset();
    updateGuestFields();

    form.classList.add("hidden");
    choices.classList.add("hidden");

    // SHOW SUCCESS
    successConfirm.classList.remove("hidden");

    successConfirm.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    showPopup(
      "RSVP Submitted! 💜",
      "Thank you for confirming your attendance. Your personalized birthday ticket is ready to download!"
    );

  } catch (err) {

    showPopup(
      "Something Went Wrong",
      "We couldn't verify or send your RSVP. Please check your connection and try again."
    );

  } finally {

    submitBtn.disabled = false;
    submitBtn.textContent = "SUBMIT RSVP →";

  }

});

// DOWNLOAD TICKET BUTTON
downloadTicketBtn.addEventListener("click", () => {

  if (!currentTicketData) {
    showPopup(
      "Ticket Unavailable",
      "Please submit your RSVP first."
    );
    return;
  }

  if (!window.jspdf) {
    showPopup(
      "PDF Error",
      "The PDF generator could not load. Please refresh the page and try again."
    );
    return;
  }

  generateTicketPDF(currentTicketData);

});

// PDF TICKET GENERATOR
function generateTicketPDF(data) {

  const { jsPDF } = window.jspdf;

  // PORTRAIT SIZE: 100 x 200 MM
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [100, 200]
  });

  const purple = [112, 66, 153];
  const dark = [57, 38, 73];
  const muted = [133, 113, 145];
  const line = [207, 177, 226];

  // BACKGROUND
  pdf.setFillColor(249, 243, 253);
  pdf.rect(0, 0, 100, 200, "F");

  // OUTER BORDER
  pdf.setDrawColor(160, 119, 190);
  pdf.setLineWidth(0.8);
  pdf.rect(1.5, 1.5, 97, 197);

  // INNER BORDER
  pdf.setDrawColor(211, 190, 226);
  pdf.setLineWidth(0.25);
  pdf.rect(4, 4, 92, 192);

  // HEADER
  pdf.setTextColor(...purple);
  pdf.setFont("times", "bold");
  pdf.setFontSize(17);

  pdf.text("TITA S. SALAZAR", 10, 18);

  // BIRTHDAY CELEBRATION LABEL
  pdf.setDrawColor(...purple);
  pdf.setLineWidth(0.35);
  pdf.rect(10, 24, 80, 9);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text("BIRTHDAY CELEBRATION", 50, 30, {
    align: "center"
  });

  // DIVIDER
  pdf.setDrawColor(...line);
  pdf.setLineWidth(0.3);
  pdf.line(10, 38, 90, 38);

  // MAIN TITLE
  pdf.setTextColor(...purple);
  pdf.setFont("times", "normal");
  pdf.setFontSize(29);

  pdf.text("60th Birthday", 10, 55);

  // SUBTITLE
  pdf.setTextColor(...muted);
  pdf.setFont("times", "italic");
  pdf.setFontSize(13);

  pdf.text(
    "A beautiful life. A precious milestone.",
    10,
    64
  );

  // GUEST LABEL
  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text("A D M I T T I N G   G U E S T", 10, 78);

  // GUEST NAMES
  const names = [data.contactName];

  if (data.secondAttendee) {
    names.push(data.secondAttendee);
  }

  pdf.setTextColor(...dark);
  pdf.setFont("times", "normal");
  pdf.setFontSize(17);

  let nameY = 89;

  names.forEach((name, index) => {

    const nameLines = pdf.splitTextToSize(
      (index + 1) + ". " + name,
      78
    );

    pdf.text(nameLines, 10, nameY);

    nameY += nameLines.length * 7 + 2;

  });

  // DETAILS DIVIDER
  const dividerY = Math.max(105, nameY + 3);

  pdf.setDrawColor(...line);
  pdf.line(10, dividerY, 90, dividerY);

  // DATE
  let y = dividerY + 11;

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);

  pdf.text("D A T E", 10, y);

  pdf.setTextColor(...dark);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);

  pdf.text("Sunday, January 3, 2027", 10, y + 7);

  // TIME
  y += 22;

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);

  pdf.text("T I M E", 10, y);

  pdf.setTextColor(...dark);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);

  pdf.text("10:00 AM - 2:00 PM", 10, y + 7);

  // VENUE
  y += 22;

  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);

  pdf.text("V E N U E", 10, y);

  pdf.setTextColor(...dark);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);

  const venueLines = pdf.splitTextToSize(
    "Lola Cafe - The Podium, 5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City.",
    78
  );

  pdf.text(venueLines, 10, y + 7);

  // TICKET ID DIVIDER
  pdf.setDrawColor(...line);
  pdf.setLineDashPattern([1, 1], 0);
  pdf.line(10, 181, 90, 181);
  pdf.setLineDashPattern([], 0);

  // TICKET ID
  pdf.setTextColor(...purple);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);

  pdf.text("TICKET ID:", 10, 188);

  pdf.setFontSize(8);
  pdf.text(data.ticketId, 10, 193);

  // FOOTER
  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);

  pdf.text(
    "Please present this group ticket upon arrival.",
    10,
    197
  );

  // DOWNLOAD
  pdf.save("Mommy60-Ticket-" + data.ticketId + ".pdf");

}
