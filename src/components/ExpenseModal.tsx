import React, { useState, useEffect } from 'react';
import { PlusCircle, Pen, X, Tag, Edit3 } from 'lucide-react';
import { Expense, CATEGORIES, PAYMENT_METHODS } from '../types';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expense: Omit<Expense, 'id' | 'createdAt'>, editId?: string) => void;
  editingExpense?: Expense | null;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingExpense,
}) => {
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('food');
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const [customCategoryName, setCustomCategoryName] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [payment, setPayment] = useState<string>('ক্যাশ');
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setDate(editingExpense.date);
      setPayment(editingExpense.payment || 'ক্যাশ');
      setNote(editingExpense.note || '');

      // Check if expense category matches a standard category ID
      const standardMatch = CATEGORIES.find((c) => c.id === editingExpense.category);
      if (standardMatch) {
        setCategory(editingExpense.category);
        setIsCustomCategory(false);
        setCustomCategoryName('');
      } else {
        // Custom category
        setCategory('custom');
        setIsCustomCategory(true);
        setCustomCategoryName(editingExpense.category || '');
      }
    } else {
      setAmount('');
      setCategory('food');
      setIsCustomCategory(false);
      setCustomCategoryName('');
      setDate(new Date().toISOString().substring(0, 10));
      setPayment('ক্যাশ');
      setNote('');
    }
  }, [editingExpense, isOpen]);

  if (!isOpen) return null;

  const handleCategorySelectChange = (val: string) => {
    if (val === 'custom') {
      setIsCustomCategory(true);
      setCategory('custom');
    } else {
      setIsCustomCategory(false);
      setCategory(val);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    const finalCategory = isCustomCategory
      ? customCategoryName.trim() || 'অন্যান্য'
      : category;

    onSave(
      {
        amount: parsedAmount,
        category: finalCategory,
        date,
        payment,
        note: note.trim(),
      },
      editingExpense?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900/90 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transition-all transform scale-100 text-white">
        <div className="bg-white/5 px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2 space-x-reverse">
            {editingExpense ? (
              <>
                <Pen className="w-5 h-5 text-emerald-400" />
                <span>খরচের তথ্য এডিট করুন</span>
              </>
            ) : (
              <>
                <PlusCircle className="w-5 h-5 text-emerald-400" />
                <span>নতুন খরচ যুক্ত করুন</span>
              </>
            )}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              টাকার পরিমাণ (৳) *
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="যেমন: ২৫০"
                className="w-full pr-8 pl-3 py-2.5 bg-slate-950/60 border border-white/15 rounded-xl font-bold text-lg text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none"
              />
              <span className="absolute right-3 top-3 text-slate-400 text-sm font-bold">৳</span>
            </div>
          </div>

          {/* Category selection & custom editing */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-300">ক্যাটাগরি *</label>
              <button
                type="button"
                onClick={() => {
                  setIsCustomCategory(!isCustomCategory);
                  if (!isCustomCategory) {
                    setCategory('custom');
                  } else {
                    setCategory('food');
                  }
                }}
                className="text-[11px] font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>{isCustomCategory ? 'লিস্ট থেকে বাছুন' : 'কাস্টম নাম লিখুন'}</span>
              </button>
            </div>

            {!isCustomCategory ? (
              <select
                value={category}
                onChange={(e) => handleCategorySelectChange(e.target.value)}
                required
                className="w-full py-2.5 px-3 bg-slate-950/60 border border-white/15 rounded-xl text-sm text-white focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none font-medium [color-scheme:dark]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-slate-900 text-white">
                    {cat.name}
                  </option>
                ))}
                <option value="custom" className="bg-slate-900 text-emerald-300 font-bold">
                  ✏️ + কাস্টম ক্যাটাগরি (নিজের মতো লিখুন)
                </option>
              </select>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  required
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  placeholder="যেমন: জিম, সাবস্ক্রিপশন, কফি শপ, উপহার"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950/60 border border-emerald-500/50 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-400 outline-none"
                />
                <Tag className="w-4 h-4 absolute left-3 top-3 text-emerald-400" />
              </div>
            )}
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">তারিখ *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full py-2 px-3 bg-slate-950/60 border border-white/15 rounded-xl text-sm text-white focus:ring-2 focus:ring-emerald-400 outline-none [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">পেমেন্ট মাধ্যম</label>
              <select
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
                className="w-full py-2 px-3 bg-slate-950/60 border border-white/15 rounded-xl text-sm text-white focus:ring-2 focus:ring-emerald-400 outline-none [color-scheme:dark]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id} className="bg-slate-900 text-white">
                    {pm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note / Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">বিবরণ / কোথায় খরচ করলেন</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="যেমন: ধানমণ্ডি সুপার শপ থেকে বাজার"
              className="w-full py-2 px-3 bg-slate-950/60 border border-white/15 rounded-xl text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-400 outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 space-x-reverse pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-white/10 hover:bg-white/15 text-slate-200 rounded-xl text-sm font-semibold transition cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

