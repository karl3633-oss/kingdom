import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Job, KingdomInfo, Role, Student } from '../types';
import { createPlaza, Plaza } from '../village/plaza';
import { PlaceId, PLACES } from '../village/world';
import { VillagerInfo } from '../village/villager';

interface VillagePlazaProps {
  kingdom: KingdomInfo;
  students: Student[];
  jobs: Job[];
  currentStudent: Student | null;
  role: Role;
  onSelectZone: (zone: PlaceId) => void;
}

const TEACHER: VillagerInfo = { id: 'teacher', name: '선생님', line: '', hasRole: false, isTeacher: true };
const GREETINGS = ['안녕! 오늘도 반가워.', '같이 산책할래?', '오늘 미션 했어?', '나무가 쑥쑥 크고 있어!'];

const endsWithConsonant = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 !== 0;
};

const toVillager = (s: Student, jobs: Job[], index: number): VillagerInfo => {
  const job = jobs.find((j) => j.assignedStudentId === s.id);
  const badge = s.badges[s.badges.length - 1];
  return {
    id: s.id,
    name: s.nickname || s.name,
    hasRole: Boolean(job),
    line: job
      ? `안녕! 나는 ${job.title}${endsWithConsonant(job.title) ? '이야' : '야'}.`
      : badge
      ? `나 ${badge} 배지 받았어!`
      : GREETINGS[index % GREETINGS.length],
  };
};

const VillagePlaza: React.FC<VillagePlazaProps> = ({ kingdom, students, jobs, currentStudent, role, onSelectZone }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const plazaRef = useRef<Plaza | null>(null);
  const enterRef = useRef(onSelectZone);
  enterRef.current = onSelectZone;

  const [near, setNear] = useState<PlaceId | null>(null);
  const [hasMoved, setHasMoved] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!stageRef.current || !bubbleRef.current) return;
    try {
      plazaRef.current = createPlaza({
        container: stageRef.current,
        bubble: bubbleRef.current,
        calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onNear: setNear,
        onEnter: (place) => enterRef.current(place),
        onFirstMove: () => setHasMoved(true),
      });
    } catch {
      setFailed(true); // no WebGL on this device
    }
    return () => {
      plazaRef.current?.dispose();
      plazaRef.current = null;
    };
  }, []);

  const people = useMemo(() => {
    const me = role === 'student' ? currentStudent : null;
    const villagers = students.map((s, i) => toVillager(s, jobs, i));
    const mine = villagers.find((v) => v.id === me?.id);
    return { me: mine ?? TEACHER, others: villagers.filter((v) => v !== mine) };
  }, [students, jobs, currentStudent, role]);

  useEffect(() => {
    plazaRef.current?.setPeople(people.me, people.others);
  }, [people]);

  useEffect(() => {
    plazaRef.current?.setGrowth(kingdom.castleLevel, kingdom.castleExp / Math.max(1, kingdom.castleMaxExp));
  }, [kingdom.castleLevel, kingdom.castleExp, kingdom.castleMaxExp]);

  const nearPlace = PLACES.find((p) => p.id === near);

  if (failed) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 p-6 text-center">
        <p className="font-bold text-slate-700">이 기기에서는 3D 광장을 열 수 없어요. 갈 곳을 바로 골라 주세요.</p>
        <div className="flex flex-wrap justify-center gap-2">
          {PLACES.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectZone(p.id)}
              className="village-sign px-5 py-3 text-lg"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-[420px] md:min-h-[540px] overflow-hidden bg-[#BFE4F2]">
      <div ref={stageRef} className="absolute inset-0" />

      <div
        ref={bubbleRef}
        aria-hidden="true"
        className="village-bubble absolute left-0 top-0 pointer-events-none opacity-0"
      />

      <div className="absolute inset-x-0 bottom-6 flex justify-center px-4 pointer-events-none">
        {nearPlace ? (
          <button
            onClick={() => onSelectZone(nearPlace.id)}
            className="village-sign pointer-events-auto px-7 py-3.5 text-xl"
          >
            {nearPlace.name} 들어가기
          </button>
        ) : (
          !hasMoved && (
            <p className="rounded-2xl bg-white/90 px-5 py-3 text-center text-sm font-bold text-slate-900">
              {students.length === 0
                ? '학생이 참여 코드로 들어오면 광장에 주민으로 나타나요.'
                : '걷고 싶은 곳을 누르거나 방향키로 움직여 보세요. 건물을 누르면 들어가요.'}
            </p>
          )
        )}
      </div>
    </div>
  );
};

export default VillagePlaza;
