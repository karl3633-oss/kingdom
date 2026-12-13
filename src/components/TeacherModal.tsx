import React, { useState, useEffect, useRef } from 'react';
import { Student, KingdomInfo, ClassTemplateBundle } from '../types';
import { X, Shield, Plus, Trash2, KeyRound, RotateCcw, Download, Upload, RefreshCw, Copy, Check } from 'lucide-react';

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  joinCode: string;
  students: Student[];
  kingdom: KingdomInfo;
  onUpdateKingdom: (updated: Partial<KingdomInfo>) => void;
  onAddGoldToAll: (amount: number) => void;
  onAddGoldToStudent: (studentId: string, amount: number) => void;
  onAddStudent: (name: string, nickname: string, studentNo: number) => void;
  onDeleteStudent: (studentId: string) => void;
  onExportTemplate: () => ClassTemplateBundle;
  onImportTemplate: (bundle: ClassTemplateBundle) => void;
  onStartNewClassKeepSettings: () => void;
  onResetAll: () => void;
}

export const TeacherModal: React.FC<TeacherModalProps> = ({
  isOpen,
  onClose,
  joinCode,
  students,
  kingdom,
  onUpdateKingdom,
  onAddGoldToAll,
  onAddGoldToStudent,
  onAddStudent,
  onDeleteStudent,
  onExportTemplate,
  onImportTemplate,
  onStartNewClassKeepSettings,
  onResetAll,
}) => {
  // Local draft state for class settings (saves on button click, never per keystroke!)
  const [nameDraft, setNameDraft] = useState(kingdom.name);
  const [sloganDraft, setSloganDraft] = useState(kingdom.slogan);
  const [maxExpDraft, setMaxExpDraft] = useState(String(kingdom.castleMaxExp));
  const [infoSaved, setInfoSaved] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);

  const [allGoldAmount, setAllGoldAmount] = useState('100');
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [individualGoldAmount, setIndividualGoldAmount] = useState('50');

  // New Student state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentNickname, setNewStudentNickname] = useState('');
  const [newStudentNo, setNewStudentNo] = useState(students.length + 1);

  // Password change state
  const [newPin, setNewPin] = useState('');
  const [pinSuccess, setPinSuccess] = useState(false);

  // Template import/export feedback
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [templateMessage, setTemplateMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New class (keep settings) confirmation
  const [confirmNewClass, setConfirmNewClass] = useState(false);

  // Full reset confirmation state
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNameDraft(kingdom.name);
      setSloganDraft(kingdom.slogan);
      setMaxExpDraft(String(kingdom.castleMaxExp));
      setNewStudentNo(students.length + 1);
    }
  }, [isOpen, kingdom.name, kingdom.slogan, kingdom.castleMaxExp, students.length]);

  if (!isOpen) return null;

  const effectiveSelectedStudentId =
    students.some((s) => s.id === selectedStudentId) ? selectedStudentId : (students[0]?.id || '');

  const handleDownloadTemplate = () => {
    const bundle = onExportTemplate();
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (kingdom.name || 'class').replace(/[^\w가-힣-]+/g, '_');
    link.href = url;
    link.download = `${safeName}_학급설정_템플릿.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setTemplateMessage({ type: 'ok', text: '학급 설정 템플릿 파일이 저장되었습니다! (학생 개인정보 제외)' });
    setTimeout(() => setTemplateMessage(null), 3500);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.kingdom || !Array.isArray(parsed.jobs)) {
          throw new Error('올바른 학급 설정 템플릿 파일이 아닙니다.');
        }
        onImportTemplate(parsed as ClassTemplateBundle);
        setTemplateMessage({ type: 'ok', text: '설정 템플릿을 성공적으로 불러와 클라우드에 반영했습니다!' });
        setTimeout(() => setTemplateMessage(null), 3500);
      } catch {
        setTemplateMessage({ type: 'err', text: '파일 형식이 올바르지 않습니다. 이 사이트에서 저장한 설정(.json) 파일을 선택해주세요.' });
        setTimeout(() => setTemplateMessage(null), 4000);
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-purple-950/40 backdrop-blur-sm p-4">
      <div className="bg-white border-4 border-amber-400 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl text-purple-950 space-y-6">
        <div className="flex items-center justify-between border-b border-purple-100 pb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-amber-600" />
            <h3 className="text-xl font-black text-purple-900">선생님 관리실 (학급 관리)</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 hover:bg-purple-200 font-bold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Join Code Banner for Students */}
        {joinCode && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black text-amber-900">학생 입장용 학급 참여 코드</div>
              <p className="text-xs text-amber-800 font-medium">
                학생들이 구글 로그인 후 아래 6자리 코드를 입력하면 자동으로 우리 반에 입장됩니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-white border-2 border-amber-300 text-slate-900 font-mono text-lg font-black tracking-widest px-4 py-1.5 rounded-xl">
                {joinCode}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(joinCode).catch(() => {});
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-3 py-2 rounded-xl flex items-center gap-1 shadow-xs"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? '복사됨' : '복사'}
              </button>
            </div>
          </div>
        )}

        {/* Section 1: Class Settings & Password Change */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 space-y-3 shadow-sm">
            <h4 className="font-black text-sm text-purple-900">학급 기본 정보 설정</h4>
            <div className="space-y-2">
              <div>
                <label className="text-xs text-purple-600 font-black block mb-1">학급 이름</label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-purple-600 font-black block mb-1">급훈 (학급 슬로건)</label>
                <input
                  type="text"
                  value={sloganDraft}
                  onChange={(e) => setSloganDraft(e.target.value)}
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-purple-600 font-black block mb-1">현재 단계 목표 성장 점수 (점)</label>
                <input
                  type="number"
                  min={50}
                  value={maxExpDraft}
                  onChange={(e) => setMaxExpDraft(e.target.value)}
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                {infoSaved ? (
                  <span className="text-xs text-emerald-600 font-black">저장되었습니다!</span>
                ) : (
                  <span />
                )}
                <button
                  onClick={() => {
                    onUpdateKingdom({
                      name: nameDraft.trim() || kingdom.name,
                      slogan: sloganDraft.trim(),
                      castleMaxExp: Math.max(50, Number(maxExpDraft) || 300),
                    });
                    setInfoSaved(true);
                    setTimeout(() => setInfoSaved(false), 2000);
                  }}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-4 py-1.5 rounded-xl shadow-xs"
                >
                  기본 정보 저장
                </button>
              </div>
            </div>
          </div>

          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 space-y-3 shadow-sm">
            <h4 className="font-black text-sm text-purple-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-600" /> 화면 잠금 비밀번호 변경
            </h4>
            <p className="text-xs text-purple-600 font-medium">
              교실 공용 PC에서 학생 화면 미리보기 후 선생님 화면으로 돌아올 때 사용하는 비밀번호를 변경합니다. (4~6자리)
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                maxLength={6}
                placeholder="새 비밀번호"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
              />
              <button
                onClick={() => {
                  if (newPin.trim().length >= 4) {
                    localStorage.setItem('class_kingdom_teacher_pin', newPin.trim());
                    setNewPin('');
                    setPinSuccess(true);
                    setTimeout(() => setPinSuccess(false), 2000);
                  }
                }}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2 rounded-xl whitespace-nowrap shadow"
              >
                변경
              </button>
            </div>
            {pinSuccess && <p className="text-xs text-emerald-600 font-black">비밀번호가 변경되었습니다!</p>}
          </div>
        </div>

        {/* Section 2: Student Roster Management */}
        <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 space-y-3 shadow-sm">
          <h4 className="font-black text-sm text-purple-900 flex items-center justify-between">
            <span>우리 반 학생 명단 관리 (총 {students.length}명)</span>
            <span className="text-[11px] text-purple-500 font-medium">참여 코드로 입장한 학생도 자동 표시됩니다</span>
          </h4>

          {/* Add Student Form (for students without Google accounts) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 bg-white p-3 rounded-xl border border-purple-200">
            <input
              type="number"
              value={newStudentNo}
              onChange={(e) => setNewStudentNo(Number(e.target.value))}
              placeholder="출석 번호"
              className="bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
            />
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="학생 이름 (직접 추가)"
              className="bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
            />
            <input
              type="text"
              value={newStudentNickname}
              onChange={(e) => setNewStudentNickname(e.target.value)}
              placeholder="별명 (선택 입력)"
              className="bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
            />
            <button
              onClick={() => {
                if (newStudentName.trim()) {
                  onAddStudent(
                    newStudentName.trim(),
                    newStudentNickname.trim() || `${newStudentNo}번 학생`,
                    newStudentNo
                  );
                  setNewStudentName('');
                  setNewStudentNickname('');
                  setNewStudentNo(students.length + 2);
                }
              }}
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs py-2 rounded-xl shadow flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> 학생 추가
            </button>
          </div>

          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {students.length === 0 ? (
              <div className="text-center py-4 text-xs text-purple-400 font-medium">
                등록된 학생이 없습니다. 학생들이 참여 코드로 입장하거나 위에서 직접 추가해 주세요.
              </div>
            ) : (
              students.map((s) => (
                <div key={s.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-purple-100 text-xs font-bold">
                  <div className="flex items-center gap-3">
                    <span className="bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded text-[11px]">
                      {s.studentNo}번
                    </span>
                    <span className="text-purple-950 font-black">{s.name}</span>
                    <span className="text-purple-600 font-medium">({s.nickname})</span>
                    <span className="text-pink-600 font-bold">{s.gold} P</span>
                  </div>
                  <button
                    onClick={() => onDeleteStudent(s.id)}
                    className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition"
                    title="학생 삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section 3 & 4: Points */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 space-y-3 shadow-sm">
            <h4 className="font-black text-sm text-purple-900">학급 포인트 일괄 지급</h4>
            <div className="flex gap-2">
              <input
                type="number"
                value={allGoldAmount}
                onChange={(e) => setAllGoldAmount(e.target.value)}
                className="w-28 bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
              />
              <button
                onClick={() => onAddGoldToAll(Number(allGoldAmount) || 100)}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2 rounded-xl shadow"
              >
                전체 학생에게 지급
              </button>
            </div>
          </div>

          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 space-y-3 shadow-sm">
            <h4 className="font-black text-sm text-purple-900">개별 학생 포인트 지급/차감</h4>
            <div className="flex gap-2">
              <select
                value={effectiveSelectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={students.length === 0}
                className="flex-1 bg-white border border-purple-200 rounded-xl px-2.5 py-2 text-xs text-purple-900 font-black focus:outline-none disabled:opacity-50"
              >
                {students.length === 0 ? (
                  <option value="">학생 없음</option>
                ) : (
                  students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentNo}번 {s.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="number"
                value={individualGoldAmount}
                onChange={(e) => setIndividualGoldAmount(e.target.value)}
                className="w-20 bg-white border border-purple-200 rounded-xl px-2.5 py-2 text-xs text-purple-900 font-black focus:outline-none"
                placeholder="+/-"
              />
              <button
                onClick={() => {
                  if (effectiveSelectedStudentId) {
                    onAddGoldToStudent(effectiveSelectedStudentId, Number(individualGoldAmount) || 50);
                  }
                }}
                disabled={!effectiveSelectedStudentId}
                className="bg-purple-600 hover:bg-purple-500 disabled:bg-slate-300 text-white font-black text-xs px-3 py-2 rounded-xl shadow whitespace-nowrap"
              >
                적용
              </button>
            </div>
          </div>
        </div>

        {/* Section 5: Yearly Reuse & Sharing Template */}
        <div className="bg-sky-50/80 p-4 rounded-2xl border border-sky-200 space-y-3 shadow-sm">
          <div>
            <h4 className="font-black text-sm text-sky-950">새 학년·다른 반 적용 및 설정 공유 (템플릿)</h4>
            <p className="text-xs text-sky-800 font-medium mt-0.5">
              직접 만든 공동 목표, 1인 1역, 매점 쿠폰, 미션, 배지 설정을 파일로 저장해 내년 새 반이나 다른 선생님과 공유할 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="bg-sky-600 hover:bg-sky-500 text-white font-black text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" /> 설정 템플릿 저장 (.json)
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-white hover:bg-sky-100 text-sky-900 border border-sky-300 font-black text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition"
            >
              <Upload className="w-3.5 h-3.5" /> 설정 템플릿 불러오기
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>
          {templateMessage && (
            <p className={`text-xs font-black ${templateMessage.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
              {templateMessage.text}
            </p>
          )}
        </div>

        {/* Section 6: New Class Reset vs Full Reset */}
        <div className="space-y-3">
          <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-sm text-amber-950 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-amber-600" /> 새 반 시작 (내 설정 유지하고 초기화)
              </h4>
              <p className="text-xs text-amber-800 font-medium">
                선생님이 만든 목표·미션·역할·매점·배지 설정은 유지하고, 학생 명단·진행도·일지·건의 기록만 비웁니다.
              </p>
            </div>
            {!confirmNewClass ? (
              <button
                onClick={() => setConfirmNewClass(true)}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2 rounded-xl shadow-xs"
              >
                새 반 시작
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmNewClass(false)}
                  className="bg-white border border-amber-300 text-amber-900 font-black text-xs px-3 py-2 rounded-xl"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    onStartNewClassKeepSettings();
                    setNewStudentNo(1);
                    setConfirmNewClass(false);
                    setResetDone('설정은 그대로 유지하고 새 반 시작 상태로 초기화했습니다.');
                    setTimeout(() => setResetDone(''), 3000);
                  }}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs px-4 py-2 rounded-xl shadow-xs"
                >
                  확인
                </button>
              </div>
            )}
          </div>

          <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-sm text-rose-900 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-rose-600" /> 학급 데이터 전체 초기화 (기본값 복원)
              </h4>
              <p className="text-xs text-rose-700 font-medium">
                설정과 학생 명단, 진행도, 규칙·건의 기록을 모두 처음 기본 상태로 되돌립니다.
              </p>
            </div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="bg-rose-500 hover:bg-rose-400 text-white font-black text-xs px-4 py-2 rounded-xl shadow"
              >
                전체 초기화
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="bg-white border border-rose-200 text-rose-800 font-black text-xs px-3 py-2 rounded-xl"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    onResetAll();
                    setNewStudentNo(1);
                    setConfirmReset(false);
                    setResetDone('모든 학급 데이터가 기본 상태로 초기화되었습니다.');
                    setTimeout(() => setResetDone(''), 3000);
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs px-4 py-2 rounded-xl shadow"
                >
                  정말 초기화
                </button>
              </div>
            )}
          </div>

          {resetDone && (
            <p className="text-xs text-emerald-700 font-black px-1">{resetDone}</p>
          )}
        </div>
      </div>
    </div>
  );
};
