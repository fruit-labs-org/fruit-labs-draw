const { contextBridge, ipcRenderer } = require("electron");

let listener = null;
ipcRenderer.on("open-file", (_event, name, contents) => listener?.(name, contents));

contextBridge.exposeInMainWorld("desktop", {
  onOpenFile: (callback) => {
    listener = callback;
    ipcRenderer.send("renderer-ready");
    return () => {
      listener = null;
    };
  },
  agentTargets: () => ipcRenderer.invoke("agent:targets"),
  connectAgent: (id) => ipcRenderer.invoke("agent:connect", id),
  readFile: (file) => ipcRenderer.invoke("agent:read-file", file),
  writeExport: (name, data) => ipcRenderer.invoke("agent:write", name, data),
  writePdf: (name, svg, width, height) => ipcRenderer.invoke("agent:write-pdf", name, svg, width, height),
  saveExport: (name, text) => ipcRenderer.invoke("export:text", name, text),
  savePdf: (name, svg, width, height) => ipcRenderer.invoke("export:pdf", name, svg, width, height),
  agentInfo: () => ipcRenderer.invoke("agent:info"),
  setAgentAccess: (enabled) => ipcRenderer.invoke("agent:set", enabled === true),
  onAgentRequest: (callback) => {
    const handler = (_event, request) => callback(request);
    ipcRenderer.on("agent:request", handler);
    return () => ipcRenderer.off("agent:request", handler);
  },
  agentReply: (id, result) => ipcRenderer.send("agent:reply", id, result),
});
