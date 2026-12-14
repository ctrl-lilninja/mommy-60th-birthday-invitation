
function showTicketImage(blob, filename) {
  const imageUrl = URL.createObjectURL(blob);

  // Remove an older preview if one exists.
  const oldPreview = document.getElementById("ticketImagePreview");
  if (oldPreview) {
    if (oldPreview.dataset.imageUrl) {
      URL.revokeObjectURL(oldPreview.dataset.imageUrl);
    }
    oldPreview.remove();
  }

  const overlay = document.createElement("div");
  overlay.id = "ticketImagePreview";
  overlay.dataset.imageUrl = imageUrl;

  overlay.innerHTML = `
    <div class="ticket-preview-box">
      <button type="button" class="ticket-preview-close"
        id="closeTicketPreview">✕</button>

      <h2>Your Group Ticket is Ready!</h2>

      <p>
        If the automatic download did not work, press and hold
        the ticket image below and select Save Image or Download Image.
      </p>

      <img id="ticketPreviewImage" alt="Your birthday group ticket">

      <a id="saveTicketImage" class="ticket-preview-save">
        SAVE TICKET IMAGE ↓
      </a>

      <small>
        On some devices, you may need to open the image first
        before saving it.
      </small>
    </div>
  `;

  const style = document.createElement("style");
  style.id = "ticketPreviewStyle";

  style.textContent = `
    #ticketImagePreview {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: rgba(25, 10, 40, .88);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 15px;
      overflow-y: auto;
    }

    .ticket-preview-box {
      position: relative;
      width: 100%;
      max-width: 520px;
      max-height: 95vh;
      overflow-y: auto;
      background: #fff;
      border-radius: 20px;
      padding: 25px 18px;
      text-align: center;
      color: #49345b;
    }

    .ticket-preview-box h2 {
      color: #713c91;
      margin: 10px 25px 12px;
      font-family: Montserrat, sans-serif;
      font-size: 21px;
    }

    .ticket-preview-box p {
      font-size: 13px;
      line-height: 1.6;
      margin-bottom: 18px;
    }

    .ticket-preview-box img {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 10px;
      margin: 0 auto 18px;
      user-select: auto;
      -webkit-user-select: auto;
      -webkit-touch-callout: default;
    }

    .ticket-preview-close {
      position: absolute;
      top: 12px;
      right: 12px;
      border: none;
      background: #eee4f8;
      color: #713c91;
      width: 35px;
      height: 35px;
      border-radius: 50%;
      font-size: 18px;
      cursor: pointer;
    }

    .ticket-preview-save {
      display: block;
      width: 100%;
      padding: 15px;
      border-radius: 30px;
      background: #8050a5;
      color: white;
      font-weight: bold;
      text-decoration: none;
      font-size: 13px;
      box-sizing: border-box;
      margin-bottom: 12px;
    }

    .ticket-preview-box small {
      display: block;
      font-size: 11px;
      line-height: 1.5;
      color: #766b7d;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);

  const image = overlay.querySelector("#ticketPreviewImage");
  image.src = imageUrl;

  const saveButton = overlay.querySelector("#saveTicketImage");
  saveButton.href = imageUrl;
  saveButton.download = filename;

  function closePreview() {
    URL.revokeObjectURL(imageUrl);
    overlay.remove();

    const previewStyle = document.getElementById("ticketPreviewStyle");
    if (previewStyle) previewStyle.remove();
  }

  overlay.querySelector("#closeTicketPreview")
    .addEventListener("click", closePreview);
}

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
      throw new Error("The image library did not load. Please refresh and try again.");
    }

    if (!area || !ticketCard) {
      throw new Error("Ticket not found. Please submit your RSVP again.");
    }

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

    await new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    const canvas = await html2canvas(ticketCard, {
      scale: 2,
      backgroundColor: "#f0e4fb",
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1000
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("The ticket image is empty.");
    }

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => {
        if (result) resolve(result);
        else reject(new Error("Could not create the ticket image."));
      }, "image/png");
    });

    const filename = currentTicket.ticketId + ".png";

    // Try the normal download first.
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = filename;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    link.remove();

    // Keep the image available as a fallback for Messenger browsers.
    showTicketImage(blob, filename);

    // Do not revoke immediately; the preview still needs the image.
    // Its URL is revoked when the preview is closed.

  } catch (error) {
    console.error("Ticket download error:", error);

    showPopup(
      "Ticket Download Error",
      error.message || "Unable to prepare your ticket. Please try again."
    );

  } finally {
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
