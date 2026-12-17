const button = document.createElement("button");
button.id = "acm-button";
button.type = "button";
button.textContent = "CM";

const popup = document.createElement("div");
popup.id = "acm-popup";
popup.innerHTML = `
  <div class="acm-header">Context Manager</div>
  <div class="acm-tabs">
    <span class="acm-slider"></span>
    <button class="acm-tab acm-active" data-tab="enhancer">Enhancer</button>
    <button class="acm-tab" data-tab="contexts">Contexts</button>
    <button class="acm-tab" data-tab="prompts">Prompts</button>
  </div>
  <div class="acm-panel" data-panel="enhancer">
    <button class="acm-primary">Improve Prompt</button>
    <p class="acm-empty">Type a prompt in Claude, then click the button.</p>
  </div>
  <div class="acm-panel" data-panel="contexts" hidden>
    <button class="acm-primary">Generate Context</button>
    <p class="acm-empty">No saved contexts yet.</p>
  </div>
  <div class="acm-panel" data-panel="prompts" hidden>
    <button class="acm-primary">New Prompt</button>
    <p class="acm-empty">No saved prompts yet.</p>
  </div>
`;

// Theme: copy Claude's background and pick light or dark from it
function syncTheme() {
  const ctx = document.createElement("canvas").getContext("2d");
  let color = getComputedStyle(document.body).backgroundColor;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;

  let dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  if (a > 0) dark = 0.299 * r + 0.587 * g + 0.114 * b < 128;

  [button, popup].forEach((el) => {
    el.dataset.theme = dark ? "dark" : "light";
    if (a > 0) el.style.setProperty("--acm-bg", color);
    else el.style.removeProperty("--acm-bg");
  });
}

// Open and close
function closePopup() {
  popup.classList.remove("acm-open");
}

button.addEventListener("click", () => {
  if (popup.classList.contains("acm-open")) return closePopup();

  syncTheme();
  const rect = button.getBoundingClientRect();
  popup.style.right = `${window.innerWidth - rect.right}px`;
  popup.style.bottom = `${window.innerHeight - rect.top + 10}px`;
  popup.style.height = `${Math.min(340, rect.top - 20)}px`;
  popup.classList.add("acm-open");
});

document.addEventListener("pointerdown", (event) => {
  if (!popup.contains(event.target) && event.target !== button) closePopup();
}, true);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePopup();
});

// Tabs
const tabs = [...popup.querySelectorAll(".acm-tab")];
const slider = popup.querySelector(".acm-slider");

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    slider.style.transform = `translateX(${index * 100}%)`;
    tabs.forEach((t) => t.classList.toggle("acm-active", t === tab));
    popup.querySelectorAll(".acm-panel").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tab.dataset.tab;
    });
  });
});

document.body.append(popup);
acmPlaceButton(button);
syncTheme();

// Claude redraws the page often, so put the button back when needed
new MutationObserver(() => acmPlaceButton(button))
  .observe(document.body, { childList: true, subtree: true });

// Follow theme changes
const themeObserver = new MutationObserver(syncTheme);
themeObserver.observe(document.documentElement, { attributes: true });
themeObserver.observe(document.body, { attributes: true });
window.matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", syncTheme);