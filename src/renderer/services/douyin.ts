import axios from 'axios';
import { DOUYIN_OAUTH_URL, DOUYIN_TOKEN_URL } from '@/shared/constants';
import { DouyinTalent, CommunicationRecord } from '@/types';

const { DOUYIN_APP_KEY, DOUYIN_APP_SECRET } = process.env as Record<string, string>;

export const getDouyinAuthUrl = (): string => {
  const params = new URLSearchParams({
    client_key: DOUYIN_APP_KEY,
    redirect_uri: 'http://localhost:3000/douyin-callback',
    response_type: 'code',
    scope: 'user_info,talent_manage',
  });
  return `${DOUYIN_OAUTH_URL}?${params.toString()}`;
};

export const getDouyinToken = async (code: string): Promise<{ accessToken: string }> => {
  const response = await axios.post(DOUYIN_TOKEN_URL, {
    client_key: DOUYIN_APP_KEY,
    client_secret: DOUYIN_APP_SECRET,
    code,
    grant_type: 'authorization_code',
  });
  return { accessToken: response.data.data.access_token };
};

export const getTalentList = async (accessToken: string): Promise<DouyinTalent[]> => {
  const mockData: DouyinTalent[] = [
    { id: '1', name: '美食达人小王', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=food%20blogger%20avatar%20professional&image_size=square', followerCount: 580000, likesCount: 2300000, videosCount: 156, category: '美食' },
    { id: '2', name: '旅行家阿杰', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=travel%20blogger%20avatar%20professional&image_size=square', followerCount: 890000, likesCount: 4500000, videosCount: 234, category: '旅行' },
    { id: '3', name: '美妆达人Lisa', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=beauty%20blogger%20avatar%20professional&image_size=square', followerCount: 1200000, likesCount: 8900000, videosCount: 312, category: '美妆' },
    { id: '4', name: '科技测评师', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=tech%20reviewer%20avatar%20professional&image_size=square', followerCount: 450000, likesCount: 1800000, videosCount: 98, category: '科技' },
    { id: '5', name: '健身教练Mike', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=fitness%20coach%20avatar%20professional&image_size=square', followerCount: 720000, likesCount: 3200000, videosCount: 189, category: '健身' },
    { id: '6', name: '母婴博主Amy', avatar: 'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=mom%20blogger%20avatar%20professional&image_size=square', followerCount: 650000, likesCount: 2800000, videosCount: 267, category: '母婴' },
  ];
  return mockData;
};

export const getCommunicationHistory = async (talentId: string): Promise<CommunicationRecord[]> => {
  const talentNames: Record<string, string> = {
    '1': '美食达人小王',
    '2': '旅行家阿杰',
    '3': '美妆达人Lisa',
    '4': '科技测评师',
    '5': '健身教练Mike',
    '6': '母婴博主Amy',
  };
  
  const mockData: CommunicationRecord[] = [
    { id: '1', talentId, talentName: talentNames[talentId] || '达人', content: '您好，我想了解一下合作事宜', type: 'text', timestamp: Date.now() - 3600000, direction: 'in' },
    { id: '2', talentId, talentName: talentNames[talentId] || '达人', content: '您好，请问有什么可以帮助您的？', type: 'text', timestamp: Date.now() - 3500000, direction: 'out' },
    { id: '3', talentId, talentName: talentNames[talentId] || '达人', content: '想咨询一下广告合作的报价', type: 'text', timestamp: Date.now() - 3400000, direction: 'in' },
    { id: '4', talentId, talentName: talentNames[talentId] || '达人', content: '好的，我们有多种合作方案，请问您主要想做哪种形式的推广呢？', type: 'text', timestamp: Date.now() - 3300000, direction: 'out' },
  ];
  return mockData;
};
