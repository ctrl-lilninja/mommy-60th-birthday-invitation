
const INVITATION = {
  venueName: "Lola Cafe - Podium",
  venueAddress: "5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City, Kalakhang Maynila.",
  mapsUrl: "https://maps.app.goo.gl/iwV855sv4qHbb7969?g_st=ifm"
};

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzrHDljmU73ZzqDhXNd-WKdVVByH7318_vZAUOGy8lbnpQzttCgo__qgTvZMaYqulrhKA/exec";

// Venue information.
document.getElementById("venueName").textContent = INVITATION.venueName;
document.getElementById("venueAddress").textContent = INVITATION.venueAddress;
document.getElementById("mapsButton").href = INVITATION.mapsUrl;

// Main elements.
const choices = document.getElementById("choices");
const form = document.getElementById("rsvpForm");
const noConfirm = document.getElementById("noConfirm");
const successConfirm = document.getElementById("successConfirm");
const status = document.getElementById("status");
const guestCount = document.getElementById("guestCount");
const guestNames = document.getElementById("guestNames");

// Popup elements.
const popup = document.getElementById("rsvpPopup");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");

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
    background: rgba(25, 10, 40, 0.7);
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

// Duplicate contact number checker.
function checkDuplicatePhone(phone) {
  return new Promise((resolve, reject) => {
    const callbackName = "rsvpCheck_" + Date.now();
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

// YES button.
document.getElementById("yesBtn").addEventListener("click", () => {
  choices.classList.add("hidden");
  noConfirm.classList.add("hidden");
  successConfirm.classList.add("hidden");
  form.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

// NO button.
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

// RSVP submission.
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

  const names = guestNames.value
    .split(/\r?\n/)
    .map(name => name.trim())
    .filter(Boolean);

  const count = Number(guestCount.value);

  if (count < 1 || count > 2) {
    showPopup(
      "Guest Limit",
      "A maximum of two persons per family or group is allowed."
    );
    return;
  }

  if (names.length !== count) {
    showPopup(
      "Missing Guest Names",
      `Please enter exactly ${count} attendee name(s), one per line.`
    );
    guestNames.focus();
    return;
  }

  const btn = document.getElementById("submitBtn");
  btn.disabled = true;
  btn.textContent = "CHECKING RSVP...";

  try {
    // Check for an existing RSVP.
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

    // Prepare RSVP data.
    btn.textContent = "SUBMITTING...";

    const data = Object.fromEntries(new FormData(form).entries());

    data.eventName = "Mommy Tita's - 60th Birthday";
    data.eventDate = "January 3, 2027";
    data.attendance = "Yes";
    data.submittedAt = new Date().toISOString();

    // Send data to Google Sheets.
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    form.reset();
    form.classList.add("hidden");
    choices.classList.add("hidden");
    successConfirm.classList.remove("hidden");

    successConfirm.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    showPopup(
      "RSVP Submitted! 💜",
      "Thank you for confirming your attendance. We look forward to celebrating with you!"
    );

  } catch (err) {
    showPopup(
      "Something Went Wrong",
      "We couldn't verify or send your RSVP. Please check your connection and try again."
    );

  } finally {
    btn.disabled = false;
    btn.textContent = "SUBMIT RSVP →";
  }
});
