import React from 'react';
import { CalendarDays, ArrowRight } from 'lucide-react';
import { Expense } from '../types';

interface AnalyticsViewProps {
  expenses: Expense[];
  budgets: Record<string, number>;
  onSelectMonth: (monthStr: string) => void;
}

function formatMonthBangla(mStr: string) {
  const [y, m] = mStr.split('-');
  const monthsInBangla = [
    'জানুয়ারী',
    'ফেব্রুয়ারী',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  const monthIdx = parseInt(m, 10) - 1;
  return `${monthsInBangla[monthIdx] || mStr} ${y}`;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  expenses,
  budgets,
  onSelectMonth,
}) => {
  const monthsMap: Record<string, number> = {};
  expenses.forEach((exp) => {
    if (!exp.date) return;
    const m = exp.date.substring(0, 7);
    monthsMap[m] = (monthsMap[m] || 0) + Number(exp.amount || 0);
  });

  const sortedMonths = Object.keys(monthsMap).sort().reverse();

  return (
    <div className="bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg text-white">
      <h3 className="text-lg font-bold text-white mb-2">মাসভিত্তিক পূর্ববর্তী খরচের সামারি</h3>
      <p className="text-sm text-slate-400 mb-6">সকল মাসের জমা হওয়া খরচের তুলনামূলক চিত্র</p>

      {sortedMonths.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <CalendarDays className="w-10 h-10 mx-auto text-slate-500 mb-2" />
          <p className="text-sm">পূর্ববর্তী কোনো খরচের রেকর্ড পাওয়া যায়নি</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedMonths.map((m) => {
            const total = monthsMap[m];
            const budget = budgets[m] || 0;
            const count = expenses.filter((e) => e.date && e.date.startsWith(m)).length;

            return (
              <div
                key={m}
                className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-center justify-between hover:border-white/20 transition"
              >
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center font-bold">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base">
                      {formatMonthBangla(m)}
                    </h4>
                    <p className="text-xs text-slate-400">
                      {count} টি লেনদেন {budget > 0 ? `| বাজেট: ৳${budget.toLocaleString('bn-BD')}` : ''}
                    </p>
                  </div>
                </div>

                <div className="text-left">
                  <span className="block font-extrabold text-white text-base sm:text-lg">
                    ৳{total.toLocaleString('bn-BD')}
                  </span>
                  <button
                    onClick={() => onSelectMonth(m)}
                    className="text-xs text-emerald-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>সামারি দেখুন</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
