import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCopy,
  Cloud,
  Filter,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Tag,
  User,
  X,
} from 'lucide-react';
import { AppLogo } from './AppLogo';
import { XingtuPanel } from './XingtuPanel';
import { FeishuUser, HotkeySettings, Script, ScriptCategory, StartupSettings } from '@/types';
import { addScriptToBase, getScriptsFromBase, updateScriptInBase } from '@/renderer/services/feishuBase';
import { getHotkeySettings, onHotkeyError, onHotkeySearch, updateHotkeySettings } from '@/renderer/services/hotkey';
import { getStartupSettings, updateStartupSettings } from '@/renderer/services/startup';

interface ScriptLibraryProps {
  user: FeishuUser | null;
  accessToken: string;
  onLogout: () => void;
}

type SyncMessage = {
  type: 'success' | 'error' | 'info';
  text: string;
};

const ALL = '全部';

const categoryOptions: ScriptCategory[] = [
  { id: 'all', name: ALL, color: '#0f172a' },
  { id: 'opening', name: '开场白', color: '#2563eb' },
  { id: 'cooperation', name: '合作洽谈', color: '#059669' },
  { id: 'quote', name: '报价沟通', color: '#f59e0b' },
  { id: 'follow', name: '跟进维护', color: '#7c3aed' },
  { id: 'other', name: '其他', color: '#64748b' },
  { id: 'review', name: '审核', color: '#475569' },
];

const scriptCategoryOptions = categoryOptions.filter((item) => item.name !== ALL);
const communicationStageOptions = ['初次接触', '需求确认', '合作中', '跟进维护', '审核'];
const toneStyleOptions = ['正式', '友好', '专业', '活泼'];
const roleOptions = ['视频执行', '达人拓展', '团队主管', '商务沟通'];
const ADMIN_CONFIG_STORAGE_KEY = 'script-assistant-admin-config';

type AdminMember = {
  id: string;
  label: string;
  name?: string;
  email?: string;
  userId?: string;
  openId?: string;
};

type AdminConfig = {
  modules: {
    scripts: boolean;
    xingtu: boolean;
  };
  admins: AdminMember[];
};

const defaultAdminConfig: AdminConfig = {
  modules: {
    scripts: true,
    xingtu: true,
  },
  admins: [
    {
      id: 'xiaoliang',
      label: '森陌文化-小梁',
      name: '森陌文化-小梁',
      email: 'xiaoliang@senmomcn.com',
      userId: 'b5fe1d16',
    },
    {
      id: 'laozhang',
      label: '森陌文化-老张（张政）',
      name: '森陌文化-老张（张政）',
      email: 'ad@senmomcn.com',
      userId: '5448fbf1',
    },
  ],
};

const normalizeLegacyAdmins = (admins: AdminMember[] = []) => {
  const merged = new Map<string, AdminMember>();
  for (const admin of defaultAdminConfig.admins) merged.set(admin.id, admin);

  for (const admin of admins) {
    const value = admin.id || admin.label;
    if (!value) continue;
    if (value === 'local-user' || /小姿/.test(value)) continue;

    const existing = Array.from(merged.values()).find(
      (item) =>
        item.id === value ||
        item.name === value ||
        item.email === value ||
        item.userId === value ||
        item.openId === value
    );

    if (existing) continue;
    merged.set(value, {
      id: value,
      label: admin.label || value,
      name: admin.name,
      email: admin.email,
      userId: admin.userId,
      openId: admin.openId,
    });
  }

  return Array.from(merged.values());
};

const loadAdminConfig = (): AdminConfig => {
  try {
    const saved = localStorage.getItem(ADMIN_CONFIG_STORAGE_KEY);
    if (!saved) return defaultAdminConfig;
    const parsed = JSON.parse(saved) as Partial<AdminConfig>;
    return {
      modules: {
        scripts: parsed.modules?.scripts ?? true,
        xingtu: parsed.modules?.xingtu ?? localStorage.getItem('script-assistant-xingtu-enabled') !== 'false',
      },
      admins: normalizeLegacyAdmins(parsed.admins || defaultAdminConfig.admins),
    };
  } catch {
    return defaultAdminConfig;
  }
};

const saveAdminConfig = (config: AdminConfig) => {
  localStorage.setItem(ADMIN_CONFIG_STORAGE_KEY, JSON.stringify(config));
};

const emptyNewScript = {
  title: '',
  content: '',
  category: scriptCategoryOptions[0].name,
  tags: '',
  communicationStage: communicationStageOptions[0],
  toneStyles: [] as string[],
  roles: [] as string[],
  conversionScore: '',
};

export const ScriptLibrary = ({ user, onLogout }: ScriptLibraryProps) => {
  const [activeView, setActiveView] = useState<'scripts' | 'xingtu' | 'admin'>('scripts');
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<SyncMessage | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [authorFilter, setAuthorFilter] = useState<string>(ALL);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newScript, setNewScript] = useState(emptyNewScript);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hotkeySettings, setHotkeySettings] = useState<HotkeySettings>({
    enabled: true,
    accelerator: 'Alt+F',
    registered: false,
  });
  const [startupSettings, setStartupSettings] = useState<StartupSettings>({
    openAtLogin: true,
  });
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() => loadAdminConfig());
  const [newAdminValue, setNewAdminValue] = useState('');
  const [newAdminType, setNewAdminType] = useState<'openId' | 'email' | 'name'>('email');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isAdmin = Boolean(
    user &&
      adminConfig.admins.some((admin) => {
        return (
          user.openId === admin.id ||
          user.userId === admin.id ||
          user.unionId === admin.id ||
          user.openId === admin.openId ||
          user.userId === admin.userId ||
          user.unionId === admin.userId ||
          Boolean(user.email && admin.email && user.email === admin.email) ||
          Boolean(user.name && admin.name && user.name === admin.name)
        );
      })
  );
  const canUseScripts = adminConfig.modules.scripts || isAdmin;
  const canUseXingtu = adminConfig.modules.xingtu || isAdmin;

  useEffect(() => {
    void fetchScripts();
    void loadHotkeySettings();
    void loadStartupSettings();
  }, []);

  useEffect(() => {
    if (activeView === 'scripts' && !canUseScripts) {
      setActiveView(canUseXingtu ? 'xingtu' : isAdmin ? 'admin' : 'scripts');
      if (!canUseXingtu && !isAdmin) showMessage('info', '话术库已由管理员关闭');
    }
    if (activeView === 'xingtu' && !canUseXingtu) {
      setActiveView('scripts');
      showMessage('info', '星图达人模块已由管理员关闭');
    }
    if (activeView === 'admin' && !isAdmin) {
      setActiveView(canUseScripts ? 'scripts' : 'xingtu');
    }
  }, [activeView, canUseScripts, canUseXingtu, isAdmin]);

  useEffect(() => {
    const cleanupSearch = onHotkeySearch((text) => {
      setSearchQuery(text);
      setSelectedCategory(ALL);
      setAuthorFilter(ALL);
      window.setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 80);
      showMessage('info', `已划词搜索：${text}`);
    });

    const cleanupError = onHotkeyError((message) => {
      showMessage('error', `划词搜索失败：${message}`);
    });

    return () => {
      cleanupSearch();
      cleanupError();
    };
  }, []);

  const showMessage = (type: SyncMessage['type'], text: string) => {
    setSyncMessage({ type, text });
    window.setTimeout(() => setSyncMessage(null), 4000);
  };

  const fetchScripts = async () => {
    setLoading(true);
    try {
      const result = await getScriptsFromBase();
      if (!result.success) {
        showMessage('error', result.message || '同步失败');
        return;
      }
      setScripts(result.data);
      showMessage('success', '已同步最新话术');
    } catch (error: any) {
      showMessage('error', `同步失败：${error?.message || '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const loadHotkeySettings = async () => {
    try {
      setHotkeySettings(await getHotkeySettings());
    } catch (error: any) {
      showMessage('error', `读取热键设置失败：${error?.message || '未知错误'}`);
    }
  };

  const loadStartupSettings = async () => {
    try {
      setStartupSettings(await getStartupSettings());
    } catch (error: any) {
      showMessage('error', `读取开机启动设置失败：${error?.message || '未知错误'}`);
    }
  };

  const authors = useMemo(() => {
    const names = scripts.map((script) => script.author).filter(Boolean);
    return [ALL, ...Array.from(new Set(names))];
  }, [scripts]);

  const filteredScripts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scripts.filter((script) => {
      const matchCategory = selectedCategory === ALL || script.category === selectedCategory;
      const matchAuthor = authorFilter === ALL || script.author === authorFilter;
      const matchQuery =
        !query ||
        [script.title, script.content, script.category, script.author, ...(script.tags || [])]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchCategory && matchAuthor && matchQuery;
    });
  }, [scripts, searchQuery, selectedCategory, authorFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory(ALL);
    setAuthorFilter(ALL);
    searchInputRef.current?.focus();
  };

  const toggleNewScriptListValue = (key: 'toneStyles' | 'roles', value: string) => {
    setNewScript((current) => {
      const values = current[key];
      return {
        ...current,
        [key]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
      };
    });
  };

  const handleCopy = async (script: Script) => {
    try {
      await navigator.clipboard.writeText(script.content);
      setCopiedId(script.id);
      showMessage('success', '复制成功');
      window.setTimeout(() => setCopiedId(null), 1500);

      const nextUsageCount = (script.usageCount || 0) + 1;
      setScripts((items) =>
        items.map((item) => (item.id === script.id ? { ...item, usageCount: nextUsageCount } : item))
      );
      void updateScriptInBase(script.id, { usageCount: nextUsageCount });
    } catch (error: any) {
      showMessage('error', `复制失败：${error?.message || '未知错误'}`);
    }
  };

  const handleAddScript = async () => {
    if (!newScript.title.trim() || !newScript.content.trim()) {
      showMessage('error', '标题和内容不能为空');
      return;
    }

    setLoading(true);
    try {
      const tags = newScript.tags
        .split(/[,，\s]+/)
        .map((tag) => tag.trim())
        .filter(Boolean);
      const score = Number(newScript.conversionScore);
      const result = await addScriptToBase({
        title: newScript.title.trim(),
        content: newScript.content.trim(),
        category: newScript.category,
        tags,
        author: user?.name || '本地用户',
        authorOpenId: user?.openId,
        communicationStage: newScript.communicationStage,
        toneStyles: newScript.toneStyles,
        roles: newScript.roles,
        conversionScore: Number.isFinite(score) && newScript.conversionScore !== '' ? score : undefined,
      });

      if (!result.success || !result.data) {
        showMessage('error', result.message || '新增失败');
        return;
      }

      setScripts((items) => [result.data as Script, ...items]);
      setNewScript(emptyNewScript);
      setShowAddForm(false);
      showMessage('success', '已新增并同步到飞书多维表格');
    } catch (error: any) {
      showMessage('error', `新增失败：${error?.message || '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      const nextHotkey = await updateHotkeySettings(hotkeySettings);
      const nextStartup = await updateStartupSettings(startupSettings);
      saveAdminConfig(adminConfig);
      setHotkeySettings(nextHotkey);
      setStartupSettings(nextStartup);
      if (!adminConfig.modules.xingtu && activeView === 'xingtu') setActiveView('scripts');
      setShowSettings(false);
      showMessage('success', '设置已保存');
    } catch (error: any) {
      showMessage('error', `保存设置失败：${error?.message || '未知错误'}`);
    }
  };

  const persistAdminConfig = (nextConfig: AdminConfig) => {
    setAdminConfig(nextConfig);
    saveAdminConfig(nextConfig);
  };

  const handleAddAdmin = () => {
    const value = newAdminValue.trim();
    if (!value) {
      showMessage('error', '请输入飞书用户 ID、邮箱或账号名称');
      return;
    }
    if (
      adminConfig.admins.some(
        (admin) =>
          admin.id === value ||
          admin.name === value ||
          admin.email === value ||
          admin.userId === value ||
          admin.openId === value
      )
    ) {
      showMessage('info', '该管理员已存在');
      return;
    }
    const nextAdmin: AdminMember = {
      id: value,
      label: value,
      ...(newAdminType === 'email' ? { email: value } : {}),
      ...(newAdminType === 'name' ? { name: value } : {}),
      ...(newAdminType === 'openId' ? { userId: value } : {}),
    };
    persistAdminConfig({
      ...adminConfig,
      admins: [...adminConfig.admins, nextAdmin],
    });
    setNewAdminValue('');
    showMessage('success', '管理员已添加');
  };

  const handleRemoveAdmin = (admin: AdminMember) => {
    if (adminConfig.admins.length <= 1) {
      showMessage('error', '至少保留一个管理员');
      return;
    }
    persistAdminConfig({
      ...adminConfig,
      admins: adminConfig.admins.filter((item) => item.id !== admin.id),
    });
    showMessage('success', '管理员已移除');
  };

  const handleToggleModule = (module: keyof AdminConfig['modules'], enabled: boolean) => {
    persistAdminConfig({
      ...adminConfig,
      modules: {
        ...adminConfig.modules,
        [module]: enabled,
      },
    });
    if (!enabled && activeView === module) setActiveView('admin');
  };

  const formatDate = (timestamp: number) => {
    if (!timestamp) return '-';
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <AppLogo className="h-10 w-10 rounded-lg" />
          <div className="ml-3 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {canUseScripts ? (
              <button
                onClick={() => setActiveView('scripts')}
                className={`h-8 rounded-md px-3 text-sm font-medium transition ${
                  activeView === 'scripts' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                话术库
                {!adminConfig.modules.scripts && isAdmin ? <span className="ml-1 text-[10px] text-amber-600">已关</span> : null}
              </button>
            ) : null}
            {canUseXingtu ? (
              <button
                onClick={() => setActiveView('xingtu')}
                className={`h-8 rounded-md px-3 text-sm font-medium transition ${
                  activeView === 'xingtu' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                星图达人
                {!adminConfig.modules.xingtu && isAdmin ? <span className="ml-1 text-[10px] text-amber-600">已关</span> : null}
              </button>
            ) : null}
            {isAdmin ? (
              <button
                onClick={() => setActiveView('admin')}
                className={`h-8 rounded-md px-3 text-sm font-medium transition ${
                  activeView === 'admin' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                管理模式
              </button>
            ) : null}
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">话术助手</h1>
            <p className="text-xs text-slate-500">飞书多维表格实时同步</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeView === 'scripts' && canUseScripts ? (
            <>
          <button
            onClick={() => void fetchScripts()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            同步
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            新增
          </button>
            </>
          ) : null}
          <button
            onClick={() => setShowSettings(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            title="设置"
          >
            <Settings className="h-4 w-4" />
          </button>
          <div className="mx-1 h-6 w-px bg-slate-200" />
          {user?.avatar ? <img src={user.avatar} className="h-8 w-8 rounded-full" /> : null}
          <span className="max-w-40 truncate text-sm text-slate-700">{user?.name || '已登录'}</span>
          {isAdmin ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">管理员</span> : null}
          <button
            onClick={onLogout}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            title="退出登录"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {activeView === 'admin' && isAdmin ? (
        <main className="mx-auto max-w-5xl px-4 py-5">
          {syncMessage ? (
            <div
              className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
                syncMessage.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : syncMessage.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-blue-200 bg-blue-50 text-blue-700'
              }`}
            >
              {syncMessage.text}
            </div>
          ) : null}

          <section className="mb-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">模块开关</h2>
            <p className="mt-1 text-sm text-slate-500">关闭后普通成员将看不到对应入口，管理员仍可进入管理模式重新开启。</p>
            <div className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
              <div>当前账号：{user?.name || '-'}</div>
              <div>邮箱：{user?.email || '-'}</div>
              <div>openId：{user?.openId || '-'}</div>
              <div>userId：{user?.userId || '-'}</div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: 'scripts' as const, title: '话术库', description: '控制话术搜索、同步、新增等能力。' },
                { key: 'xingtu' as const, title: '星图达人', description: '控制达人搜索、详情、飞书落表等能力。' },
              ].map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.description}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={adminConfig.modules[item.key]}
                    onChange={(event) => handleToggleModule(item.key, event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">管理员账号</h2>
            <p className="mt-1 text-sm text-slate-500">按飞书用户 ID、邮箱或账号名称匹配。建议优先使用用户 ID 或邮箱，名称适合临时配置。</p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <select
                value={newAdminType}
                onChange={(event) => setNewAdminType(event.target.value as 'openId' | 'email' | 'name')}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="email">邮箱</option>
                <option value="openId">用户 ID</option>
                <option value="name">账号名称</option>
              </select>
              <input
                value={newAdminValue}
                onChange={(event) => setNewAdminValue(event.target.value)}
                placeholder="输入成员邮箱、用户 ID 或飞书账号名称"
                className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <button
                onClick={handleAddAdmin}
                className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                添加管理员
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {adminConfig.admins.map((admin) => (
                <div key={admin.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{admin.label || admin.id}</div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                      {admin.email ? <span>邮箱：{admin.email}</span> : null}
                      {admin.userId ? <span>用户 ID：{admin.userId}</span> : null}
                      {admin.name ? <span>昵称：{admin.name}</span> : null}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveAdmin(admin)}
                    className="h-8 rounded-lg px-3 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    移除
                  </button>
                </div>
              ))}
            </div>
          </section>
        </main>
      ) : activeView === 'scripts' && canUseScripts ? (
      <main className="mx-auto max-w-7xl px-4 py-5">
        {syncMessage ? (
          <div
            className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
              syncMessage.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : syncMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
            }`}
          >
            {syncMessage.text}
          </div>
        ) : null}

        <section className="mb-5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="搜索标题、内容、分类、标签、创建人"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                分类
              </span>
              {categoryOptions.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.name)}
                  className={`h-8 rounded-lg px-3 text-xs font-medium transition ${
                    selectedCategory === category.name
                      ? 'bg-slate-950 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <User className="h-3.5 w-3.5" />
              创建人
            </span>
            {authors.map((author) => (
              <button
                key={author}
                onClick={() => setAuthorFilter(author)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition ${
                  authorFilter === author ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {author}
              </button>
            ))}
            {(searchQuery || selectedCategory !== ALL || authorFilter !== ALL) && (
              <button onClick={resetFilters} className="ml-auto h-8 rounded-lg px-3 text-xs text-slate-500 hover:bg-slate-100">
                清空筛选
              </button>
            )}
          </div>
        </section>

        <div className="mb-3 text-sm text-slate-600">找到 {filteredScripts.length} 条话术</div>

        <section className="space-y-3">
          {filteredScripts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white py-16 text-center">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm text-slate-500">暂无匹配话术</p>
            </div>
          ) : (
            filteredScripts.map((script) => (
              <article
                key={script.id}
                onDoubleClick={() => void handleCopy(script)}
                className="cursor-copy rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-950">{script.title}</h2>
                      {script.category ? (
                        <span className="inline-flex h-6 items-center rounded-lg bg-slate-100 px-2 text-xs font-medium text-slate-600">
                          {script.category}
                        </span>
                      ) : null}
                      {(script.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex h-6 items-center gap-1 rounded-lg bg-slate-100 px-2 text-xs text-slate-500"
                        >
                          <Tag className="h-3 w-3" />
                          {tag}
                        </span>
                      ))}
                      {script.communicationStage ? (
                        <span className="inline-flex h-6 items-center rounded-lg bg-blue-50 px-2 text-xs font-medium text-blue-700">
                          {script.communicationStage}
                        </span>
                      ) : null}
                      {script.conversionScore ? (
                        <span className="inline-flex h-6 items-center rounded-lg bg-emerald-50 px-2 text-xs font-medium text-emerald-700">
                          评分 {script.conversionScore}
                        </span>
                      ) : null}
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{script.content}</p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end justify-between gap-3">
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleCopy(script);
                      }}
                      onDoubleClick={(event) => event.stopPropagation()}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                      title="复制"
                    >
                      {copiedId === script.id ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ClipboardCopy className="h-4 w-4" />
                      )}
                    </button>

                    <div className="text-right text-xs text-slate-500">
                      <div className="mb-1 flex items-center justify-end gap-1">
                        <User className="h-3.5 w-3.5" />
                        <span className="max-w-36 truncate">{script.author || '未知'}</span>
                      </div>
                      <div>使用 {script.usageCount || 0} 次</div>
                      <div>更新 {formatDate(script.updateTime)}</div>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
      ) : activeView === 'xingtu' && canUseXingtu ? (
        <XingtuPanel />
      ) : (
        <main className="mx-auto max-w-3xl px-4 py-16">
          <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Settings className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <h2 className="text-base font-semibold text-slate-900">模块已停用</h2>
            <p className="mt-2 text-sm text-slate-500">当前账号无可用模块，请联系管理员开启话术库或星图达人。</p>
          </div>
        </main>
      )}

      {showAddForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-950">新增话术</h2>
              <button
                onClick={() => setShowAddForm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                title="关闭"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">标题</label>
                <input
                  value={newScript.title}
                  onChange={(event) => setNewScript({ ...newScript, title: event.target.value })}
                  placeholder="例如：初次打招呼"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">内容</label>
                <textarea
                  value={newScript.content}
                  onChange={(event) => setNewScript({ ...newScript, content: event.target.value })}
                  rows={6}
                  placeholder="输入要共享给团队的话术内容"
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">分类</label>
                  <select
                    value={newScript.category}
                    onChange={(event) => setNewScript({ ...newScript, category: event.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {scriptCategoryOptions.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">沟通阶段</label>
                  <select
                    value={newScript.communicationStage}
                    onChange={(event) => setNewScript({ ...newScript, communicationStage: event.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {communicationStageOptions.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">标签</label>
                <input
                  value={newScript.tags}
                  onChange={(event) => setNewScript({ ...newScript, tags: event.target.value })}
                  placeholder="多个标签用逗号或空格分隔"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">语气风格</label>
                  <div className="flex flex-wrap gap-2">
                    {toneStyleOptions.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => toggleNewScriptListValue('toneStyles', tone)}
                        className={`h-8 rounded-lg px-3 text-xs font-medium transition ${
                          newScript.toneStyles.includes(tone)
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">使用角色</label>
                  <div className="flex flex-wrap gap-2">
                    {roleOptions.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleNewScriptListValue('roles', role)}
                        className={`h-8 rounded-lg px-3 text-xs font-medium transition ${
                          newScript.roles.includes(role)
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">转化评分</label>
                <input
                  type="number"
                  value={newScript.conversionScore}
                  onChange={(event) => setNewScript({ ...newScript, conversionScore: event.target.value })}
                  placeholder="可选，例如 80"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                onClick={() => setShowAddForm(false)}
                className="h-9 rounded-lg bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
              >
                取消
              </button>
              <button
                onClick={() => void handleAddScript()}
                disabled={loading}
                className="h-9 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                保存并同步
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showSettings ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-950">设置</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                title="关闭"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 px-5 py-4">
              <div className="rounded-lg border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">划词搜索热键</div>
                    <div className="text-xs text-slate-500">选中文本后按快捷键，自动拉起话术助手并搜索</div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={hotkeySettings.enabled}
                      onChange={(event) => setHotkeySettings({ ...hotkeySettings, enabled: event.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    启用
                  </label>
                </div>
                <input
                  value={hotkeySettings.accelerator}
                  onChange={(event) => setHotkeySettings({ ...hotkeySettings, accelerator: event.target.value })}
                  placeholder="Alt+F"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <div className="mt-2 text-xs text-slate-500">
                  当前状态：{hotkeySettings.registered ? '已注册' : '未注册'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">开机自启动</div>
                    <div className="text-xs text-slate-500">登录系统后自动常驻托盘，方便使用划词搜索</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={startupSettings.openAtLogin}
                    onChange={(event) => setStartupSettings({ openAtLogin: event.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                </label>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      权限管理
                      {isAdmin ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">管理员</span>
                      ) : null}
                    </div>
                    <div className="text-xs text-slate-500">
                      话术库：{adminConfig.modules.scripts ? '已开启' : '已关闭'}；星图达人：{adminConfig.modules.xingtu ? '已开启' : '已关闭'}
                    </div>
                  </div>
                  {isAdmin ? (
                    <button
                      onClick={() => {
                        setShowSettings(false);
                        setActiveView('admin');
                      }}
                      className="h-8 rounded-lg bg-slate-950 px-3 text-xs font-medium text-white"
                    >
                      进入管理模式
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button
                onClick={() => setShowSettings(false)}
                className="h-9 rounded-lg bg-slate-100 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
              >
                取消
              </button>
              <button
                onClick={() => void handleSaveSettings()}
                className="h-9 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                保存设置
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none fixed bottom-4 right-4 hidden items-center gap-2 rounded-lg border border-slate-200 bg-white/90 px-3 py-2 text-xs text-slate-500 shadow-sm lg:flex">
        <Cloud className="h-3.5 w-3.5" />
        飞书同步
      </div>
    </div>
  );
};
