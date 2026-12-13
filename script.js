// EDIT THESE THREE VALUES when the venue is confirmed.
const INVITATION = {
  venueName: "Lola Cafe - Podium",
  venueAddress: "5/F, The Podium, ADB Ave, Ortigas Center, Mandaluyong City, Kalakhang Maynila.",
  mapsUrl: "https://maps.app.goo.gl/iwV855sv4qHbb7969?g_st=ifm"
};
// Paste your deployed Google Apps Script Web App URL here after setup.
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzrHDljmU73ZzqDhXNd-WKdVVByH7318_vZAUOGy8lbnpQzttCgo__qgTvZMaYqulrhKA/exec";

document.getElementById("venueName").textContent = INVITATION.venueName;
document.getElementById("venueAddress").textContent = INVITATION.venueAddress;
document.getElementById("mapsButton").href = INVITATION.mapsUrl;

const choices=document.getElementById("choices"), form=document.getElementById("rsvpForm");
const noConfirm=document.getElementById("noConfirm"), status=document.getElementById("status");
document.getElementById("yesBtn").addEventListener("click",()=>{
  choices.classList.add("hidden"); noConfirm.classList.add("hidden"); form.classList.remove("hidden");
  form.scrollIntoView({behavior:"smooth",block:"start"});
});
document.getElementById("noBtn").addEventListener("click",()=>{
  choices.classList.add("hidden"); form.classList.add("hidden"); noConfirm.classList.remove("hidden"); status.textContent="";
});
document.getElementById("changeResponse").addEventListener("click",()=>{
  noConfirm.classList.add("hidden"); choices.classList.remove("hidden");
});
form.addEventListener("submit",async e=>{
  e.preventDefault(); status.textContent="";
  if(!GOOGLE_SCRIPT_URL){status.textContent="The RSVP spreadsheet connection is not configured yet. Add the Apps Script URL in script.js.";return;}
  const btn=document.getElementById("submitBtn"); btn.disabled=true; btn.textContent="SUBMITTING...";
  const data=Object.fromEntries(new FormData(form).entries());
  data.eventName="Tita S. Salazar - 60th Birthday"; data.eventDate="January 3, 2027"; data.attendance="Yes"; data.submittedAt=new Date().toISOString();
  try{
    await fetch(GOOGLE_SCRIPT_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    status.textContent="Your RSVP has been sent. Thank you!";
    form.reset(); form.classList.add("hidden"); choices.classList.remove("hidden");
  }catch(err){status.textContent="We couldn't send your RSVP. Please try again.";}
  finally{btn.disabled=false;btn.textContent="SUBMIT RSVP →";}
});
