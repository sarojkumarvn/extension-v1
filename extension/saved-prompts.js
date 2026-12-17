(() => {
  const panel = popup.querySelector('[data-panel="prompts"]');
  panel.innerHTML = `
    <button type="button" class="acm-primary acm-save">Save Current Text</button>
    <p class="acm-message" hidden></p>
    <form class="acm-form" hidden>
      <input class="acm-input acm-name" placeholder="Name this prompt" maxlength="60" required>
      <div class="acm-row">
        <button type="submit" class="acm-small">Save</button>
        <button type="button" class="acm-small acm-cancel">Cancel</button>
      </div>
    </form>
    <input class="acm-input acm-search" placeholder="Search prompts">
    <div class="acm-list"></div>
  `;

  const $ = (selector) => panel.querySelector(selector);
  const form = $(".acm-form");
  const nameInput = $(".acm-name");
  const search = $(".acm-search");
  const list = $(".acm-list");
  const message = $(".acm-message");
  let pendingText = "";

  const svg = (paths) =>
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

  const ICONS = {
    delete: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
    edit: svg('<path d="M4 20l4-1L19 8l-3-3L5 16l-1 4zM14 7l3 3"/>'),
    insert: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  };

  function showMessage(text) {
    message.textContent = text;
    message.hidden = !text;
  }

  function element(tag, className, text = "") {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
  }

  function iconButton(name, label, onClick) {
    const el = element("button", "acm-icon");
    el.type = "button";
    el.title = label;
    el.setAttribute("aria-label", label);
    el.innerHTML = ICONS[name];
    el.addEventListener("click", onClick);
    return el;
  }

  function showEditor(item, prompt) {
    const editor = element("form", "acm-editor");
    editor.innerHTML = `
      <input class="acm-input" maxlength="60" required>
      <textarea class="acm-input" rows="4" required></textarea>
      <div class="acm-actions">
        <button type="button" class="acm-small">Cancel</button>
        <button type="submit" class="acm-small">Save</button>
      </div>
    `;
    const name = editor.querySelector("input");
    const text = editor.querySelector("textarea");
    name.value = prompt.name;
    text.value = prompt.text;

    editor.querySelector('[type="button"]').addEventListener("click", render);
    editor.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!name.value.trim() || !text.value.trim()) return;
      await acmUpdatePrompt(prompt.id, name.value.trim(), text.value.trim());
      render();
    });

    item.replaceChildren(editor);
    name.focus();
  }

  function promptCard(prompt) {
    const item = element("div", "acm-item");

    const preview = element("div", "acm-preview", prompt.text);
    preview.hidden = true;

    const title = element("button", "acm-title", prompt.name);
    title.type = "button";
    title.addEventListener("click", () => {
      preview.hidden = !preview.hidden;
    });

    // One click deletes; the card disappears immediately
    const remove = iconButton("delete", "Delete", async () => {
      item.remove();
      await acmDeletePrompt(prompt.id);
      render();
    });
    remove.addEventListener("mouseenter", () => remove.classList.add("acm-danger"));
    remove.addEventListener("mouseleave", () => remove.classList.remove("acm-danger"));

    const edit = iconButton("edit", "Edit", () => showEditor(item, prompt));

    const insert = iconButton("insert", "Insert", () => {
      if (acmInsertText(prompt.text)) closePopup();
      else showMessage("Couldn't find Claude's chat box.");
    });

    const actions = element("div", "acm-actions");
    actions.append(remove, edit, insert);
    item.append(title, preview, actions);
    return item;
  }

  async function render() {
    const prompts = await acmGetPrompts();
    const query = search.value.trim().toLowerCase();
    const matches = prompts.filter((p) =>
      `${p.name} ${p.text}`.toLowerCase().includes(query)
    );

    if (!matches.length) {
      const note = prompts.length ? "No matches." : "No saved prompts yet.";
      list.replaceChildren(element("p", "acm-empty", note));
      return;
    }

    list.replaceChildren(...matches.map(promptCard));
  }

  $(".acm-save").addEventListener("click", () => {
    pendingText = acmGetInputText();
    if (!pendingText) {
      form.hidden = true;
      showMessage("Type something in Claude's chat box first.");
      return;
    }
    showMessage("");
    form.hidden = false;
    nameInput.value = "";
    nameInput.focus();
  });

  $(".acm-cancel").addEventListener("click", () => {
    form.hidden = true;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    await acmSavePrompt(name, pendingText);
    form.hidden = true;
    search.value = "";
    render();
  });

  search.addEventListener("input", render);

  // Stop Claude's keyboard shortcuts from grabbing what you type in the popup
  ["keydown", "keyup", "keypress", "paste"].forEach((type) => {
    popup.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && event.key === "Escape") closePopup();
    });
  });

  render();
})();