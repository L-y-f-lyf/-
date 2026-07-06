import { FEISHU_OAUTH_URL } from '@/shared/constants';
import { FeishuApiResult, FeishuUser } from '@/types';

type LoginResult = {
  accessToken: string;
  refreshToken: string;
  user: FeishuUser;
};

const appId = process.env.FEISHU_APP_ID || '';
const redirectUri = process.env.FEISHU_REDIRECT_URI || 'http://localhost:3000';
let lastLoginResult: LoginResult | null = null;

const invoke = async <T>(channel: string, data?: unknown): Promise<T> => {
  if (!window.electron?.ipcRenderer) {
    throw new Error('当前运行环境缺少 Electron IPC，请在桌面应用中使用');
  }
  return window.electron.ipcRenderer.invoke<T>(channel, data);
};

export const getFeishuAuthUrl = (): string => {
  const params = new URLSearchParams({
    app_id: appId,
    redirect_uri: redirectUri,
    response_type: 'code',
    state: 'script-assistant',
  });
  return `${FEISHU_OAUTH_URL}?${params.toString()}`;
};

export const loginWithFeishu = async (): Promise<LoginResult> => {
  const result = await invoke<FeishuApiResult<LoginResult>>('feishu:login');
  if (!result.success || !result.data) {
    throw new Error(result.message || '飞书登录失败');
  }
  lastLoginResult = result.data;
  return result.data;
};

export const onFeishuLoginStatus = (listener: (message: string) => void) => {
  const ipc = window.electron?.ipcRenderer;
  if (!ipc) return () => undefined;

  const wrapped = (_event: unknown, message: unknown) => {
    listener(String(message || ''));
  };

  ipc.on('feishu:loginStatus', wrapped);
  return () => ipc.removeListener('feishu:loginStatus', wrapped);
};

export const getFeishuToken = async (code: string): Promise<{ accessToken: string; refreshToken: string }> => {
  const result = await invoke<FeishuApiResult<LoginResult>>('feishu:exchangeCode', code);
  if (!result.success || !result.data) {
    throw new Error(result.message || '飞书登录失败');
  }
  lastLoginResult = result.data;
  return {
    accessToken: result.data.accessToken,
    refreshToken: result.data.refreshToken,
  };
};

export const getTenantAccessToken = async (): Promise<{ token: string; expire: number }> => {
  const result = await invoke<FeishuApiResult<{ token: string }>>('feishu:getTenantAccessToken');
  if (!result.success || !result.data?.token) {
    throw new Error(result.message || '无法获取 tenant_access_token');
  }
  return { token: result.data.token, expire: 0 };
};

export const getFeishuUserInfo = async (_accessToken: string): Promise<FeishuUser> => {
  if (lastLoginResult?.user) return lastLoginResult.user;
  throw new Error('请重新通过飞书登录获取用户信息');
};

export const testConnection = async (): Promise<{ success: boolean; message: string }> => {
  const result = await invoke<FeishuApiResult>('feishu:testConnection');
  return {
    success: result.success,
    message: result.message || (result.success ? '飞书连接成功' : '飞书连接失败'),
  };
};
