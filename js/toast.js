let timer = null;

function hideToast() {
  document.getElementById("toast").classList.add("hidden");
}

export function showToast(message, actionLabel, onAction) {
  const el = document.getElementById("toast");
  el.textContent = "";

  const span = document.createElement("span");
  span.textContent = message;
  el.appendChild(span);

  if (actionLabel) {
    const btn = document.createElement("button");
    btn.textContent = actionLabel;
    btn.addEventListener("click", () => {
      if (onAction) onAction();
      hideToast();
    });
    el.appendChild(btn);
  }

  el.classList.remove("hidden");
  clearTimeout(timer);
  timer = setTimeout(hideToast, 6000);
}
