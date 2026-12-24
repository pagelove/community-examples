const form = document.querySelector("main form");
const appointment = form.querySelector("#appointment");
const prep = form.querySelector("#prep");
const drive = form.querySelector("#drive");
const park = form.querySelector("#park");
const early = form.querySelector("#early");
const answers = document.querySelector(".answers");

function showTime(id, minutes) {
  const row = document.getElementById(id);
  const daysBefore = -Math.floor(minutes / 1440);
  const clock = minutes + daysBefore * 1440;
  const hour = Math.floor(clock / 60);
  const minute = clock % 60;
  const period = hour < 12 ? "AM" : "PM";
  row.querySelector(".time").textContent =
    (hour % 12 || 12) + ":" + String(minute).padStart(2, "0") + " " + period;
  row.querySelector(".day").textContent = daysBefore === 0 ? "" :
    daysBefore === 1 ? "Previous day" : daysBefore + " days earlier";
  row.querySelector(".hour").setAttribute("transform", "rotate(" + clock / 2 + " 30 30)");
  row.querySelector(".minute").setAttribute("transform", "rotate(" + minute * 6 + " 30 30)");
}

function calculate() {
  for (const input of form.querySelectorAll("input")) {
    const invalid = !input.validity.valid;
    input.setAttribute("aria-invalid", String(invalid));
    input.closest(".pl-field").classList.toggle("is-error", invalid);
    document.getElementById(input.id + "-error").textContent = !invalid ? "" :
      input === appointment ? "Choose your appointment time." :
      "Enter whole minutes from 0 to 1440.";
  }
  const valid = form.matches(":valid");
  answers.querySelector("dl").hidden = !valid;
  answers.querySelector("p").hidden = valid;
  if (!valid) return;

  const inside = appointment.valueAsNumber / 60000 - (early?.valueAsNumber ?? 0);
  const arrive = inside - (park?.valueAsNumber ?? 0);
  const leave = arrive - drive.valueAsNumber;
  showTime("start", leave - prep.valueAsNumber);
  showTime("leave", leave);
}

form.addEventListener("input", calculate);
form.addEventListener("change", calculate);
form.addEventListener("submit", event => event.preventDefault());
window.addEventListener("pageshow", calculate);
document.querySelector("#hint").textContent = "Change any time to update your plan.";
form.hidden = false;
calculate();

// Keep the fixed Pagelove credit legible over scrolling content.
const credit = document.querySelector('body > div > a[href="https://pagelove.com/"]');
if (credit && credit.parentElement.style.position === "fixed") {
  credit.parentElement.setAttribute("role", "contentinfo");
  credit.parentElement.style.opacity = "1";
  const contrast = matchMedia("(forced-colors: active)");
  function setCreditColor() {
    credit.style.color = contrast.matches ? "LinkText" : "var(--text-inverse)";
  }
  setCreditColor();
  contrast.addEventListener("change", setCreditColor);
  credit.style.textDecoration = "underline";
}
