import { useEffect, useState } from 'react';
import { onFeishuLoginStatus } from '@/renderer/services/feishu';
import {
  AlertCircle,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AppLogo } from './AppLogo';

interface LoginProps {
  feishuLogin: () => Promise<{ success: boolean; error?: unknown }>;
  login: (code: string) => Promise<{ success: boolean; error?: unknown }>;
}

export const Login = ({ feishuLogin, login }: LoginProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginStatus, setLoginStatus] = useState('');

  useEffect(() => {
    const cleanup = onFeishuLoginStatus(setLoginStatus);
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (code) {
      void handleOAuthCallback(code);
    }
    return cleanup;
  }, []);

  const handleOAuthCallback = async (code: string) => {
    setIsLoading(true);
    setLoginError(null);
    try {
      const result = await login(code);
      if (result.success) {
        window.history.replaceState({}, '', '/');
      } else {
        setLoginError((result.error as string) || '飞书登录失败');
      }
    } catch (error: any) {
      setLoginError(error?.message || '飞书登录失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeishuLogin = async () => {
    setIsLoading(true);
    setLoginError(null);
    setLoginStatus('正在准备飞书登录');
    try {
      const result = await feishuLogin();
      if (!result.success) {
        setLoginError((result.error as string) || '飞书登录失败');
      } else {
        setLoginStatus('登录成功，正在进入话术库');
      }
    } catch (error: any) {
      setLoginError(error?.message || '飞书登录失败');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center bg-slate-100 p-4 text-slate-900">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-7 shadow-xl">
        <div className="flex items-center justify-center mb-4">
          <AppLogo className="h-14 w-14 rounded-lg border border-slate-200 shadow-sm" />
        </div>

        <h1 className="mb-1 text-center text-xl font-semibold text-slate-950">话术助手</h1>
        <p className="mb-6 text-center text-sm text-slate-500">飞书账号登录 · 多维表格同步</p>

        {loginError && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <button
          onClick={handleFeishuLogin}
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-70"
        >
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
          <span>飞书账号登录</span>
        </button>

        {loginStatus && (
          <p className="mt-3 text-center text-xs text-slate-500">{loginStatus}</p>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="space-y-1 text-xs text-slate-500">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3 w-3 flex-shrink-0 text-slate-400" />
              <span>新增话术会自动记录当前飞书登录用户为新建人</span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3 w-3 flex-shrink-0 text-slate-400" />
              <span>话术数据统一存储在飞书多维表格中，全员共享同步</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
