// Profile picture: images/suvrodeb.png (falls back to the 💼 icon if the file is missing)
export function initAvatar() {
  const logo = document.getElementById("logo");
  const img = document.getElementById("logoImg");
  img.addEventListener("error", () => {
    logo.textContent = "💼";
  });
}
