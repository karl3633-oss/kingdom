import { Student, Job, MarketItem, Law, Petition, Quest, Chronicle, Expedition, KingdomInfo, BadgeItem } from '../types';

export const initialKingdomInfo: KingdomInfo = {
  name: '우리 반 학급 홈',
  slogan: '함께 배우고 서로 존중하는 행복한 우리 교실',
  notice: '우리 반 친구들, 이번 주 목표를 확인하고 서로 배려하며 즐거운 학교 생활을 만들어가요!',
  castleLevel: 1, // 새싹 교실부터 시작
  castleExp: 0,
  castleMaxExp: 300,
  treasuryGold: 0,
  kingType: 'constitution',
  kingName: '우리 반 학급 자치회',
};

export const initialStudents: Student[] = [];

export const initialJobs: Job[] = [
  { id: 'j1', title: '학급 회계부장', department: '총무부', description: '학급 포인트 및 공금 장부 관리', icon: 'Coins', assignedStudentId: null, applicants: [] },
  { id: 'j2', title: '학급 서기', department: '기록부', description: '학급 일지 작성 및 회의록 정리', icon: 'BookOpen', assignedStudentId: null, applicants: [] },
  { id: 'j3', title: '환경미화부장', department: '환경부', description: '교실 청결 및 분리수거 관리', icon: 'Sparkles', assignedStudentId: null, applicants: [] },
  { id: 'j4', title: '학습도우미', department: '학습부', description: '수업 준비물 알림 및 칠판 정리', icon: 'Sun', assignedStudentId: null, applicants: [] },
  { id: 'j5', title: '소통부장', department: '홍보부', description: '가정통신문 배부 및 전달 사항 안내', icon: 'Globe', assignedStudentId: null, applicants: [] },
  { id: 'j6', title: '도서부장', department: '도서부', description: '학급 문고 도서 정리 및 대출 관리', icon: 'Bookmark', assignedStudentId: null, applicants: [] },
];

export const initialMarketItems: MarketItem[] = [
  { id: 'm1', name: '자리 바꾸기 우선권', description: '자리 배치 시 원하는 자리를 먼저 고를 수 있는 쿠폰 (1회)', price: 300, stock: 5, category: 'privilege', icon: 'Move' },
  { id: 'm2', name: '급식 먼저 먹기권', description: '점심시간에 급식 줄 맨 앞으로 갈 수 있는 쿠폰', price: 200, stock: 10, category: 'privilege', icon: 'Utensils' },
  { id: 'm3', name: '선생님과 점심 식사권', description: '담임선생님 및 친한 친구 1명과 함께하는 점심 시간', price: 500, stock: 2, category: 'privilege', icon: 'Heart' },
  { id: 'm4', name: '쉬는시간 10분 자유 휴식권', description: '쉬는 시간 동안 조용히 휴식할 수 있는 쿠폰', price: 150, stock: 8, category: 'goods', icon: 'Coffee' },
  { id: 'm5', name: '학급 영화 감상 투표 2표권', description: '학급 영화의 날 영화 선정 투표에서 2표 행사', price: 250, stock: 10, category: 'goods', icon: 'Film' },
];

export const initialLaws: Law[] = [];

export const initialPetitions: Petition[] = [];

export const initialQuests: Quest[] = [
  { id: 'q1', title: '오늘 친구 3명에게 진심 어린 칭찬 건네기', rewardGold: 50, rewardXp: 20, type: 'daily', completed: false, participants: [] },
  { id: 'q2', title: '수업 시작 2분 전 바른 자세로 준비 완료하기', rewardGold: 30, rewardXp: 15, type: 'daily', completed: false, participants: [] },
  { id: 'q3', title: '학급 문고 책 1권 읽고 한 줄 감상문 남기기', rewardGold: 100, rewardXp: 50, type: 'weekly', completed: false, participants: [] },
  { id: 'q4', title: '분리수거 및 교실 정돈 도우미 활동하기', rewardGold: 80, rewardXp: 40, type: 'weekly', completed: false, participants: [] },
];

export const initialBadges: BadgeItem[] = [
  { id: 'b1', name: '독서왕', desc: '책 30권 완독', icon: '📚' },
  { id: 'b2', name: '정리정돈왕', desc: '청소 및 분리수거 모범', icon: '✨' },
  { id: 'b3', name: '배려천사', desc: '친구 돕기 및 칭찬 실천', icon: '💛' },
  { id: 'b4', name: '저축왕', desc: '학급 저축통장 목표 달성', icon: '💰' },
  { id: 'b5', name: '기록왕', desc: '학급 일지·회의록 정리', icon: '🖋️' },
  { id: 'b6', name: '열공왕', desc: '성실한 수업 태도와 성장', icon: '⭐' },
];

export const initialChronicles: Chronicle[] = [];

export const initialExpeditions: Expedition[] = [
  { id: 'e1', title: '수행평가 90점 이상 도전', goalName: '수행평가 90점 이상 학생 20명 달성하기', currentCount: 0, targetCount: 20, rewardDesc: '학급 영화 감상의 날 + 전원 200 포인트', isCompleted: false },
  { id: 'e2', title: '한 달간 지각 0회 챌린지', goalName: '전원 지각 없는 등교 20일 달성', currentCount: 0, targetCount: 20, rewardDesc: '학급 매점 특별 할인 + 간식 파티', isCompleted: false },
];
