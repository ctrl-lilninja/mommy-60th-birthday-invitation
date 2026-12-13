
// Venue details and Google Maps link.
const INVITATION = {
  venueName: "Lola Cafe - Podium",
  venueAddress: "5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City, Kalakhang Maynila.",
  mapsUrl: "https://maps.app.goo.gl/iwV855sv4qHbb7969?g_st=ifm"
};

// Google Apps Script Web App URL.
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

// Check if the contact number already has an RSVP.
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

// Change response button.
document.getElementById("changeResponse").addEventListener("click", () => {
  noConfirm.classList.add("hidden");
  choices.classList.remove("hidden");
});

// RSVP form submission.
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.textContent = "";

  if (!GOOGLE_SCRIPT_URL) {
    status.textContent = "The RSVP spreadsheet connection is not configured yet. Add the Apps Script URL in script.js.";
    return;
  }

  const names = guestNames.value
    .split(/\r?\n/)
    .map(name => name.trim())
    .filter(Boolean);

  const count = Number(guestCount.value);

  if (count < 1 || count > 2) {
    status.textContent = "A maximum of two persons per family/group is allowed.";
    return;
  }

  if (names.length !== count) {
    status.textContent = `Please enter exactly ${count} attendee name(s), one per line.`;
    guestNames.focus();
    return;
  }

  if (names.length > 2) {
    status.textContent = "A maximum of two attendee names is allowed.";
    return;
  }

  const btn = document.getElementById("submitBtn");
  btn.disabled = true;
  btn.textContent = "CHECKING RSVP...";

  try {
    // Check duplicate contact number first.
    const phone = form.querySelector('[name="phone"]').value.trim();

    const duplicateCheck = await checkDuplicatePhone(phone);

    if (duplicateCheck.duplicate) {
      status.textContent =
        "RSVP Already Submitted 💜 We already received an RSVP using this contact number. There's no need to submit again. Thank you!";
      return;
    }

    // Prepare RSVP information.
    btn.textContent = "SUBMITTING...";

    const data = Object.fromEntries(new FormData(form).entries());

    data.eventName = "Mommy Tita's - 60th Birthday";
    data.eventDate = "January 3, 2027";
    data.attendance = "Yes";
    data.submittedAt = new Date().toISOString();

    // Send RSVP to Google Sheets.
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

  } catch (err) {
    status.textContent =
      "We couldn't verify or send your RSVP. Please try again.";
  } finally {
    btn.disabled = false;
    btn.textContent = "SUBMIT RSVP →";
  }
});
