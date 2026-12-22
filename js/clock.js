export function initClock() {
  const dateEl = document.getElementById("date");
  const clockEl = document.getElementById("clock");

  // Clock: 12:38 [42] PM  (seconds and AM/PM are separate small spans)
  const hm = document.createElement("span");
  const sec = document.createElement("span");
  const ampm = document.createElement("span");
  sec.className = "clock-sec";
  ampm.className = "clock-ampm";
  clockEl.append(hm, sec, ampm);

  function update() {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const parts = now
      .toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
      .match(/^(\d+:\d+):(\d+)\s*(.*)$/);

    if (parts) {
      hm.textContent = parts[1];
      sec.textContent = parts[2];
      ampm.textContent = parts[3];
    }
  }

  update();
  setInterval(update, 1000);
}
