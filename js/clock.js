export function initClock() {
  const dateEl = document.getElementById("date");
  const clockEl = document.getElementById("clock");

  function update() {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    clockEl.textContent = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  update();
  setInterval(update, 1000);
}
