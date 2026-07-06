import { useState, useEffect } from 'react';
import { Feather, Users, MessageSquare, TrendingUp, BookOpen, Settings, LogOut, Search, RefreshCw, CopyPlus } from 'lucide-react';
import { FeishuUser, DouyinTalent, Script } from '@/types';
import { getTalentList } from '@/renderer/services/douyin';
import { getScriptsFromBase, DEFAULT_SCRIPT_CATEGORIES } from '@/renderer/services/feishuBase';

interface DashboardProps {
  user: FeishuUser;
  accessToken: string;
  onLogout: () => void;
  onSelectTalent: (talent: DouyinTalent) => void;
  onOpenScriptLibrary: () => void;
}

export const Dashboard = ({ user, accessToken, onLogout, onSelectTalent, onOpenScriptLibrary }: DashboardProps) => {
  const [talents, setTalents] = useState<DouyinTalent[]>([]);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');

  const fetchData = async () => {
    setSyncing(true);
    try {
      const [talentData, scriptResult] = await Promise.all([
        getTalentList('mock'),
        getScriptsFromBase(),
      ]);
      setTalents(talentData);
      setScripts(scriptResult.data);
      if (scriptResult.message) {
        setSyncMessage(scriptResult.message);
      } else {
        setSyncMessage(`已从飞书同步 ${scriptResult.data.length} 条话术`);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + '万';
    }
    return num.toString();
  };

  const filteredTalents = talents.filter(talent =>
    talent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    talent.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredScripts = scripts.filter(s =>
    selectedCategory === '全部' || s.category === selectedCategory
  );

  const stats = [
    { label: '达人总数', value: talents.length, icon: Users, color: 'bg-blue-500' },
    { label: '今日沟通', value: '12', icon: MessageSquare, color: 'bg-green-500' },
    { label: '话术数量', value: scripts.length, icon: BookOpen, color: 'bg-purple-500' },
    { label: '本月新增', value: '8', icon: TrendingUp, color: 'bg-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Feather className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-800">话术助手</h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onOpenScriptLibrary}
                className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors"
              >
                <BookOpen className="w-5 h-5" />
                <span>话术库</span>
              </button>
              <button
                onClick={fetchData}
                disabled={syncing}
                className="flex items-center gap-2 px-4 py-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? '同步中...' : '同步话术'}</span>
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
                    {user.name.charAt(0)}
                  </div>
                )}
                <span className="text-sm font-medium text-gray-700">{user.name}</span>
                <button
                  onClick={onLogout}
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="退出登录"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {syncMessage && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 mb-6 text-sm text-blue-800">
            {syncMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">达人列表</h2>
              <div className="relative">
                <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索达人..."
                  className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500">加载中...</p>
                </div>
              ) : filteredTalents.length === 0 ? (
                <div className="p-8 text-center">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无达人数据</p>
                </div>
              ) : (
                filteredTalents.map((talent) => (
                  <div
                    key={talent.id}
                    onClick={() => onSelectTalent(talent)}
                    className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <img src={talent.avatar} alt={talent.name} className="w-12 h-12 rounded-full object-cover" />
                      <div>
                        <h3 className="font-medium text-gray-800">{talent.name}</h3>
                        <p className="text-sm text-gray-500">{talent.category}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-700">{formatNumber(talent.followerCount)} 粉丝</p>
                      <p className="text-xs text-gray-400">{formatNumber(talent.likesCount)} 获赞</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">话术模板</h2>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">共 {filteredScripts.length} 条</span>
            </div>
            <div className="px-4 py-3 border-b border-gray-200 flex gap-2 flex-wrap">
              {['全部', ...DEFAULT_SCRIPT_CATEGORIES.map(c => c.name)].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                    selectedCategory === cat
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="divide-y divide-gray-100 max-h-[430px] overflow-y-auto">
              {filteredScripts.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">暂无话术</div>
              ) : (
                filteredScripts.map(script => (
                  <div key={script.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-sm font-medium text-gray-800 truncate">{script.title}</span>
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded flex-shrink-0">
                          {script.category}
                        </span>
                      </div>
                      <button
                        onClick={() => navigator.clipboard.writeText(script.content)}
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 flex-shrink-0"
                      >
                        <CopyPlus className="w-3 h-3" />
                        复制
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-2 mb-2 leading-relaxed">{script.content}</p>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>作者: {script.author}</span>
                      <span>使用 {script.usageCount} 次</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
