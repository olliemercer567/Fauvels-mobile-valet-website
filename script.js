// Fauvels Mobile Valeting

// ---- SETTINGS -------------------------------------------------------------
// Booking requests are emailed here via FormSubmit (https://formsubmit.co).
// Put the business email in place of the placeholder below. The first time
// the form is used, FormSubmit sends a one-off "activate" email to this
// address. Click the link in it and every booking after that arrives straight
// in the inbox.
const BOOKING_EMAIL = "REPLACE_WITH_YOUR_EMAIL";
// ---------------------------------------------------------------------------

document.documentElement.classList.add("js");

const PRICES = {
  mini: { car: 30, suv: 35, seven: 40 },
  full: { car: 60, suv: 70, seven: 80 },
};

// Mobile menu
const navToggle = document.getElementById("navToggle");
const nav = document.getElementById("nav");
navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
nav.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  })
);

// Vehicle size toggle on price cards
const sizeButtons = document.querySelectorAll(".size-toggle button");
function setSize(size) {
  sizeButtons.forEach((b) => b.setAttribute("aria-selected", b.dataset.size === size));
  document.querySelectorAll(".price .amt").forEach((el) => (el.textContent = el.dataset[size]));
  const radio = document.querySelector(`input[name="vehicle"][data-size="${size}"]`);
  if (radio) radio.checked = true;
  updateEstimate();
}
sizeButtons.forEach((b) => b.addEventListener("click", () => setSize(b.dataset.size)));

// "Book a ..." buttons preselect the service
document.querySelectorAll("[data-pick]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const r = document.querySelector(`input[name="service"][data-svc="${btn.dataset.pick}"]`);
    if (r) r.checked = true;
    updateEstimate();
  })
);

// Live price estimate
const form = document.getElementById("bookForm");
const estimateEl = document.getElementById("estimate");
const estField = document.getElementById("estField");
function updateEstimate() {
  const size = form.querySelector('input[name="vehicle"]:checked').dataset.size;
  const svc = form.querySelector('input[name="service"]:checked').dataset.svc;
  let total = PRICES[svc][size];
  form.querySelectorAll('input[name="extras[]"]:checked').forEach((c) => (total += Number(c.dataset.price)));
  estimateEl.textContent = "£" + total;
  estField.value = "£" + total;
}
form.addEventListener("change", (e) => {
  if (e.target.name === "vehicle") {
    const size = e.target.dataset.size;
    sizeButtons.forEach((b) => b.setAttribute("aria-selected", b.dataset.size === size));
    document.querySelectorAll(".price .amt").forEach((el) => (el.textContent = el.dataset[size]));
  }
  updateEstimate();
});
updateEstimate();

// Don't allow dates in the past
const dateInput = form.querySelector('input[type="date"]');
if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];

// Form submit
const statusEl = document.getElementById("formStatus");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.className = "form-status";
  statusEl.textContent = "";

  // Simple validation
  let firstBad = null;
  form.querySelectorAll("[required]").forEach((f) => {
    const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
    f.classList.toggle("invalid", bad);
    if (bad && !firstBad) firstBad = f;
  });
  if (firstBad) {
    statusEl.classList.add("err");
    statusEl.textContent = "Please fill in your name, phone, email and area.";
    firstBad.focus();
    return;
  }

  if (form.elements._honey.value) return; // bot

  if (BOOKING_EMAIL.startsWith("REPLACE")) {
    statusEl.classList.add("err");
    statusEl.textContent = "Online booking isn't set up yet. Please call or text 07702 088289.";
    return;
  }

  const data = {};
  new FormData(form).forEach((v, k) => {
    if (k === "_honey") return;
    if (k === "extras[]") {
      data.extras = data.extras ? data.extras + ", " + v : v;
    } else {
      data[k] = v;
    }
  });
  if (!data.extras) data.extras = "None";
  data._replyto = data.email;

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";

  try {
    const res = await fetch("https://formsubmit.co/ajax/" + BOOKING_EMAIL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || String(json.success) === "false") throw new Error(json.message || "Send failed");

    form.reset();
    form.querySelectorAll(".invalid").forEach((f) => f.classList.remove("invalid"));
    setSize("car");
    statusEl.classList.add("ok");
    statusEl.textContent = "Thanks! Your request has been sent. We'll be in touch shortly to confirm.";
  } catch (err) {
    statusEl.classList.add("err");
    statusEl.textContent = "Sorry, that didn't send. Please call or text 07702 088289.";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Send booking request";
  }
});

form.querySelectorAll("[required]").forEach((f) =>
  f.addEventListener("input", () => f.classList.remove("invalid"))
);

// Gallery lightbox
const lb = document.getElementById("lightbox");
const lbImg = lb.querySelector("img");
function closeLb() {
  lb.hidden = true;
  document.body.style.overflow = "";
}
document.querySelectorAll(".g-item").forEach((item) =>
  item.addEventListener("click", () => {
    lbImg.src = item.dataset.full;
    lbImg.alt = item.querySelector("img").alt;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  })
);
lb.addEventListener("click", (e) => {
  if (e.target !== lbImg) closeLb();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !lb.hidden) closeLb();
});

// Subtle reveal on scroll
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
}

document.getElementById("year").textContent = new Date().getFullYear();
