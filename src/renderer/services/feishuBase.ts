import { DEFAULT_SCRIPT_CATEGORIES } from '@/shared/constants';
import { FeishuApiResult, Script } from '@/types';

const invoke = async <T>(channel: string, data?: unknown): Promise<T> => {
  if (!window.electron?.ipcRenderer) {
    throw new Error('当前运行环境缺少 Electron IPC，请在桌面应用中使用');
  }
  return window.electron.ipcRenderer.invoke<T>(channel, data);
};

export const getScriptsFromBase = async (): Promise<{ success: boolean; data: Script[]; message?: string }> => {
  const result = await invoke<FeishuApiResult<Script[]>>('feishu:listScripts');
  return {
    success: result.success,
    data: result.data || [],
    message: result.message,
  };
};

export const addScriptToBase = async (
  script: Omit<Script, 'id' | 'createTime' | 'updateTime' | 'usageCount'>
): Promise<{ success: boolean; data?: Script; message?: string }> => {
  const result = await invoke<FeishuApiResult<Script>>('feishu:addScript', script);
  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
};

export const updateScriptInBase = async (
  scriptId: string,
  updates: Partial<Script>
): Promise<{ success: boolean; message?: string }> => {
  const result = await invoke<FeishuApiResult>('feishu:updateScript', { scriptId, updates });
  return {
    success: result.success,
    message: result.message,
  };
};

export const deleteScriptFromBase = async (scriptId: string): Promise<{ success: boolean; message?: string }> => {
  const result = await invoke<FeishuApiResult>('feishu:deleteScript', scriptId);
  return {
    success: result.success,
    message: result.message,
  };
};

export { DEFAULT_SCRIPT_CATEGORIES };
