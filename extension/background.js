const SERVER = "https://extension-v1.onrender.com";


async function callServer(path, body) {
  // Keeps the background script awake during long requests
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);
  try {
    const res = await fetch(SERVER + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(typeof data.detail === "string" ? data.detail : data.error || "Server error");
    }
    return data;
  } finally {
    clearInterval(keepAlive);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "context" && message.type !== "enhance") return;

  callServer(`/${message.type}`, message.body)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
