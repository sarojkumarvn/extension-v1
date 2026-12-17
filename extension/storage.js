async function acmGetPrompts() {
  const data = await chrome.storage.local.get({ prompts: [] });
  return data.prompts;
}

async function acmSavePrompt(name, text) {
  const prompts = await acmGetPrompts();
  prompts.unshift({ id: crypto.randomUUID(), name, text, createdAt: Date.now() });
  await chrome.storage.local.set({ prompts });
}

async function acmDeletePrompt(id) {
  const prompts = await acmGetPrompts();
  await chrome.storage.local.set({ prompts: prompts.filter((p) => p.id !== id) });
}
async function acmUpdatePrompt(id, name, text) {
  const prompts = await acmGetPrompts();
  await chrome.storage.local.set({
    prompts: prompts.map((p) => (p.id === id ? { ...p, name, text } : p)),
  });
}
async function acmGetContexts() {
  const data = await chrome.storage.local.get({ contexts: [] });
  return data.contexts;
}

async function acmSaveContext(title, text) {
  const contexts = await acmGetContexts();
  contexts.unshift({ id: crypto.randomUUID(), title, text, createdAt: Date.now() });
  await chrome.storage.local.set({ contexts });
}

async function acmDeleteContext(id) {
  const contexts = await acmGetContexts();
  await chrome.storage.local.set({ contexts: contexts.filter((c) => c.id !== id) });
}