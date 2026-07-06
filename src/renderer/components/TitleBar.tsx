import { Minus, Square, X } from 'lucide-react';
import { AppLogo } from './AppLogo';

const invokeWindow = (channel: string) => {
  void window.electron?.ipcRenderer.invoke(channel);
};

export const TitleBar = () => {
  return (
    <div className="app-titlebar flex h-10 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 text-slate-700">
      <div className="flex min-w-0 items-center gap-2 px-3">
        <AppLogo className="h-6 w-6 rounded-md border border-slate-200" />
        <span className="truncate text-sm font-medium">话术助手</span>
      </div>

      <div className="app-titlebar-actions flex h-full items-center">
        <button
          type="button"
          onClick={() => invokeWindow('window:minimize')}
          className="flex h-10 w-11 items-center justify-center text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          title="最小化"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => invokeWindow('window:toggleMaximize')}
          className="flex h-10 w-11 items-center justify-center text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          title="最大化"
        >
          <Square className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => invokeWindow('window:close')}
          className="flex h-10 w-11 items-center justify-center text-slate-500 transition hover:bg-rose-600 hover:text-white"
          title="关闭"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
