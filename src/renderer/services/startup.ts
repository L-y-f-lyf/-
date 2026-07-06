import { StartupSettings } from '@/types';

const invoke = async <T>(channel: string, data?: unknown): Promise<T> => {
  if (!window.electron?.ipcRenderer) {
    throw new Error('当前运行环境缺少 Electron IPC，请在桌面应用中使用');
  }
  return window.electron.ipcRenderer.invoke<T>(channel, data);
};

export const getStartupSettings = () => invoke<StartupSettings>('startup:getSettings');

export const updateStartupSettings = (settings: StartupSettings) =>
  invoke<StartupSettings>('startup:updateSettings', settings);
