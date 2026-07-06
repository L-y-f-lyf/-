import { HotkeySettings } from '@/types';

const invoke = async <T>(channel: string, data?: unknown): Promise<T> => {
  if (!window.electron?.ipcRenderer) {
    throw new Error('当前运行环境缺少 Electron IPC，请在桌面应用中使用');
  }
  return window.electron.ipcRenderer.invoke<T>(channel, data);
};

export const getHotkeySettings = () => invoke<HotkeySettings>('hotkey:getSettings');

export const updateHotkeySettings = (settings: HotkeySettings) =>
  invoke<HotkeySettings>('hotkey:updateSettings', settings);

export const triggerHotkeySearch = () => invoke<{ success: boolean; text?: string }>('hotkey:triggerSearch');

export const onHotkeySearch = (listener: (text: string) => void) => {
  const ipc = window.electron?.ipcRenderer;
  if (!ipc) return () => undefined;

  const wrapped = (_event: unknown, text: unknown) => listener(String(text || ''));
  ipc.on('hotkey:search', wrapped);
  return () => ipc.removeListener('hotkey:search', wrapped);
};

export const onHotkeyError = (listener: (message: string) => void) => {
  const ipc = window.electron?.ipcRenderer;
  if (!ipc) return () => undefined;

  const wrapped = (_event: unknown, message: unknown) => listener(String(message || ''));
  ipc.on('hotkey:error', wrapped);
  return () => ipc.removeListener('hotkey:error', wrapped);
};
