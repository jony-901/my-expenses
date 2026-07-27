import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBudget: number;
  onSaveBudget: (amount: number) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  currentBudget,
  onSaveBudget,
}) => {
  const [amount, setAmount] = useState<string>('');

  useEffect(() => {
    setAmount(currentBudget > 0 ? String(currentBudget) : '');
  }, [currentBudget, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amount) || 0;
    onSaveBudget(parsed);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900/90 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden text-white">
        <div className="bg-white/5 px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-base font-bold text-white">মাসিক বাজেট নির্ধারণ করুন</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              চলতি মাসের লক্ষ্যমাত্রিক বাজেট (৳)
            </label>
            <input
              type="number"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="যেমন: ১৫০০০"
              className="w-full py-2.5 px-3 bg-slate-950/60 border border-white/15 rounded-xl font-bold text-lg text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-400 outline-none"
            />
          </div>
          <div className="flex items-center space-x-2 space-x-reverse">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-white/10 hover:bg-white/15 text-slate-200 rounded-xl text-sm font-semibold transition cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              সেট করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
