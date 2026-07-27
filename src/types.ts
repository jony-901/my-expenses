export interface Expense {
  id: string;
  amount: number;
  category: string;
  date: string;
  payment: string;
  note: string;
  createdAt: string;
}

export interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  bgColor: string;
}

export interface ParsedAIItem {
  amount: number;
  category: string;
  note: string;
  payment: string;
  date: string;
}

export interface UserProfile {
  name: string;
  avatar: string;
  email?: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'food', name: 'খাবার ও মুদি', icon: 'Utensils', color: '#f59e0b', bgColor: 'bg-amber-500' },
  { id: 'transport', name: 'যাতায়াত ও জ্বালানি', icon: 'Bus', color: '#3b82f6', bgColor: 'bg-blue-500' },
  { id: 'bills', name: 'ঘর ভাড়া ও ইউটিলিটি বিল', icon: 'FileText', color: '#ef4444', bgColor: 'bg-red-500' },
  { id: 'shopping', name: 'কেনাকাটা ও পোশাক', icon: 'ShoppingBag', color: '#ec4899', bgColor: 'bg-pink-500' },
  { id: 'health', name: 'চিকিৎসা ও ঔষধ', icon: 'Cross', color: '#10b981', bgColor: 'bg-emerald-500' },
  { id: 'entertainment', name: 'বিনোদন ও ঘোরাঘুরি', icon: 'Gamepad2', color: '#8b5cf6', bgColor: 'bg-purple-500' },
  { id: 'education', name: 'শিক্ষা ও বইপত্র', icon: 'GraduationCap', color: '#06b6d4', bgColor: 'bg-cyan-500' },
  { id: 'other', name: 'অন্যান্য খরচ', icon: 'Package', color: '#64748b', bgColor: 'bg-slate-500' },
];

export const PAYMENT_METHODS = [
  { id: 'ক্যাশ', name: 'ক্যাশ' },
  { id: 'বিকাশ/নগদ', name: 'বিকাশ / নগদ / MFS' },
  { id: 'কার্ড/ব্যাংক', name: 'কার্ড / ব্যাংক' },
];

export function getCategoryInfo(categoryKey: string): CategoryInfo {
  if (!categoryKey) return CATEGORIES[7];
  const found = CATEGORIES.find((c) => c.id === categoryKey || c.name === categoryKey);
  if (found) return found;
  return {
    id: categoryKey,
    name: categoryKey,
    icon: 'Tag',
    color: '#10b981',
    bgColor: 'bg-emerald-500',
  };
}

