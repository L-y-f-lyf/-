import {
  FeishuApiResult,
  XingtuCreatorBaseQuery,
  XingtuCreatorSaveItem,
  XingtuEndpoint,
  XingtuQueryPayload,
  XingtuSearchPayload,
} from '@/types';

export type XingtuConfigStatus = {
  configured: boolean;
  baseUrl: string;
};

const invoke = async <T>(channel: string, data?: unknown): Promise<T> => {
  if (!window.electron?.ipcRenderer) {
    throw new Error('当前运行环境缺少 Electron IPC，请在桌面应用中使用');
  }
  return window.electron.ipcRenderer.invoke<T>(channel, data);
};

export const getXingtuConfigStatus = async () => {
  const result = await invoke<FeishuApiResult<XingtuConfigStatus>>('xingtu:getConfigStatus');
  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
};

export const getXingtuEndpoints = async () => {
  const result = await invoke<FeishuApiResult<XingtuEndpoint[]>>('xingtu:getEndpoints');
  return {
    success: result.success,
    data: result.data || [],
    message: result.message,
  };
};

export const searchXingtuCreators = async (payload: XingtuSearchPayload) => {
  const result = await invoke<FeishuApiResult<unknown>>('xingtu:searchCreators', payload);
  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
};

export const queryXingtuEndpoint = async (payload: XingtuQueryPayload) => {
  const result = await invoke<FeishuApiResult<unknown>>('xingtu:queryEndpoint', payload);
  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
};

export const saveXingtuCreatorsToBase = async (items: XingtuCreatorSaveItem[]) => {
  const result = await invoke<FeishuApiResult<{ saved: number }>>('feishu:saveXingtuCreators', items);
  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
};

export const listXingtuCreatorsFromBase = async (query: XingtuCreatorBaseQuery) => {
  const result = await invoke<FeishuApiResult<unknown[]>>('feishu:listXingtuCreators', query);
  return {
    success: result.success,
    data: result.data || [],
    message: result.message,
  };
};
