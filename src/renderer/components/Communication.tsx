import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, Phone, Video, MoreVertical, MessageSquare } from 'lucide-react';
import { DouyinTalent, CommunicationRecord } from '@/types';
import { getCommunicationHistory } from '@/renderer/services/douyin';
import { ScriptSelector } from './ScriptSelector';

interface CommunicationProps {
  talent: DouyinTalent;
  accessToken: string;
  onBack: () => void;
}

export const Communication = ({ talent, accessToken, onBack }: CommunicationProps) => {
  const [messages, setMessages] = useState<CommunicationRecord[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showScriptSelector, setShowScriptSelector] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getCommunicationHistory(talent.id);
        setMessages(data);
      } catch (error) {
        console.error('Failed to fetch communication history:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [talent.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const handleSend = () => {
    if (!newMessage.trim()) return;

    const message: CommunicationRecord = {
      id: Date.now().toString(),
      talentId: talent.id,
      talentName: talent.name,
      content: newMessage,
      type: 'text',
      timestamp: Date.now(),
      direction: 'out',
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const handleSelectScript = (content: string) => {
    setNewMessage(content);
  };

  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + '万';
    }
    return num.toString();
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <img src={talent.avatar} alt={talent.name} className="w-10 h-10 rounded-full" />
              <div>
                <h1 className="font-semibold text-gray-800">{talent.name}</h1>
                <p className="text-sm text-gray-500">{formatNumber(talent.followerCount)} 粉丝</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                <Phone className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                <Video className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl shadow-sm h-[calc(100vh-200px)] flex flex-col">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <MessageSquare className="w-16 h-16 mb-4" />
                <p>暂无沟通记录</p>
                <p className="text-sm mt-2">开始与{talent.name}的首次沟通吧</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.direction === 'out' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${message.direction === 'out' ? 'items-end' : 'items-start'} flex`}>
                    {message.direction === 'in' && (
                      <img src={talent.avatar} alt={talent.name} className="w-8 h-8 rounded-full mr-2 flex-shrink-0" />
                    )}
                    <div>
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          message.direction === 'out'
                            ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-br-md'
                            : 'bg-gray-100 text-gray-800 rounded-bl-md'
                        }`}
                      >
                        <p>{message.content}</p>
                      </div>
                      <p className="text-xs text-gray-400 mt-1 ml-1">{formatTime(message.timestamp)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowScriptSelector(true)}
                className="p-3 bg-purple-50 text-purple-600 rounded-xl hover:bg-purple-100 transition-colors"
                title="选择话术"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="输入消息..."
                className="flex-1 px-4 py-3 bg-gray-100 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
              <button
                onClick={handleSend}
                disabled={!newMessage.trim()}
                className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <ScriptSelector
        isOpen={showScriptSelector}
        onClose={() => setShowScriptSelector(false)}
        onSelectScript={handleSelectScript}
        accessToken={accessToken}
      />
    </div>
  );
};
