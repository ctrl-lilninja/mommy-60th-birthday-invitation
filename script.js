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
const phoneInput = document.getElementById("phone");

const popup = document.getElementById("rsvpPopup");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");
const declinePopup = document.getElementById("declinePopup");
const declineForm = document.getElementById("declineForm");
const declineName = document.getElementById("declineName");
const declineReason = document.getElementById("declineReason");
const declineSubmit = document.getElementById("declineSubmit");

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
  #rsvpPopup { z-index: 100000; }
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
  .decline-form { text-align: left; }
  .decline-form label {
    display: block; margin: 14px 0 6px; color: #30243b;
    font: 700 11px Montserrat, sans-serif;
  }
  .decline-form input, .decline-form textarea {
    width: 100%; padding: 12px; border: 1px solid #d5c4e7;
    background: white; color: #30243b; font: 13px Montserrat, sans-serif;
    border-radius: 3px; resize: vertical;
  }
  .popup-box .decline-submit { margin-top: 18px; }
  .popup-box .decline-cancel {
    margin-top: 8px; background: transparent; color: #71627d;
    border: 1px solid #cbb9dd;
  }
  .popup-box button:disabled { opacity: .65; cursor: wait; }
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

phoneInput.addEventListener("input", () => {
  phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 11);
  phoneInput.setCustomValidity(
    /^09\d{9}$/.test(phoneInput.value)
      ? ""
      : "Please put a valid number."
  );
});

phoneInput.addEventListener("invalid", (event) => {
  event.preventDefault();
  showPopup("Invalid Number", "Please put a valid number.");
});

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
  declinePopup.classList.remove("hidden");
  declineName.focus();
});

function closeDeclinePopup() {
  declinePopup.classList.add("hidden");
}

document.getElementById("declineCancel").addEventListener("click", closeDeclinePopup);

declinePopup.addEventListener("click", (event) => {
  if (event.target === declinePopup) closeDeclinePopup();
});

declineForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";

  const name = declineName.value.trim();
  const reason = declineReason.value.trim();
  if (!name || !reason) {
    showPopup("Details Required", "Please enter your name and reason.");
    return;
  }

  if (!GOOGLE_SCRIPT_URL) {
    showPopup("Connection Error", "The RSVP spreadsheet connection is not configured.");
    return;
  }

  declineSubmit.disabled = true;
  declineSubmit.textContent = "SUBMITTING...";

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({
        eventName: "Mommy Tita's - 60th Birthday",
        eventDate: "January 3, 2027",
        attendance: "No",
        contactName: name,
        reason: reason,
        submittedAt: new Date().toISOString()
      })
    });

    declineForm.reset();
    closeDeclinePopup();
    choices.classList.add("hidden");
    form.classList.add("hidden");
    successConfirm.classList.add("hidden");
    noConfirm.classList.remove("hidden");
    noConfirm.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    showPopup("Something Went Wrong", "We couldn't send your response. Please check your connection and try again.");
  } finally {
    declineSubmit.disabled = false;
    declineSubmit.textContent = "SUBMIT RESPONSE →";
  }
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

    if (!duplicateCheck.success) {
      showPopup("Invalid Number", "Please put a valid number.");
      phoneInput.focus();
      return;
    }

    if (duplicateCheck.duplicate) {
      showPopup(
        "Already Registered! 💜",
        "We already received an RSVP using this contact number. There's no need to submit again. Thank you!"
      );
      return;
    }

    btn.textContent = "SUBMITTING...";

    const data = Object.fromEntries(new FormData(form).entries());
    data.eventName = "Mommy Tita's - 60th Birthday";
    data.eventDate = "January 3, 2027";
    data.attendance = "Yes";
    data.submittedAt = new Date().toISOString();

    // Contact Name is the first attendee. Guest Names now stores only attendee #2.
    data.contactName = firstName;
    data.guestCount = String(count);
    data.guestNames = count === 2 ? secondName : "";

    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    form.reset();
    updateGuestFields();
    form.classList.add("hidden");
    choices.classList.add("hidden");
    successConfirm.classList.remove("hidden");
    successConfirm.scrollIntoView({ behavior: "smooth", block: "center" });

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
