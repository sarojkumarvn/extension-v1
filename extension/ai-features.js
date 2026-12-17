(() => {
  const enhancer = popup.querySelector('[data-panel="enhancer"]');
  const contexts = popup.querySelector('[data-panel="contexts"]');

  enhancer.innerHTML = `
    <label class="acm-toggle"><input type="checkbox" checked> <span>Enhancer on</span></label>
    <button type="button" class="acm-primary">Improve Prompt</button>
    <p class="acm-status"></p>
    <div class="acm-item" hidden>
      <div class="acm-preview"></div>
      <div class="acm-actions">
        <button type="button" class="acm-small acm-ignore">Ignore</button>
        <button type="button" class="acm-small acm-accept">Accept</button>
      </div>
    </div>
  `;
  contexts.innerHTML = `
    <button type="button" class="acm-primary">Generate Context</button>
    <p class="acm-status"></p>
    <div class="acm-list"></div>
  `;

  async function ask(type, body) {
    const reply = await chrome.runtime.sendMessage({ type, body });
    if (!reply?.ok) {
      throw new Error(`${reply?.error || "No reply"}. Is the server running?`);
    }
    return reply.data;
  }

  async function busy(button, status, message, task) {
    button.disabled = true;
    status.textContent = message;
    try {
      await task();
    } catch (error) {
      status.textContent = error.message;
    }
    button.disabled = false;
  }

  // Prompt enhancer
  const toggle = enhancer.querySelector("input");
  const toggleLabel = enhancer.querySelector(".acm-toggle span");
  const improve = enhancer.querySelector(".acm-primary");
  const enhanceStatus = enhancer.querySelector(".acm-status");
  const suggestion = enhancer.querySelector(".acm-item");
  const suggested = suggestion.querySelector(".acm-preview");

  function showToggle(on) {
    toggle.checked = on;
    toggleLabel.textContent = on ? "Enhancer on" : "Enhancer off";
    improve.disabled = !on;
    if (!on) suggestion.hidden = true;
  }

  chrome.storage.local.get({ enhancerOn: true }).then((d) => showToggle(d.enhancerOn));
  toggle.addEventListener("change", () => {
    chrome.storage.local.set({ enhancerOn: toggle.checked });
    showToggle(toggle.checked);
  });

  improve.addEventListener("click", () => {
    const prompt = acmGetInputText();
    if (!prompt) {
      enhanceStatus.textContent = "Type a prompt in Claude first.";
      return;
    }
    suggestion.hidden = true;
    busy(improve, enhanceStatus, "Improving...", async () => {
      const data = await ask("enhance", { prompt });
      suggested.textContent = data.improved_prompt;
      suggestion.hidden = !toggle.checked;
      enhanceStatus.textContent = "";
    });
  });

  suggestion.querySelector(".acm-ignore").addEventListener("click", () => {
    suggestion.hidden = true;
  });
  suggestion.querySelector(".acm-accept").addEventListener("click", () => {
    if (acmReplaceInputText(suggested.textContent)) {
      suggestion.hidden = true;
      closePopup();
    }
  });

  // Contexts
  const generate = contexts.querySelector(".acm-primary");
  const contextStatus = contexts.querySelector(".acm-status");
  const list = contexts.querySelector(".acm-list");

  const format = (c) =>
    [
      "Continue from this context of an earlier chat.",
      `Goal: ${c.goal}`,
      `Decisions:\n${c.decisions.map((d) => `- ${d}`).join("\n")}`,
      `Current state: ${c.current_state}`,
      `Next step: ${c.next_step}`,
    ].join("\n\n");

  function make(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    if (tag === "button") el.type = "button";
    return el;
  }

  async function render() {
    const saved = await acmGetContexts();
    if (!saved.length) {
      list.replaceChildren(make("p", "acm-empty", "No saved contexts yet."));
      return;
    }
    list.replaceChildren(
      ...saved.map((context) => {
        const item = make("div", "acm-item", "");
        const preview = make("div", "acm-preview", context.text);
        preview.hidden = true;
        const title = make("button", "acm-title", context.title);
        title.addEventListener("click", () => (preview.hidden = !preview.hidden));

        const remove = make("button", "acm-small", "Delete");
        remove.addEventListener("click", async () => {
          item.remove();
          await acmDeleteContext(context.id);
          render();
        });
        const insert = make("button", "acm-small", "Insert");
        insert.addEventListener("click", () => {
          if (acmInsertText(context.text)) closePopup();
        });

        const actions = make("div", "acm-actions", "");
        actions.append(remove, insert);
        item.append(title, preview, actions);
        return item;
      })
    );
  }

  generate.addEventListener("click", () => {
    busy(generate, contextStatus, "Reading chat...", async () => {
      const { title, chat, count } = await acmReadChat();
      contextStatus.textContent = `Summarising ${count} messages...`;
      const data = await ask("context", { chat });
      await acmSaveContext(title, format(data));
      contextStatus.textContent = `Saved "${title}".`;
      render();
    });
  });

  render();
})();