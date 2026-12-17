function acmFindMic() {
  return document.querySelector(
    'button[aria-label*="dictat" i], button[aria-label*="voice" i], button[aria-label*="record" i]'
  );
}

function acmPlaceButton(button) {
  const mic = acmFindMic();

  if (!mic) {
    // Mic not found: show a floating button instead
    if (!button.isConnected) {
      button.classList.add("acm-floating");
      document.body.append(button);
    }
    return;
  }

  // Step out of any wrappers that hold only the mic
  let slot = mic;
  while (slot.parentElement && slot.parentElement.children.length === 1) {
    slot = slot.parentElement;
  }

  if (slot.previousElementSibling === button) return; // already in place
  button.classList.remove("acm-floating");
  slot.before(button);
}

function acmFindInput() {
  return (
    document.querySelector('[data-testid="chat-input"]') ||
    document.querySelector('div.ProseMirror[contenteditable="true"]')
  );
}

function acmGetInputText() {
  const input = acmFindInput();
  if (!input) return "";
  return [...input.children]
    .map((line) => line.innerText.replace(/\n$/, ""))
    .join("\n")
    .trim();
}

function acmInsertText(text) {
  const input = acmFindInput();
  if (!input) return false;
  input.focus();
  // Move the cursor to the end, so existing text isn't replaced
  const selection = window.getSelection();
  selection.selectAllChildren(input);
  selection.collapseToEnd();
  return document.execCommand("insertText", false, text);
}
async function acmReadChat() {
  const chatId = location.pathname.match(/\/chat\/([\w-]+)/)?.[1];
  const orgId = document.cookie.match(/lastActiveOrg=([\w-]+)/)?.[1];
  if (!chatId || !orgId) throw new Error("Open a Claude chat first.");

  const res = await fetch(
    `/api/organizations/${orgId}/chat_conversations/${chatId}?tree=True&rendering_mode=messages&render_all_tools=true`
  );
  if (!res.ok) throw new Error("Couldn't read this chat.");
  const data = await res.json();

  // Follow only the branch you see (edited messages create other branches)
  const byId = new Map(data.chat_messages.map((m) => [m.uuid, m]));
  let node = byId.get(data.current_leaf_message_uuid);
  const path = [];
  while (node) {
    path.unshift(node);
    node = byId.get(node.parent_message_uuid);
  }
  const messages = path.length ? path : data.chat_messages;

  const chat = messages
    .map((m) => {
      const parts = (m.content || [])
        .map((b) =>
          b.type === "text" ? b.text : b.input?.content || b.input?.new_str || b.input?.file_text
        )
        .filter(Boolean);
      if (!parts.length && m.text) parts.push(m.text);
      (m.attachments || []).forEach((a) => parts.push(a.extracted_content));
      return `${m.sender}: ${parts.join("\n")}`;
    })
    .join("\n\n");

  return { title: data.name || "Untitled chat", chat, count: messages.length };
}

function acmReplaceInputText(text) {
  const input = acmFindInput();
  if (!input) return false;
  input.focus();
  window.getSelection().selectAllChildren(input);
  return document.execCommand("insertText", false, text);
}