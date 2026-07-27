import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Expense } from '../types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific database ID if provided
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);

// Sign in anonymously if permitted; fallback gracefully if restricted
let currentUser: User | null = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
  }
});

// Attempt anonymous sign-in safely without failing application execution
signInAnonymously(auth).catch((err: any) => {
  // If anonymous sign in is restricted in project settings (auth/admin-restricted-operation), handle gracefully
  if (err?.code === 'auth/admin-restricted-operation') {
    console.warn('Firebase Anonymous Auth is restricted on this project. Firestore will operate in open/unauthenticated mode.');
  } else {
    console.warn('Firebase Auth notice:', err?.message || err);
  }
});

// Firestore Collection References
const EXPENSES_COLLECTION = 'expenses';
const BUDGETS_COLLECTION = 'budgets';

/**
 * Subscribe to real-time updates for expenses
 */
export function subscribeExpenses(onData: (expenses: Expense[]) => void) {
  const expensesRef = collection(db, EXPENSES_COLLECTION);
  const q = query(expensesRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Expense[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          amount: Number(data.amount) || 0,
          category: data.category || 'other',
          date: data.date || '',
          payment: data.payment || 'ক্যাশ',
          note: data.note || '',
          createdAt: data.createdAt || new Date().toISOString(),
        };
      });
      onData(items);
    },
    (error) => {
      console.error('Error listening to expenses:', error);
    }
  );
}

/**
 * Subscribe to real-time updates for budgets
 */
export function subscribeBudgets(onData: (budgets: Record<string, number>) => void) {
  const budgetsRef = collection(db, BUDGETS_COLLECTION);

  return onSnapshot(
    budgetsRef,
    (snapshot) => {
      const map: Record<string, number> = {};
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && data.month) {
          map[data.month] = Number(data.amount) || 0;
        }
      });
      onData(map);
    },
    (error) => {
      console.error('Error listening to budgets:', error);
    }
  );
}

/**
 * Add single expense to Firestore
 */
export async function addExpenseToCloud(expense: Omit<Expense, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<string> {
  const expenseId = expense.id || crypto.randomUUID();
  const docRef = doc(db, EXPENSES_COLLECTION, expenseId);
  const expenseData = {
    amount: Number(expense.amount),
    category: expense.category,
    date: expense.date,
    payment: expense.payment,
    note: expense.note || '',
    createdAt: expense.createdAt || new Date().toISOString(),
    userId: currentUser?.uid || 'anonymous',
  };

  await setDoc(docRef, expenseData, { merge: true });
  return expenseId;
}

/**
 * Update single expense in Firestore
 */
export async function updateExpenseInCloud(id: string, data: Partial<Expense>): Promise<void> {
  const docRef = doc(db, EXPENSES_COLLECTION, id);
  const updatePayload: Record<string, any> = {};

  if (data.amount !== undefined) updatePayload.amount = Number(data.amount);
  if (data.category !== undefined) updatePayload.category = data.category;
  if (data.date !== undefined) updatePayload.date = data.date;
  if (data.payment !== undefined) updatePayload.payment = data.payment;
  if (data.note !== undefined) updatePayload.note = data.note;

  await setDoc(docRef, updatePayload, { merge: true });
}

/**
 * Delete expense from Firestore
 */
export async function deleteExpenseFromCloud(id: string): Promise<void> {
  const docRef = doc(db, EXPENSES_COLLECTION, id);
  await deleteDoc(docRef);
}

/**
 * Save budget for a specific month
 */
export async function saveBudgetToCloud(month: string, amount: number): Promise<void> {
  const docRef = doc(db, BUDGETS_COLLECTION, month);
  await setDoc(docRef, {
    month,
    amount: Number(amount),
    userId: currentUser?.uid || 'anonymous',
    updatedAt: new Date().toISOString(),
  }, { merge: true });
}

/**
 * Batch add AI parsed items to Firestore
 */
export async function batchAddExpensesToCloud(items: Omit<Expense, 'id'>[]): Promise<void> {
  const batch = writeBatch(db);
  items.forEach((item) => {
    const newId = crypto.randomUUID();
    const docRef = doc(db, EXPENSES_COLLECTION, newId);
    batch.set(docRef, {
      amount: Number(item.amount),
      category: item.category,
      date: item.date,
      payment: item.payment,
      note: item.note || '',
      createdAt: item.createdAt || new Date().toISOString(),
      userId: currentUser?.uid || 'anonymous',
    });
  });
  await batch.commit();
}

/**
 * Migrate local expenses & budgets to Firestore if Firestore is empty
 */
export async function migrateLocalDataToCloud(localExpenses: Expense[], localBudgets: Record<string, number>) {
  try {
    const expensesRef = collection(db, EXPENSES_COLLECTION);
    const snap = await getDocs(expensesRef);
    if (snap.empty && localExpenses.length > 0) {
      console.log('Migrating local expenses to Firestore...');
      const batch = writeBatch(db);
      localExpenses.forEach((exp) => {
        const docRef = doc(db, EXPENSES_COLLECTION, exp.id || crypto.randomUUID());
        batch.set(docRef, {
          amount: Number(exp.amount),
          category: exp.category,
          date: exp.date,
          payment: exp.payment,
          note: exp.note || '',
          createdAt: exp.createdAt || new Date().toISOString(),
          userId: currentUser?.uid || 'anonymous',
        });
      });
      await batch.commit();
    }

    const budgetsRef = collection(db, BUDGETS_COLLECTION);
    const bSnap = await getDocs(budgetsRef);
    if (bSnap.empty && Object.keys(localBudgets).length > 0) {
      const bBatch = writeBatch(db);
      Object.entries(localBudgets).forEach(([m, amt]) => {
        const bDoc = doc(db, BUDGETS_COLLECTION, m);
        bBatch.set(bDoc, {
          month: m,
          amount: Number(amt),
          userId: currentUser?.uid || 'anonymous',
          updatedAt: new Date().toISOString(),
        });
      });
      await bBatch.commit();
    }
  } catch (err) {
    console.error('Error during cloud migration:', err);
  }
}
