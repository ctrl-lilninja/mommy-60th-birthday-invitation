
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

function escapeTicketText(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Create the group ticket. No QR code is generated.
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

        <div class="ticket-names-label">
          ADMITTING GUEST${names.length > 1 ? "S" : ""}
        </div>

        <div class="ticket-names">
          ${names.map(escapeTicketText).join("<br>")}
        </div>

        <div class="ticket-meta">
          <div>
            <small>DATE</small>
            <strong>Sunday, January 3, 2027</strong>
          </div>
          <div>
            <small>TIME</small>
            <strong>10:00 AM – 2:00 PM</strong>
          </div>
          <div>
            <small>VENUE</small>
            <strong>Lola Cafe – The Podium</strong>
          </div>
        </div>
      </div>

      <div class="ticket-bottom">
        <div>
          <div class="ticket-id">
            TICKET ID: ${escapeTicketText(ticketData.ticketId)}
          </div>
          <div class="ticket-footnote">
            Please present this group ticket upon arrival.
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(area);
}

// Download ticket as PNG.
document.getElementById("downloadTicketBtn").addEventListener("click", async () => {
  if (!currentTicket) {
    showPopup("Ticket Not Ready", "Please submit your RSVP first.");
    return;
  }

  const button = document.getElementById("downloadTicketBtn");
  const originalText = button.textContent;
  const area = document.getElementById("ticketRenderArea");
  const ticketCard = document.getElementById("ticketCard");

  button.disabled = true;
  button.textContent = "PREPARING TICKET...";

  let originalAreaStyle = null;

  try {
    if (typeof window.html2canvas !== "function") {
      throw new Error("The image library did not load. Please refresh the page and try again.");
    }

    if (!area || !ticketCard) {
      throw new Error("The ticket could not be found. Please submit your RSVP again.");
    }

    // Temporarily move the real ticket into the visible page area.
    // This avoids capturing a cloned or off-screen ticket.
    originalAreaStyle = area.getAttribute("style");

    area.style.setProperty("position", "fixed", "important");
    area.style.setProperty("left", "0", "important");
    area.style.setProperty("top", "0", "important");
    area.style.setProperty("width", "900px", "important");
    area.style.setProperty("padding", "28px", "important");
    area.style.setProperty("height", "auto", "important");
    area.style.setProperty("z-index", "2147483647", "important");
    area.style.setProperty("display", "block", "important");
    area.style.setProperty("visibility", "visible", "important");
    area.style.setProperty("opacity", "1", "important");
    area.style.setProperty("transform", "none", "important");
    area.style.setProperty("background", "#eee4f8", "important");

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    // Allow the browser to finish laying out the ticket.
    await new Promise(resolve => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    const canvas = await window.html2canvas(ticketCard, {
      scale: 2,
      backgroundColor: "#f0e4fb",
      useCORS: true,
      allowTaint: false,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1000,
      onclone: clonedDocument => {
        const clonedArea = clonedDocument.getElementById("ticketRenderArea");
        if (clonedArea) {
          clonedArea.style.left = "0";
          clonedArea.style.top = "0";
          clonedArea.style.position = "absolute";
        }
      }
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("The ticket image was empty. Please try again.");
    }

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("The PNG image could not be created."));
        }
      }, "image/png");
    });

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = currentTicket.ticketId + ".png";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(downloadUrl);
    }, 30000);

    showPopup(
      "Ticket Ready! 💜",
      "Your group ticket has been prepared. Check your Downloads folder."
    );

  } catch (error) {
    console.error("Ticket download error:", error);

    showPopup(
      "Ticket Download Error",
      error.message || "Unable to download the ticket. Please refresh and try again."
    );

  } finally {
    // Restore the ticket's original off-screen position.
    if (area) {
      if (originalAreaStyle === null) {
        area.removeAttribute("style");
      } else {
        area.setAttribute("style", originalAreaStyle);
      }
    }

    button.disabled = false;
    button.textContent = originalText;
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

// Popup styling.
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
    const callbackName = "rsvpCheck_" + Date.now() + "_" +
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

    window[callbackName] = result => {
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

// YES response.
document.getElementById("yesBtn").addEventListener("click", () => {
  choices.classList.add("hidden");
  noConfirm.classList.add("hidden");
  successConfirm.classList.add("hidden");

  form.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

// NO response.
document.getElementById("noBtn").addEventListener("click", () => {
  choices.classList.add("hidden");
  form.classList.add("hidden");
  successConfirm.classList.add("hidden");

  noConfirm.classList.remove("hidden");
  status.textContent = "";
});

// Change response.
document.getElementById("changeResponse").addEventListener("click", () => {
  noConfirm.classList.add("hidden");
  choices.classList.remove("hidden");
});

// Submit RSVP.
form.addEventListener("submit", async e => {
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

    // Existing Apps Script endpoint uses no-cors.
    // The browser cannot verify whether the spreadsheet saved the row.
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(data)
    });

    prepareTicket({
      ticketId,
      firstName,
      secondName,
      count
    });

    form.reset();
    updateGuestFields();

    form.classList.add("hidden");
    choices.classList.add("hidden");
    successConfirm.classList.remove("hidden");

    successConfirm.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    showPopup(
      "RSVP Received! 💜",
      "Your group ticket is ready. Please download it and keep it for the celebration."
    );

  } catch (err) {
    console.error("RSVP submission error:", err);

    showPopup(
      "Something Went Wrong",
      "We couldn't send your RSVP. Please check your connection and try again."
    );

  } finally {
    btn.disabled = false;
    btn.textContent = "SUBMIT RSVP →";
  }
});
