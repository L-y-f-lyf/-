import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    send: (channel: string, data: unknown) => ipcRenderer.send(channel, data),
    invoke: (channel: string, data?: unknown) => ipcRenderer.invoke(channel, data),
    on: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) =>
      ipcRenderer.on(channel, listener),
    once: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) =>
      ipcRenderer.once(channel, listener),
    removeListener: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) =>
      ipcRenderer.removeListener(channel, listener),
  },
});
