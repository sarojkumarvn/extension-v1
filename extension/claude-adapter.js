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