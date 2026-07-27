import React, { useState } from 'react';
import {
  Receipt,
  PenTool,
  Camera,
  UploadCloud,
  Wand2,
  X,
  CheckCheck,
  Lightbulb,
  Bot,
  TrendingUp,
  Loader2,
  Utensils,
  Bus,
  FileText,
  ShoppingBag,
  Cross,
  Gamepad2,
  GraduationCap,
  Package,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Expense, ParsedAIItem, CATEGORIES, getCategoryInfo } from '../types';
import { Tag } from 'lucide-react';

interface AIScannerViewProps {
  currentMonth: string;
  budget: number;
  expenses: Expense[];
  onBatchSaveAIExpenses: (items: ParsedAIItem[]) => void;
  showToast: (msg: string) => void;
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

export const AIScannerView: React.FC<AIScannerViewProps> = ({
  currentMonth,
  budget,
  expenses,
  onBatchSaveAIExpenses,
  showToast,
}) => {
  // Parsing states
  const [textInput, setTextInput] = useState('');
  const [selectedBase64, setSelectedBase64] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedAIItem[]>([]);

  // Advisor states
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);
  const [advisorAdvice, setAdvisorAdvice] = useState<string | null>(null);
  const [customQuery, setCustomQuery] = useState('');
  const [isAskingQuery, setIsAskingQuery] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const full = evt.target?.result as string;
      const base64 = full.split(',')[1];
      setSelectedBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setSelectedBase64(null);
    setSelectedFileName(null);
  };

  const parseWithGemini = async () => {
    if (!textInput.trim() && !selectedBase64) {
      showToast('দয়া করে কোনো লেখা বা ছবি প্রদান করুন');
      return;
    }

    setIsParsing(true);
    try {
      const res = await fetch('/api/ai/parse-expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          textInput: textInput.trim(),
          base64Image: selectedBase64,
          mimeType: 'image/png',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse');

      if (data.items && Array.isArray(data.items)) {
        setParsedItems(data.items);
        showToast('এআই সাফল্যের সাথে খরচের ডেটা বের করেছে!');
      } else {
        setParsedItems([]);
        showToast('কোনো খরচের তথ্য পাওয়া যায়নি');
      }
    } catch (err: any) {
      console.error('Parse error:', err);
      showToast(err.message || 'এআই খরচের ডেটা বুঝতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmSave = () => {
    if (parsedItems.length === 0) return;
    onBatchSaveAIExpenses(parsedItems);
    setParsedItems([]);
    setTextInput('');
    clearImage();
  };

  const generateAdvice = async () => {
    const filteredExpenses = expenses.filter((exp) => exp.date && exp.date.startsWith(currentMonth));
    const totalSpent = filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const categoryBreakdown: Record<string, number> = {};
    filteredExpenses.forEach((item) => {
      const catName = CATEGORIES.find((c) => c.id === item.category)?.name || item.category;
      categoryBreakdown[catName] = (categoryBreakdown[catName] || 0) + Number(item.amount || 0);
    });

    setIsGeneratingAdvice(true);
    try {
      const res = await fetch('/api/ai/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentMonth,
          budget,
          totalSpent,
          categoryBreakdown,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate advice');

      setAdvisorAdvice(data.advice);
      showToast('এআই বাজেট অডিট সম্পন্ন হয়েছে!');
    } catch (err: any) {
      console.error('Advice error:', err);
      showToast(err.message || 'এআই রিপোর্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!customQuery.trim()) {
      showToast('দয়া করে আপনার প্রশ্নটি লিখুন');
      return;
    }

    const filteredExpenses = expenses.filter((exp) => exp.date && exp.date.startsWith(currentMonth));
    const totalSpent = filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    setIsAskingQuery(true);
    try {
      const res = await fetch('/api/ai/custom-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: customQuery.trim(),
          currentMonth,
          budget,
          totalSpent,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to answer query');

      setAdvisorAdvice(data.answer);
      setCustomQuery('');
    } catch (err: any) {
      console.error('Custom Q&A error:', err);
      showToast(err.message || 'উত্তর তৈরিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsAskingQuery(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Box: Smart Text/Receipt AI Parser */}
      <div className="lg:col-span-6 bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-purple-500/20 shadow-lg space-y-5 text-white">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center font-bold text-lg">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">এআই স্মার্ট এন্ট্রি & রসিদ স্ক্যানার</h3>
            <p className="text-xs text-slate-400">মেমোর ছবি বা এক বাক্যে লেখা সব খরচ এক ক্লিকে এন্ট্রি করুন</p>
          </div>
        </div>

        {/* Input Modes */}
        <div className="space-y-4">
          {/* Mode 1: Natural Text Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
              <PenTool className="w-3.5 h-3.5 text-purple-400" /> স্বাভাবিক বাক্যে খরচ লিখুন:
            </label>
            <textarea
              rows={3}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="যেমন: 'আজকে বাজারে ১০০০ টাকা খরচ করলাম, বিকেলে ৫০ টাকা রিকশা ভাড়া এবং রাতে ২০০ টাকার ওষুধ কিনলাম'"
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-400 focus:border-purple-400 outline-none backdrop-blur-sm"
            />
          </div>

          {/* Mode 2: Image Receipt Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-purple-400" /> অথবা রসিদ/মেমোর ছবি আপলোড করুন:
            </label>
            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="ai-file-input"
                className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-purple-400/30 rounded-xl cursor-pointer bg-purple-500/10 hover:bg-purple-500/20 transition"
              >
                <div className="flex flex-col items-center justify-center pt-2 pb-2">
                  <UploadCloud className="w-6 h-6 text-purple-300 mb-1" />
                  <p className="text-xs font-semibold text-purple-200">
                    {selectedFileName || 'ক্লিক করে ছবি বা রসিদ সিলেক্ট করুন'}
                  </p>
                  <p className="text-[11px] text-slate-400">JPG, PNG বা WEBP সমর্থন করে</p>
                </div>
                <input
                  id="ai-file-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {selectedBase64 && (
              <div className="mt-2 relative">
                <img
                  src={`data:image/png;base64,${selectedBase64}`}
                  alt="Receipt Preview"
                  className="max-h-36 rounded-xl border border-white/10 mx-auto object-contain"
                />
                <button
                  onClick={clearImage}
                  className="absolute top-1 right-1 bg-rose-500 hover:bg-rose-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs shadow-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Process Button */}
          <button
            onClick={parseWithGemini}
            disabled={isParsing}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-purple-600/25 transition flex items-center justify-center space-x-2 space-x-reverse cursor-pointer disabled:opacity-50"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gemini AI বিশ্লেষণ করছে...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Gemini AI দিয়ে প্রসেস করুন</span>
              </>
            )}
          </button>
        </div>

        {/* Parsed Preview Box */}
        {parsedItems.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                ডিটেক্ট করা খরচের তালিকা:
              </h4>
              <span className="text-xs font-semibold px-2 py-0.5 bg-purple-500/20 text-purple-200 border border-purple-400/30 rounded-full">
                {parsedItems.length} টি
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {parsedItems.map((item, idx) => {
                const catObj = getCategoryInfo(item.category);
                const IconComp = CATEGORY_ICONS[catObj.id] || Tag;


                return (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-purple-500/20 bg-purple-500/10 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <span
                        className={`w-6 h-6 rounded-lg ${catObj.bgColor} text-white flex items-center justify-center text-[10px]`}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <span className="font-bold text-white">{item.note || catObj.name}</span>
                        <span className="text-[10px] text-slate-400 block">
                          {item.date} • {item.payment || 'ক্যাশ'}
                        </span>
                      </div>
                    </div>
                    <div className="text-left font-extrabold text-purple-200 text-sm">
                      ৳{item.amount}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleConfirmSave}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center justify-center space-x-1.5 space-x-reverse cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>সবকটি খরচ সিস্টেমে যোগ করুন</span>
            </button>
          </div>
        )}
      </div>

      {/* Right Box: AI Budget Audit & Advisor */}
      <div className="lg:col-span-6 bg-white/5 backdrop-blur-xl p-5 rounded-2xl border border-indigo-500/20 shadow-lg flex flex-col justify-between space-y-4 text-white">
        <div>
          <div className="flex items-center space-x-3 space-x-reverse mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-lg">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">এআই ফাইনান্সিয়াল উপদেষ্টা & অডিট</h3>
              <p className="text-xs text-slate-400">
                আপনার বাজেটের ওপর Gemini AI এর স্মার্ট মতামত ও সেভিংস টিপস
              </p>
            </div>
          </div>

          <div className="p-4 bg-indigo-500/15 rounded-xl border border-indigo-500/25 mb-4">
            <p className="text-xs text-indigo-200 leading-relaxed flex items-start gap-1.5">
              <Bot className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                Gemini AI আপনার চলতি মাসের বাজেট ও ক্যাটাগরিভিত্তিক খরচের প্রবণতা এনালাইসিস করে
                তাৎক্ষণিক পরামর্শ ও কাস্টম সেভিংস টিপস প্রদান করবে।
              </span>
            </p>
          </div>

          <button
            onClick={generateAdvice}
            disabled={isGeneratingAdvice}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition flex items-center justify-center space-x-2 space-x-reverse mb-4 cursor-pointer disabled:opacity-50"
          >
            {isGeneratingAdvice ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gemini AI খরচ অডিট করছে...</span>
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4" />
                <span>চলতি মাসের এআই বাজেট রিপোর্ট তৈরি করুন</span>
              </>
            )}
          </button>

          {advisorAdvice && (
            <div className="min-h-[160px] p-4 bg-white/5 rounded-xl border border-white/10 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-none">
              <ReactMarkdown>{advisorAdvice}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Custom Ask Box */}
        <div className="pt-3 border-t border-white/10">
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            এআই এর কাছে যেকোনো বাজেট প্রশ্ন করুন:
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="যেমন: 'আমি কিভাবে চলতি মাসে ৫০০ টাকা বাচাতে পারি?'"
              className="flex-1 py-2 px-3 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-400 outline-none"
            />
            <button
              onClick={handleAskQuestion}
              disabled={isAskingQuery}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isAskingQuery ? 'প্রসেসিং...' : 'জিগ্যেস করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
