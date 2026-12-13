import React, { useState } from 'react';
import { Job, Student, Role, BadgeItem } from '../types';
import { Award, Coins, BookOpen, Sparkles, Sun, Globe, Bookmark, CheckCircle, UserPlus, Plus, Pencil, Trash2, Check, X } from 'lucide-react';

interface JobsViewProps {
  jobs: Job[];
  badges: BadgeItem[];
  students: Student[];
  currentStudent: Student | null;
  role: Role;
  onApplyJob: (jobId: string, studentId: string) => void;
  onAssignJob: (jobId: string, studentId: string | null) => void;
  onAddJob: (job: Omit<Job, 'id' | 'assignedStudentId' | 'applicants'>) => void;
  onUpdateJob: (jobId: string, updated: Partial<Job>) => void;
  onDeleteJob: (jobId: string) => void;
  onAddBadge: (studentId: string, badgeName: string) => void;
  onRemoveBadge: (studentId: string, badgeName: string) => void;
}

const JOB_ICON_OPTIONS = [
  { value: 'Coins', label: '포인트·총무' },
  { value: 'BookOpen', label: '기록·학습' },
  { value: 'Sparkles', label: '환경·미화' },
  { value: 'Sun', label: '도우미·활동' },
  { value: 'Globe', label: '소통·홍보' },
  { value: 'Bookmark', label: '도서·자료' },
  { value: 'Award', label: '기타 역할' },
];

export const JobsView: React.FC<JobsViewProps> = ({
  jobs,
  badges,
  students,
  currentStudent,
  role,
  onApplyJob,
  onAssignJob,
  onAddJob,
  onUpdateJob,
  onDeleteJob,
  onAddBadge,
  onRemoveBadge,
}) => {
  // Add Job form
  const [showAddJob, setShowAddJob] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState('Award');

  // Edit Job form
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editIcon, setEditIcon] = useState('Award');

  // Custom badge inputs per student
  const [badgeInputs, setBadgeInputs] = useState<Record<string, string>>({});

  const getJobIcon = (iconName: string) => {
    switch (iconName) {
      case 'Coins': return <Coins className="w-6 h-6 text-amber-600" />;
      case 'BookOpen': return <BookOpen className="w-6 h-6 text-blue-600" />;
      case 'Sparkles': return <Sparkles className="w-6 h-6 text-emerald-600" />;
      case 'Sun': return <Sun className="w-6 h-6 text-amber-500" />;
      case 'Globe': return <Globe className="w-6 h-6 text-indigo-600" />;
      case 'Bookmark': return <Bookmark className="w-6 h-6 text-purple-600" />;
      default: return <Award className="w-6 h-6 text-yellow-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 text-slate-900 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs font-black px-3 py-1 rounded-full border border-amber-200 mb-2">
            <Award className="w-3.5 h-3.5" />
            1인 1역 학급 역할 배정
          </div>
          <h2 className="text-2xl font-black text-slate-900">1인 1역 역할 및 칭찬 배지</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            모든 학생이 평등하게 학급 역할을 맡아 책임감을 기릅니다. 선생님 화면에서 역할을 자유롭게 추가·수정할 수 있습니다.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-slate-50 px-4 py-3 rounded-2xl border border-slate-200 text-center">
            <div className="text-xs text-slate-500 font-bold">역할 배정 현황</div>
            <div className="text-xl font-black text-slate-900">
              {jobs.filter((j) => j.assignedStudentId).length} / {jobs.length}명
            </div>
          </div>
          {role === 'teacher' && (
            <button
              onClick={() => setShowAddJob(!showAddJob)}
              className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-4 py-3 rounded-2xl flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> 새 역할 추가
            </button>
          )}
        </div>
      </div>

      {/* Add Role Form (Teacher Only) */}
      {role === 'teacher' && showAddJob && (
        <div className="bg-white rounded-3xl p-5 border-2 border-amber-300 shadow-md space-y-3">
          <div className="text-sm font-black text-slate-900">새 1인 1역 역할 만들기 (선생님 전용)</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <input
              type="text"
              placeholder="역할 이름 (예: 급식도우미)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <input
              type="text"
              placeholder="소속 부서 (예: 생활부)"
              value={newDepartment}
              onChange={(e) => setNewDepartment(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <select
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none"
            >
              {JOB_ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="하는 일 설명 (예: 급식 지도 및 잔반 확인)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowAddJob(false)}
              className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-black"
            >
              취소
            </button>
            <button
              onClick={() => {
                if (!newTitle.trim()) return;
                onAddJob({
                  title: newTitle.trim(),
                  department: newDepartment.trim() || '학급자치부',
                  description: newDesc.trim() || '학급을 위한 소중한 역할 수행',
                  icon: newIcon,
                });
                setNewTitle('');
                setNewDepartment('');
                setNewDesc('');
                setNewIcon('Award');
                setShowAddJob(false);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-xs"
            >
              역할 등록
            </button>
          </div>
        </div>
      )}

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobs.map((job) => {
          const assignedStudent = students.find((s) => s.id === job.assignedStudentId);
          const hasApplied = Boolean(currentStudent && job.applicants.includes(currentStudent.id));
          const isEditing = editingJobId === job.id;

          if (isEditing && role === 'teacher') {
            return (
              <div key={job.id} className="bg-amber-50/70 rounded-3xl p-5 border-2 border-amber-300 shadow-md space-y-2.5">
                <div className="text-xs font-black text-amber-900">역할 내용 수정</div>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="역할 이름"
                  className="w-full bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    placeholder="소속 부서"
                    className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                  />
                  <select
                    value={editIcon}
                    onChange={(e) => setEditIcon(e.target.value)}
                    className="bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900"
                  >
                    {JOB_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={2}
                  placeholder="역할 설명"
                  className="w-full bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 resize-none"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={() => setEditingJobId(null)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-black flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> 취소
                  </button>
                  <button
                    onClick={() => {
                      if (!editTitle.trim()) return;
                      onUpdateJob(job.id, {
                        title: editTitle.trim(),
                        department: editDepartment.trim() || '학급자치부',
                        description: editDesc.trim(),
                        icon: editIcon,
                      });
                      setEditingJobId(null);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> 저장
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={job.id}
              className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 flex flex-col justify-between relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center shadow-sm">
                    {getJobIcon(job.icon)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-black border border-pink-200">
                      {job.department}
                    </span>
                    {role === 'teacher' && (
                      <>
                        <button
                          onClick={() => {
                            setEditingJobId(job.id);
                            setEditTitle(job.title);
                            setEditDepartment(job.department);
                            setEditDesc(job.description);
                            setEditIcon(job.icon);
                          }}
                          className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700"
                          title="역할 수정"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteJob(job.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500"
                          title="역할 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <h3 className="text-xl font-black text-purple-900 mb-1">{job.title}</h3>
                <p className="text-xs text-purple-700 leading-relaxed mb-4 font-medium">{job.description}</p>

                {/* Assigned Status */}
                <div className="bg-purple-50/80 p-3.5 rounded-2xl border border-purple-100 space-y-2 mb-4">
                  <div className="text-[11px] text-purple-500 font-black uppercase tracking-wider">현재 담당 학생</div>
                  {assignedStudent ? (
                    <div className="flex items-center justify-between gap-2 text-purple-950 font-black text-sm">
                      <div className="flex items-center gap-2">
                        <span className="bg-pink-500 text-white px-2 py-0.5 rounded text-xs shadow-sm">
                          {assignedStudent.studentNo}번
                        </span>
                        <span>{assignedStudent.name}</span>
                        <span className="text-xs text-purple-500 font-normal">({assignedStudent.nickname})</span>
                      </div>
                      {role === 'teacher' && (
                        <button
                          onClick={() => onAssignJob(job.id, null)}
                          className="text-[11px] text-rose-500 hover:underline font-bold"
                        >
                          해제
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-pink-600 italic font-bold">미배정 (지원 가능)</div>
                  )}
                </div>

                {/* Applicants Count */}
                <div className="text-xs text-purple-600 mb-4 font-bold">
                  지원자 수: <strong className="text-pink-600">{job.applicants.length}명</strong>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-purple-100">
                {role === 'student' && currentStudent && (
                  <button
                    onClick={() => onApplyJob(job.id, currentStudent.id)}
                    disabled={hasApplied || job.assignedStudentId === currentStudent.id}
                    className={`w-full py-2.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-sm ${
                      job.assignedStudentId === currentStudent.id
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-300 cursor-default'
                        : hasApplied
                        ? 'bg-pink-100 text-pink-700 border border-pink-300 cursor-default'
                        : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-400 hover:to-purple-500 shadow'
                    }`}
                  >
                    {job.assignedStudentId === currentStudent.id ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        내가 맡은 역할
                      </>
                    ) : hasApplied ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-pink-600" />
                        지원 완료됨
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        이 역할 지원하기
                      </>
                    )}
                  </button>
                )}

                {role === 'teacher' && (
                  <div className="flex gap-2">
                    <select
                      value={job.assignedStudentId || ''}
                      onChange={(e) => {
                        onAssignJob(job.id, e.target.value || null);
                      }}
                      className="w-full bg-purple-50 border border-purple-300 text-purple-900 text-xs rounded-xl px-3 py-2 font-black focus:outline-none"
                    >
                      <option value="">미배정 (선생님 배정하기...)</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.studentNo}번 {s.name} ({s.nickname})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Student Badges Showcase Section */}
      <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-pink-500" />
            <h3 className="font-black text-lg text-purple-900">학생 칭찬 배지 현황판</h3>
          </div>
          <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-black">
            우수 활동 포상
          </span>
        </div>

        {students.length === 0 ? (
          <div className="text-center py-8 text-xs text-purple-400 font-medium bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
            아직 등록된 학생이 없습니다. 선생님 관리실에서 학생을 추가해주세요.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {students.map((s) => (
              <div key={s.id} className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs bg-pink-500 text-white font-black px-2 py-0.5 rounded shadow-sm">
                      {s.studentNo}번
                    </span>
                    <span className="text-xs text-purple-900 font-black">{s.name} ({s.nickname})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 my-3">
                    {s.badges.length > 0 ? (
                      s.badges.map((b, idx) => (
                        <span key={idx} className="bg-white text-pink-600 border border-pink-200 text-[10px] px-2 py-0.5 rounded-full font-black flex items-center gap-1 shadow-xs">
                          ✨ {b}
                          {role === 'teacher' && (
                            <button
                              onClick={() => onRemoveBadge(s.id, b)}
                              className="text-rose-400 hover:text-rose-600 ml-0.5"
                              title="배지 회수"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-purple-400 italic">획득한 배지 없음</span>
                    )}
                  </div>
                </div>

                {role === 'teacher' && (
                  <div className="mt-3 pt-2 border-t border-purple-200 space-y-1.5">
                    {badges.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            onAddBadge(s.id, e.target.value);
                            e.target.value = '';
                          }
                        }}
                        className="w-full bg-white border border-purple-200 rounded-xl px-2.5 py-1.5 text-[11px] text-purple-900 font-bold focus:outline-none"
                      >
                        <option value="" disabled>도감 배지 빠르게 부여...</option>
                        {badges.map((b) => (
                          <option key={b.id} value={b.name}>
                            {b.icon} {b.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="직접 배지 입력"
                        value={badgeInputs[s.id] || ''}
                        onChange={(e) => setBadgeInputs({ ...badgeInputs, [s.id]: e.target.value })}
                        className="w-full bg-white border border-purple-300 rounded-xl px-2.5 py-1.5 text-xs text-purple-900 font-bold focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const val = (badgeInputs[s.id] || '').trim();
                          if (val) {
                            onAddBadge(s.id, val);
                            setBadgeInputs({ ...badgeInputs, [s.id]: '' });
                          }
                        }}
                        className="bg-pink-500 hover:bg-pink-400 text-white font-black text-xs px-3 py-1.5 rounded-xl shadow whitespace-nowrap"
                      >
                        부여
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
