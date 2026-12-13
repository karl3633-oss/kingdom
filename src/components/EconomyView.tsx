import React, { useState } from 'react';
import { Student, MarketItem, Role } from '../types';
import { Coins, PiggyBank, ShoppingBag, Send, Pencil, Trash2, Check, X } from 'lucide-react';

interface EconomyViewProps {
  students: Student[];
  marketItems: MarketItem[];
  currentStudent: Student | null;
  role: Role;
  onBuyItem: (itemId: string, studentId: string) => void;
  onDeposit: (studentId: string, amount: number) => void;
  onWithdraw: (studentId: string, amount: number) => void;
  onBulkPaySalary: (amount: number) => void;
  onAddMarketItem: (item: Omit<MarketItem, 'id'>) => void;
  onUpdateMarketItem: (itemId: string, updated: Partial<MarketItem>) => void;
  onDeleteMarketItem: (itemId: string) => void;
}

export const EconomyView: React.FC<EconomyViewProps> = ({
  marketItems,
  currentStudent,
  role,
  onBuyItem,
  onDeposit,
  onWithdraw,
  onBulkPaySalary,
  onAddMarketItem,
  onUpdateMarketItem,
  onDeleteMarketItem,
}) => {
  const [depositAmount, setDepositAmount] = useState<string>('100');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('100');
  const [salaryAmount, setSalaryAmount] = useState<string>('150');

  // New Market Item form state
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('200');
  const [newItemStock, setNewItemStock] = useState('5');
  const [newItemCategory, setNewItemCategory] = useState<'privilege' | 'goods' | 'event'>('privilege');

  // Edit Market Item state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('200');
  const [editStock, setEditStock] = useState('5');
  const [editCategory, setEditCategory] = useState<'privilege' | 'goods' | 'event'>('privilege');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 text-slate-900 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs font-black px-3 py-1 rounded-full border border-amber-200 mb-2">
            <Coins className="w-3.5 h-3.5" />
            학급 경제 활동 (포인트, 저축, 매점)
          </div>
          <h2 className="text-2xl font-black text-slate-900">학급 저축통장 & 쿠폰 매점</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            활동으로 모은 포인트를 저축하고, 학급 매점에서 원하는 쿠폰과 혜택을 교환하세요! 선생님 화면에서 상품을 자유롭게 수정·추가할 수 있습니다.
          </p>
        </div>

        {role === 'teacher' && (
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div>
              <div className="text-xs text-slate-600 font-bold mb-1">전체 학생 포인트 일괄 지급</div>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={salaryAmount}
                  onChange={(e) => setSalaryAmount(e.target.value)}
                  className="w-20 bg-white border border-slate-300 text-slate-900 text-xs rounded-xl px-2.5 py-1.5 font-black focus:outline-none"
                />
                <button
                  onClick={() => onBulkPaySalary(Number(salaryAmount) || 150)}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl shadow-xs flex items-center gap-1 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  전체 지급
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grid: Class Savings & My Account */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Wallet / Bank Summary */}
        <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <PiggyBank className="w-6 h-6 text-pink-500" />
              <h3 className="font-black text-lg text-purple-900">학급 저축통장 (예금)</h3>
            </div>

            {role === 'student' && currentStudent ? (
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-2xl border border-purple-200 flex items-center gap-4 shadow-sm">
                  <img
                    src="/src/assets/images/kingdom_gold_coin_1797138441042.jpg"
                    alt="포인트"
                    className="w-12 h-12 rounded-full object-cover border-2 border-pink-400 shadow-md"
                  />
                  <div>
                    <div className="text-xs text-purple-600 font-black">{currentStudent.name} 학생의 통장</div>
                    <div className="text-2xl font-black text-purple-950">{currentStudent.gold} P</div>
                    <div className="text-xs text-pink-600 font-bold mt-0.5">저축 잔액: {currentStudent.savings} P (이자 연 5%)</div>
                  </div>
                </div>

                {/* Deposit / Withdraw Controls */}
                <div className="space-y-3 bg-purple-50/70 p-4 rounded-2xl border border-purple-100">
                  <div className="text-xs font-black text-purple-900">저축하기 (입금)</div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                    />
                    <button
                      onClick={() => onDeposit(currentStudent.id, Number(depositAmount) || 50)}
                      className="bg-pink-500 hover:bg-pink-400 text-white font-black text-xs px-4 py-2 rounded-xl whitespace-nowrap shadow"
                    >
                      입금
                    </button>
                  </div>

                  <div className="text-xs font-black text-purple-900 pt-2">출금하기 (찾기)</div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                    />
                    <button
                      onClick={() => onWithdraw(currentStudent.id, Number(withdrawAmount) || 50)}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-4 py-2 rounded-xl whitespace-nowrap shadow"
                    >
                      출금
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-purple-400">
                <p className="text-sm font-medium">학생 화면에서 상단 학생을 선택하면 포인트와 저축통장을 관리할 수 있습니다.</p>
              </div>
            )}
          </div>
        </div>

        {/* Class Store (쿠폰 매점) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-pink-500" />
              <h3 className="font-black text-lg text-purple-900">학급 매점 (쿠폰 교환소)</h3>
            </div>
            <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-black">
              총 {marketItems.length}개 쿠폰
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {marketItems.map((item) => {
              const isEditing = editingItemId === item.id;

              if (isEditing && role === 'teacher') {
                return (
                  <div key={item.id} className="bg-amber-50/70 p-4 rounded-2xl border-2 border-amber-300 space-y-2">
                    <div className="text-xs font-black text-amber-900">쿠폰/상품 수정</div>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="쿠폰 이름"
                      className="w-full bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                    />
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="설명"
                      className="w-full bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as MarketItem['category'])}
                        className="bg-white border border-amber-200 rounded-xl px-2 py-1.5 text-xs font-black text-slate-900"
                      >
                        <option value="privilege">혜택 쿠폰</option>
                        <option value="goods">물품·간식</option>
                        <option value="event">학급 행사</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="포인트"
                        className="bg-white border border-amber-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-900"
                      />
                      <input
                        type="number"
                        min={0}
                        value={editStock}
                        onChange={(e) => setEditStock(e.target.value)}
                        placeholder="수량"
                        className="bg-white border border-amber-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <button
                        onClick={() => setEditingItemId(null)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-black flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> 취소
                      </button>
                      <button
                        onClick={() => {
                          if (!editName.trim()) return;
                          onUpdateMarketItem(item.id, {
                            name: editName.trim(),
                            description: editDesc.trim(),
                            category: editCategory,
                            price: Math.max(0, Number(editPrice) || 0),
                            stock: Math.max(0, Number(editStock) || 0),
                          });
                          setEditingItemId(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> 저장
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={item.id} className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100 flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs bg-pink-100 text-pink-700 px-2.5 py-0.5 rounded-full font-black border border-pink-200">
                        {item.category === 'privilege' ? '혜택 쿠폰' : item.category === 'goods' ? '물품·간식' : '학급 행사'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-purple-500 font-bold">남은 수량: {item.stock}개</span>
                        {role === 'teacher' && (
                          <>
                            <button
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditName(item.name);
                                setEditDesc(item.description);
                                setEditPrice(String(item.price));
                                setEditStock(String(item.stock));
                                setEditCategory(item.category);
                              }}
                              className="p-1 rounded-lg bg-white hover:bg-purple-100 text-purple-700 border border-purple-200"
                              title="쿠폰 수정"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onDeleteMarketItem(item.id)}
                              className="p-1 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-rose-200"
                              title="쿠폰 삭제"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <h4 className="font-black text-base text-purple-950 mb-1">{item.name}</h4>
                    <p className="text-xs text-purple-700 leading-relaxed mb-3 font-medium">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-purple-200/60">
                    <div className="flex items-center gap-1.5 text-pink-600 font-black text-sm">
                      <img
                        src="/src/assets/images/kingdom_gold_coin_1797138441042.jpg"
                        alt="포인트"
                        className="w-4 h-4 rounded-full object-cover border border-pink-300"
                      />
                      {item.price} P
                    </div>

                    {role === 'student' && currentStudent && (
                      <button
                        onClick={() => onBuyItem(item.id, currentStudent.id)}
                        disabled={currentStudent.gold < item.price || item.stock <= 0}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition shadow ${
                          currentStudent.gold >= item.price && item.stock > 0
                            ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-400 hover:to-purple-500'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {item.stock <= 0 ? '품절' : currentStudent.gold >= item.price ? '교환하기' : '포인트 부족'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Teacher Add Market Item form */}
          {role === 'teacher' && (
            <div className="mt-6 p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-3">
              <div className="text-xs font-black text-purple-900">새 매점 쿠폰·상품 추가 (선생님 전용)</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value as MarketItem['category'])}
                  className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                >
                  <option value="privilege">혜택 쿠폰</option>
                  <option value="goods">물품·간식</option>
                  <option value="event">학급 행사</option>
                </select>
                <input
                  type="text"
                  placeholder="쿠폰/상품 이름 (예: 숙제 1회 면제권)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="md:col-span-2 bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="설명"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="포인트 (P)"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="수량 (개)"
                    value={newItemStock}
                    onChange={(e) => setNewItemStock(e.target.value)}
                    className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => {
                    if (newItemName.trim()) {
                      onAddMarketItem({
                        name: newItemName.trim(),
                        description: newItemDesc.trim() || '학급 매점 교환 쿠폰',
                        price: Math.max(0, Number(newItemPrice) || 200),
                        stock: Math.max(1, Number(newItemStock) || 5),
                        category: newItemCategory,
                        icon: 'Gift',
                      });
                      setNewItemName('');
                      setNewItemDesc('');
                    }
                  }}
                  className="bg-pink-500 hover:bg-pink-400 text-white font-black text-xs py-2 rounded-xl shadow"
                >
                  매점에 등록
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
