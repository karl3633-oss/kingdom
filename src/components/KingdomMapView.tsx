import React, { useState } from 'react';
import { KingdomInfo, Student } from '../types';
import { Castle, Award, Coins, Scale, Sparkles, Compass, MapPin, ChevronRight } from 'lucide-react';

interface KingdomMapViewProps {
  kingdom: KingdomInfo;
  students: Student[];
  onSelectZone: (zone: 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests') => void;
}

interface BuildingInfo {
  id: 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests';
  name: string;
  engName: string;
  tag: string;
  desc: string;
  icon: any;
  color: string;
  glowColor: string;
  style: { top?: string; bottom?: string; left?: string; right?: string };
}

export const KingdomMapView: React.FC<KingdomMapViewProps> = ({
  kingdom,
  students,
  onSelectZone,
}) => {
  const castleLevelNames = ['새싹 교실', '성장 교실', '우수 교실', '최우수 학급'];
  const [hoveredBuilding, setHoveredBuilding] = useState<BuildingInfo | null>(null);

  const buildings: BuildingInfo[] = [
    {
      id: 'dashboard',
      name: '우리 반 교실',
      engName: 'CLASSROOM (본관)',
      tag: '학급 성장 & 일지',
      desc: '우리 반 모두의 협동으로 학급을 성장시키고 추억을 기록하는 교실입니다.',
      icon: Castle,
      color: 'bg-pink-500 text-white',
      glowColor: 'shadow-[0_0_25px_rgba(244,114,182,0.9)] border-pink-200',
      style: { top: '25%', right: '35%' },
    },
    {
      id: 'jobs',
      name: '1인 1역 게시판',
      engName: 'CLASS ROLES (역할 배정)',
      tag: '학급 역할 & 칭찬 배지',
      desc: '모든 학생이 평등하게 회계부장, 환경미화부장 등 역할을 맡고 배지를 받는 공간입니다.',
      icon: Award,
      color: 'bg-blue-500 text-white',
      glowColor: 'shadow-[0_0_25px_rgba(96,165,250,0.9)] border-blue-200',
      style: { top: '48%', right: '48%' },
    },
    {
      id: 'economy',
      name: '학급 매점 & 저축통장',
      engName: 'CLASS STORE (저축 & 매점)',
      tag: '학급 포인트 & 쿠폰 매점',
      desc: '모은 포인트를 저축하고 이자를 받으며, 자리 바꾸기권 등 쿠폰을 교환하는 매점입니다.',
      icon: Coins,
      color: 'bg-emerald-500 text-white',
      glowColor: 'shadow-[0_0_25px_rgba(52,211,153,0.9)] border-emerald-200',
      style: { bottom: '25%', left: '22%' },
    },
    {
      id: 'laws',
      name: '학급 회의실',
      engName: 'CLASS COUNCIL (자치회)',
      tag: '학급 규칙 & 건의함',
      desc: '우리 반 규칙을 정하고, 찬반 투표와 마음의 소리 건의함을 운영하는 공간입니다.',
      icon: Scale,
      color: 'bg-amber-500 text-white',
      glowColor: 'shadow-[0_0_25px_rgba(251,191,36,0.9)] border-amber-200',
      style: { bottom: '25%', right: '28%' },
    },
    {
      id: 'quests',
      name: '오늘의 미션실',
      engName: 'MISSION BOARD (도전 과제)',
      tag: '일일·주간 미션 & 칭찬 도감',
      desc: '친구 칭찬하기, 독서 기록 등 학급 미션을 완료하고 포인트를 얻는 공간입니다.',
      icon: Sparkles,
      color: 'bg-purple-500 text-white',
      glowColor: 'shadow-[0_0_25px_rgba(216,180,254,0.9)] border-purple-200',
      style: { top: '35%', left: '25%' },
    },
  ];

  return (
    <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-purple-300 bg-gradient-to-br from-sky-100 via-purple-50 to-pink-100 min-h-[82vh] flex flex-col justify-between p-4 md:p-8">
      {/* Background Cute Pastel Map Image */}
      <div className="absolute inset-0 z-0 opacity-95">
        <img 
          src="/src/assets/images/cute_fantasy_map_1797138651384.jpg" 
          alt="우리 반 학교 맵" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-900/15 via-transparent to-sky-900/10"></div>
      </div>

      {/* Top Header Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 bg-white/90 backdrop-blur-md p-4 md:p-5 rounded-2xl border-2 border-purple-200 shadow-lg text-purple-950">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-400 to-purple-500 text-white flex items-center justify-center font-black shadow-md">
            <Compass className="w-6 h-6 animate-spin text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-purple-900 tracking-wide">🏫 {kingdom.name} 전체 맵</h2>
            <p className="text-xs text-purple-700 font-medium">건물 위에 마우스를 올리면 안내가 나타나고, 클릭하면 바로 이동합니다!</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-black text-purple-900 bg-purple-100/90 px-4 py-2 rounded-xl border border-purple-300 shadow-sm">
          <span>🏫 학급 단계: {kingdom.castleLevel}단계 ({castleLevelNames[kingdom.castleLevel - 1]})</span>
          <span>👥 전체 학생: {students.length}명</span>
        </div>
      </div>

      {/* Interactive Building Hotspots Overlaid on Cute Map */}
      <div className="relative z-10 flex-1 min-h-[480px] my-6">
        {buildings.map((b) => {
          const Icon = b.icon;
          const isHovered = hoveredBuilding?.id === b.id;

          return (
            <div
              key={b.id}
              style={b.style}
              onMouseEnter={() => setHoveredBuilding(b)}
              onMouseLeave={() => setHoveredBuilding(null)}
              onClick={() => onSelectZone(b.id)}
              className="absolute group cursor-pointer transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 hover:scale-125 z-20"
            >
              <div className="relative flex flex-col items-center">
                {/* Floating Tooltip Card on Hover */}
                {isHovered && (
                  <div className="absolute -top-16 bg-white/95 backdrop-blur-md border-2 border-pink-300 px-4 py-2 rounded-2xl shadow-2xl text-purple-950 whitespace-nowrap z-30 animate-in fade-in slide-in-from-bottom-2 duration-150 pointer-events-none">
                    <div className="text-[10px] text-pink-600 font-black">{b.tag}</div>
                    <div className="text-sm font-black text-purple-950 flex items-center gap-1">
                      {b.name} <ChevronRight className="w-3.5 h-3.5 text-pink-500" />
                    </div>
                  </div>
                )}

                {/* Glowing Border Pin Icon */}
                <div className={`w-12 h-12 rounded-full border-3 ${b.glowColor} ${b.color} flex items-center justify-center shadow-xl transition-all animate-pulse`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="mt-1 bg-purple-950/80 text-yellow-200 text-[11px] font-black px-2.5 py-0.5 rounded-full border border-purple-300 shadow backdrop-blur-sm">
                  {b.name}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Quick Access Legend */}
      <div className="relative z-10 bg-white/90 backdrop-blur-md p-4 rounded-2xl border-2 border-purple-200 flex flex-wrap items-center justify-between gap-3 text-xs text-purple-950 shadow-lg">
        <div className="font-extrabold flex items-center gap-2 text-purple-900">
          <Sparkles className="w-4 h-4 text-pink-500" />
          <span>학급 맵 안내: 원하는 장소를 클릭하면 해당 학급 활동 화면으로 이동합니다!</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {buildings.map((b) => (
            <button
              key={b.id}
              onClick={() => onSelectZone(b.id)}
              className="bg-purple-100 hover:bg-gradient-to-r hover:from-pink-500 hover:to-purple-500 hover:text-white text-purple-900 border border-purple-300 px-3 py-1.5 rounded-xl font-black transition shadow-sm"
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
