// "Education Time Zone" button: shows the study routine (text) in a small modal.
// To change the routine, edit this list: [time, subject]
const ROUTINE = [
  ["11 – 01", "English"],
  ["02 – 04", "Literature + সাহিত্য"],
  ["06 – 08", "Math"],
  ["09 – 12", "বাংলা"],
  ["01 – 2.5", "English Memorize Part"],
];

export function initRoutine() {
  const modal = document.getElementById("routineModal");
  const list = document.getElementById("routineList");
  const open = () => modal.classList.remove("hidden");
  const close = () => modal.classList.add("hidden");

  ROUTINE.forEach(([time, subject]) => {
    const row = document.createElement("div");
    row.className = "routine-row";
    const t = document.createElement("span");
    t.className = "routine-time";
    t.textContent = time;
    const s = document.createElement("span");
    s.className = "routine-subject";
    s.textContent = subject;
    row.append(t, s);
    list.appendChild(row);
  });

  document.getElementById("routineBtn").addEventListener("click", open);
  document.getElementById("routineClose").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  // capture phase: runs first, so the bookmarks panel does not close too
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        e.preventDefault();
        close();
      }
    },
    true,
  );
}
