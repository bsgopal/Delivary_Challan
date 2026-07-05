// Preload script – runs in a sandboxed context before the renderer page loads.
// Keep this minimal; only expose APIs the renderer genuinely needs.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});
