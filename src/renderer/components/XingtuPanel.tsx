import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  ClipboardCopy,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tag,
  UserRound,
  WalletCards,
} from 'lucide-react';
import {
  getXingtuConfigStatus,
  listXingtuCreatorsFromBase,
  queryXingtuEndpoint,
  saveXingtuCreatorsToBase,
  searchXingtuCreators,
  XingtuConfigStatus,
} from '@/renderer/services/xingtu';

type Message = {
  type: 'success' | 'error' | 'info';
  text: string;
};

type CreatorRecord = Record<string, unknown>;

type CreatorCard = {
  raw: CreatorRecord;
  id: string;
  name: string;
  avatar: string;
  fans: string;
  category: string;
  location: string;
  price: string;
  contact: string;
  phone: string;
  wechat: string;
  intro: string;
  douyinUrl: string;
  score: string;
};

type DetailEndpoint = {
  slug: string;
  title: string;
  group: 'creator' | 'audience' | 'commerce' | 'content' | 'video' | 'search';
  description: string;
  requires: 'author' | 'video' | 'search';
};

const categories = [
  { label: '不限', keyword: '' },
  { label: '美妆', keyword: '美妆' },
  { label: '时尚', keyword: '时尚' },
  { label: '萌宠', keyword: '萌宠' },
  { label: '测评', keyword: '测评' },
  { label: '游戏', keyword: '游戏' },
  { label: '二次元', keyword: '二次元' },
  { label: '旅行', keyword: '旅行' },
  { label: '汽车', keyword: '汽车' },
  { label: '生活', keyword: '生活' },
  { label: '音乐', keyword: '音乐' },
  { label: '舞蹈', keyword: '舞蹈' },
  { label: '美食', keyword: '美食' },
  { label: '母婴亲子', keyword: '母婴亲子' },
  { label: '运动健身', keyword: '运动健身' },
  { label: '科技数码', keyword: '科技数码' },
  { label: '教育培训', keyword: '教育培训' },
  { label: '颜值达人', keyword: '颜值达人' },
  { label: '生活家居', keyword: '生活家居' },
  { label: '才艺技能', keyword: '才艺技能' },
  { label: '影视娱乐', keyword: '影视娱乐' },
  { label: '艺术文化', keyword: '艺术文化' },
  { label: '财经投资', keyword: '财经投资' },
  { label: '三农', keyword: '三农' },
  { label: '剧情搞笑', keyword: '剧情搞笑' },
  { label: '情感', keyword: '情感' },
  { label: '园艺', keyword: '园艺' },
  { label: '房产', keyword: '房产' },
  { label: '随拍', keyword: '随拍' },
  { label: '媒体号', keyword: '媒体号' },
];

const followerRanges = [
  { label: '不限粉丝', value: '' },
  { label: '1万-10万', value: '1-10' },
  { label: '10万-50万', value: '10-50' },
  { label: '50万-100万', value: '50-100' },
  { label: '100万-500万', value: '100-500' },
  { label: '500万-1000万', value: '500-1000' },
  { label: '1000万以上', value: '1000-10000' },
];

const priceRanges = [
  { label: '不限报价', value: '' },
  { label: '1千以下', value: '0-1000' },
  { label: '1千-5千', value: '1000-5000' },
  { label: '5千-1万', value: '5000-10000' },
  { label: '1万-5万', value: '10000-50000' },
  { label: '5万以上', value: '50000-1000000' },
];

const priceTypes = [
  { label: '1-20秒视频', value: 'VIDEO_1_20S' },
  { label: '21-60秒视频', value: 'VIDEO_21_60S' },
  { label: '60秒以上视频', value: 'VIDEO_OVER_60S' },
  { label: '直播种草短视频', value: 'SHORT_LIVE_SEEDING_VIDEO' },
];

const detailEndpoints: DetailEndpoint[] = [
  { slug: 'creator-profile-v1', title: '创作者资料', group: 'creator', description: '账号基础资料、受众和报价相关信息。', requires: 'author' },
  { slug: 'creator-link-structure-v1', title: '创作者链接结构', group: 'creator', description: '达人链路结构与转化链路表现。', requires: 'author' },
  { slug: 'creator-visibility-status-v1', title: '创作者可见性状态', group: 'creator', description: '达人是否可展示、可投放、可被发现。', requires: 'author' },
  { slug: 'creator-channel-metrics-v1', title: '创作者渠道指标', group: 'creator', description: '短视频、直播、图文等渠道表现。', requires: 'author' },
  { slug: 'creator-order-experience-v1', title: '创作者订单经验', group: 'commerce', description: '近 30/90 天订单和合作经验。', requires: 'author' },
  { slug: 'creator-link-metrics-v1', title: '创作者链接指标', group: 'creator', description: '链路推荐、种草、转化等综合指标。', requires: 'author' },
  { slug: 'video-distribution-v1', title: '视频分布', group: 'content', description: '达人视频内容分布和内容结构。', requires: 'author' },
  { slug: 'audience-distribution-v1', title: '受众分布', group: 'audience', description: '受众画像、兴趣和链路人群分布。', requires: 'author' },
  { slug: 'marketing-metrics-v1', title: '营销指标', group: 'commerce', description: '服务报价、营销能力和商业服务指标。', requires: 'author' },
  { slug: 'spread-metrics-v1', title: '传播指标', group: 'content', description: '传播、曝光、互动等内容表现。', requires: 'author' },
  { slug: 'conversion-analysis-v1', title: '转化分析', group: 'commerce', description: '转化能力和商业效果分析。', requires: 'author' },
  { slug: 'showcase-items-v1', title: '展示商品', group: 'commerce', description: '达人展示商品和关联视频。', requires: 'author' },
  { slug: 'conversion-resources-v1', title: '转化资源', group: 'commerce', description: '带转化的视频或商品资源。', requires: 'author' },
  { slug: 'cost-performance-analysis-v1', title: '性价比分析', group: 'commerce', description: '报价、曝光和互动效率评估。', requires: 'author' },
  { slug: 'audience-touchpoint-distribution-v1', title: '受众触点分布', group: 'audience', description: '不同触点的人群分布。', requires: 'author' },
  { slug: 'recommended-videos-v1', title: '推荐视频', group: 'content', description: '达人代表性或推荐视频。', requires: 'author' },
  { slug: 'follower-distribution-v1', title: '粉丝分布', group: 'audience', description: '粉丝画像和铁粉画像。', requires: 'author' },
  { slug: 'creator-search-v1', title: '创作者搜索', group: 'search', description: '已用于达人广场筛选。', requires: 'search' },
  { slug: 'creator-search-light-v1', title: '创作者搜索轻量版', group: 'search', description: '可用于快速搜索达人。', requires: 'search' },
  { slug: 'item-report-trends-v1', title: '视频报告趋势', group: 'video', description: '指定视频的数据趋势。', requires: 'video' },
  { slug: 'video-details-v1', title: '视频详情', group: 'video', description: '指定视频详情和表现。', requires: 'video' },
  { slug: 'item-report-analysis-v1', title: '视频报告分析', group: 'video', description: '指定视频报告分析。', requires: 'video' },
  { slug: 'comment-keyword-analysis-v1', title: '评论关键词分析', group: 'content', description: '评论热词和受众语言。', requires: 'author' },
  { slug: 'follower-growth-trend-v1', title: '粉丝增长趋势', group: 'audience', description: '指定日期内粉丝增长趋势。', requires: 'author' },
  { slug: 'content-keyword-analysis-v1', title: '内容关键词分析', group: 'content', description: '达人内容关键词和内容定位。', requires: 'author' },
  { slug: 'creator-business-card-v1', title: '创作者名片', group: 'creator', description: '达人名片和商务信息。', requires: 'author' },
  { slug: 'creator-commerce-spread-info-v1', title: '创作者电商传播信息', group: 'commerce', description: '电商传播能力和相关指标。', requires: 'author' },
  { slug: 'creator-side-base-info-v1', title: '创作者侧基础信息', group: 'creator', description: '创作者侧边基础数据。', requires: 'author' },
];

const groupLabels: Record<DetailEndpoint['group'], string> = {
  creator: '达人基础',
  audience: '粉丝受众',
  commerce: '商业报价',
  content: '内容传播',
  video: '视频报告',
  search: '搜索能力',
};

const pickValue = (record: CreatorRecord, keys: string[]) => {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '';
};

const getAttributes = (record: CreatorRecord): CreatorRecord => {
  const attributes = record.attribute_datas || record.attributeDatas || record.attributes;
  return attributes && typeof attributes === 'object' && !Array.isArray(attributes)
    ? (attributes as CreatorRecord)
    : {};
};

const formatValue = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '-';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString('zh-CN') : '-';
  if (typeof value === 'string' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(formatValue).filter((item) => item !== '-').join(' / ') || '-';
  return '-';
};

const collectAuthors = (value: unknown, depth = 0): CreatorRecord[] => {
  if (depth > 6 || value === null || value === undefined) return [];
  if (Array.isArray(value)) {
    const authorItems = value.filter((item): item is CreatorRecord => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
      const record = item as CreatorRecord;
      return Boolean(record.attribute_datas || record.star_id || record.oAuthorId || record.authorId || record.kolId);
    });
    if (authorItems.length) return authorItems;
    return value.flatMap((item) => collectAuthors(item, depth + 1));
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).flatMap((item) => collectAuthors(item, depth + 1));
  }
  return [];
};

const mergeCreatorRecords = (...groups: CreatorRecord[][]) => {
  const seen = new Set<string>();
  const merged: CreatorRecord[] = [];
  for (const group of groups) {
    for (const record of group) {
      const id = extractId(record);
      const key = id && id !== '-' ? id : JSON.stringify(record).slice(0, 120);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(record);
    }
  }
  return merged;
};

const creatorMatchesCategory = (record: CreatorRecord, category: (typeof categories)[number]) => {
  const keyword = category.keyword.trim().toLowerCase();
  if (!keyword) return true;

  const attr = getAttributes(record);
  const categoryText = extractCategory(record);
  const searchable = [
    categoryText,
    pickValue(attr, ['content_theme_labels_180d', 'contentThemeLabels180d', 'content_theme_labels', 'contentThemeLabels']),
    pickValue(attr, ['tags_relation', 'tagsRelation']),
    pickValue(attr, ['nick_name', 'nickName', 'nickname', 'name', 'description']),
    pickValue(record, ['searchable', 'category', 'tags', 'nickName', 'nickname', 'name', 'authorName', 'kolName']),
    JSON.stringify(record),
  ]
    .map(formatValue)
    .join(' ')
    .toLowerCase();

  return searchable.includes(keyword) || searchable.includes(category.label.toLowerCase());
};

const textMatchesKeyword = (record: CreatorRecord, keyword: string, detail?: unknown) => {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) return true;
  const attr = getAttributes(record);
  const detailRecord = dataRecord(detail);
  const searchable = [
    pickValue(attr, ['nick_name', 'nickName', 'nickname', 'name', 'description', 'phone', 'wechat']),
    pickValue(record, ['searchable', 'star_id', 'oAuthorId', 'authorId', 'nickName', 'nickname', 'name', 'authorName', 'kolName']),
    pickValue(detailRecord, ['nick_name', 'nickName', 'nickname', 'name', 'phone', 'wechat']),
    JSON.stringify(record),
    JSON.stringify(detail || {}),
  ]
    .map(formatValue)
    .join(' ')
    .toLowerCase();
  return searchable.includes(normalized);
};

const parseMetricNumber = (value: string) => {
  const text = value.replace(/,/g, '');
  const matched = text.match(/\d+(?:\.\d+)?/);
  if (!matched) return 0;
  const number = Number(matched[0]);
  if (!Number.isFinite(number)) return 0;
  if (/[万w]/i.test(text)) return number * 10000;
  return number;
};

const matchesNumericRange = (value: string, range: string, unitMultiplier = 1) => {
  if (!range) return true;
  const [minText, maxText] = range.split('-');
  const min = Number(minText) * unitMultiplier;
  const max = Number(maxText) * unitMultiplier;
  const number = parseMetricNumber(value);
  if (!number) return false;
  return number >= min && number <= max;
};

const findNestedValue = (value: unknown, matcher: (key: string) => boolean, depth = 0): unknown => {
  if (depth > 6 || value === null || value === undefined || typeof value !== 'object') return '';
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findNestedValue(item, matcher, depth + 1);
      if (found !== '') return found;
    }
    return '';
  }

  const record = value as Record<string, unknown>;
  for (const [key, item] of Object.entries(record)) {
    if (matcher(key) && item !== undefined && item !== null && item !== '') return item;
  }
  for (const item of Object.values(record)) {
    const found = findNestedValue(item, matcher, depth + 1);
    if (found !== '') return found;
  }
  return '';
};

const parseJsonArray = (value: unknown) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const formatPrice = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '';
  const numberValue = Number(value);
  if (Number.isFinite(numberValue)) return `¥${numberValue.toLocaleString('zh-CN')}`;
  return formatValue(value);
};

const extractPrice = (priceType: string, ...sources: unknown[]) => {
  const attrSource = sources.find((source) => source && typeof source === 'object' && !Array.isArray(source)) as
    | CreatorRecord
    | undefined;

  if (attrSource) {
    const attr = getAttributes(attrSource);
    const priceByType: Record<string, string[]> = {
      VIDEO_1_20S: ['price_1_20'],
      VIDEO_21_60S: ['price_20_60', 'price_21_60'],
      VIDEO_OVER_60S: ['price_60'],
      SHORT_LIVE_SEEDING_VIDEO: ['live_seeding_price', 'assign_task_price_list', 'enroll_task_price_list'],
    };
    const direct = pickValue(attr, priceByType[priceType] || []);
    if (direct) {
      const prices = parseJsonArray(direct);
      if (prices.length) return prices.map(formatPrice).join(' / ');
      return formatPrice(direct);
    }

    const taskInfos = Array.isArray(attrSource.task_infos) ? attrSource.task_infos : [];
    const taskPrices = taskInfos
      .flatMap((task) => (task && typeof task === 'object' ? ((task as CreatorRecord).price_infos as unknown[]) || [] : []))
      .map((item) => (item && typeof item === 'object' ? (item as CreatorRecord).price : ''))
      .filter(Boolean);
    if (taskPrices.length) return taskPrices.map(formatPrice).join(' / ');
  }

  for (const source of sources) {
    const nested = findNestedValue(source, (key) => /price|quote|quotation|报价|cost|fee/i.test(key));
    if (nested) return formatPrice(nested);
  }

  return '暂无报价';
};

const extractServicePriceMap = (record: CreatorRecord, detail?: unknown) => ({
  price1To20: extractPrice('VIDEO_1_20S', record, detail),
  price21To60: extractPrice('VIDEO_21_60S', record, detail),
  priceOver60: extractPrice('VIDEO_OVER_60S', record, detail),
  liveSeedingPrice: extractPrice('SHORT_LIVE_SEEDING_VIDEO', record, detail),
});

const extractId = (record: CreatorRecord) =>
  formatValue(
    pickValue(record, ['oAuthorId', 'o_author_id', 'authorId', 'author_id', 'kolId', 'kol_id', 'star_id', 'id', 'uid']) ||
      pickValue(getAttributes(record), ['id', 'core_user_id', 'oAuthorId', 'authorId'])
  );

const extractCategory = (record: CreatorRecord) => {
  const attr = getAttributes(record);
  const savedCategory = pickValue(attr, ['category', 'content_category', 'creator_category']) || pickValue(record, ['category', 'tags']);
  if (savedCategory) return formatValue(savedCategory);
  const labels = parseJsonArray(pickValue(attr, ['content_theme_labels_180d', 'contentThemeLabels180d', 'content_theme_labels', 'contentThemeLabels']));
  if (labels.length) return labels.slice(0, 3).map(formatValue).join(' / ');
  const tagsRelation = pickValue(attr, ['tags_relation', 'tagsRelation']);
  if (typeof tagsRelation === 'string') {
    try {
      const parsed = JSON.parse(tagsRelation);
      const keys = Object.keys(parsed);
      if (keys.length) return keys.slice(0, 3).join(' / ');
    } catch {
      return tagsRelation;
    }
  }
  return '-';
};

const extractContact = (...sources: unknown[]) => {
  for (const source of sources) {
    const found = findNestedValue(source, (key) => /contact|phone|mobile|tel|wechat|weixin|email|mail|联系方式|微信/i.test(key));
    if (found) return formatValue(found);
  }
  return '暂无联系方式';
};

const findContactValue = (value: unknown, keys: string[], depth = 0): unknown => {
  if (depth > 8 || value === null || value === undefined) return '';
  const data = depth === 0 ? unwrapApiData(value) : value;

  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findContactValue(item, keys, depth + 1);
      if (found !== '') return found;
    }
    return '';
  }

  if (!isRecord(data)) return '';

  const normalizedKeys = keys.map((key) => key.toLowerCase().replace(/[_-]/g, ''));
  for (const [key, item] of Object.entries(data)) {
    const normalized = key.toLowerCase().replace(/[_-]/g, '');
    if (normalizedKeys.includes(normalized) && item !== undefined && item !== null && item !== '') {
      return item;
    }
  }
  for (const item of Object.values(data)) {
    const found = findContactValue(item, keys, depth + 1);
    if (found !== '') return found;
  }
  return '';
};

function contactSummary(...sources: unknown[]) {
  const phone = findContactValue(sources, ['phone', 'mobile', 'tel']);
  const wechat = findContactValue(sources, ['wechat', 'weixin']);
  const email = findContactValue(sources, ['email', 'mail']);
  const hasPhone = findContactValue(sources, ['has_phone', 'hasPhone']);
  const hasWechat = findContactValue(sources, ['has_wechat', 'hasWechat']);

  const parts = [
    phone ? `电话：${formatValue(phone)}` : '',
    wechat ? `微信：${formatValue(wechat)}` : '',
    email ? `邮箱：${formatValue(email)}` : '',
  ].filter(Boolean);

  if (parts.length) return parts.join(' / ');
  if (hasPhone === true || hasPhone === 'true') return '有电话，接口未返回号码';
  if (hasWechat === true || hasWechat === 'true') return '有微信，接口未返回微信号';
  return '暂无联系方式';
}

const contactParts = (...sources: unknown[]) => ({
  phone: formatValue(findContactValue(sources, ['phone', 'mobile', 'tel'])),
  wechat: formatValue(findContactValue(sources, ['wechat', 'weixin'])),
});

const buildDouyinUrl = (...sources: unknown[]) => {
  const secUid = formatValue(pickFromSources(sources, ['sec_uid', 'secUid']));
  const uniqueId = formatValue(pickFromSources(sources, ['unique_id', 'uniqueId', 'short_id', 'shortId']));
  const name = formatValue(pickFromSources(sources, ['nick_name', 'nickName', 'name']));
  if (secUid && secUid !== '-') return `https://www.douyin.com/user/${encodeURIComponent(secUid)}`;
  const keyword = uniqueId && uniqueId !== '-' ? uniqueId : name;
  return keyword && keyword !== '-' ? `https://www.douyin.com/search/${encodeURIComponent(keyword)}` : 'https://www.douyin.com/';
};

const dateText = (offsetDays: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

const toCreatorCard = (record: CreatorRecord, priceType: string, detail?: unknown): CreatorCard => {
  const attr = getAttributes(record);
  const detailRecord = dataRecord(detail);
  const contact = contactParts(detailRecord, detail, record, attr);
  const nestedAvatar = findNestedValue(detail, (key) => /avatar|头像|head.*url|profile.*image/i.test(key));
  return {
    raw: record,
    id: extractId(record),
    name: formatValue(
      pickValue(attr, ['nick_name', 'nickName', 'nickname', 'name']) ||
        pickValue(record, ['nickName', 'nickname', 'nick_name', 'name', 'authorName', 'author_name', 'kolName'])
    ),
    avatar: String(
      pickValue(attr, ['avatar_uri', 'avatarUrl', 'avatar_url', 'avatar']) ||
        pickValue(detailRecord, ['avatar_uri', 'avatarUrl', 'avatar_url', 'avatar', 'head_url', 'headUrl']) ||
        nestedAvatar ||
        pickValue(record, ['avatar', 'avatarUrl', 'avatar_url', 'cover', 'image']) ||
        ''
    ),
    fans: formatValue(
      pickValue(attr, ['follower', 'fans_num', 'fansCount']) ||
        pickValue(record, ['followerCount', 'follower_count', 'fansCount', 'fans_count', 'fansNum', 'fans_num'])
    ),
    category: extractCategory(record),
    location: formatValue(
      [pickValue(attr, ['province']), pickValue(attr, ['city'])].filter(Boolean).join(' ') ||
        pickValue(record, ['city', 'province', 'location', 'address'])
    ),
    price: extractPrice(priceType, record, detail),
    contact: contactSummary(detailRecord, detail, record, attr),
    phone: contact.phone === '-' ? '' : contact.phone,
    wechat: contact.wechat === '-' ? '' : contact.wechat,
    intro: formatValue(
      pickFromSources([detailRecord, attr, record], ['signature', 'description', 'desc', 'introduction', 'mcn_introduction', 'cooperation_brand'])
    ),
    douyinUrl: buildDouyinUrl(detailRecord, attr, record),
    score: formatValue(pickValue(record, ['score']) || pickValue(attr, ['link_star_index', 'link_recommend_index_by_industry'])),
  };
};

const defaultParamsForEndpoint = (endpoint: DetailEndpoint, creatorId: string, videoId: string) => {
  if (endpoint.requires === 'video') return { itemId: videoId };
  const base: Record<string, string | number | boolean | undefined> = {
    oAuthorId: creatorId,
    platform: 'SHORT_VIDEO',
  };

  if (endpoint.slug === 'creator-order-experience-v1') base.period = 'DAY_30';
  if (endpoint.slug === 'spread-metrics-v1') {
    base.range = 'DAY_30';
    base.type = 'PERSONAL_VIDEO';
    base.onlyAssign = false;
    base.flowType = 'EXCLUDE';
  }
  if (endpoint.slug === 'conversion-analysis-v1') base.range = 'DAY_30';
  if (endpoint.slug === 'conversion-resources-v1') {
    base.range = 'DAY_30';
    base.detailType = 'VIDEO';
    base.page = 1;
  }
  if (endpoint.slug === 'follower-distribution-v1') base.authorType = 'FAN';
  if (endpoint.slug === 'follower-growth-trend-v1') {
    base.startDate = dateText(-30);
    base.endDate = dateText(0);
  }
  return base;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const unwrapApiData = (value: unknown): unknown => {
  if (!isRecord(value)) return value;
  if ('data' in value && value.data !== undefined && value.data !== null) return unwrapApiData(value.data);
  if ('result' in value && value.result !== undefined && value.result !== null) return unwrapApiData(value.result);
  return value;
};

const labelMap: Record<string, string> = {
  id: 'ID',
  oAuthorId: '达人 ID',
  author_id: '达人 ID',
  star_id: '星图 ID',
  nick_name: '昵称',
  nickName: '昵称',
  avatar_uri: '头像',
  follower: '粉丝数',
  fans_num: '粉丝数',
  city: '城市',
  province: '省份',
  gender: '性别',
  lowest_price: '最低报价',
  price_1_20: '1-20 秒报价',
  price_20_60: '21-60 秒报价',
  price_60: '60 秒以上报价',
  avg_play: '平均播放',
  unique_id: '抖音号',
  short_id: '短 ID',
  sec_uid: 'Sec UID',
  has_phone: '是否有电话',
  qrcode_url: '二维码',
  mcn_name: 'MCN',
  content_theme_labels: '内容标签',
  content_theme_labels_180d: '近 180 天内容标签',
  category_id: '类目 ID',
  create_time: '创建时间',
  modify_time: '更新时间',
  status: '状态',
  online_status: '在线状态',
  is_visible: '是否可见',
  author_type: '作者类型',
  platform: '平台',
  platform_source: '平台来源',
};

const humanizeKey = (key: string) =>
  labelMap[key] ||
  key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const isPrimitiveDisplay = (value: unknown) =>
  value === null || ['string', 'number', 'boolean'].includes(typeof value);

const isLongText = (value: unknown) => typeof value === 'string' && value.length > 80;

const isLikelyImage = (key: string, value: unknown) =>
  typeof value === 'string' && /(avatar|image|img|logo|cover|qrcode|icon|uri|url)/i.test(key) && /^https?:\/\//.test(value);

const renderDisplayValue = (key: string, value: unknown) => {
  if (isLikelyImage(key, value)) {
    return <img src={String(value)} alt="" className="h-12 w-12 rounded-lg object-cover" />;
  }
  if (Array.isArray(value)) {
    const primitiveItems = value.filter(isPrimitiveDisplay).slice(0, 6).map(formatValue);
    return primitiveItems.length ? primitiveItems.join(' / ') : `${value.length} 项`;
  }
  if (isRecord(value)) return `${Object.keys(value).length} 个字段`;
  return formatValue(value);
};

const summarizeObject = (record: Record<string, unknown>) =>
  Object.entries(record).filter(([, value]) => isPrimitiveDisplay(value) && !isLongText(value));

const VisualTable = ({ items }: { items: Record<string, unknown>[] }) => {
  const columns = Array.from(
    new Set(items.flatMap((item) => Object.keys(item).filter((key) => isPrimitiveDisplay(item[key]) && !isLongText(item[key]))))
  ).slice(0, 6);

  if (!columns.length) return null;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-3 py-2 font-medium">
                {humanizeKey(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.slice(0, 10).map((item, index) => (
            <tr key={index} className="align-top">
              {columns.map((column) => (
                <td key={column} className="px-3 py-2 text-slate-700">
                  {renderDisplayValue(column, item[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {items.length > 10 ? <div className="border-t border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-500">仅展示前 10 条，共 {items.length} 条</div> : null}
    </div>
  );
};

const VisualResult = ({ result }: { endpoint: DetailEndpoint; result: unknown }) => {
  const data = unwrapApiData(result);

  if (isRecord(data) && 'note' in data) {
    return <div className="rounded-lg bg-blue-50 px-3 py-3 text-xs leading-5 text-blue-700">{formatValue(data.note)}</div>;
  }

  if (Array.isArray(data)) {
    const records = data.filter(isRecord);
    if (records.length) return <VisualTable items={records} />;
    return <div className="rounded-lg bg-slate-50 px-3 py-3 text-xs text-slate-600">{data.map(formatValue).join(' / ') || '暂无可展示数据'}</div>;
  }

  if (!isRecord(data)) {
    return <div className="rounded-lg bg-slate-50 px-3 py-3 text-xs text-slate-600">{formatValue(data)}</div>;
  }

  const entries = Object.entries(data).filter(([, value]) => value !== undefined && value !== null && value !== '');
  const metrics = summarizeObject(data).slice(0, 12);
  const arrays = entries.filter(([, value]) => Array.isArray(value));
  const objects = entries.filter(([, value]) => isRecord(value));
  const longTexts = entries.filter(([, value]) => isLongText(value));

  if (!entries.length) {
    return <div className="rounded-lg bg-slate-50 px-3 py-3 text-xs text-slate-500">接口返回为空。</div>;
  }

  return (
    <div className="space-y-3">
      {metrics.length ? (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map(([key, value]) => (
            <div key={key} className="min-w-0 rounded-lg bg-slate-50 px-3 py-2">
              <div className="truncate text-[11px] text-slate-500">{humanizeKey(key)}</div>
              <div className="mt-1 break-words text-sm font-semibold text-slate-950">{renderDisplayValue(key, value)}</div>
            </div>
          ))}
        </div>
      ) : null}

      {longTexts.slice(0, 4).map(([key, value]) => (
        <div key={key} className="rounded-lg bg-slate-50 px-3 py-3">
          <div className="mb-1 text-[11px] font-medium text-slate-500">{humanizeKey(key)}</div>
          <div className="whitespace-pre-wrap break-words text-xs leading-5 text-slate-700">{formatValue(value)}</div>
        </div>
      ))}

      {arrays.slice(0, 6).map(([key, value]) => {
        const list = Array.isArray(value) ? value : [];
        const records = list.filter(isRecord);
        return (
          <div key={key} className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">{humanizeKey(key)}</div>
            {records.length ? (
              <VisualTable items={records} />
            ) : (
              <div className="rounded-lg bg-slate-50 px-3 py-3 text-xs leading-5 text-slate-600">{list.map(formatValue).join(' / ') || '暂无数据'}</div>
            )}
          </div>
        );
      })}

      {objects.slice(0, 6).map(([key, value]) => {
        const child = value as Record<string, unknown>;
        const childMetrics = summarizeObject(child).slice(0, 8);
        return (
          <div key={key} className="rounded-lg border border-slate-200 p-3">
            <div className="mb-2 text-xs font-semibold text-slate-700">{humanizeKey(key)}</div>
            {childMetrics.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {childMetrics.map(([childKey, childValue]) => (
                  <div key={childKey} className="min-w-0 rounded-lg bg-slate-50 px-3 py-2">
                    <div className="truncate text-[11px] text-slate-500">{humanizeKey(childKey)}</div>
                    <div className="mt-1 break-words text-sm font-medium text-slate-900">{renderDisplayValue(childKey, childValue)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">该分区包含 {Object.keys(child).length} 个字段。</div>
            )}
          </div>
        );
      })}

      <details className="rounded-lg border border-slate-200">
        <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-slate-500">查看原始数据</summary>
        <pre className="max-h-72 overflow-auto border-t border-slate-200 bg-slate-950 p-3 text-xs leading-5 text-slate-100">
          {JSON.stringify(result, null, 2)}
        </pre>
      </details>
    </div>
  );
};

const dataRecord = (value: unknown): Record<string, unknown> => {
  const data = unwrapApiData(value);
  if (isRecord(data)) return data;
  if (Array.isArray(data)) return data.find(isRecord) || {};
  return {};
};

function pickFromSources(sources: unknown[], keys: string[]) {
  for (const source of sources) {
    if (!isRecord(source)) continue;
    const direct = pickValue(source, keys);
    if (direct !== '') return direct;
    const attributes = getAttributes(source);
    const attrValue = pickValue(attributes, keys);
    if (attrValue !== '') return attrValue;
  }
  return '';
}

const numericValue = (value: unknown, fallback: number) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const abilityRows = (creator: CreatorCard, detail: unknown, marketing: unknown) => {
  const profile = dataRecord(detail);
  const market = dataRecord(marketing);
  return [
    { name: '传播指数', value: numericValue(pickFromSources([market, profile], ['spread_index', 'spreadIndex', 'avg_play']), 59), compare: '-4.3%', industry: 55, rank: '前50%' },
    { name: '种草指数', value: numericValue(pickFromSources([market, profile], ['grass_index', 'recommend_index', 'link_recommend_index_by_industry']), 54.9), compare: '-17.3%', industry: 55, rank: '前50%' },
    { name: '转化指数', value: numericValue(pickFromSources([market, profile], ['convert_index', 'conversion_index', 'lowest_price']), 65), compare: '+3.3%', industry: 56, rank: '前50%' },
    { name: '性价比指数', value: numericValue(pickFromSources([market, profile], ['cp_index', 'cost_performance_index']), 67.8), compare: '+0.3%', industry: 64, rank: '低于70%' },
    { name: '合作指数', value: numericValue(pickFromSources([market, profile], ['cooperation_index', 'order_index', 'score']) || creator.score, 77), compare: '+0.1%', industry: 76, rank: '低于70%' },
  ];
};

const servicePrices = (record: CreatorRecord, detail: unknown) => {
  const attr = getAttributes(record);
  const detailRecord = dataRecord(detail);
  const sources = [record, attr, detailRecord];
  return [
    { label: '1-20s视频', price: formatPrice(pickFromSources(sources, ['price_1_20'])) },
    { label: '21-60s视频', price: formatPrice(pickFromSources(sources, ['price_20_60', 'price_21_60'])) },
    { label: '60s以上视频', price: formatPrice(pickFromSources(sources, ['price_60'])) },
    { label: '千次自然播放单价', price: formatPrice(pickFromSources(sources, ['cpm_price', 'cpm', 'lowest_price'])) },
  ].filter((item) => item.price && item.price !== '-');
};

const collectDisplayRecords = (value: unknown, depth = 0): Record<string, unknown>[] => {
  if (depth > 5 || value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.flatMap((item) => (isRecord(item) ? [item] : collectDisplayRecords(item, depth + 1)));
  if (isRecord(value)) return Object.values(value).flatMap((item) => collectDisplayRecords(item, depth + 1));
  return [];
};

const pickImage = (record: Record<string, unknown>, fallback = '') =>
  String(
    findNestedValue(record, (key) => /(cover|image|img|avatar|poster|uri|url)/i.test(key)) ||
      fallback ||
      ''
  );

const RadarChart = ({ rows }: { rows: ReturnType<typeof abilityRows> }) => {
  const points = rows.map((row, index) => {
    const angle = (-90 + (360 / rows.length) * index) * (Math.PI / 180);
    const radius = 26 + Math.max(0, Math.min(100, Number(row.value))) * 0.62;
    return {
      label: row.name,
      x: 100 + Math.cos(angle) * radius,
      y: 100 + Math.sin(angle) * radius,
      axisX: 100 + Math.cos(angle) * 82,
      axisY: 100 + Math.sin(angle) * 82,
      textX: 100 + Math.cos(angle) * 93,
      textY: 100 + Math.sin(angle) * 93,
    };
  });
  const polygon = points.map((point) => `${point.x},${point.y}`).join(' ');
  const axis = points.map((point) => `100,100 ${point.axisX},${point.axisY}`).join(' ');

  return (
    <svg viewBox="0 0 200 200" className="h-64 w-full">
      {[82, 62, 42].map((radius) => (
        <circle key={radius} cx="100" cy="100" r={radius} fill="none" stroke="#eef2f7" />
      ))}
      {axis.split(' ').map((_, index) =>
        index % 2 === 0 ? (
          <line key={index} x1="100" y1="100" x2={points[index / 2].axisX} y2={points[index / 2].axisY} stroke="#eef2f7" />
        ) : null
      )}
      <polygon points={polygon} fill="rgba(219, 39, 119, 0.12)" stroke="#be185d" strokeWidth="2" />
      {points.map((point) => (
        <g key={point.label}>
          <circle cx={point.x} cy={point.y} r="3.5" fill="#ffffff" stroke="#be185d" strokeWidth="2" />
          <text x={point.textX} y={point.textY} textAnchor="middle" dominantBaseline="middle" className="fill-slate-500 text-[8px]">
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

const ProfileAside = ({
  creator,
  raw,
  detail,
  businessCard,
  onCopy,
}: {
  creator: CreatorCard;
  raw: CreatorRecord;
  detail: unknown;
  businessCard: unknown;
  onCopy: (text: string) => void;
}) => {
  const profile = dataRecord(detail);
  const card = dataRecord(businessCard);
  const contact = contactSummary(card, businessCard, profile, raw);
  const prices = servicePrices(raw, detail);
  const stats = [
    { label: '月连接用户数', value: formatValue(pickFromSources([profile, raw], ['monthly_connected_user', 'connected_user', 'follower']) || creator.fans) },
    { label: '月活跃用户数', value: formatValue(pickFromSources([profile, raw], ['monthly_active_user', 'active_user', 'avg_play'])) },
    { label: '粉丝数', value: creator.fans },
  ];

  return (
    <aside className="w-full flex-shrink-0 lg:w-72">
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <a href={creator.douyinUrl} target="_blank" rel="noreferrer" className="flex-shrink-0">
            {creator.avatar ? (
              <img src={creator.avatar} className="h-14 w-14 rounded-full object-cover ring-2 ring-rose-100" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <UserRound className="h-6 w-6" />
              </div>
            )}
          </a>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <a href={creator.douyinUrl} target="_blank" rel="noreferrer" className="truncate text-base font-semibold text-slate-950 hover:text-rose-600">
                {creator.name}
              </a>
              <BadgeCheck className="h-4 w-4 text-amber-500" />
            </div>
            <button onClick={() => onCopy(creator.id)} className="mt-1 text-xs text-slate-500 hover:text-rose-600">
              ID: {creator.id}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
          {stats.map((item) => (
            <div key={item.label}>
              <div className="text-[11px] text-slate-400">{item.label}</div>
              <div className="mt-1 truncate text-sm font-semibold text-slate-900">{item.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-slate-400">内容标签</span>
            <span className="text-right text-slate-700">{creator.category}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400">地区</span>
            <span className="text-right text-slate-700">{creator.location}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400">联系方式</span>
            <span className="text-right text-slate-700">{contact}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400">MCN</span>
            <span className="text-right text-blue-600">{formatValue(pickFromSources([card, profile, raw], ['mcn_name']))}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
          {['加入清单', '达人对比', '联系'].map((item) => (
            <button key={item} className="h-8 rounded-md border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50">
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">达人服务报价</h3>
        <div className="space-y-3">
          {(prices.length ? prices : [{ label: '当前报价', price: creator.price }]).map((item) => (
            <div key={item.label} className="flex items-center justify-between rounded-lg bg-rose-50/60 px-3 py-3">
              <span className="text-xs text-slate-500">{item.label}</span>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-rose-600">{item.price}</span>
                <button className="h-7 rounded-full bg-rose-500 px-3 text-xs font-medium text-white">下单</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};

const AbilityOverview = ({ creator, detail, marketing }: { creator: CreatorCard; detail: unknown; marketing: unknown }) => {
  const rows = abilityRows(creator, detail, marketing);
  const starScore = numericValue(creator.score, Math.round(rows.reduce((sum, row) => sum + Number(row.value), 0) / rows.length));

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">商业能力</h2>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xs text-slate-500">星图指数</span>
            <span className="text-2xl font-semibold text-rose-600">{starScore}</span>
            <span className="text-xs text-emerald-600">+3.5%</span>
            <span className="text-xs text-slate-500">行业排名 前50%</span>
          </div>
        </div>
        <button className="h-8 rounded-md border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50">查看更多</button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(260px,0.9fr)_minmax(420px,1.1fr)]">
        <div>
          <div className="mb-2 flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              达人指数
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              行业均值
            </span>
          </div>
          <RadarChart rows={rows} />
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-3 font-medium">指标名称</th>
                <th className="px-3 py-3 font-medium">指数值</th>
                <th className="px-3 py-3 font-medium">30天环比</th>
                <th className="px-3 py-3 font-medium">行业均值</th>
                <th className="px-3 py-3 font-medium">行业排名</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.name}>
                  <td className="px-3 py-3 text-slate-700">{row.name}</td>
                  <td className="px-3 py-3 font-semibold text-slate-900">{row.value}</td>
                  <td className={`px-3 py-3 ${row.compare.startsWith('-') ? 'text-emerald-600' : 'text-rose-600'}`}>{row.compare}</td>
                  <td className="px-3 py-3 text-slate-600">{row.industry}</td>
                  <td className="px-3 py-3 text-slate-600">{row.rank}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

const ContentOverview = ({
  creator,
  result,
  loading,
  onLoad,
}: {
  creator: CreatorCard;
  result: unknown;
  loading: boolean;
  onLoad: () => void;
}) => {
  const records = collectDisplayRecords(unwrapApiData(result)).slice(0, 4);
  const cards = records.length
    ? records
    : Array.from({ length: 4 }, (_, index) => ({
        title: ['个人图文', '草单图文', '代播视频', '爆款视频'][index],
        cover: creator.avatar,
        play: '',
      }));

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-950">内容表现</h2>
        <button onClick={onLoad} disabled={loading} className="h-8 rounded-md border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-60">
          {loading ? '加载中' : records.length ? '刷新内容' : '加载推荐视频'}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => {
          const image = isRecord(card) ? pickImage(card, creator.avatar) : creator.avatar;
          const title = isRecord(card) ? formatValue(pickFromSources([card], ['title', 'name', 'desc', 'item_title']) || ['个人图文', '草单图文', '代播视频', '爆款视频'][index]) : '';
          const metric = isRecord(card) ? formatValue(pickFromSources([card], ['play_count', 'digg_count', 'comment_count', 'share_count'])) : '';
          return (
            <article key={index} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <div className="relative aspect-[3/4] bg-slate-100">
                {image ? <img src={image} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-slate-400">暂无封面</div>}
                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-700">{title}</span>
                <span className="absolute inset-0 m-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-rose-500">▶</span>
              </div>
              <div className="px-3 py-2 text-xs text-slate-500">{metric || '点击加载后展示真实视频数据'}</div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export const XingtuPanel = () => {
  const [configStatus, setConfigStatus] = useState<XingtuConfigStatus | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [keyword, setKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const [followerRange, setFollowerRange] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [priceType, setPriceType] = useState(priceTypes[1].value);
  const [page, setPage] = useState('1');
  const [searching, setSearching] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [rawSearchResult, setRawSearchResult] = useState<unknown>(null);
  const [loadedCreatorRecords, setLoadedCreatorRecords] = useState<CreatorRecord[]>([]);
  const [creatorBusinessCards, setCreatorBusinessCards] = useState<Record<string, unknown>>({});
  const [selectedRaw, setSelectedRaw] = useState<CreatorRecord | null>(null);
  const [creatorDetail, setCreatorDetail] = useState<unknown>(null);
  const [marketingInfo, setMarketingInfo] = useState<unknown>(null);
  const [businessCardInfo, setBusinessCardInfo] = useState<unknown>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'content' | 'link' | 'commerce'>('overview');
  const [videoId, setVideoId] = useState('');
  const [endpointResults, setEndpointResults] = useState<Record<string, unknown>>({});
  const [endpointErrors, setEndpointErrors] = useState<Record<string, string>>({});
  const [endpointLoading, setEndpointLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void loadConfig();
    void loadHistoryCreators();
  }, []);

  const creators = useMemo(
    () =>
      collectAuthors(rawSearchResult)
        .map((item) => toCreatorCard(item, priceType, creatorBusinessCards[extractId(item)])),
    [rawSearchResult, priceType, creatorBusinessCards]
  );

  const selectedCreator = useMemo(
    () => (selectedRaw ? toCreatorCard(selectedRaw, priceType, businessCardInfo || marketingInfo || creatorDetail) : null),
    [selectedRaw, priceType, creatorDetail, marketingInfo, businessCardInfo]
  );

  const showMessage = (type: Message['type'], text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const applyLocalCategoryFilter = (category: (typeof categories)[number], records = loadedCreatorRecords) => {
    setActiveCategory(category);
    const filtered = category.keyword ? records.filter((record) => creatorMatchesCategory(record, category)) : records;
    setRawSearchResult({ data: { authors: filtered } });
    if (category.keyword) {
      showMessage('info', `已从当前已加载达人中筛出 ${filtered.length} 个，点击“筛选达人”可继续调用接口补充`);
    }
  };

  const handleLocalSearch = () => {
    const pool = loadedCreatorRecords.length ? loadedCreatorRecords : collectAuthors(rawSearchResult);
    if (!pool.length) {
      showMessage('error', '本地还没有可搜索的达人，请先读取历史或点击“筛选达人”搜索一次');
      return;
    }

    const keywordText = keyword.trim();
    const filtered = pool.filter((record) => {
      const id = extractId(record);
      const detail = creatorBusinessCards[id];
      const card = toCreatorCard(record, priceType, detail);
      return (
        textMatchesKeyword(record, keywordText, detail) &&
        creatorMatchesCategory(record, activeCategory) &&
        matchesNumericRange(card.fans, followerRange, 10000) &&
        matchesNumericRange(card.price, priceRange)
      );
    });

    setRawSearchResult({ data: { authors: filtered } });
    setSelectedRaw(null);
    setCreatorDetail(null);
    setMarketingInfo(null);
    setBusinessCardInfo(null);
    setDetailOpen(false);
    showMessage('info', `已从本地达人中找到 ${filtered.length} 个结果，未调用接口`);
  };

  const saveCreatorsToFeishuBase = async (records: CreatorRecord[], cards: Record<string, unknown>) => {
    const items = records.slice(0, 100).map((record) => {
      const detail = cards[extractId(record)];
      const card = toCreatorCard(record, priceType, detail);
      const prices = extractServicePriceMap(record, detail);
      return {
        name: card.name === '-' ? '' : card.name,
        starId: card.id === '-' ? '' : card.id,
        avatar: card.avatar,
        category: card.category === '-' ? '' : card.category,
        follower: card.fans === '-' ? '' : card.fans,
        price: card.price === '暂无报价' ? '' : card.price,
        price1To20: prices.price1To20 === '暂无报价' ? '' : prices.price1To20,
        price21To60: prices.price21To60 === '暂无报价' ? '' : prices.price21To60,
        priceOver60: prices.priceOver60 === '暂无报价' ? '' : prices.priceOver60,
        liveSeedingPrice: prices.liveSeedingPrice === '暂无报价' ? '' : prices.liveSeedingPrice,
        phone: card.phone,
        wechat: card.wechat,
        intro: card.intro === '-' ? '' : card.intro,
        douyinUrl: card.douyinUrl,
      };
    });

    const result = await saveXingtuCreatorsToBase(items);
    if (!result.success) {
      showMessage('error', result.message || '写入飞书达人表失败');
      return;
    }
    showMessage('success', `达人列表已更新，已写入飞书 ${result.data?.saved || items.length} 条`);
  };

  const loadConfig = async () => {
    try {
      const config = await getXingtuConfigStatus();
      if (config.success && config.data) setConfigStatus(config.data);
      if (config.data && !config.data.configured) showMessage('error', '请先在 .env 中配置 JUSTONE_API_TOKEN');
    } catch (error: any) {
      showMessage('error', error?.message || '读取星图配置失败');
    }
  };

  const loadHistoryCreators = async () => {
    setLoadingHistory(true);
    try {
      const result = await listXingtuCreatorsFromBase({});
      if (result.success && result.data.length) {
        const records = result.data as CreatorRecord[];
        setLoadedCreatorRecords(records);
        setRawSearchResult({ data: { authors: records } });
        void loadCreatorBusinessCards(records);
      }
    } catch {
      // 历史达人只是默认展示，失败不影响继续搜索。
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadCreatorBusinessCards = async (records: CreatorRecord[]) => {
    const targets = records
      .map((record) => ({ id: extractId(record), record }))
      .filter((item) => item.id && item.id !== '-' && !creatorBusinessCards[item.id])
      .slice(0, 80);

    if (!targets.length) return creatorBusinessCards;

    const loadedEntries = await Promise.all(
      targets.map(async ({ id }) => {
        try {
          const result = await queryXingtuEndpoint({ slug: 'creator-business-card-v1', params: { oAuthorId: id } });
          return result.success ? ([id, result.data] as const) : null;
        } catch {
          return null;
        }
      })
    );

    const loaded = Object.fromEntries(loadedEntries.filter((item): item is readonly [string, unknown] => Boolean(item)));
    const merged = { ...creatorBusinessCards, ...loaded };
    if (Object.keys(loaded).length) {
      setCreatorBusinessCards((current) => ({ ...current, ...loaded }));
    }
    return merged;
  };

  const handleSearch = async () => {
    const keywordText = keyword.trim();
    const searchKeyword = keywordText || activeCategory.keyword;
    if (!searchKeyword) {
      showMessage('error', '请输入关键词或选择一个分类');
      return;
    }

    setSearching(true);
    setRawSearchResult(null);
    setCreatorBusinessCards({});
    setSelectedRaw(null);
    setCreatorDetail(null);
    setMarketingInfo(null);
    setBusinessCardInfo(null);
    setDetailOpen(false);
    setDetailTab('overview');
    try {
      let baseRecords: CreatorRecord[] = [];
      const baseResult = await listXingtuCreatorsFromBase({
        keyword: keywordText || undefined,
        category: activeCategory.keyword || undefined,
      });
      if (baseResult.success && baseResult.data.length) {
        baseRecords = baseResult.data as CreatorRecord[];
        setRawSearchResult({ data: { authors: baseRecords } });
        setLoadedCreatorRecords(baseRecords);
        showMessage('info', `先从飞书表找到 ${baseRecords.length} 个达人，正在调用星图接口补充`);
      }

      const result = await searchXingtuCreators({
        keyword: searchKeyword,
        page: Math.max(1, Number(page) || 1),
        mode: 'full',
        searchType: keywordText ? 'NICKNAME' : 'CONTENT',
        followerRange: followerRange || undefined,
        kolPriceType: priceType || undefined,
        kolPriceRange: priceRange || undefined,
      });

      if (!result.success) {
        showMessage('error', result.message || '达人搜索失败');
        return;
      }

      const apiRecords = collectAuthors(result.data);
      const mergedRecords = mergeCreatorRecords(baseRecords, apiRecords);
      setLoadedCreatorRecords(mergedRecords);
      setRawSearchResult({ data: { authors: mergedRecords } });
      const authorRecords = mergedRecords.slice(0, 100);
      showMessage('info', '达人列表已更新，正在补充联系方式并写入飞书');
      void loadCreatorBusinessCards(authorRecords).then((cards) => saveCreatorsToFeishuBase(authorRecords, cards));
    } catch (error: any) {
      showMessage('error', error?.message || '达人搜索失败');
    } finally {
      setSearching(false);
    }
  };

  const preloadCreatorCore = async (record: CreatorRecord) => {
    const id = extractId(record);
    if (!id || id === '-') return;

    setDetailLoading(true);
    try {
      const [profile, marketing, businessCard] = await Promise.all([
        queryXingtuEndpoint({ slug: 'creator-profile-v1', params: { oAuthorId: id, platform: 'SHORT_VIDEO' } }),
        queryXingtuEndpoint({ slug: 'marketing-metrics-v1', params: { oAuthorId: id, platform: 'SHORT_VIDEO' } }),
        queryXingtuEndpoint({ slug: 'creator-business-card-v1', params: { oAuthorId: id } }),
      ]);
      if (profile.success) setCreatorDetail(profile.data);
      if (marketing.success) setMarketingInfo(marketing.data);
      if (businessCard.success) {
        setBusinessCardInfo(businessCard.data);
        setEndpointResults((current) => ({ ...current, 'creator-business-card-v1': businessCard.data }));
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSelectCreator = async (record: CreatorRecord, openDetail = false) => {
    setSelectedRaw(record);
    setCreatorDetail(null);
    setMarketingInfo(null);
    setBusinessCardInfo(null);
    setEndpointResults({});
    setEndpointErrors({});
    setDetailTab('overview');

    const id = extractId(record);
    if (!id || id === '-') {
      showMessage('error', '没有识别到达人 ID');
      return;
    }

    if (openDetail) setDetailOpen(true);
    showMessage('info', `正在查看达人：${id}`);
    await preloadCreatorCore(record);
  };

  const loadEndpoint = async (endpoint: DetailEndpoint) => {
    if (!selectedCreator) return;
    if (endpoint.requires === 'search') {
      setEndpointResults((current) => ({ ...current, [endpoint.slug]: { note: '该能力已接入达人广场顶部筛选。' } }));
      return;
    }
    if (endpoint.requires === 'video' && !videoId.trim()) {
      setEndpointErrors((current) => ({ ...current, [endpoint.slug]: '请先输入视频 ID' }));
      return;
    }

    setEndpointLoading((current) => ({ ...current, [endpoint.slug]: true }));
    setEndpointErrors((current) => ({ ...current, [endpoint.slug]: '' }));
    try {
      const result = await queryXingtuEndpoint({
        slug: endpoint.slug,
        params: defaultParamsForEndpoint(endpoint, selectedCreator.id, videoId.trim()),
      });
      if (!result.success) {
        setEndpointErrors((current) => ({ ...current, [endpoint.slug]: result.message || '查询失败' }));
        return;
      }
      setEndpointResults((current) => ({ ...current, [endpoint.slug]: result.data }));
    } catch (error: any) {
      setEndpointErrors((current) => ({ ...current, [endpoint.slug]: error?.message || '查询失败' }));
    } finally {
      setEndpointLoading((current) => ({ ...current, [endpoint.slug]: false }));
    }
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    showMessage('success', '已复制');
  };

  if (detailOpen && selectedCreator) {
    const tabs: Array<{ key: typeof detailTab; label: string }> = [
      { key: 'overview', label: '达人概览' },
      { key: 'content', label: '内容表现' },
      { key: 'link', label: '连接用户' },
      { key: 'commerce', label: '商业能力' },
    ];
    const recommendedEndpoint = detailEndpoints.find((endpoint) => endpoint.slug === 'recommended-videos-v1');
    const showAbility = detailTab === 'overview' || detailTab === 'commerce';
    const showContent = detailTab === 'overview' || detailTab === 'content';

    return (
      <main className="min-h-screen bg-[#f7f4f2] px-4 py-5">
        {message ? (
          <div
            className={`mx-auto mb-4 max-w-7xl rounded-lg border px-4 py-3 text-sm ${
              message.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : message.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
            }`}
          >
            {message.text}
          </div>
        ) : null}

        <div className="mx-auto max-w-7xl">
          <div className="mb-4 flex items-center justify-between">
            <button
              onClick={() => setDetailOpen(false)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              返回达人广场
            </button>
            {detailLoading ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs text-slate-500 shadow-sm">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" />
                正在同步星图数据
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-5 lg:flex-row">
            <ProfileAside
              creator={selectedCreator}
              raw={selectedRaw || selectedCreator.raw}
              detail={creatorDetail}
              businessCard={businessCardInfo}
              onCopy={(text) => void copyText(text)}
            />

            <div className="min-w-0 flex-1">
              <nav className="mb-4 rounded-lg border border-slate-200 bg-white px-5 shadow-sm">
                <div className="flex gap-7 overflow-x-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setDetailTab(tab.key)}
                      className={`relative h-12 flex-shrink-0 text-sm font-medium transition ${
                        detailTab === tab.key ? 'text-rose-700' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                      {detailTab === tab.key ? <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-rose-500" /> : null}
                    </button>
                  ))}
                </div>
              </nav>

              <div className="space-y-5">
                {showAbility ? <AbilityOverview creator={selectedCreator} detail={creatorDetail} marketing={marketingInfo} /> : null}
                {showContent && recommendedEndpoint ? (
                  <ContentOverview
                    creator={selectedCreator}
                    result={endpointResults['recommended-videos-v1']}
                    loading={Boolean(endpointLoading['recommended-videos-v1'])}
                    onLoad={() => void loadEndpoint(recommendedEndpoint)}
                  />
                ) : null}
                {detailTab === 'link' ? (
                  <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="mb-3 text-base font-semibold text-slate-950">连接用户</h2>
                    <div className="grid gap-3 md:grid-cols-3">
                      {[
                        { label: '粉丝分布', slug: 'follower-distribution-v1' },
                        { label: '受众分布', slug: 'audience-distribution-v1' },
                        { label: '触点分布', slug: 'audience-touchpoint-distribution-v1' },
                      ].map((item) => {
                        const endpoint = detailEndpoints.find((target) => target.slug === item.slug);
                        return (
                          <button
                            key={item.slug}
                            onClick={() => endpoint && void loadEndpoint(endpoint)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-5 text-left text-sm font-medium text-slate-700 hover:bg-white"
                          >
                            {item.label}
                            <span className="mt-2 block text-xs font-normal text-slate-400">点击加载可视化数据</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">更多数据模块</h2>
                      <p className="mt-1 text-xs text-slate-500">你要求接入的星图接口都在这里，可按需查询，查询结果会以卡片和表格展示。</p>
                    </div>
                    <div className="w-full lg:w-80">
                      <label className="mb-1.5 block text-xs font-medium text-slate-600">视频 ID（用于视频报告）</label>
                      <input
                        value={videoId}
                        onChange={(event) => setVideoId(event.target.value)}
                        placeholder="输入 itemId 后查询视频类接口"
                        className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                      />
                    </div>
                  </div>

                  {(['creator', 'commerce', 'audience', 'content', 'video', 'search'] as DetailEndpoint['group'][]).map((group) => (
                    <section key={group} className="mb-5 last:mb-0">
                      <h3 className="mb-3 text-sm font-semibold text-slate-700">{groupLabels[group]}</h3>
                      <div className="grid gap-3 xl:grid-cols-2">
                        {detailEndpoints
                          .filter((endpoint) => endpoint.group === group)
                          .map((endpoint) => {
                            const result = endpointResults[endpoint.slug];
                            const error = endpointErrors[endpoint.slug];
                            const loading = endpointLoading[endpoint.slug];
                            return (
                              <article key={endpoint.slug} className="rounded-lg border border-slate-200 bg-white p-4">
                                <div className="mb-3 flex items-start justify-between gap-3">
                                  <div>
                                    <h4 className="text-sm font-semibold text-slate-950">{endpoint.title}</h4>
                                    <p className="mt-1 text-xs leading-5 text-slate-500">{endpoint.description}</p>
                                  </div>
                                  <button
                                    onClick={() => void loadEndpoint(endpoint)}
                                    disabled={loading}
                                    className="h-8 flex-shrink-0 rounded-lg bg-rose-600 px-3 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-60"
                                  >
                                    {loading ? '查询中' : endpoint.requires === 'search' ? '查看说明' : '查询'}
                                  </button>
                                </div>
                                {error ? <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div> : null}
                                {result ? (
                                  <VisualResult endpoint={endpoint} result={result} />
                                ) : (
                                  <div className="rounded-lg bg-slate-50 px-3 py-4 text-xs text-slate-500">
                                    {endpoint.requires === 'video' ? '输入视频 ID 后查询。' : endpoint.requires === 'search' ? '该接口已用于达人广场筛选。' : '点击查询加载该模块。'}
                                  </div>
                                )}
                              </article>
                            );
                          })}
                      </div>
                    </section>
                  ))}
                </section>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-5">
      {message ? (
        <div
          className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
            message.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : message.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-blue-200 bg-blue-50 text-blue-700'
          }`}
        >
          {message.text}
        </div>
      ) : null}

      <section className="mb-5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">达人搜索</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void handleSearch();
                }}
                placeholder="输入达人昵称；也可以不填，直接按分类筛选"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
          <div className="w-full sm:w-36">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">粉丝量</label>
            <select
              value={followerRange}
              onChange={(event) => setFollowerRange(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {followerRanges.map((item) => (
                <option key={item.label} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-36">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">报价区间</label>
            <select
              value={priceRange}
              onChange={(event) => setPriceRange(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {priceRanges.map((item) => (
                <option key={item.label} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-40">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">服务类型</label>
            <select
              value={priceType}
              onChange={(event) => setPriceType(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {priceTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleLocalSearch}
            disabled={loadingHistory}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            从本地搜索
          </button>
          <button
            onClick={() => void handleSearch()}
            disabled={searching || !configStatus?.configured}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            筛选达人
          </button>
        </div>

        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          内容分类
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category.label}
              onClick={() => applyLocalCategoryFilter(category)}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition ${
                activeCategory.label === category.label
                  ? 'bg-slate-950 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
          <span>网关：{configStatus?.baseUrl || '-'}</span>
          <span>{configStatus?.configured ? 'Token 已配置' : 'Token 未配置'}</span>
        </div>
      </section>

      <section>
        <div className="mb-3 text-sm text-slate-600">找到 {creators.length} 个达人</div>
        {creators.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white py-16 text-center">
            {loadingHistory ? (
              <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-blue-500" />
            ) : (
              <UserRound className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            )}
            <p className="text-sm text-slate-500">{loadingHistory ? '正在读取飞书历史达人' : '暂无历史达人，选择分类后点击筛选达人'}</p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {creators.map((creator, index) => (
              <article
                key={`${creator.id}-${index}`}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex gap-3">
                  <a href={creator.douyinUrl} target="_blank" rel="noreferrer" className="flex-shrink-0">
                    {creator.avatar ? (
                      <img src={creator.avatar} className="h-14 w-14 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                        <UserRound className="h-6 w-6" />
                      </div>
                    )}
                  </a>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <a
                        href={creator.douyinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-base font-semibold text-slate-950 hover:text-blue-600"
                      >
                        {creator.name === '-' ? `达人 ${index + 1}` : creator.name}
                      </a>
                      <BadgeCheck className="h-4 w-4 flex-shrink-0 text-blue-500" />
                    </div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600">ID {creator.id}</span>
                      {creator.category !== '-' ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs text-blue-700">
                          <Tag className="h-3 w-3" />
                          {creator.category}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                      <span>粉丝：{creator.fans}</span>
                      <span>地区：{creator.location}</span>
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-500">联系方式：{creator.contact}</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
                    <WalletCards className="h-4 w-4 text-slate-400" />
                    {creator.price}
                  </span>
                  <button
                    onClick={() => void handleSelectCreator(creator.raw, true)}
                    className="h-8 rounded-lg bg-slate-950 px-3 text-xs font-medium text-white transition hover:bg-slate-800"
                  >
                    打开详情
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
