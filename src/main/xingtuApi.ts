import axios from 'axios';
import { ipcMain } from 'electron';
import type { XingtuEndpoint, XingtuQueryPayload, XingtuSearchPayload } from '../types';

const DEFAULT_BASE_URL = 'https://api.justoneapi.com';
const REQUEST_TIMEOUT_MS = 120000;

export const XINGTU_ENDPOINTS: XingtuEndpoint[] = [
  {
    slug: 'creator-profile-v1',
    title: '创作者资料',
    path: '/api/douyin-xingtu/gw/api/author/get_author_base_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'creator-link-structure-v1',
    title: '创作者链接结构',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_link_struct/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'creator-visibility-status-v1',
    title: '创作者可见性状态',
    path: '/api/douyin-xingtu/gw/api/data_sp/check_author_display/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'creator-channel-metrics-v1',
    title: '创作者渠道指标',
    path: '/api/douyin-xingtu/gw/api/author/get_author_platform_channel_info_v2/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'creator-order-experience-v1',
    title: '创作者订单经验',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_order_experience/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'period', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
    ],
  },
  {
    slug: 'creator-link-metrics-v1',
    title: '创作者链接指标',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_link_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'industryTag', required: false, type: 'string', label: '行业标签' },
    ],
  },
  {
    slug: 'video-distribution-v1',
    title: '视频分布',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_video_distribution/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'audience-distribution-v1',
    title: '受众分布',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_audience_distribution/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'linkType', required: false, type: 'string', label: '链接类型', options: ['CONNECTED', 'AWARE', 'INTERESTED', 'LIKE', 'FOLLOW'] },
    ],
  },
  {
    slug: 'marketing-metrics-v1',
    title: '营销指标',
    path: '/api/douyin-xingtu/gw/api/author/get_author_marketing_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'spread-metrics-v1',
    title: '传播指标',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_spread_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'range', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
      { name: 'type', required: false, type: 'string', label: '内容类型', options: ['PERSONAL_VIDEO', 'XINTU_VIDEO'] },
      { name: 'onlyAssign', required: false, type: 'boolean', label: '仅指定' },
      { name: 'flowType', required: false, type: 'string', label: '流量类型', options: ['EXCLUDE', 'INCLUDE'] },
    ],
  },
  {
    slug: 'conversion-analysis-v1',
    title: '转化分析',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_convert_ability/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'range', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
    ],
  },
  {
    slug: 'showcase-items-v1',
    title: '展示商品',
    path: '/api/douyin-xingtu/gw/api/author/get_author_show_items_v2/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'onlyAssign', required: false, type: 'boolean', label: '仅指定' },
      { name: 'flowType', required: false, type: 'string', label: '流量类型', options: ['EXCLUDE', 'INCLUDE'] },
    ],
  },
  {
    slug: 'conversion-resources-v1',
    title: '转化资源',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_convert_videos_or_products/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
      { name: 'industryId', required: false, type: 'string', label: '行业 ID' },
      { name: 'range', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
      { name: 'detailType', required: false, type: 'string', label: '明细类型', options: ['VIDEO', 'PRODUCT'] },
      { name: 'page', required: false, type: 'integer', label: '页码' },
    ],
  },
  {
    slug: 'cost-performance-analysis-v1',
    title: '性价比分析',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_cp_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'audience-touchpoint-distribution-v1',
    title: '受众触点分布',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_touch_distribution/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'recommended-videos-v1',
    title: '推荐视频',
    path: '/api/douyin-xingtu/gw/api/data_sp/author_rec_videos_v2/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'platform', required: false, type: 'string', label: '平台', options: ['SHORT_VIDEO', 'LIVE_STREAMING', 'PICTURE_TEXT', 'SHORT_DRAMA'] },
    ],
  },
  {
    slug: 'follower-distribution-v1',
    title: '粉丝分布',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_fans_distribution/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'authorType', required: false, type: 'string', label: '粉丝类型', options: ['FAN', 'DIE_HARD_FAN'] },
    ],
  },
  {
    slug: 'creator-search-v1',
    title: '创作者搜索',
    path: '/api/douyin-xingtu/gw/api/gsearch/search_for_author_square/v1',
    params: [
      { name: 'keyword', required: false, type: 'string', label: '关键词' },
      { name: 'page', required: false, type: 'integer', label: '页码' },
      { name: 'searchType', required: false, type: 'string', label: '搜索类型', options: ['NICKNAME', 'CONTENT'] },
      { name: 'followerRange', required: false, type: 'string', label: '粉丝范围' },
      { name: 'kolPriceType', required: false, type: 'string', label: '报价类型' },
      { name: 'kolPriceRange', required: false, type: 'string', label: '报价范围' },
      { name: 'contentTag', required: false, type: 'string', label: '内容标签' },
    ],
  },
  {
    slug: 'creator-search-light-v1',
    title: '创作者搜索轻量版',
    path: '/api/douyin-xingtu/search-kol-simple/v1',
    params: [
      { name: 'keyword', required: true, type: 'string', label: '关键词' },
      { name: 'platformSource', required: true, type: 'string', label: '平台来源', options: ['_1', '_2', '_3'] },
      { name: 'page', required: true, type: 'integer', label: '页码' },
    ],
  },
  {
    slug: 'item-report-trends-v1',
    title: '视频报告趋势',
    path: '/api/douyin-xingtu/gw/api/data_sp/item_report_trend/v1',
    params: [{ name: 'itemId', required: true, type: 'string', label: '视频 ID' }],
  },
  {
    slug: 'video-details-v1',
    title: '视频详情',
    path: '/api/douyin-xingtu/gw/api/data_sp/item_report_detail/v1',
    params: [{ name: 'itemId', required: true, type: 'string', label: '视频 ID' }],
  },
  {
    slug: 'item-report-analysis-v1',
    title: '视频报告分析',
    path: '/api/douyin-xingtu/gw/api/data_sp/item_report_th_analysis/v1',
    params: [{ name: 'itemId', required: true, type: 'string', label: '视频 ID' }],
  },
  {
    slug: 'comment-keyword-analysis-v1',
    title: '评论关键词分析',
    path: '/api/douyin-xingtu/gw/api/data/get_author_hot_comment_tokens/v1',
    params: [{ name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' }],
  },
  {
    slug: 'follower-growth-trend-v1',
    title: '粉丝增长趋势',
    path: '/api/douyin-xingtu/gw/api/data_sp/get_author_daily_fans/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'startDate', required: true, type: 'string', label: '开始日期' },
      { name: 'endDate', required: true, type: 'string', label: '结束日期' },
    ],
  },
  {
    slug: 'content-keyword-analysis-v1',
    title: '内容关键词分析',
    path: '/api/douyin-xingtu/gw/api/gauthor/get_author_content_hot_keywords/v1',
    params: [{ name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' }],
  },
  {
    slug: 'creator-business-card-v1',
    title: '创作者名片',
    path: '/api/douyin-xingtu/gw/api/gauthor/author_get_business_card_info/v1',
    params: [{ name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' }],
  },
  {
    slug: 'creator-commerce-spread-info-v1',
    title: '创作者电商传播信息',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_commerce_spread_info/v1',
    params: [{ name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' }],
  },
  {
    slug: 'creator-side-base-info-v1',
    title: '创作者侧基础信息',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_side_base_info/v1',
    params: [{ name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' }],
  },
  {
    slug: 'live-statistics-v1',
    title: '直播统计',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_live_statistics/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'liveType', required: false, type: 'string', label: '直播类型', options: ['ALL', 'GAME', 'ECOMMERCE', 'OTHER'] },
      { name: 'period', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
      { name: 'onlyStarOrder', required: false, type: 'boolean', label: '仅星图订单' },
      { name: 'flowType', required: false, type: 'string', label: '流量类型', options: ['EXCLUDE', 'INCLUDE'] },
    ],
  },
  {
    slug: 'live-watch-distribution-v1',
    title: '直播观看分布',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_live_watch_distribution/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'liveCrowdType', required: false, type: 'string', label: '人群类型', options: ['AUDIENCE', 'FANS'] },
      { name: 'liveType', required: false, type: 'string', label: '直播类型', options: ['ALL', 'GAME', 'ECOMMERCE', 'OTHER'] },
    ],
  },
  {
    slug: 'commerce-seeding-base-info-v1',
    title: '商业种草基础信息',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_commerce_seed_base_info/v1',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'range', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
    ],
  },
  {
    slug: 'creator-contract-base-info',
    title: '创作者合同基础信息',
    path: '/api/douyin-xingtu/gw/api/aggregator/get_author_contract_base_info',
    params: [
      { name: 'oAuthorId', required: true, type: 'string', label: '作者 ID' },
      { name: 'range', required: false, type: 'string', label: '周期', options: ['DAY_30', 'DAY_90'] },
    ],
  },
];

const getConfig = () => ({
  baseUrl: (process.env.JUSTONE_API_BASE_URL || process.env.XINGTU_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, ''),
  token: process.env.JUSTONE_API_TOKEN || process.env.XINGTU_API_TOKEN || '',
});

const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Record<string, unknown> | undefined;
    return String(data?.msg || data?.message || data?.error || error.message);
  }
  return error instanceof Error ? error.message : '未知错误';
};

const ensureConfigured = () => {
  const config = getConfig();
  if (!config.token) {
    throw new Error('缺少 Just One API Token，请在 .env 中配置 JUSTONE_API_TOKEN');
  }
  return config;
};

const normalizeParams = (params: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => [key, typeof value === 'boolean' ? String(value) : value])
  );

const callXingtu = async (endpoint: XingtuEndpoint, params: Record<string, unknown>) => {
  const config = ensureConfigured();
  const response = await axios.get(`${config.baseUrl}${endpoint.path}`, {
    timeout: REQUEST_TIMEOUT_MS,
    params: normalizeParams({
      token: config.token,
      ...params,
    }),
  });

  const data = response.data;
  if (data && typeof data === 'object' && 'code' in data && Number(data.code) !== 0) {
    throw new Error(String(data.msg || data.message || `巨量星图接口返回 code ${data.code}`));
  }

  return data;
};

const getEndpoint = (slug: string) => {
  const endpoint = XINGTU_ENDPOINTS.find((item) => item.slug === slug);
  if (!endpoint) throw new Error(`未知巨量星图接口：${slug}`);
  return endpoint;
};

const searchCreators = async (payload: XingtuSearchPayload) => {
  const endpoint = getEndpoint(payload.mode === 'full' ? 'creator-search-v1' : 'creator-search-light-v1');
  return callXingtu(endpoint, {
    keyword: payload.keyword,
    page: Math.max(1, Number(payload.page) || 1),
    platformSource: payload.platformSource || '_1',
    searchType: payload.searchType || 'NICKNAME',
    followerRange: payload.followerRange,
    kolPriceType: payload.kolPriceType,
    kolPriceRange: payload.kolPriceRange,
  });
};

const queryEndpoint = async (payload: XingtuQueryPayload) => {
  const endpoint = getEndpoint(payload.slug);
  const params = payload.params || {};
  const missing = endpoint.params
    .filter((param) => param.required && (params[param.name] === undefined || params[param.name] === ''))
    .map((param) => param.label || param.name);

  if (missing.length) {
    throw new Error(`缺少必填参数：${missing.join('、')}`);
  }

  return callXingtu(endpoint, params);
};

export const registerXingtuHandlers = () => {
  ipcMain.handle('xingtu:getConfigStatus', () => {
    const config = getConfig();
    return {
      success: true,
      data: {
        configured: Boolean(config.token),
        baseUrl: config.baseUrl,
      },
    };
  });

  ipcMain.handle('xingtu:getEndpoints', () => ({
    success: true,
    data: XINGTU_ENDPOINTS,
  }));

  ipcMain.handle('xingtu:searchCreators', async (_event, payload: XingtuSearchPayload) => {
    try {
      const data = await searchCreators(payload);
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });

  ipcMain.handle('xingtu:queryEndpoint', async (_event, payload: XingtuQueryPayload) => {
    try {
      const data = await queryEndpoint(payload);
      return { success: true, data };
    } catch (error) {
      return { success: false, message: getErrorMessage(error) };
    }
  });
};
