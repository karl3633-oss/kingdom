export type Role = 'teacher' | 'student';

export interface Student {
  id: string;
  studentNo: number;
  name: string;
  nickname: string;
  gold: number;
  savings: number;
  jobId: string | null;
  badges: string[];
  xp: number;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  description: string;
  icon: string;
  assignedStudentId: string | null;
  applicants: string[]; // studentIds
}

export interface MarketItem {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: 'privilege' | 'goods' | 'event';
  icon: string;
}

export interface Law {
  id: string;
  category: 'constitution' | 'rule' | 'custom';
  title: string;
  content: string;
  proposedBy: string;
  votesYes: number;
  votesNo: number;
  status: 'active' | 'pending' | 'rejected';
}

export interface Petition {
  id: string;
  title: string;
  content: string;
  author: string;
  isAnonymous: boolean;
  status: 'review' | 'approved' | 'rejected';
  response?: string;
  createdAt: string;
}

export interface Quest {
  id: string;
  title: string;
  rewardGold: number;
  rewardXp: number;
  type: 'daily' | 'weekly' | 'class';
  completed: boolean;
  participants: string[]; // studentIds who completed
}

export interface BadgeItem {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export interface Chronicle {
  id: string;
  chapter: string;
  title: string;
  date: string;
  description: string;
  icon: string;
}

export interface Expedition {
  id: string;
  title: string;
  goalName: string;
  currentCount: number;
  targetCount: number;
  rewardDesc: string;
  isCompleted: boolean;
}

export interface KingdomInfo {
  name: string;
  slogan: string;
  notice?: string;
  castleLevel: number; // 1: 새싹 교실, 2: 성장 교실, 3: 우수 교실, 4: 최우수 학급
  castleExp: number;
  castleMaxExp: number;
  treasuryGold: number; // 학급 공금
  kingType: 'constitution' | 'teacher';
  kingName: string;
}

export interface ClassTemplateBundle {
  version: number;
  exportedAt: string;
  kingdom: Pick<KingdomInfo, 'name' | 'slogan' | 'notice' | 'castleMaxExp' | 'kingType' | 'kingName'>;
  jobs: Array<Pick<Job, 'title' | 'department' | 'description' | 'icon'>>;
  marketItems: Array<Pick<MarketItem, 'name' | 'description' | 'price' | 'stock' | 'category' | 'icon'>>;
  quests: Array<Pick<Quest, 'title' | 'rewardGold' | 'rewardXp' | 'type'>>;
  expeditions: Array<Pick<Expedition, 'title' | 'goalName' | 'targetCount' | 'rewardDesc'>>;
  badges: Array<Pick<BadgeItem, 'name' | 'desc' | 'icon'>>;
  laws: Array<Pick<Law, 'category' | 'title' | 'content' | 'proposedBy'>>;
}
