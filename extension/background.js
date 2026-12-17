const SERVER = "http://localhost:8000";

async function callServer(path, body) {
  const options = body
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    : {};
  const res = await fetch(SERVER + path, options);
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return res.json();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const paths = { health: "/health", context: "/context", enhance: "/enhance" };
  if (!paths[message.type]) return;

  callServer(paths[message.type], message.body)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true; // the reply comes later
});