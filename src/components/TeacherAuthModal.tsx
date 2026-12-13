import React, { useState } from 'react';
import { Shield, X, Lock, KeyRound } from 'lucide-react';

interface TeacherAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const TeacherAuthModal: React.FC<TeacherAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPin = localStorage.getItem('class_kingdom_teacher_pin') || '3633';
    if (password === correctPin) {
      setError(false);
      setPassword('');
      onSuccess();
    } else {
      setError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-900 space-y-5 relative animate-in fade-in zoom-in duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 font-bold"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md border border-amber-300">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-slate-900">선생님 인증 비밀번호</h3>
          <p className="text-xs text-slate-500 font-medium">
            선생님 화면으로 진입하려면 비밀번호를 입력해주세요.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <input
              type="password"
              maxLength={6}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(false);
              }}
              placeholder="비밀번호 입력"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-3 text-center text-lg tracking-widest text-slate-900 font-black focus:outline-none focus:border-amber-500"
              autoFocus
            />
            {error && (
              <p className="text-xs text-rose-500 font-bold text-center mt-1">
                비밀번호가 올바르지 않습니다.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 rounded-2xl shadow-sm transition"
          >
            선생님 화면 입장
          </button>
        </form>
      </div>
    </div>
  );
};
