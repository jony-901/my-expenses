import React from 'react';
import {
  Calendar,
  PenSquare,
  FileSpreadsheet,
  TrendingUp,
  Target,
  PiggyBank,
  Receipt,
  PieChart as PieChartIcon,
  BarChart3,
  Layers,
  Utensils,
  Bus,
  FileText,
  ShoppingBag,
  Cross,
  Gamepad2,
  GraduationCap,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { Expense, CATEGORIES, getCategoryInfo } from '../types';
import { Tag } from 'lucide-react';

interface DashboardViewProps {
  currentMonth: string;
  onMonthChange: (month: string) => void;
  expenses: Expense[];
  budget: number;
  onOpenBudgetModal: () => void;
  onExportCSV: () => void;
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

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentMonth,
  onMonthChange,
  expenses,
  budget,
  onOpenBudgetModal,
  onExportCSV,
}) => {
  const filteredExpenses = expenses.filter((exp) => exp.date && exp.date.startsWith(currentMonth));
  const todayStr = new Date().toISOString().substring(0, 10);

  const totalSpent = filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const todaySpent = filteredExpenses
    .filter((item) => item.date === todayStr)
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const remainingBudget = budget - totalSpent;
  const progressPercent = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;

  const [year, month] = currentMonth.split('-').map(Number);
  const daysInMonth = new Date(year, month || 1, 0).getDate();
  const avgPerDay = filteredExpenses.length > 0 ? Math.round(totalSpent / daysInMonth) : 0;

  // Category sums for donut chart
  const categorySums: Record<string, number> = {};
  filteredExpenses.forEach((item) => {
    categorySums[item.category] = (categorySums[item.category] || 0) + Number(item.amount || 0);
  });

  const pieData = Object.keys(categorySums)
    .filter((catKey) => categorySums[catKey] > 0)
    .map((catKey) => {
      const catInfo = getCategoryInfo(catKey);
      return {
        name: catInfo.name,
        value: categorySums[catKey],
        color: catInfo.color,
      };
    });

  // Combine default categories with any active custom categories in this month
  const activeCategoryKeys = Array.from(
    new Set([
      ...CATEGORIES.map((c) => c.id),
      ...Object.keys(categorySums).filter((k) => categorySums[k] > 0),
    ])
  );


  // Daily sums for bar chart
  const dailySums = new Array(daysInMonth).fill(0);
  filteredExpenses.forEach((item) => {
    if (item.date) {
      const day = parseInt(item.date.split('-')[2], 10);
      if (day >= 1 && day <= daysInMonth) {
        dailySums[day - 1] += Number(item.amount || 0);
      }
    }
  });

  const barData = Array.from({ length: daysInMonth }, (_, i) => ({
    day: `${i + 1}`,
    amount: dailySums[i],
  }));

  return (
    <div className="space-y-6">
      {/* Filter & Month Selector Controls */}
      <div className="bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-emerald-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <label htmlFor="month-picker" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              চলতি মাস নির্বাচন করুন
            </label>
            <input
              type="month"
              id="month-picker"
              value={currentMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className="font-bold text-white border-none p-0 focus:ring-0 bg-transparent text-base cursor-pointer outline-none [color-scheme:dark]"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2 space-x-reverse">
          <button
            onClick={onOpenBudgetModal}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-white/10 hover:bg-white/15 text-slate-200 rounded-xl text-xs sm:text-sm font-semibold transition border border-white/10 flex items-center justify-center space-x-1.5 space-x-reverse cursor-pointer"
          >
            <PenSquare className="w-4 h-4 text-emerald-400" />
            <span>মাসিক বাজেট পরিবর্তন</span>
          </button>
          <button
            onClick={onExportCSV}
            className="px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl text-xs sm:text-sm font-semibold transition border border-emerald-500/30 flex items-center justify-center space-x-1.5 space-x-reverse cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>এক্সপোর্ট</span>
          </button>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Spend */}
        <div className="bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg hover:border-white/20 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">মোট খরচ (চলতি মাস)</span>
            <span className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-300 flex items-center justify-center text-sm">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-1 space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              ৳{totalSpent.toLocaleString('bn-BD')}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span>আজকের খরচ:</span>
            <strong className="text-slate-200">৳{todaySpent.toLocaleString('bn-BD')}</strong>
          </p>
        </div>

        {/* Card 2: Monthly Budget */}
        <div className="bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg hover:border-white/20 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">নির্ধারিত বাজেট</span>
            <span className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 flex items-center justify-center text-sm">
              <Target className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-1 space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              ৳{budget.toLocaleString('bn-BD')}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">বাজেট সেট করে হিসাব নিয়ন্ত্রণে রাখুন</p>
        </div>

        {/* Card 3: Remaining Budget */}
        <div className="bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg hover:border-white/20 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">অবশিষ্ট বাজেট</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center text-sm">
              <PiggyBank className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-1 space-x-reverse">
            <span
              className={`text-2xl sm:text-3xl font-extrabold ${
                remainingBudget < 0 ? 'text-rose-400' : 'text-white'
              }`}
            >
              ৳{remainingBudget.toLocaleString('bn-BD')}
            </span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-1.5 mt-3 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-500 ${
                progressPercent > 90
                  ? 'bg-rose-500'
                  : progressPercent > 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Card 4: Expense Count */}
        <div className="bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg hover:border-white/20 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">মোট লেনদেন</span>
            <span className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/30 text-purple-300 flex items-center justify-center text-sm">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline space-x-1 space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              {filteredExpenses.length} টি
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            গড় খরচ: ৳{avgPerDay.toLocaleString('bn-BD')} / দিন
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Doughnut Chart: Category Breakdown */}
        <div className="lg:col-span-5 bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg flex flex-col">
          <h3 className="text-base font-bold text-white mb-4 flex items-center space-x-2 space-x-reverse">
            <PieChartIcon className="w-5 h-5 text-emerald-400" />
            <span>ক্যাটাগরি ভিত্তিক খরচ</span>
          </h3>
          <div className="relative flex-1 min-h-[260px] flex items-center justify-center">
            {pieData.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 text-sm">
                <Receipt className="w-10 h-10 mb-2 text-slate-500" />
                <span>এই মাসে কোনো খরচের রেকর্ড নেই</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      backdropFilter: 'blur(12px)',
                    }}
                    formatter={(value: any) => [`৳${Number(value).toLocaleString('bn-BD')}`, 'পরিমাণ']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bar Chart: Daily Expense Trend */}
        <div className="lg:col-span-7 bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg flex flex-col">
          <h3 className="text-base font-bold text-white mb-4 flex items-center space-x-2 space-x-reverse">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <span>দৈনিক খরচের ধারা (ট্রেন্ড)</span>
          </h3>
          <div className="relative flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 10 }} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    backdropFilter: 'blur(12px)',
                  }}
                  formatter={(value: any) => [`৳${Number(value).toLocaleString('bn-BD')}`, 'মোট খরচ']}
                />
                <Bar dataKey="amount" fill="#34d399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Spending Breakdown Table */}
      <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-lg overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2 space-x-reverse">
            <Layers className="w-5 h-5 text-emerald-400" />
            <span>ক্যাটাগরি অনুপাত</span>
          </h3>
        </div>
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCategoryKeys.map((catKey) => {
            const cat = getCategoryInfo(catKey);
            const IconComponent = CATEGORY_ICONS[cat.id] || Tag;
            const amount = categorySums[catKey] || 0;
            const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;

            return (
              <div
                key={catKey}
                className="p-3.5 border border-white/10 rounded-xl bg-white/5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className={`w-7 h-7 rounded-lg ${cat.bgColor} text-white flex items-center justify-center text-xs shadow-sm`}>
                      <IconComponent className="w-4 h-4" />
                    </span>
                    <span className="font-semibold text-slate-200 text-xs sm:text-sm">{cat.name}</span>
                  </div>
                  <span className="font-bold text-white text-xs sm:text-sm">
                    ৳{amount.toLocaleString('bn-BD')}
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>অনুপাত</span>
                    <span>{percentage}%</span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-1.5 rounded-full"
                      style={{ width: `${percentage}%`, backgroundColor: cat.color }}
                    ></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
