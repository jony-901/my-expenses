import React, { useState } from 'react';
import {
  Search,
  Pen,
  Trash2,
  Receipt,
  Utensils,
  Bus,
  FileText,
  ShoppingBag,
  Cross,
  Gamepad2,
  GraduationCap,
  Package,
  Tag,
} from 'lucide-react';
import { Expense, CATEGORIES, PAYMENT_METHODS, getCategoryInfo } from '../types';

interface ExpenseListViewProps {
  currentMonth: string;
  expenses: Expense[];
  onEditExpense: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onOpenAddModal: () => void;
}

const CATEGORY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  food: Utensils,
  transport: Bus,
  bills: FileText,
  shopping: ShoppingBag,
  health: Cross,
  entertainment: Gamepad2,
  education: GraduationCap,
  other: Package,
};

export const ExpenseListView: React.FC<ExpenseListViewProps> = ({
  currentMonth,
  expenses,
  onEditExpense,
  onDeleteExpense,
  onOpenAddModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterPayment, setFilterPayment] = useState('ALL');

  // Find custom categories present in expenses list
  const customCategoriesInExpenses = Array.from(
    new Set(
      expenses
        .map((e) => e.category)
        .filter((cat) => cat && !CATEGORIES.some((c) => c.id === cat))
    )
  );

  let filtered = expenses.filter((exp) => exp.date && exp.date.startsWith(currentMonth));

  if (filterCategory !== 'ALL') {
    filtered = filtered.filter((exp) => exp.category === filterCategory);
  }
  if (filterPayment !== 'ALL') {
    filtered = filtered.filter((exp) => exp.payment === filterPayment);
  }
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(
      (exp) =>
        (exp.note || '').toLowerCase().includes(q) ||
        (exp.category || '').toLowerCase().includes(q)
    );
  }

  filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-lg grid grid-cols-1 sm:grid-cols-3 gap-3 text-white">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">খুঁজুন</label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বিবরণ বা ক্যাটাগরি দিয়ে খুঁজুন..."
              className="w-full pr-9 pl-3 py-2 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none"
            />
            <Search className="w-4 h-4 absolute right-3 top-2.5 text-slate-400" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">ক্যাটাগরি</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full py-2 px-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none [color-scheme:dark]"
          >
            <option value="ALL" className="bg-slate-900 text-white">সকল ক্যাটাগরি</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-slate-900 text-white">
                {cat.name}
              </option>
            ))}
            {customCategoriesInExpenses.map((customCat) => (
              <option key={customCat} value={customCat} className="bg-slate-900 text-emerald-300 font-medium">
                🏷️ {customCat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">পেমেন্ট মেথড</label>
          <select
            value={filterPayment}
            onChange={(e) => setFilterPayment(e.target.value)}
            className="w-full py-2 px-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none [color-scheme:dark]"
          >
            <option value="ALL" className="bg-slate-900 text-white">সকল পেমেন্ট মাধ্যম</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.id} value={pm.id} className="bg-slate-900 text-white">
                {pm.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expense Items Table */}
      <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm text-slate-200">
            <thead className="bg-white/5 text-slate-300 font-semibold border-b border-white/10 text-xs">
              <tr>
                <th className="py-3 px-4 text-right">তারিখ</th>
                <th className="py-3 px-4 text-right">ক্যাটাগরি</th>
                <th className="py-3 px-4 text-right">বিবরণ / অবস্থান</th>
                <th className="py-3 px-4 text-right">পেমেন্ট</th>
                <th className="py-3 px-4 text-right">পরিমাণ</th>
                <th className="py-3 px-4 text-center">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((exp) => {
                const catObj = getCategoryInfo(exp.category);
                const IconComp = CATEGORY_ICONS[catObj.id] || Tag;

                return (
                  <tr key={exp.id} className="hover:bg-white/5 transition">
                    <td className="py-3 px-4 text-right font-medium text-white text-xs sm:text-sm whitespace-nowrap">
                      {exp.date}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center space-x-1.5 space-x-reverse px-2.5 py-1 rounded-full text-xs font-semibold bg-white/10 text-slate-200 border border-white/10">
                        <span style={{ color: catObj.color }}>
                          <IconComp className="w-3 h-3" />
                        </span>
                        <span>{catObj.name}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300 text-xs sm:text-sm">
                      {exp.note || '-'}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-slate-400">
                      {exp.payment || 'ক্যাশ'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-white text-sm whitespace-nowrap">
                      ৳{Number(exp.amount).toLocaleString('bn-BD')}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => onEditExpense(exp.id)}
                        className="text-slate-400 hover:text-emerald-400 px-1.5 py-1 transition cursor-pointer"
                        title="এডিট করুন"
                      >
                        <Pen className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteExpense(exp.id)}
                        className="text-slate-400 hover:text-rose-400 px-1.5 py-1 transition cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-8 text-center text-slate-400">
            <Receipt className="w-10 h-10 mx-auto text-slate-500 mb-3" />
            <p className="font-medium text-slate-300">কোনো খরচের বিবরণ পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400 mt-1">
              নতুন একটি খরচ যুক্ত করতে 'খরচ লিখুন' বাটনে ক্লিক করুন
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

