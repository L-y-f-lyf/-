import { useState, useEffect } from 'react';
import { X, Send, Search, Plus } from 'lucide-react';
import { Script, ScriptCategory } from '@/types';
import { getScriptsFromBase, DEFAULT_SCRIPT_CATEGORIES } from '@/renderer/services/feishuBase';

interface ScriptSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectScript: (content: string) => void;
  accessToken: string;
}

export const ScriptSelector = ({ isOpen, onClose, onSelectScript, accessToken }: ScriptSelectorProps) => {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newScript, setNewScript] = useState({ title: '', content: '', category: '' });

  useEffect(() => {
    if (isOpen) {
      fetchScripts();
    }
  }, [isOpen]);

  const fetchScripts = async () => {
    try {
      const result = await getScriptsFromBase();
      setScripts(result.data);
    } catch (error) {
      console.error('Failed to fetch scripts:', error);
    }
  };

  const filteredScripts = scripts.filter(script => {
    const matchesSearch = script.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         script.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || script.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelectScript = (script: Script) => {
    onSelectScript(script.content);
    onClose();
  };

  const handleAddScript = async () => {
    if (!newScript.title || !newScript.content) return;

    try {
      setScripts([...scripts, {
        id: Date.now().toString(),
        title: newScript.title,
        content: newScript.content,
        category: newScript.category || DEFAULT_SCRIPT_CATEGORIES[0].name,
        tags: [],
        createTime: Date.now(),
        updateTime: Date.now(),
        author: '当前用户',
        usageCount: 0,
      }]);
      setShowAddForm(false);
      setNewScript({ title: '', content: '', category: DEFAULT_SCRIPT_CATEGORIES[0].name });
    } catch (error) {
      console.error('Failed to add script:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">选择话术</h2>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <div className="relative mb-4">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索话术..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              全部
            </button>
            {DEFAULT_SCRIPT_CATEGORIES.map((cat: ScriptCategory) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  selectedCategory === cat.name
                    ? 'text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                style={{ backgroundColor: selectedCategory === cat.name ? cat.color : undefined }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredScripts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">暂无匹配的话术</p>
              <button
                onClick={() => setShowAddForm(true)}
                className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                添加新话术
              </button>
            </div>
          ) : (
            filteredScripts.map((script) => (
              <div
                key={script.id}
                onClick={() => handleSelectScript(script)}
                className="p-4 bg-gray-50 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors border border-transparent hover:border-blue-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-800">{script.title}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                    {script.category}
                  </span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{script.content}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-gray-400">使用 {script.usageCount} 次</span>
                  <Send className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            ))
          )}
        </div>

        {showAddForm && (
          <div className="p-4 border-t border-gray-200">
            <h3 className="font-medium text-gray-800 mb-3">添加新话术</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={newScript.title}
                onChange={(e) => setNewScript({ ...newScript, title: e.target.value })}
                placeholder="话术标题"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={newScript.category}
                onChange={(e) => setNewScript({ ...newScript, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DEFAULT_SCRIPT_CATEGORIES.map((cat: ScriptCategory) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
              <textarea
                value={newScript.content}
                onChange={(e) => setNewScript({ ...newScript, content: e.target.value })}
                placeholder="话术内容..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAddScript}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  添加
                </button>
              </div>
            </div>
          </div>
        )}

        {!showAddForm && (
          <div className="p-4 border-t border-gray-200">
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>添加新话术</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
