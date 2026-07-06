import { ScriptCategory } from '@/types';

// OAuth 授权 URL（在浏览器新窗口打开，需用完整地址）
export const FEISHU_OAUTH_URL = 'https://open.feishu.cn/open-apis/authen/v1/index';

// 抖音模块暂未接入当前话术助手主流程，保留 URL 供后续扩展。
export const DOUYIN_OAUTH_URL = 'https://open.douyin.com/platform/oauth/connect';
export const DOUYIN_TOKEN_URL = 'https://open.douyin.com/oauth/access_token';
export const DOUYIN_TALENT_LIST_URL = 'https://open.douyin.com/api/douyin/v1/talent/list';

export const APP_NAME = '话术助手';
export const APP_VERSION = '1.0.0';

export const DEFAULT_SCRIPT_CATEGORIES: ScriptCategory[] = [
  { id: '1', name: '开场白', color: '#3B82F6' },
  { id: '2', name: '合作洽谈', color: '#10B981' },
  { id: '3', name: '报价沟通', color: '#F59E0B' },
  { id: '4', name: '跟进维护', color: '#8B5CF6' },
  { id: '5', name: '其他', color: '#6B7280' },
];
