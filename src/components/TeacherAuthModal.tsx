import React, { useState } from 'react';
import { X, Lock, KeyRound } from 'lucide-react';
import { getTeacherPin, saveTeacherPin, PIN_MAX_LENGTH, PIN_MIN_LENGTH } from '../services/teacherPin';

interface TeacherAuthModalProps {
  /** setup: teacher chooses a password before leaving the teacher screen. verify: returning to it. */
  mode: 'setup' | 'verify';
  onClose: () => void;
  onSuccess: () => void;
}

// Mount only while open, so typed passwords never outlive the dialog.
export const TeacherAuthModal: React.FC<TeacherAuthModalProps> = ({ mode, onClose, onSuccess }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const isSetup = mode === 'setup';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isSetup) {
      if (password.trim().length < PIN_MIN_LENGTH) {
        setError(`비밀번호를 ${PIN_MIN_LENGTH}~${PIN_MAX_LENGTH}자리로 입력해 주세요.`);
      } else if (password !== confirmPassword) {
        setError('두 비밀번호가 서로 다릅니다. 다시 확인해 주세요.');
      } else if (!saveTeacherPin(password)) {
        setError('이 브라우저에 비밀번호를 저장하지 못했습니다. 시크릿 모드인지 확인해 주세요.');
      } else {
        onSuccess();
      }
      return;
    }

    const savedPin = getTeacherPin();
    if (!savedPin) {
      // Never offer setup here: a student could be the one sitting at the screen.
      setError('이 브라우저에 저장된 비밀번호가 없습니다. 로그아웃한 뒤 선생님 계정으로 다시 로그인해 주세요.');
    } else if (password.trim() !== savedPin) {
      setError('비밀번호가 올바르지 않습니다. 잊으셨다면 로그아웃한 뒤 선생님 계정으로 다시 로그인해 주세요.');
    } else {
      onSuccess();
    }
  };

  const inputClass =
    'w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-center text-lg tracking-widest text-slate-900 font-black focus:outline-none focus:border-amber-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-900 space-y-5 relative animate-in fade-in zoom-in duration-150">
        <button
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 font-bold"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md border border-amber-300">
            {isSetup ? <KeyRound className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
          </div>
          <h3 className="text-xl font-black text-slate-900">
            {isSetup ? '화면 잠금 비밀번호 만들기' : '선생님 인증 비밀번호'}
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            {isSetup
              ? `학생 화면에서 선생님 화면으로 돌아올 때 사용할 비밀번호를 정해주세요. (${PIN_MIN_LENGTH}~${PIN_MAX_LENGTH}자리)`
              : '선생님 화면으로 진입하려면 비밀번호를 입력해주세요.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <input
              type="password"
              maxLength={PIN_MAX_LENGTH}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder={isSetup ? '새 비밀번호' : '비밀번호 입력'}
              aria-label={isSetup ? '새 비밀번호' : '비밀번호'}
              autoComplete={isSetup ? 'new-password' : 'off'}
              className={inputClass}
              autoFocus
            />
            {isSetup && (
              <input
                type="password"
                maxLength={PIN_MAX_LENGTH}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="한 번 더 입력"
                aria-label="새 비밀번호 확인"
                autoComplete="new-password"
                className={inputClass}
              />
            )}
            {error && (
              <p role="alert" className="text-xs text-rose-600 font-bold text-center">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 rounded-2xl shadow-sm transition"
          >
            {isSetup ? '저장하고 학생 화면 보기' : '선생님 화면 입장'}
          </button>
        </form>
      </div>
    </div>
  );
};
