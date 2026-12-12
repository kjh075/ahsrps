export type GaugeStyle = 'fill' | 'center' | 'dot';

export type ThemeId = 'dustyRose' | 'slate' | 'coral' | 'sage' | 'midnight';

export interface MemberEntry {
  id: string;
  name: string;
  photoDataUrl: string | null;
  value: number; // 0 (left) to 100 (right)
  comment: string;
}

export interface ChartState {
  title: string;
  subtitle: string;
  otp: string;
  themeId: ThemeId;
  gaugeStyle: GaugeStyle;
  showNumbers: boolean;
  showPercentage: boolean;
  showCenterTick: boolean;
  members: MemberEntry[];
}

export interface ChartTheme {
  id: ThemeId;
  label: string;
  swatchBg: string;
  swatchAccent: string;
  canvasBg: string;
  cardBg: string;
  cardBorder: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  leftRightLabel: string;
  photoBg: string;
  photoBorder: string;
  trackBg: string;
  trackCenterTick: string;
  leftFill: string;
  rightFill: string;
  accent: string;
  thumbBg: string;
  thumbBorder: string;
  thumbIcon: string;
  commentBg: string;
  commentBorder: string;
}

export const CHART_THEMES: Record<ThemeId, ChartTheme> = {
  dustyRose: {
    id: 'dustyRose',
    label: '뮤트 로즈',
    swatchBg: '#FFFFFF',
    swatchAccent: '#AE6D75',
    canvasBg: '#FAF7F7',
    cardBg: '#FFFFFF',
    cardBorder: '#ECE3E4',
    divider: '#F3ECEC',
    textPrimary: '#2C2123',
    textSecondary: '#725F62',
    textMuted: '#A99699',
    leftRightLabel: '#8C767A',
    photoBg: '#F8F3F4',
    photoBorder: '#E6D9DB',
    trackBg: '#EDE4E5',
    trackCenterTick: '#C9B7BA',
    leftFill: '#AE6D75',
    rightFill: '#C28990',
    accent: '#AE6D75',
    thumbBg: '#FFFFFF',
    thumbBorder: '#AE6D75',
    thumbIcon: '#AE6D75',
    commentBg: '#FCF9FA',
    commentBorder: '#EAE0E2',
  },
  slate: {
    id: 'slate',
    label: '슬레이트 블루',
    swatchBg: '#FFFFFF',
    swatchAccent: '#3B5984',
    canvasBg: '#F6F7FA',
    cardBg: '#FFFFFF',
    cardBorder: '#E4E7EE',
    divider: '#EEF0F5',
    textPrimary: '#181B22',
    textSecondary: '#5B6373',
    textMuted: '#949CAD',
    leftRightLabel: '#6B7487',
    photoBg: '#F3F5F9',
    photoBorder: '#DCE1EC',
    trackBg: '#E7EBF2',
    trackCenterTick: '#B8C1D1',
    leftFill: '#5A769D',
    rightFill: '#7893B8',
    accent: '#5A769D',
    thumbBg: '#FFFFFF',
    thumbBorder: '#5A769D',
    thumbIcon: '#5A769D',
    commentBg: '#FAFBFD',
    commentBorder: '#E4E8F0',
  },
  coral: {
    id: 'coral',
    label: '소프트 코랄',
    swatchBg: '#FFFFFF',
    swatchAccent: '#D95D67',
    canvasBg: '#FAF7F7',
    cardBg: '#FFFFFF',
    cardBorder: '#EFE5E6',
    divider: '#F5ECEC',
    textPrimary: '#221819',
    textSecondary: '#735C5F',
    textMuted: '#A89396',
    leftRightLabel: '#826A6D',
    photoBg: '#F9F3F4',
    photoBorder: '#ECDCDF',
    trackBg: '#F0E5E7',
    trackCenterTick: '#CEB8BC',
    leftFill: '#D95D67',
    rightFill: '#E58088',
    accent: '#D95D67',
    thumbBg: '#FFFFFF',
    thumbBorder: '#D95D67',
    thumbIcon: '#D95D67',
    commentBg: '#FDFBFA',
    commentBorder: '#EFE4E6',
  },
  sage: {
    id: 'sage',
    label: '세이지 그린',
    swatchBg: '#FFFFFF',
    swatchAccent: '#2F6855',
    canvasBg: '#F3F6F4',
    cardBg: '#FFFFFF',
    cardBorder: '#DDE6E0',
    divider: '#EBF1ED',
    textPrimary: '#17231E',
    textSecondary: '#4E6359',
    textMuted: '#8DA197',
    leftRightLabel: '#60776B',
    photoBg: '#F1F6F3',
    photoBorder: '#D4E1D9',
    trackBg: '#E2EBE5',
    trackCenterTick: '#A7BCB0',
    leftFill: '#2F6855',
    rightFill: '#4C8B75',
    accent: '#2F6855',
    thumbBg: '#FFFFFF',
    thumbBorder: '#2F6855',
    thumbIcon: '#2F6855',
    commentBg: '#FAFCFB',
    commentBorder: '#DEE7E1',
  },
  midnight: {
    id: 'midnight',
    label: '미드나잇',
    swatchBg: '#16181D',
    swatchAccent: '#60A5FA',
    canvasBg: '#0E1014',
    cardBg: '#161920',
    cardBorder: '#262B36',
    divider: '#222731',
    textPrimary: '#F3F5F8',
    textSecondary: '#9CA4B4',
    textMuted: '#687182',
    leftRightLabel: '#8892A4',
    photoBg: '#1E222B',
    photoBorder: '#2E3442',
    trackBg: '#282D38',
    trackCenterTick: '#4C5568',
    leftFill: '#60A5FA',
    rightFill: '#818CF8',
    accent: '#60A5FA',
    thumbBg: '#161920',
    thumbBorder: '#60A5FA',
    thumbIcon: '#93C5FD',
    commentBg: '#1B1F28',
    commentBorder: '#2B313E',
  },
};

export const TOTAL_MEMBERS = 7;

export const FIXED_CHART_TITLE = '웢페스 왼른취향표';

export const DEFAULT_MEMBER_NAMES = [
  '건호',
  '유민',
  '제이든',
  '민제',
  '마사미',
  '현빈',
  '온',
] as const;

export function createEmptyMembers(): MemberEntry[] {
  return Array.from({ length: TOTAL_MEMBERS }, (_, index) => ({
    id: `member-${index + 1}`,
    name: DEFAULT_MEMBER_NAMES[index] ?? '',
    photoDataUrl: null,
    value: 50,
    comment: '',
  }));
}

export function createDefaultChartState(): ChartState {
  return {
    title: FIXED_CHART_TITLE,
    subtitle: '',
    otp: '',
    themeId: 'dustyRose',
    gaugeStyle: 'dot',
    showNumbers: true,
    showPercentage: true,
    showCenterTick: false,
    members: createEmptyMembers(),
  };
}
