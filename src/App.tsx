import React, { useState, useEffect } from 'react';
import {
  PieChart as PieChartIcon,
  Sparkles,
  ListCheck,
  CalendarDays,
  Plus,
  FileText,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { AIScannerView } from './components/AIScannerView';
import { ExpenseListView } from './components/ExpenseListView';
import { AnalyticsView } from './components/AnalyticsView';
import { SummaryReportView } from './components/SummaryReportView';
import { ExpenseModal } from './components/ExpenseModal';
import { BudgetModal } from './components/BudgetModal';
import { Toast } from './components/Toast';
import { Expense, ParsedAIItem, UserProfile, CATEGORIES } from './types';
import {
  subscribeExpenses,
  subscribeBudgets,
  addExpenseToCloud,
  updateExpenseInCloud,
  deleteExpenseFromCloud,
  saveBudgetToCloud,
  batchAddExpensesToCloud,
  migrateLocalDataToCloud,
} from './lib/firebase';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ai' | 'history' | 'analytics' | 'summary'>('dashboard');
  const [currentMonth, setCurrentMonth] = useState<string>(new Date().toISOString().substring(0, 7));

  // Local & Cloud State
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem('hishab_expenses');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [budgets, setBudgets] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('hishab_budgets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [userProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('hishab_profile');
      return saved ? JSON.parse(saved) : { name: 'ব্যবহারকারী', avatar: '👤' };
    } catch {
      return { name: 'ব্যবহারকারী', avatar: '👤' };
    }
  });

  // Modal & Toast states
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initial migration & Firestore real-time subscriptions
  useEffect(() => {
    // Attempt local-to-cloud migration if Firestore is clean
    migrateLocalDataToCloud(expenses, budgets);

    // Subscribe to real-time Firestore expenses
    const unsubscribeExpenses = subscribeExpenses((cloudExpenses) => {
      setExpenses(cloudExpenses);
      localStorage.setItem('hishab_expenses', JSON.stringify(cloudExpenses));
    });

    // Subscribe to real-time Firestore budgets
    const unsubscribeBudgets = subscribeBudgets((cloudBudgets) => {
      setBudgets(cloudBudgets);
      localStorage.setItem('hishab_budgets', JSON.stringify(cloudBudgets));
    });

    return () => {
      unsubscribeExpenses();
      unsubscribeBudgets();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (id: string) => {
    const found = expenses.find((e) => e.id === id);
    if (found) {
      setEditingExpense(found);
      setIsExpenseModalOpen(true);
    }
  };

  const handleSaveExpense = async (data: Omit<Expense, 'id' | 'createdAt'>, editId?: string) => {
    try {
      if (editId) {
        await updateExpenseInCloud(editId, data);
        showToast('খরচের তথ্য ফায়ারবেসে আপডেট হয়েছে!');
      } else {
        await addExpenseToCloud(data);
        showToast('নতুন খরচ ফায়ারবেসে যোগ করা হয়েছে!');
      }
    } catch (err) {
      console.error('Firebase save error:', err);
      // Fallback local state if offline
      if (editId) {
        setExpenses((prev) => prev.map((e) => (e.id === editId ? { ...e, ...data } : e)));
      } else {
        const newExpense: Expense = {
          id: crypto.randomUUID(),
          ...data,
          createdAt: new Date().toISOString(),
        };
        setExpenses((prev) => [newExpense, ...prev]);
      }
      showToast('খরচ আপডেট করা হয়েছে (লোকাল)');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (window.confirm('আপনি কি নিশ্চিত যে এই খরচের হিসাবটি মুছে ফেলতে চান?')) {
      try {
        await deleteExpenseFromCloud(id);
        showToast('খরচটি ফায়ারবেস থেকে মুছে ফেলা হয়েছে');
      } catch (err) {
        console.error('Firebase delete error:', err);
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        showToast('খরচটি মুছে ফেলা হয়েছে');
      }
    }
  };

  const handleSaveBudget = async (amount: number) => {
    try {
      await saveBudgetToCloud(currentMonth, amount);
      showToast('চলতি মাসের বাজেট ফায়ারবেসে সেভ করা হয়েছে!');
    } catch (err) {
      console.error('Firebase budget save error:', err);
      setBudgets((prev) => ({ ...prev, [currentMonth]: amount }));
      showToast('বাজেট লোকালি সেভ হয়েছে!');
    }
  };

  const handleBatchSaveAIExpenses = async (items: ParsedAIItem[]) => {
    const newItems: Omit<Expense, 'id'>[] = items.map((item) => ({
      amount: item.amount,
      category: item.category || 'other',
      date: item.date || new Date().toISOString().substring(0, 10),
      payment: item.payment || 'ক্যাশ',
      note: item.note || '',
      createdAt: new Date().toISOString(),
    }));

    try {
      await batchAddExpensesToCloud(newItems);
      showToast(`${newItems.length} টি খরচ ফায়ারবেসে যোগ করা হয়েছে!`);
    } catch (err) {
      console.error('Firebase batch save error:', err);
      const localItems: Expense[] = newItems.map((n) => ({ ...n, id: crypto.randomUUID() }));
      setExpenses((prev) => [...localItems, ...prev]);
      showToast(`${newItems.length} টি খরচ লোকালি যোগ করা হয়েছে!`);
    }
    setActiveTab('dashboard');
  };

  const handleExportCSV = () => {
    const filtered = expenses.filter((exp) => exp.date && exp.date.startsWith(currentMonth));
    if (filtered.length === 0) {
      showToast('এক্সপোর্ট করার জন্য কোনো ডেটা নেই');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
    csvContent += 'তারিখ,ক্যাটাগরি,বিবরণ,পেমেন্ট মাধ্যম,পরিমাণ (টাকা)\n';

    filtered.forEach((item) => {
      const cat = CATEGORIES.find((c) => c.id === item.category)?.name || item.category;
      const row = `"${item.date}","${cat}","${item.note || ''}","${item.payment || ''}","${item.amount}"`;
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Expense_Report_${currentMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-tr from-indigo-950 via-slate-900 to-emerald-950 text-slate-100 relative overflow-x-hidden antialiased selection:bg-emerald-400 selection:text-slate-950">
      {/* Background Glowing Ambient Orbs */}
      <div className="fixed top-[-10%] right-[-10%] w-[500px] h-[500px] bg-emerald-500/15 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[160px] pointer-events-none"></div>
      <div className="fixed top-[40%] left-[30%] w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[150px] pointer-events-none"></div>

      {/* Navbar Header */}
      <Navbar onOpenExpenseModal={handleOpenAddExpense} />

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 relative z-10">
        {/* Quick Action Banner */}
        <div className="bg-slate-900/60 border border-white/10 backdrop-blur-xl p-4 sm:p-5 rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">দৈনন্দিন খরচ এন্ট্রি</h2>
              <p className="text-xs text-slate-400">ম্যানুয়াল এন্ট্রি বা এআই স্ক্যানার</p>
            </div>
          </div>

          <button
            onClick={handleOpenAddExpense}
            className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-lg shadow-emerald-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ খরচ লিখুন</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 sm:space-x-2 bg-white/5 backdrop-blur-xl border border-white/10 p-1.5 rounded-2xl overflow-x-auto text-xs sm:text-sm font-medium shadow-lg shadow-black/20">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 min-w-[120px] py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white/15 text-white border border-white/20 shadow-md font-bold backdrop-blur-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <PieChartIcon className="w-4 h-4 text-emerald-400" />
            <span>ড্যাশবোর্ড</span>
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer ${
              activeTab === 'ai'
                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/40 shadow-md font-bold backdrop-blur-md'
                : 'text-purple-300/80 hover:text-purple-200 hover:bg-purple-500/10'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>স্মার্ট এআই এন্ট্রি & অ্যাডভাইজার</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 min-w-[120px] py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white/15 text-white border border-white/20 shadow-md font-bold backdrop-blur-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ListCheck className="w-4 h-4 text-slate-300" />
            <span>খরচের তালিকা</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 min-w-[120px] py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-white/15 text-white border border-white/20 shadow-md font-bold backdrop-blur-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <CalendarDays className="w-4 h-4 text-slate-300" />
            <span>মাসিক হিস্ট্রি</span>
          </button>

          <button
            onClick={() => setActiveTab('summary')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse transition cursor-pointer ${
              activeTab === 'summary'
                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 shadow-md font-bold backdrop-blur-md'
                : 'text-emerald-300/80 hover:text-emerald-200 hover:bg-emerald-500/10'
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>সামারি রিপোর্ট</span>
          </button>
        </div>

        {/* Views */}
        {activeTab === 'dashboard' && (
          <DashboardView
            currentMonth={currentMonth}
            onMonthChange={setCurrentMonth}
            expenses={expenses}
            budget={budgets[currentMonth] || 0}
            onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
            onExportCSV={handleExportCSV}
          />
        )}

        {activeTab === 'ai' && (
          <AIScannerView
            currentMonth={currentMonth}
            budget={budgets[currentMonth] || 0}
            expenses={expenses}
            onBatchSaveAIExpenses={handleBatchSaveAIExpenses}
            showToast={showToast}
          />
        )}

        {activeTab === 'history' && (
          <ExpenseListView
            currentMonth={currentMonth}
            expenses={expenses}
            onEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteExpense}
            onOpenAddModal={handleOpenAddExpense}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            expenses={expenses}
            budgets={budgets}
            onSelectMonth={(m) => {
              setCurrentMonth(m);
              setActiveTab('dashboard');
            }}
          />
        )}

        {activeTab === 'summary' && (
          <SummaryReportView
            expenses={expenses}
            budgets={budgets}
            showToast={showToast}
          />
        )}
      </main>

      {/* Modals & Toast */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSave={handleSaveExpense}
        editingExpense={editingExpense}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        currentBudget={budgets[currentMonth] || 0}
        onSaveBudget={handleSaveBudget}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
