import { useEffect } from 'react';
import { useAuth } from '@/renderer/hooks/useAuth';
import { Login } from '@/renderer/components/Login';
import { ScriptLibrary } from '@/renderer/components/ScriptLibrary';
import { TitleBar } from '@/renderer/components/TitleBar';

function App() {
  const { authState, logout, getUserInfo, feishuLogin, login } = useAuth();

  useEffect(() => {
    const userInfo = getUserInfo();
    if (userInfo && !authState.user) {
      // 从 localStorage 恢复状态
    }
  }, []);

  if (!authState.isLoggedIn) {
    return (
      <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
        <TitleBar />
        <div className="min-h-0 flex-1 overflow-auto">
          <Login
            feishuLogin={feishuLogin}
            login={login}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      <TitleBar />
      <div className="min-h-0 flex-1 overflow-auto">
        <ScriptLibrary
          user={authState.user}
          accessToken={authState.accessToken || ''}
          onLogout={logout}
        />
      </div>
    </div>
  );
}

export default App;
