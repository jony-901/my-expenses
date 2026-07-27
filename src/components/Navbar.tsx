import React from 'react';
import { Wallet, Sparkles, Plus, Database } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  onOpenExpenseModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenExpenseModal }) => {
  return (
    <header className="bg-slate-900/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-30 shadow-xl shadow-black/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand Name */}
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-400 via-teal-400 to-emerald-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/30 font-bold ring-2 ring-emerald-400/30">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black bg-gradient-to-r from-white via-slate-100 to-emerald-200 bg-clip-text text-transparent">
                  হিসাব-কিতাব
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">স্মার্ট এক্সপেন্স ট্র্যাকার ও এআই উপদেষ্টা</p>
            </div>
          </div>

          {/* Right subtitle badge or clean right side */}
          <div className="flex items-center">
            <span className="text-xs text-slate-400 font-semibold bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              পার্সোনাল ফাইনান্স
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
