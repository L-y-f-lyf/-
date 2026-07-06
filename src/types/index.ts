export interface FeishuUser {
  name: string;
  avatar: string;
  openId: string;
  userId?: string;
  unionId?: string;
  email: string;
}

export interface DouyinTalent {
  id: string;
  name: string;
  avatar: string;
  followerCount: number;
  likesCount: number;
  videosCount: number;
  category: string;
}

export interface CommunicationRecord {
  id: string;
  talentId: string;
  talentName: string;
  content: string;
  type: 'text' | 'voice' | 'image';
  timestamp: number;
  direction: 'in' | 'out';
}

export interface AuthState {
  isLoggedIn: boolean;
  user: FeishuUser | null;
  accessToken: string | null;
  refreshToken: string | null;
}

export interface Script {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createTime: number;
  updateTime: number;
  author: string;
  authorOpenId?: string;
  usageCount: number;
  communicationStage?: string;
  toneStyles?: string[];
  roles?: string[];
  conversionScore?: number;
}

export interface ScriptCategory {
  id: string;
  name: string;
  color: string;
}

export interface FeishuApiResult<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface HotkeySettings {
  enabled: boolean;
  accelerator: string;
  registered?: boolean;
  lastSelectedText?: string;
}

export interface StartupSettings {
  openAtLogin: boolean;
}

export interface XingtuEndpointParam {
  name: string;
  required: boolean;
  type: 'string' | 'integer' | 'boolean';
  label?: string;
  options?: string[];
}

export interface XingtuEndpoint {
  slug: string;
  title: string;
  path: string;
  params: XingtuEndpointParam[];
}

export interface XingtuSearchPayload {
  keyword: string;
  page?: number;
  mode?: 'light' | 'full';
  platformSource?: '_1' | '_2' | '_3';
  searchType?: 'NICKNAME' | 'CONTENT';
  followerRange?: string;
  kolPriceType?: string;
  kolPriceRange?: string;
  contentTag?: string;
}

export interface XingtuQueryPayload {
  slug: string;
  params: Record<string, string | number | boolean | undefined>;
}

export interface XingtuCreatorSaveItem {
  name: string;
  starId: string;
  avatar?: string;
  category?: string;
  follower: string;
  price?: string;
  price1To20?: string;
  price21To60?: string;
  priceOver60?: string;
  liveSeedingPrice?: string;
  phone?: string;
  wechat?: string;
  intro?: string;
  douyinUrl?: string;
}

export interface XingtuCreatorBaseQuery {
  keyword?: string;
  category?: string;
}

declare global {
  interface Window {
    electron?: {
      ipcRenderer: {
        send: (channel: string, data?: unknown) => void;
        invoke: <T = unknown>(channel: string, data?: unknown) => Promise<T>;
        on: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) => void;
        once: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) => void;
        removeListener: (channel: string, listener: (event: unknown, ...args: unknown[]) => void) => void;
      };
    };
  }
}
