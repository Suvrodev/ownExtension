// "বাংলা" and "English" buttons: show date 1-10 with topics in one shared modal
import { SUBJECTS } from "./subjectData.js";

export function initSubjects() {
  const modal = document.getElementById("subjectModal");
  const title = document.getElementById("subjectTitle");
  const list = document.getElementById("subjectList");
  const close = () => modal.classList.add("hidden");

  function open(key) {
    const subject = SUBJECTS[key];
    title.textContent = "📖 " + subject.title;
    list.textContent = "";

    Object.entries(subject.days).forEach(([day, topics]) => {
      const row = document.createElement("div");
      row.className = "topic-row";

      const badge = document.createElement("span");
      badge.className = "topic-day";
      badge.textContent = day;

      const text = document.createElement("div");
      text.className = "topic-text";
      topics.forEach((t) => {
        const line = document.createElement("div");
        line.textContent = t;
        text.appendChild(line);
      });

      row.append(badge, text);
      list.appendChild(row);
    });

    modal.classList.remove("hidden");
  }

  document.getElementById("banglaBtn").addEventListener("click", () => open("bangla"));
  document.getElementById("englishBtn").addEventListener("click", () => open("english"));
  document.getElementById("subjectClose").addEventListener("click", close);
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
