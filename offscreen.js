chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== "offscreen" || msg?.type !== "OFFSCREEN_PLAY_SOUND") return;
  try {
    const ok = Boolean(
      globalThis.EgoSoundEngine &&
        globalThis.EgoSoundEngine.play(msg.cue, {
          palette: msg.palette || "botanical",
          mode: msg.mode || "soft",
          step: Number(msg.step) || 0,
        })
    );
    sendResponse({ ok });
  } catch (err) {
    sendResponse({ ok: false, error: String(err?.message || err) });
  }
});
