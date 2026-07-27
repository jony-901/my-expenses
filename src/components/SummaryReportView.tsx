import React, { useState, useMemo } from 'react';
import {
  FileText,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  TrendingDown,
  CreditCard,
  PieChart as PieIcon,
  Printer,
  Download,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Layers,
} from 'lucide-react';
import { Expense, CATEGORIES } from '../types';

interface SummaryReportViewProps {
  expenses: Expense[];
  budgets: Record<string, number>;
  showToast: (msg: string) => void;
}

export const SummaryReportView: React.FC<SummaryReportViewProps> = ({
  expenses,
  budgets,
  showToast,
}) => {
  // Default to current month start and end dates
  const today = new Date();
  const firstDayStr = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString()
    .substring(0, 10);
  const lastDayStr = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    .toISOString()
    .substring(0, 10);

  const [startDate, setStartDate] = useState<string>(firstDayStr);
  const [endDate, setEndDate] = useState<string>(lastDayStr);
  const [customBudget, setCustomBudget] = useState<number | ''>('');
  const [aiReportLoading, setAiReportLoading] = useState(false);
  const [aiReportText, setAiReportText] = useState<string | null>(null);

  // Quick preset handler
  const setPreset = (type: 'thisMonth' | 'lastMonth' | 'last30' | 'all') => {
    const now = new Date();
    if (type === 'thisMonth') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setStartDate(start.toISOString().substring(0, 10));
      setEndDate(end.toISOString().substring(0, 10));
    } else if (type === 'lastMonth') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(start.toISOString().substring(0, 10));
      setEndDate(end.toISOString().substring(0, 10));
    } else if (type === 'last30') {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 30);
      setStartDate(start.toISOString().substring(0, 10));
      setEndDate(end.toISOString().substring(0, 10));
    } else if (type === 'all') {
      if (expenses.length > 0) {
        const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
        setStartDate(sorted[0].date);
        setEndDate(sorted[sorted.length - 1].date);
      }
    }
    setAiReportText(null);
  };

  // Filter expenses within selected date range
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (!exp.date) return false;
      return exp.date >= startDate && exp.date <= endDate;
    });
  }, [expenses, startDate, endDate]);

  // Total expense in date range
  const totalExpense = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  }, [filteredExpenses]);

  // Determine budget: user custom entry or budget for the start month
  const activeMonthKey = startDate.substring(0, 7);
  const effectiveBudget =
    typeof customBudget === 'number' && customBudget > 0
      ? customBudget
      : budgets[activeMonthKey] || 0;

  const remainingBalance = effectiveBudget - totalExpense;
  const savingsRatio = effectiveBudget > 0 ? (remainingBalance / effectiveBudget) * 100 : 0;

  // Calculate day metrics
  const dayCount = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(diffDays, 1);
  }, [startDate, endDate]);

  const dailyAverage = Math.round(totalExpense / dayCount);

  // Highest spending day
  const dailyBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    filteredExpenses.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + e.amount;
    });
    let maxDay = '';
    let maxAmount = 0;
    Object.entries(map).forEach(([d, amt]) => {
      if (amt > maxAmount) {
        maxAmount = amt;
        maxDay = d;
      }
    });
    return { maxDay, maxAmount };
  }, [filteredExpenses]);

  // Category Breakdown
  const categorySummary = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    CATEGORIES.forEach((c) => {
      map[c.id] = { amount: 0, count: 0 };
    });

    filteredExpenses.forEach((e) => {
      const catKey = CATEGORIES.some((c) => c.id === e.category) ? e.category : 'other';
      if (!map[catKey]) map[catKey] = { amount: 0, count: 0 };
      map[catKey].amount += e.amount;
      map[catKey].count += 1;
    });

    return CATEGORIES.map((cat) => {
      const data = map[cat.id] || { amount: 0, count: 0 };
      const pct = totalExpense > 0 ? Math.round((data.amount / totalExpense) * 100) : 0;
      return {
        ...cat,
        amount: data.amount,
        count: data.count,
        percentage: pct,
      };
    }).sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, totalExpense]);

  const highestCategory = categorySummary[0]?.amount > 0 ? categorySummary[0] : null;

  // Payment method breakdown
  const paymentSummary = useMemo(() => {
    const map: Record<string, number> = {
      ক্যাশ: 0,
      'বিকাশ/নগদ': 0,
      'কার্ড/ব্যাংক': 0,
    };
    filteredExpenses.forEach((e) => {
      const p = e.payment || 'ক্যাশ';
      if (map[p] !== undefined) map[p] += e.amount;
      else map['ক্যাশ'] += e.amount;
    });
    return map;
  }, [filteredExpenses]);

  // Handle AI Statement Generator
  const handleGenerateAIReport = async () => {
    setAiReportLoading(true);
    setAiReportText(null);
    try {
      const topCats = categorySummary
        .filter((c) => c.amount > 0)
        .slice(0, 3)
        .map((c) => `${c.name}: ৳${c.amount} (${c.percentage}%)`)
        .join(', ');

      const payload = {
        question: `অনুগ্রহ করে ${startDate} থেকে ${endDate} সময়কালের খরচের একটি প্রফেশনাল সামারি রিপোর্ট বা ফাইনান্সিয়াল এক্সিকিউটিভ সামারি বাংলায় তৈরি করুন।
- নির্ধারিত বাজেট: ৳${effectiveBudget}
- মোট খরচ: ৳${totalExpense}
- অবশিষ্ট/সঞ্চয়: ৳${remainingBalance}
- প্রতিদিনের গড় খরচ: ৳${dailyAverage}
- সর্বোচ্চ খরচের খাত: ${topCats || 'নেই'}
- সর্বোচ্চ খরচের দিন: ${dailyBreakdown.maxDay ? `${dailyBreakdown.maxDay} (৳${dailyBreakdown.maxAmount})` : 'নেই'}

সংক্ষিপ্ত ৩-৪টি পয়েন্টে প্রফেশনাল মতামত ও পরবর্তী মাসের জন্য একটি গুরুত্বপূর্ণ টিপস দিন।`,
        currentMonth: `${startDate} থেকে ${endDate}`,
        budget: effectiveBudget,
        totalSpent: totalExpense,
      };

      const res = await fetch('/api/ai/custom-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success && data.answer) {
        setAiReportText(data.answer);
      } else {
        setAiReportText('সামারি রিপোর্ট জেনারেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      }
    } catch (err) {
      console.error(err);
      setAiReportText('নেটওয়ার্ক সমস্যা। দয়া করে আবার চেষ্টা করুন।');
    } finally {
      setAiReportLoading(false);
    }
  };

  // CSV Export for filtered
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) {
      showToast('এই সময়কালের জন্য কোনো খরচের ডেটা নেই');
      return;
    }
    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
    csvContent += 'তারিখ,ক্যাটাগরি,বিবরণ,পেমেন্ট মাধ্যম,পরিমাণ (টাকা)\n';

    filteredExpenses.forEach((item) => {
      const cat = CATEGORIES.find((c) => c.id === item.category)?.name || item.category;
      const row = `"${item.date}","${cat}","${item.note || ''}","${item.payment || ''}","${item.amount}"`;
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Hishab_Summary_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('সিএসভি সামারি ডাউনলোড সফল হয়েছে');
  };

  // Print Report Handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:text-black print:bg-white">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900/50 via-slate-900/80 to-teal-900/50 border border-emerald-500/20 backdrop-blur-xl p-5 sm:p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-emerald-500/20 text-emerald-300 rounded-lg border border-emerald-400/30">
              <FileText className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-white">হিসাবের সামারি রিপোর্ট</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            মাসের শুরু থেকে শেষ অথবা যেকোনো নির্দিষ্ট সময়ের খরচের সম্পূর্ণ ফাইনান্সিয়াল স্টেটমেন্ট
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-stretch md:self-auto">
          <button
            onClick={handleExportCSV}
            className="flex-1 md:flex-none px-3.5 py-2 bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10 font-medium rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>CSV ডাউনলোড</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 md:flex-none px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট/পিডিএফ</span>
          </button>
        </div>
      </div>

      {/* Date Filter & Preset Controls */}
      <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 sm:p-5 rounded-2xl space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> ফিল্টার:
            </span>
            <button
              onClick={() => setPreset('thisMonth')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
            >
              চলতি মাস
            </button>
            <button
              onClick={() => setPreset('lastMonth')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition cursor-pointer"
            >
              গত মাস
            </button>
            <button
              onClick={() => setPreset('last30')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition cursor-pointer"
            >
              গত ৩০ দিন
            </button>
            <button
              onClick={() => setPreset('all')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition cursor-pointer"
            >
              সব রেকর্ড
            </button>
          </div>

          {/* Date Picker Range Inputs */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="flex items-center gap-2 bg-slate-950/60 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-slate-200 flex-1 sm:flex-none">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400">শুরু:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setAiReportText(null);
                }}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 bg-slate-950/60 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-slate-200 flex-1 sm:flex-none">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400">শেষ:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setAiReportText(null);
                }}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Custom Budget Row */}
        <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>এই সময়কালের জন্য মোট বাজেট/আয় (ঐচ্ছিক):</span>
            <input
              type="number"
              placeholder={effectiveBudget ? `৳${effectiveBudget}` : '৳ বাজেট দিন'}
              value={customBudget}
              onChange={(e) =>
                setCustomBudget(e.target.value ? parseFloat(e.target.value) : '')
              }
              className="w-28 px-2.5 py-1 bg-slate-950/80 border border-white/10 rounded-lg text-white font-bold text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="text-slate-400">
            মোট দিন সংখ্যা: <span className="font-bold text-emerald-300">{dayCount} দিন</span> |
            মোট ট্রানজেকশন: <span className="font-bold text-white">{filteredExpenses.length} টি</span>
          </div>
        </div>
      </div>

      {/* Printable Report Title Header (Visible during Print) */}
      <div className="hidden print:block mb-6 border-b pb-4">
        <h1 className="text-2xl font-bold text-black">হিসাব-কিতাব: ফাইনান্সিয়াল সামারি স্টেটমেন্ট</h1>
        <p className="text-sm text-gray-600">
          সময়কাল: {startDate} থেকে {endDate} ({dayCount} দিন)
        </p>
      </div>

      {/* KPI Overview Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Budget Card */}
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 rounded-2xl shadow-md space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>মোট বাজেট/আয়</span>
            <Receipt className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">
            ৳{effectiveBudget.toLocaleString('bn-BD')}
          </div>
          <p className="text-[11px] text-slate-400">
            {customBudget ? 'কাস্টম বাজেট' : `${activeMonthKey} এর বাজেট`}
          </p>
        </div>

        {/* Total Spent Card */}
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 rounded-2xl shadow-md space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>মোট খরচ</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-400">
            ৳{totalExpense.toLocaleString('bn-BD')}
          </div>
          <p className="text-[11px] text-slate-400">
            গড় খরচ: ৳{dailyAverage.toLocaleString('bn-BD')} / দিন
          </p>
        </div>

        {/* Remaining / Net Savings Card */}
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 rounded-2xl shadow-md space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>অবশিষ্ট / সঞ্চয়</span>
            {remainingBalance >= 0 ? (
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div
            className={`text-xl sm:text-2xl font-black ${
              remainingBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            ৳{remainingBalance.toLocaleString('bn-BD')}
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            {remainingBalance >= 0 ? (
              <span className="text-emerald-300 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {savingsRatio.toFixed(0)}% সঞ্চয় সংরক্ষিত
              </span>
            ) : (
              <span className="text-rose-400 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> বাজেট ওভার লিমিট
              </span>
            )}
          </div>
        </div>

        {/* Highest Spend Category */}
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 rounded-2xl shadow-md space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>সর্বোচ্চ খরচের খাত</span>
            <PieIcon className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-lg font-bold text-purple-300 truncate">
            {highestCategory ? highestCategory.name : 'নেই'}
          </div>
          <p className="text-[11px] text-slate-400">
            {highestCategory
              ? `৳${highestCategory.amount.toLocaleString('bn-BD')} (${highestCategory.percentage}%)`
              : 'কোনো খরচ পাওয়া যায়নি'}
          </p>
        </div>
      </div>

      {/* AI Smart Executive Report Box */}
      <div className="bg-gradient-to-br from-purple-900/30 via-slate-900/80 to-indigo-900/30 border border-purple-500/30 backdrop-blur-xl p-5 sm:p-6 rounded-3xl shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-purple-500/20 text-purple-300 rounded-xl border border-purple-400/30">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">এআই এক্সিকিউটিভ সামারি রিপোর্ট</h3>
              <p className="text-xs text-slate-300">
                এই সময়কালের খরচের ধরন বিশ্লেষণ করে এআই ভিত্তিক পরামর্শ ও সামারি পর্যালোচনা
              </p>
            </div>
          </div>

          <button
            onClick={handleGenerateAIReport}
            disabled={aiReportLoading}
            className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{aiReportLoading ? 'এআই সামারি তৈরি হচ্ছে...' : 'এআই সামারি জেনারেট করুন'}</span>
          </button>
        </div>

        {aiReportText && (
          <div className="pt-3 border-t border-purple-500/20 text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line bg-purple-950/30 p-4 rounded-2xl border border-purple-500/20">
            {aiReportText}
          </div>
        )}
      </div>

      {/* Grid Section: Category Breakdown + Payment Method Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Spending Breakdown (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 backdrop-blur-xl p-5 rounded-2xl space-y-4 shadow-lg">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>ক্যাটাগরি ভিত্তিক খরচের বিবরণ</span>
            </h3>
            <span className="text-xs text-slate-400">
              মোট: ৳{totalExpense.toLocaleString('bn-BD')}
            </span>
          </div>

          <div className="space-y-3.5">
            {categorySummary.map((cat) => (
              <div key={cat.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{cat.icon}</span>
                    <span className="font-semibold text-slate-200">{cat.name}</span>
                    <span className="text-[11px] text-slate-400">({cat.count}টি খরচ)</span>
                  </div>
                  <div className="font-bold text-white">
                    ৳{cat.amount.toLocaleString('bn-BD')}{' '}
                    <span className="text-xs font-normal text-slate-400">({cat.percentage}%)</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${cat.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Payment Methods & Highlights */}
        <div className="space-y-6">
          {/* Payment Method Distribution */}
          <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-5 rounded-2xl space-y-4 shadow-lg">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-white/10">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>পেমেন্ট মাধ্যম অনুযায়ী</span>
            </h3>

            <div className="space-y-3">
              {Object.entries(paymentSummary).map(([method, amt]) => {
                const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                return (
                  <div
                    key={method}
                    className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-200 block">{method}</span>
                      <span className="text-slate-400 text-[11px]">{pct}% ব্যবহার</span>
                    </div>
                    <div className="font-extrabold text-white text-sm">
                      ৳{amt.toLocaleString('bn-BD')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Key Period Highlights */}
          <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-5 rounded-2xl space-y-3 shadow-lg text-xs">
            <h3 className="font-bold text-white pb-2 border-b border-white/10">
              হাইলাইটস ও পরিসংখ্যান
            </h3>
            <div className="space-y-2 text-slate-300">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">সর্বোচ্চ খরচের দিন:</span>
                <span className="font-bold text-emerald-300">
                  {dailyBreakdown.maxDay
                    ? `${dailyBreakdown.maxDay} (৳${dailyBreakdown.maxAmount})`
                    : 'নেই'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">দৈনিক গড় খরচ:</span>
                <span className="font-bold text-white">৳{dailyAverage}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">মোট দিন গণনায়:</span>
                <span className="font-bold text-white">{dayCount} দিন</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">বাজেট স্ট্যাটাস:</span>
                <span
                  className={`font-bold ${
                    remainingBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {remainingBalance >= 0 ? 'নিয়ন্ত্রণে রয়েছে' : 'বাজেটের অতিরিক্ত'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
