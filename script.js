const INVITATION = {
  venueName: "Lola Cafe - Podium",
  venueAddress: "5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City, Kalakhang Maynila.",
  mapsUrl: "https://maps.app.goo.gl/iwV855sv4qHbb7969?g_st=ifm"
};

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzrHDljmU73ZzqDhXNd-WKdVVByH7318_vZAUOGy8lbnpQzttCgo__qgTvZMaYqulrhKA/exec";

document.getElementById("venueName").textContent = INVITATION.venueName;
document.getElementById("venueAddress").textContent = INVITATION.venueAddress;
document.getElementById("mapsButton").href = INVITATION.mapsUrl;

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

let currentTicket = null;

function createTicketId() {
  const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
  return "MOMMY60-" + Date.now().toString(36).toUpperCase() + "-" + randomPart;
}

function prepareTicket(ticketData) {
  currentTicket = ticketData;
  const oldArea = document.getElementById("ticketRenderArea");
  if (oldArea) oldArea.remove();

  const names = ticketData.count === 2
    ? [ticketData.firstName, ticketData.secondName]
    : [ticketData.firstName];

  const area = document.createElement("div");
  area.id = "ticketRenderArea";
  area.innerHTML = `
    <div class="ticket-card" id="ticketCard">
      <div class="ticket-top">
        <div class="ticket-brand">TITA S. SALAZAR</div>
        <div class="ticket-stamp">BIRTHDAY CELEBRATION</div>
      </div>
      <div>
        <div class="ticket-title">60th Birthday</div>
        <div class="ticket-subtitle">A beautiful life. A precious milestone.</div>
        <div class="ticket-names-label">ADMITTING GUEST${names.length > 1 ? "S" : ""}</div>
        <div class="ticket-names">${names.map(escapeTicketText).join("<br>")}</div>
        <div class="ticket-meta">
          <div><small>DATE</small><strong>Sunday, January 3, 2027</strong></div>
          <div><small>TIME</small><strong>10:00 AM – 2:00 PM</strong></div>
          <div><small>VENUE</small><strong>Lola Cafe – The Podium</strong></div>
        </div>
      </div>
      <div class="ticket-bottom">
        <div>
          <div class="ticket-id">TICKET ID: ${escapeTicketText(ticketData.ticketId)}</div>
          <div class="ticket-footnote">Please present this group ticket upon arrival.</div>
        </div>
        <div id="ticketQr"></div>
      </div>
    </div>`;
  document.body.appendChild(area);

  const qrTarget = document.getElementById("ticketQr");
  if (window.QRCode) {
    new QRCode(qrTarget, {
      text: "Tita S. Salazar 60th Birthday | " + ticketData.ticketId +
        " | Guests: " + names.join(", "),
      width: 90,
      height: 90,
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrTarget.textContent = ticketData.ticketId;
  }
}

function escapeTicketText(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

document.getElementById("downloadTicketBtn").addEventListener("click", async () => {
  if (!currentTicket) return;
  const button = document.getElementById("downloadTicketBtn");
  button.disabled = true;
  button.textContent = "PREPARING TICKET...";
  try {
    if (!window.html2canvas) throw new Error("Ticket image library did not load.");
    const canvas = await html2canvas(document.getElementById("ticketCard"), {
      scale: 2, backgroundColor: "#f0e4fb", useCORS: true
    });
    const link = document.createElement("a");
    link.download = currentTicket.ticketId + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (error) {
    showPopup("Ticket Download Error", "Please check your internet connection and try downloading again.");
  } finally {
    button.disabled = false;
    button.textContent = "DOWNLOAD GROUP TICKET ↓";
  }
});

function showPopup(title, message) {
  popupTitle.textContent = title;
  popupMessage.textContent = message;
  popup.classList.remove("hidden");
}

document.getElementById("popupClose").addEventListener("click", () => {
  popup.classList.add("hidden");
});

const popupStyle = document.createElement("style");
popupStyle.textContent = `
  .popup-overlay {
    position: fixed; inset: 0; background: rgba(25,10,40,.7);
    display: flex; justify-content: center; align-items: center;
    padding: 20px; z-index: 99999;
  }
  .popup-overlay.hidden { display: none; }
  .popup-box {
    width: 100%; max-width: 360px; background: #fff;
    border-radius: 22px; padding: 30px 24px; text-align: center;
    box-shadow: 0 15px 45px rgba(0,0,0,.25);
    animation: popupAppear .25s ease;
  }
  .popup-icon { font-size: 42px; margin-bottom: 12px; }
  .popup-box h2 { color: #713c91; margin-bottom: 12px; }
  .popup-box p { color: #62566b; line-height: 1.6; margin-bottom: 22px; }
  .popup-box button {
    width: 100%; border: none; border-radius: 30px; padding: 14px;
    background: #8050a5; color: white; font-weight: bold; cursor: pointer;
  }
  @keyframes popupAppear {
    from { opacity: 0; transform: scale(.9); }
    to { opacity: 1; transform: scale(1); }
  }
`;
document.head.appendChild(popupStyle);

// Show the second attendee field only when two people are selected.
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

// JSONP duplicate-number check.
function checkDuplicatePhone(phone) {
  return new Promise((resolve, reject) => {
    const callbackName = "rsvpCheck_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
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

    script.src = GOOGLE_SCRIPT_URL +
      "?action=check&phone=" + encodeURIComponent(phone) +
      "&callback=" + callbackName;

    script.onerror = () => {
      cleanup();
      reject(new Error("Could not check the contact number."));
    };

    document.body.appendChild(script);
  });
}

document.getElementById("yesBtn").addEventListener("click", () => {
  choices.classList.add("hidden");
  noConfirm.classList.add("hidden");
  successConfirm.classList.add("hidden");
  form.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.getElementById("noBtn").addEventListener("click", () => {
  choices.classList.add("hidden");
  form.classList.add("hidden");
  successConfirm.classList.add("hidden");
  noConfirm.classList.remove("hidden");
  status.textContent = "";
});

document.getElementById("changeResponse").addEventListener("click", () => {
  noConfirm.classList.add("hidden");
  choices.classList.remove("hidden");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "";

  if (!GOOGLE_SCRIPT_URL) {
    showPopup("Connection Error", "The RSVP spreadsheet connection is not configured.");
    return;
  }

  const count = Number(guestCount.value);
  const firstName = contactName.value.trim();
  const secondName = guestNames.value.trim();

  if (!firstName) {
    showPopup("Name Required", "Please enter the name of the person submitting the RSVP.");
    contactName.focus();
    return;
  }
  if (count === 2 && !secondName) {
    showPopup("Second Guest Required", "Please enter the full name of the second attendee.");
    guestNames.focus();
    return;
  }

  const btn = document.getElementById("submitBtn");
  btn.disabled = true;
  btn.textContent = "CHECKING RSVP...";

  try {
    const phone = form.querySelector('[name="phone"]').value.trim();
    const duplicateCheck = await checkDuplicatePhone(phone);

    if (!duplicateCheck.success) throw new Error("Unable to verify contact number.");

    if (duplicateCheck.duplicate) {
      showPopup(
        "Already Registered! 💜",
        "We already received an RSVP using this contact number. There's no need to submit again. Thank you!"
      );
      return;
    }

    btn.textContent = "SUBMITTING...";
    const ticketId = createTicketId();
    const data = Object.fromEntries(new FormData(form).entries());
    data.eventName = "Tita S. Salazar - 60th Birthday";
    data.eventDate = "January 3, 2027";
    data.attendance = "Yes";
    data.submittedAt = new Date().toISOString();
    data.contactName = firstName;
    data.guestCount = String(count);
    data.guestNames = count === 2 ? secondName : "";
    data.ticketId = ticketId;

    // The existing Apps Script endpoint uses no-cors, so the browser cannot read
    // the server's response. A completed fetch is not proof of a saved spreadsheet row.
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(data)
    });

    prepareTicket({ ticketId, firstName, secondName, count });
    form.reset();
    updateGuestFields();
    form.classList.add("hidden");
    choices.classList.add("hidden");
    successConfirm.classList.remove("hidden");
    successConfirm.scrollIntoView({ behavior: "smooth", block: "center" });

    showPopup(
      "RSVP Received! 💜",
      "Your group ticket is ready. Please download it and keep it for the celebration."
    );
  } catch (err) {
    showPopup(
      "Something Went Wrong",
      "We couldn't send your RSVP. Please check your connection and try again."
    );
  } finally {
    btn.disabled = false;
    btn.textContent = "SUBMIT RSVP →";
  }
});
