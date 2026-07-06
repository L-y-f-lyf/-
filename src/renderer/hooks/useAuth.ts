import { useState, useCallback, useEffect } from 'react';
import { FeishuUser } from '@/types';
import { getFeishuAuthUrl, getFeishuToken, getFeishuUserInfo, loginWithFeishu, testConnection, getTenantAccessToken } from '@/renderer/services/feishu';

const STORAGE_KEY = 'script-assistant-auth';

export const useAuth = () => {
  const [authState, setAuthState] = useState({
    isLoggedIn: false,
    user: null as FeishuUser | null,
    accessToken: null as string | null,
    refreshToken: null as string | null,
    tenantToken: null as string | null,
  });

  const [connectionState, setConnectionState] = useState<{ tested: boolean; success: boolean; message: string }>({
    tested: false,
    success: false,
    message: '',
  });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setAuthState(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  const saveAuthState = useCallback((state: typeof authState) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setAuthState(state);
  }, []);

  const login = useCallback(async (code: string) => {
    try {
      const { accessToken, refreshToken } = await getFeishuToken(code);
      const user = await getFeishuUserInfo(accessToken);
      let tenantToken = null;
      try {
        const tenantResult = await getTenantAccessToken();
        tenantToken = tenantResult.token;
      } catch {
        // tenant token 获取失败也不影响登录
      }
      saveAuthState({
        isLoggedIn: true,
        user,
        accessToken,
        refreshToken,
        tenantToken,
      });
      return { success: true, user };
    } catch (error: any) {
      console.error('Login failed:', error);
      return { success: false, error: error?.message || '登录失败' };
    }
  }, [saveAuthState]);

  const feishuLogin = useCallback(async () => {
    try {
      const { accessToken, refreshToken, user } = await loginWithFeishu();
      let tenantToken = null;
      try {
        const tenantResult = await getTenantAccessToken();
        tenantToken = tenantResult.token;
      } catch {
        // 用户登录成功即可进入，Base 权限错误会在同步时明确提示。
      }
      saveAuthState({
        isLoggedIn: true,
        user,
        accessToken,
        refreshToken,
        tenantToken,
      });
      return { success: true, user };
    } catch (error: any) {
      return { success: false, error: error?.message || '飞书登录失败' };
    }
  }, [saveAuthState]);

  const quickLogin = useCallback(async (displayName?: string) => {
    try {
      const tenantResult = await getTenantAccessToken();
      const user: FeishuUser = {
        name: displayName?.trim() || '本地用户',
        avatar: '',
        openId: 'local-user',
        email: '',
      };
      saveAuthState({
        isLoggedIn: true,
        user,
        accessToken: 'tenant-mode',
        refreshToken: null,
        tenantToken: tenantResult.token,
      });
      return { success: true, user };
    } catch (error: any) {
      return { success: false, error: error?.message || '登录失败' };
    }
  }, [saveAuthState]);

  const testFeishuConnection = useCallback(async () => {
    const result = await testConnection();
    setConnectionState({
      tested: true,
      success: result.success,
      message: result.message,
    });
    return result;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthState({
      isLoggedIn: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      tenantToken: null,
    });
  }, []);

  const getUserInfo = useCallback((): FeishuUser | null => {
    return authState.user;
  }, [authState.user]);

  return {
    authState,
    connectionState,
    login,
    feishuLogin,
    quickLogin,
    logout,
    testFeishuConnection,
    getAuthUrl: getFeishuAuthUrl,
    getUserInfo,
  };
};
