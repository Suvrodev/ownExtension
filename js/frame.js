const PAGE_URL = "https://biddabari.com/job-circular";

export function initFrame() {
  const frame = document.getElementById("frame");
  const loader = document.getElementById("loader");
  const reloadBtn = document.getElementById("reloadBtn");

  frame.addEventListener("load", () => {
    frame.classList.add("ready");
    loader.classList.add("hide");
  });

  reloadBtn.addEventListener("click", () => {
    frame.classList.remove("ready");
    loader.classList.remove("hide");
    frame.src = PAGE_URL;
  });
}
