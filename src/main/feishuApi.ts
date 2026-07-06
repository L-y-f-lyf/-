import axios from 'axios';
import { BrowserWindow, ipcMain, type Event } from 'electron';
import http from 'http';
import type { FeishuUser, Script, XingtuCreatorBaseQuery, XingtuCreatorSaveItem } from '../types';

const FEISHU_API_BASE = 'https://open.feishu.cn/open-apis';
const FEISHU_OAUTH_URL = `${FEISHU_API_BASE}/authen/v1/index`;
const LOGIN_TIMEOUT_MS = 3 * 60 * 1000;
const FEISHU_USER_FIELD_TYPE = 11;
const READONLY_FIELD_TYPES = new Set([1003, 1004, 1005, 1006]);

type FeishuField = {
  field_id: string;
  field_name: string;
  type: number;
};

type OAuthResult = {
  accessToken: string;
  refreshToken: string;
  user: FeishuUser;
};

type ScriptPayload = Omit<Script, 'id' | 'createTime' | 'updateTime' | 'usageCount'>;

type RuntimeConfig = {
  appId: string;
  appSecret: string;
  redirectUri: string;
  baseAppToken: string;
  baseTableId: string;
  xingtuBaseAppToken: string;
  xingtuBaseTableId: string;
  fields: {
    title: string;
    content: string;
    category: string;
    tags: string;
    author: string;
    usageCount: string;
    communicationStage: string;
    toneStyles: string;
    roles: string;
    conversionScore: string;
  };
};

let cachedTenantToken: string | null = null;
let tokenExpireTime = 0;
let cachedFields: FeishuField[] | null = null;
let cachedXingtuFields: FeishuField[] | null = null;

const getConfig = (): RuntimeConfig => ({
  appId: process.env.FEISHU_APP_ID || '',
  appSecret: process.env.FEISHU_APP_SECRET || '',
  redirectUri: process.env.FEISHU_REDIRECT_URI || 'http://localhost:3000',
  baseAppToken: process.env.FEISHU_BASE_APP_TOKEN || '',
  baseTableId: process.env.FEISHU_BASE_TABLE_ID || '',
  xingtuBaseAppToken: process.env.XINGTU_BASE_APP_TOKEN || '',
  xingtuBaseTableId: process.env.XINGTU_BASE_TABLE_ID || '',
  fields: {
    title: process.env.FEISHU_FIELD_TITLE || '话术标题',
    content: process.env.FEISHU_FIELD_CONTENT || '话术内容',
    category: process.env.FEISHU_FIELD_CATEGORY || '话术分类',
    tags: process.env.FEISHU_FIELD_TAGS || '标签',
    author: process.env.FEISHU_FIELD_AUTHOR || '新建人',
    usageCount: process.env.FEISHU_FIELD_USAGE_COUNT || '使用次数',
    communicationStage: process.env.FEISHU_FIELD_COMMUNICATION_STAGE || '沟通阶段',
    toneStyles: process.env.FEISHU_FIELD_TONE_STYLES || '语气风格',
    roles: process.env.FEISHU_FIELD_ROLES || '使用角色',
    conversionScore: process.env.FEISHU_FIELD_CONVERSION_SCORE || '转化评分',
  },
});

const getFieldAliases = (config: RuntimeConfig): Record<keyof RuntimeConfig['fields'], string[]> => ({
  title: [config.fields.title, 'title', '标题', '话术标题', '话术名称', '名称'],
  content: [config.fields.content, 'content', '内容', '话术内容', '话术'],
  category: [config.fields.category, 'category', '分类', '话术分类', '类型'],
  tags: [config.fields.tags, 'tags', '标签', '关键词'],
  author: [config.fields.author, 'author', '新建人', '创建人', '话术新建人', '作者', '贡献人'],
  usageCount: [config.fields.usageCount, 'usage_count', '使用次数', '复制次数'],
  communicationStage: [config.fields.communicationStage, 'communication_stage', '沟通阶段', '阶段'],
  toneStyles: [config.fields.toneStyles, 'tone_styles', '语气风格', '风格', '语气'],
  roles: [config.fields.roles, 'roles', '使用角色', '角色', '适用角色'],
  conversionScore: [config.fields.conversionScore, 'conversion_score', '转化评分', '评分'],
});

const ensureConfigured = (config: RuntimeConfig) => {
  if (!config.appId || !config.appSecret) {
    throw new Error('缺少飞书 App ID 或 App Secret，请检查 .env 配置');
  }
  if (!config.baseAppToken || !config.baseTableId) {
    throw new Error('缺少飞书多维表格 App Token 或 Table ID，请检查 .env 配置');
  }
};

const ensureXingtuBaseConfigured = (config: RuntimeConfig) => {
  ensureConfigured(config);
  if (!config.xingtuBaseAppToken || !config.xingtuBaseTableId) {
    throw new Error('缺少星图达人库多维表格 App Token 或 Table ID，请检查 .env 配置');
  }
};

const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Record<string, unknown> | undefined;
    return String(data?.msg || data?.error_description || data?.error || error.message);
  }
  return error instanceof Error ? error.message : '未知错误';
};

const getFeishuAuthUrl = () => {
  const config = getConfig();
  ensureConfigured(config);

  const params = new URLSearchParams({
    app_id: config.appId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    state: 'script-assistant',
  });

  return `${FEISHU_OAUTH_URL}?${params.toString()}`;
};

const exchangeOAuthCode = async (code: string): Promise<{ accessToken: string; refreshToken: string }> => {
  const config = getConfig();
  ensureConfigured(config);

  const response = await axios.post(`${FEISHU_API_BASE}/authen/v1/access_token`, {
    app_id: config.appId,
    app_secret: config.appSecret,
    grant_type: 'authorization_code',
    code,
  });

  if (response.data?.code !== 0) {
    throw new Error(response.data?.msg || '飞书登录授权失败');
  }

  return {
    accessToken: response.data.data.access_token,
    refreshToken: response.data.data.refresh_token,
  };
};

const getUserInfo = async (accessToken: string): Promise<FeishuUser> => {
  const response = await axios.get(`${FEISHU_API_BASE}/authen/v1/user_info`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.data?.code !== 0) {
    throw new Error(response.data?.msg || '获取飞书用户信息失败');
  }

  const data = response.data.data || {};
  return {
    name: data.name || data.en_name || data.open_id || '飞书用户',
    avatar: data.avatar_url || '',
    openId: data.open_id || '',
    userId: data.user_id || '',
    unionId: data.union_id || '',
    email: data.email || '',
  };
};

const startLoginCallbackServer = async (redirectUri: string, onCode: (code: string) => void, onError: (error: Error) => void) => {
  const callbackUrl = new URL(redirectUri);
  const port = Number(callbackUrl.port || (callbackUrl.protocol === 'https:' ? 443 : 80));
  const pathname = callbackUrl.pathname || '/';
  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || '/', redirectUri);

    if (requestUrl.pathname !== pathname) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const error = requestUrl.searchParams.get('error');
    const code = requestUrl.searchParams.get('code');

    if (error || !code) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html><body><h3>登录失败，可以关闭这个窗口后重试。</h3></body></html>');
      onError(new Error(error || '未收到授权码'));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<html><body><h3>登录成功，正在返回话术助手。</h3></body></html>');
    onCode(code);
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve());
  });

  return server;
};

const waitForFeishuAuthCode = (redirectUri: string, onStatus?: (message: string) => void) =>
  new Promise<string>((resolve, reject) => {
    const authWindow = new BrowserWindow({
      width: 520,
      height: 720,
      title: '飞书授权登录',
      autoHideMenuBar: true,
      show: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    let finished = false;
    let callbackServer: http.Server | null = null;
    const authUrl = getFeishuAuthUrl();
    const callbackUrl = new URL(redirectUri);

    const cleanup = () => {
      clearTimeout(timeout);
      authWindow.webContents.removeListener('will-navigate', handleNavigation);
      authWindow.webContents.removeListener('will-redirect', handleNavigation);
      authWindow.removeListener('closed', handleClosed);
      if (callbackServer) {
        callbackServer.close();
        callbackServer = null;
      }
    };

    const finish = (code: string) => {
      if (finished) return;
      finished = true;
      cleanup();
      onStatus?.('已收到飞书授权，正在换取用户信息');
      if (!authWindow.isDestroyed()) authWindow.close();
      resolve(code);
    };

    const fail = (error: Error) => {
      if (finished) return;
      finished = true;
      cleanup();
      if (!authWindow.isDestroyed()) authWindow.close();
      reject(error);
    };

    const inspectUrl = (targetUrl: string) => {
      let parsed: URL;
      try {
        parsed = new URL(targetUrl);
      } catch {
        return false;
      }

      const isCallback =
        parsed.origin === callbackUrl.origin &&
        parsed.pathname.replace(/\/$/, '') === callbackUrl.pathname.replace(/\/$/, '');

      if (!isCallback) return false;

      const error = parsed.searchParams.get('error');
      const code = parsed.searchParams.get('code');
      if (error || !code) {
        fail(new Error(error || '未收到授权码'));
        return true;
      }

      finish(code);
      return true;
    };

    const handleNavigation = (event: Event, targetUrl: string) => {
      if (inspectUrl(targetUrl)) event.preventDefault();
    };

    const handleClosed = () => {
      if (!finished) fail(new Error('已取消飞书授权登录'));
    };

    const timeout = setTimeout(() => {
      fail(new Error('飞书登录超时，请重试'));
    }, LOGIN_TIMEOUT_MS);

    authWindow.webContents.on('will-navigate', handleNavigation);
    authWindow.webContents.on('will-redirect', handleNavigation);
    authWindow.webContents.on('render-process-gone', (_event, details) => {
      fail(new Error(`飞书授权窗口异常退出：${details.reason}`));
    });
    authWindow.webContents.on('did-fail-provisional-load', (_event, errorCode, errorDescription, validatedUrl) => {
      if (!inspectUrl(validatedUrl) && errorCode !== -3) {
        onStatus?.(`飞书授权页加载失败：${errorDescription}`);
      }
    });
    authWindow.webContents.setWindowOpenHandler(({ url }) => {
      authWindow.loadURL(url).catch((error) => fail(error));
      return { action: 'deny' };
    });
    authWindow.once('closed', handleClosed);
    authWindow.webContents.once('did-fail-load', (_event, errorCode, errorDescription, validatedUrl) => {
      if (!inspectUrl(validatedUrl) && errorCode !== -3) {
        onStatus?.(`飞书授权页加载失败：${errorDescription}`);
      }
    });

    onStatus?.('正在打开应用内飞书授权窗口');
    startLoginCallbackServer(redirectUri, finish, fail)
      .then((server) => {
        callbackServer = server;
        return authWindow.loadURL(authUrl);
      })
      .catch((error) => fail(error));
  });

const loginWithFeishu = async (onStatus?: (message: string) => void): Promise<OAuthResult> => {
  const config = getConfig();
  ensureConfigured(config);

  const code = await waitForFeishuAuthCode(config.redirectUri, onStatus);
  onStatus?.('正在换取飞书访问令牌');
  const { accessToken, refreshToken } = await exchangeOAuthCode(code);
  onStatus?.('正在读取飞书用户信息');
  const user = await getUserInfo(accessToken);
  onStatus?.('飞书登录完成');
  return { accessToken, refreshToken, user };
};

const getTenantAccessToken = async () => {
  const config = getConfig();
  ensureConfigured(config);

  const now = Date.now();
  if (cachedTenantToken && tokenExpireTime > now + 60000) {
    return cachedTenantToken;
  }

  const response = await axios.post(`${FEISHU_API_BASE}/auth/v3/tenant_access_token/internal`, {
    app_id: config.appId,
    app_secret: config.appSecret,
  });

  if (response.data?.code !== 0) {
    throw new Error(response.data?.msg || '无法获取 tenant_access_token');
  }

  cachedTenantToken = response.data.tenant_access_token;
  tokenExpireTime = now + Number(response.data.expire || 0) * 1000;
  return cachedTenantToken;
};

const request = async <T>(method: 'get' | 'post' | 'put' | 'delete', path: string, data?: unknown): Promise<T> => {
  const token = await getTenantAccessToken();
  const response = await axios.request({
    method,
    url: `${FEISHU_API_BASE}${path}`,
    data,
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.data?.code !== 0) {
    throw new Error(response.data?.msg || '飞书接口调用失败');
  }

  return response.data as T;
};

const getFields = async (force = false) => {
  const config = getConfig();
  ensureConfigured(config);

  if (cachedFields && !force) return cachedFields;

  const response = await request<{ data?: { items?: FeishuField[] } }>(
    'get',
    `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/fields?page_size=100`
  );

  cachedFields = response.data?.items || [];
  return cachedFields;
};

const getXingtuFields = async (force = false) => {
  const config = getConfig();
  ensureXingtuBaseConfigured(config);

  if (cachedXingtuFields && !force) return cachedXingtuFields;

  const response = await request<{ data?: { items?: FeishuField[] } }>(
    'get',
    `/bitable/v1/apps/${config.xingtuBaseAppToken}/tables/${config.xingtuBaseTableId}/fields?page_size=100`
  );

  cachedXingtuFields = response.data?.items || [];
  return cachedXingtuFields;
};

const ensureXingtuTextField = async (fieldName: string) => {
  const config = getConfig();
  ensureXingtuBaseConfigured(config);
  const fields = await getXingtuFields();
  const existed = fields.find((field) => field.field_name === fieldName);
  if (existed) return existed;

  const response = await request<{ data?: { field?: FeishuField } }>(
    'post',
    `/bitable/v1/apps/${config.xingtuBaseAppToken}/tables/${config.xingtuBaseTableId}/fields`,
    { field_name: fieldName, type: 1 }
  );
  cachedXingtuFields = null;
  return response.data?.field;
};

const resolveFieldName = async (key: keyof RuntimeConfig['fields']) => {
  const config = getConfig();
  const fields = await getFields();
  const aliases = getFieldAliases(config);
  const names = new Set(fields.map((field) => field.field_name));
  return aliases[key].find((name) => names.has(name)) || config.fields[key];
};

const resolveField = async (key: keyof RuntimeConfig['fields']) => {
  const config = getConfig();
  const fields = await getFields();
  const aliases = getFieldAliases(config);
  const matchedName = aliases[key].find((name) => fields.some((field) => field.field_name === name));
  const matched = fields.find((field) => field.field_name === matchedName);

  return matched || {
    field_id: '',
    field_name: config.fields[key],
    type: 0,
  };
};

const resolveFieldMap = async () => ({
  title: await resolveFieldName('title'),
  content: await resolveFieldName('content'),
  category: await resolveFieldName('category'),
  tags: await resolveFieldName('tags'),
  author: await resolveFieldName('author'),
  usageCount: await resolveFieldName('usageCount'),
  communicationStage: await resolveFieldName('communicationStage'),
  toneStyles: await resolveFieldName('toneStyles'),
  roles: await resolveFieldName('roles'),
  conversionScore: await resolveFieldName('conversionScore'),
});

const resolveFieldDetailsMap = async () => ({
  title: await resolveField('title'),
  content: await resolveField('content'),
  category: await resolveField('category'),
  tags: await resolveField('tags'),
  author: await resolveField('author'),
  usageCount: await resolveField('usageCount'),
  communicationStage: await resolveField('communicationStage'),
  toneStyles: await resolveField('toneStyles'),
  roles: await resolveField('roles'),
  conversionScore: await resolveField('conversionScore'),
});

const assignAuthorField = (
  fields: Record<string, unknown>,
  authorField: FeishuField,
  author?: string,
  authorOpenId?: string
) => {
  if (READONLY_FIELD_TYPES.has(authorField.type)) return;

  if (authorField.type === FEISHU_USER_FIELD_TYPE) {
    if (authorOpenId) {
      fields[authorField.field_name] = [{ id: authorOpenId }];
    }
    return;
  }

  if (author !== undefined) {
    fields[authorField.field_name] = author;
  }
};

const normalizeText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const record = item as Record<string, unknown>;
          return String(record.text || record.name || record.en_name || record.email || '');
        }
        return '';
      })
      .filter(Boolean)
      .join(', ');
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return String(record.text || record.name || record.en_name || record.value || JSON.stringify(value));
  }

  return '';
};

const toTags = (value: unknown) =>
  (Array.isArray(value) ? value.map(normalizeText) : normalizeText(value).split(/[,，]/))
    .map((tag) => tag.trim())
    .filter(Boolean);

const toScript = async (item: Record<string, any>): Promise<Script> => {
  const fields = item.fields || {};
  const map = await resolveFieldMap();

  return {
    id: item.record_id,
    title: normalizeText(fields[map.title]) || '未命名话术',
    content: normalizeText(fields[map.content]),
    category: normalizeText(fields[map.category]) || '其他',
    tags: toTags(fields[map.tags]),
    createTime: Number(item.created_time || Date.now()),
    updateTime: Number(item.updated_time || Date.now()),
    author: normalizeText(fields[map.author]) || '未知',
    usageCount: Number(normalizeText(fields[map.usageCount])) || 0,
    communicationStage: normalizeText(fields[map.communicationStage]),
    toneStyles: toTags(fields[map.toneStyles]),
    roles: toTags(fields[map.roles]),
    conversionScore: Number(normalizeText(fields[map.conversionScore])) || 0,
  };
};

const listScripts = async () => {
  const config = getConfig();
  ensureConfigured(config);

  const response = await request<{ data?: { items?: Record<string, any>[] } }>(
    'get',
    `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/records?page_size=500`
  );

  return Promise.all((response.data?.items || []).map(toScript));
};

const addScript = async (script: ScriptPayload) => {
  const config = getConfig();
  ensureConfigured(config);

  const map = await resolveFieldDetailsMap();
  const fields: Record<string, unknown> = {
    [map.title.field_name]: script.title,
    [map.content.field_name]: script.content,
    [map.category.field_name]: script.category,
    [map.tags.field_name]: script.tags.join(','),
    [map.usageCount.field_name]: 0,
  };
  if (script.communicationStage) fields[map.communicationStage.field_name] = script.communicationStage;
  if (script.toneStyles?.length) fields[map.toneStyles.field_name] = script.toneStyles;
  if (script.roles?.length) fields[map.roles.field_name] = script.roles;
  if (script.conversionScore !== undefined) fields[map.conversionScore.field_name] = script.conversionScore;
  assignAuthorField(fields, map.author, script.author, script.authorOpenId);

  let response: { data?: { record?: Record<string, any> } };
  try {
    response = await request<{ data?: { record?: Record<string, any> } }>(
      'post',
      `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/records`,
      { fields }
    );
  } catch (error) {
    const message = getErrorMessage(error);
    if (!Object.prototype.hasOwnProperty.call(fields, map.author.field_name) || !/UserFieldConvFail|FieldConvFail/i.test(message)) {
      throw error;
    }

    delete fields[map.author.field_name];
    response = await request<{ data?: { record?: Record<string, any> } }>(
      'post',
      `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/records`,
      { fields }
    );
  }

  const record = response.data?.record;
  if (record) {
    const savedScript = await toScript(record);
    return {
      ...savedScript,
      author: savedScript.author === '未知' ? script.author : savedScript.author,
      authorOpenId: script.authorOpenId,
      communicationStage: savedScript.communicationStage || script.communicationStage,
      toneStyles: savedScript.toneStyles?.length ? savedScript.toneStyles : script.toneStyles,
      roles: savedScript.roles?.length ? savedScript.roles : script.roles,
      conversionScore: savedScript.conversionScore || script.conversionScore,
    };
  }

  return {
    ...script,
    id: '',
    createTime: Date.now(),
    updateTime: Date.now(),
    usageCount: 0,
  };
};

const updateScript = async (scriptId: string, updates: Partial<Script>) => {
  const config = getConfig();
  ensureConfigured(config);

  const map = await resolveFieldDetailsMap();
  const fields: Record<string, unknown> = {};

  if (updates.title !== undefined) fields[map.title.field_name] = updates.title;
  if (updates.content !== undefined) fields[map.content.field_name] = updates.content;
  if (updates.category !== undefined) fields[map.category.field_name] = updates.category;
  if (updates.tags !== undefined) fields[map.tags.field_name] = updates.tags.join(',');
  if (updates.author !== undefined || updates.authorOpenId !== undefined) {
    assignAuthorField(fields, map.author, updates.author, updates.authorOpenId);
  }
  if (updates.usageCount !== undefined) fields[map.usageCount.field_name] = updates.usageCount;
  if (updates.communicationStage !== undefined) fields[map.communicationStage.field_name] = updates.communicationStage;
  if (updates.toneStyles !== undefined) fields[map.toneStyles.field_name] = updates.toneStyles;
  if (updates.roles !== undefined) fields[map.roles.field_name] = updates.roles;
  if (updates.conversionScore !== undefined) fields[map.conversionScore.field_name] = updates.conversionScore;

  await request(
    'put',
    `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/records/${scriptId}`,
    { fields }
  );
};

const deleteScript = async (scriptId: string) => {
  const config = getConfig();
  ensureConfigured(config);

  await request('delete', `/bitable/v1/apps/${config.baseAppToken}/tables/${config.baseTableId}/records/${scriptId}`);
};

const saveXingtuCreators = async (items: XingtuCreatorSaveItem[]) => {
  const config = getConfig();
  ensureXingtuBaseConfigured(config);

  let canSaveAvatar = false;
  let canSaveCategory = false;
  let canSavePrices = false;
  try {
    await ensureXingtuTextField('头像');
    canSaveAvatar = true;
  } catch {
    canSaveAvatar = false;
  }
  try {
    await ensureXingtuTextField('达人类型');
    canSaveCategory = true;
  } catch {
    canSaveCategory = false;
  }
  try {
    await Promise.all([
      ensureXingtuTextField('报价'),
      ensureXingtuTextField('1-20秒视频报价'),
      ensureXingtuTextField('21-60秒视频报价'),
      ensureXingtuTextField('60秒以上视频报价'),
      ensureXingtuTextField('直播种草短视频报价'),
    ]);
    canSavePrices = true;
  } catch {
    canSavePrices = false;
  }

  const rows = items
    .filter((item) => item.starId || item.name)
    .slice(0, 200)
    .map((item) => {
      const fields: Record<string, unknown> = {
        达人昵称: item.name || '-',
        星图ID: item.starId || '-',
        粉丝数: item.follower || '-',
        电话: item.phone || '',
        微信: item.wechat || '',
        简介: item.intro || '',
        抖音主页链接: item.douyinUrl || '',
        使用时间: Date.now(),
      };
      if (canSaveAvatar) fields['头像'] = item.avatar || '';
      if (canSaveCategory) fields['达人类型'] = item.category || '';
      if (canSavePrices) {
        fields['报价'] = item.price || '';
        fields['1-20秒视频报价'] = item.price1To20 || '';
        fields['21-60秒视频报价'] = item.price21To60 || '';
        fields['60秒以上视频报价'] = item.priceOver60 || '';
        fields['直播种草短视频报价'] = item.liveSeedingPrice || '';
      }
      return { fields };
    });

  if (!rows.length) return { saved: 0 };

  const response = await request<{ data?: { records?: Record<string, any>[] } }>(
    'post',
    `/bitable/v1/apps/${config.xingtuBaseAppToken}/tables/${config.xingtuBaseTableId}/records/batch_create`,
    { records: rows }
  );

  return { saved: response.data?.records?.length || rows.length };
};

const listXingtuCreators = async (query: XingtuCreatorBaseQuery = {}) => {
  const config = getConfig();
  ensureXingtuBaseConfigured(config);

  const response = await request<{ data?: { items?: Record<string, any>[] } }>(
    'get',
    `/bitable/v1/apps/${config.xingtuBaseAppToken}/tables/${config.xingtuBaseTableId}/records?page_size=200`
  );

  const keyword = String(query.keyword || '').trim().toLowerCase();
  const category = String(query.category || '').trim().toLowerCase();
  const matcher = [keyword, category].filter(Boolean);

  return (response.data?.items || [])
    .map((item) => {
      const fields = item.fields || {};
      const name = normalizeText(fields['达人昵称']);
      const starId = normalizeText(fields['星图ID']);
      const follower = normalizeText(fields['粉丝数']);
      const avatar = normalizeText(fields['头像']);
      const creatorCategory = normalizeText(fields['达人类型']);
      const price = normalizeText(fields['报价']);
      const price1To20 = normalizeText(fields['1-20秒视频报价']);
      const price21To60 = normalizeText(fields['21-60秒视频报价']);
      const priceOver60 = normalizeText(fields['60秒以上视频报价']);
      const liveSeedingPrice = normalizeText(fields['直播种草短视频报价']);
      const phone = normalizeText(fields['电话']);
      const wechat = normalizeText(fields['微信']);
      const intro = normalizeText(fields['简介']);
      const douyinUrl = normalizeText(fields['抖音主页链接']);
      return {
        star_id: starId,
        from_base: true,
        record_id: item.record_id,
        searchable: [name, starId, follower, creatorCategory, price, price1To20, price21To60, priceOver60, liveSeedingPrice, phone, wechat, intro, douyinUrl].join(' ').toLowerCase(),
        attribute_datas: {
          id: starId,
          nick_name: name,
          avatar_uri: avatar,
          category: creatorCategory,
          follower,
          price_1_20: price1To20 || price,
          price_20_60: price21To60 || price,
          price_21_60: price21To60 || price,
          price_60: priceOver60 || price,
          live_seeding_price: liveSeedingPrice || price,
          lowest_price: price,
          phone,
          wechat,
          description: intro,
          douyin_url: douyinUrl,
        },
      };
    })
    .filter((record) => record.star_id || record.attribute_datas.nick_name)
    .filter((record) => !matcher.length || matcher.some((item) => record.searchable.includes(item)))
    .map(({ searchable, ...record }) => record);
};

export const registerFeishuHandlers = () => {
  ipcMain.handle('feishu:login', async (event) => {
    try {
      const data = await loginWithFeishu((message) => {
        event.sender.send('feishu:loginStatus', message);
      });
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:exchangeCode', async (_event, code: string) => {
    try {
      const { accessToken, refreshToken } = await exchangeOAuthCode(code);
      const user = await getUserInfo(accessToken);
      return { success: true, data: { accessToken, refreshToken, user } };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:testConnection', async () => {
    try {
      await getTenantAccessToken();
      await getFields(true);
      return { success: true, message: '飞书连接成功，多维表格权限正常' };
    } catch (error) {
      return { success: false, message: `飞书连接失败：${getErrorMessage(error)}` };
    }
  });

  ipcMain.handle('feishu:getTenantAccessToken', async () => {
    try {
      const token = await getTenantAccessToken();
      return { success: true, data: { token } };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:listScripts', async () => {
    try {
      const scripts = await listScripts();
      return { success: true, data: scripts };
    } catch (error) {
      return { success: false, data: [], message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:addScript', async (_event, script: ScriptPayload) => {
    try {
      const data = await addScript(script);
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:updateScript', async (_event, payload: { scriptId: string; updates: Partial<Script> }) => {
    try {
      await updateScript(payload.scriptId, payload.updates);
      return { success: true };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:deleteScript', async (_event, scriptId: string) => {
    try {
      await deleteScript(scriptId);
      return { success: true };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:saveXingtuCreators', async (_event, items: XingtuCreatorSaveItem[]) => {
    try {
      const data = await saveXingtuCreators(items || []);
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('feishu:listXingtuCreators', async (_event, query: XingtuCreatorBaseQuery) => {
    try {
      const data = await listXingtuCreators(query || {});
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });
};
