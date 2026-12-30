import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEMO_CONVERSATION,
  DEMO_MESSAGES,
  DEMO_PROFILE,
  DEMO_USER_ID,
  createSeedAvoidedPurchases,
  createSeedBudgets,
  createSeedExpenses,
  createSeedPriceAlerts,
  createSeedSavingsGoals,
  createSeedShoppingItems,
} from '../lib/demoData';
import { currentMonthKey, todayIsoDate } from '../lib/format';
import { checkLiveSearchHealth } from '../lib/api';
import type {
  AiConversation,
  AvoidedPurchase,
  BackendHealthStatus,
  BudgetAllocation,
  ChatMessage,
  CurrencyCode,
  Expense,
  PriceAlert,
  Profile,
  SavedProductRecord,
  SavingsGoal,
  SearchHistoryEntry,
  ShoppingItem,
  UniversalProduct,
} from '../types';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

export interface AppDataContextValue {
  household: Profile;
  updateHousehold: (patch: Partial<Profile>) => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  syncMode: 'live' | 'unconfigured' | 'offline' | 'loading' | 'local';
  liveHealth: BackendHealthStatus | null;
  budgets: BudgetAllocation[];
  expenses: Expense[];
  shoppingItems: ShoppingItem[];
  avoidedPurchases: AvoidedPurchase[];
  savingsGoals: SavingsGoal[];
  priceAlerts: PriceAlert[];
  savedProducts: SavedProductRecord[];
  recentlyViewed: UniversalProduct[];
  searchHistory: SearchHistoryEntry[];
  conversations: AiConversation[];
  messages: ChatMessage[];
  toasts: ToastNotice[];
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;
  isDataLoading: boolean;
  hasNoRecords: boolean;
  loadSampleData: () => Promise<void>;

  // Budgets
  upsertBudget: (input: Omit<BudgetAllocation, 'id' | 'userId'>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  // Expenses
  addExpense: (input: Omit<Expense, 'id' | 'userId'>) => Promise<void>;
  updateExpense: (id: string, patch: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Shopping list
  addShoppingItem: (input: Omit<ShoppingItem, 'id' | 'userId'>) => Promise<void>;
  updateShoppingItem: (id: string, patch: Partial<ShoppingItem>) => Promise<void>;
  deleteShoppingItem: (id: string) => Promise<void>;
  confirmPurchaseToExpense: (
    item: ShoppingItem,
    actualPaidPrice: number,
    confirmedSavings: number,
    merchant: string
  ) => Promise<void>;

  // Avoided unnecessary purchases
  addAvoidedPurchase: (input: Omit<AvoidedPurchase, 'id' | 'userId'>) => Promise<void>;
  deleteAvoidedPurchase: (id: string) => Promise<void>;

  // Goals
  addSavingsGoal: (input: Omit<SavingsGoal, 'id' | 'userId'>) => Promise<void>;
  updateSavingsGoal: (id: string, patch: Partial<SavingsGoal>) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  contributeToGoal: (id: string, amount: number) => Promise<void>;

  // Price alerts
  addPriceAlert: (input: Omit<PriceAlert, 'id' | 'userId'>) => Promise<void>;
  deletePriceAlert: (id: string) => Promise<void>;

  // Universal discovery state
  toggleSaveProduct: (product: UniversalProduct) => void;
  recordRecentlyViewed: (product: UniversalProduct) => void;
  recordSearchHistory: (entry: Omit<SearchHistoryEntry, 'id' | 'searchedAt'>) => void;
  clearSearchHistory: () => void;

  // AI chat persistence
  createConversation: (title: string) => Promise<string>;
  appendMessage: (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => Promise<void>;
}

const STORAGE_PREFIX = 'smartspend_open_v1_';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [household, setHousehold] = useState<Profile>(() =>
    readLocal<Profile>('household', DEMO_PROFILE)
  );
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => household.currency || 'INR');
  const [isDataLoading, setIsDataLoading] = useState(false);

  const [budgets, setBudgets] = useState<BudgetAllocation[]>(() =>
    readLocal('budgets', createSeedBudgets(DEMO_USER_ID))
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    readLocal('expenses', createSeedExpenses(DEMO_USER_ID))
  );
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() =>
    readLocal('shopping', createSeedShoppingItems(DEMO_USER_ID))
  );
  const [avoidedPurchases, setAvoidedPurchases] = useState<AvoidedPurchase[]>(() =>
    readLocal('avoided', createSeedAvoidedPurchases(DEMO_USER_ID))
  );
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() =>
    readLocal('goals', createSeedSavingsGoals(DEMO_USER_ID))
  );
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(() =>
    readLocal('alerts', createSeedPriceAlerts(DEMO_USER_ID))
  );
  const [savedProducts, setSavedProducts] = useState<SavedProductRecord[]>(() =>
    readLocal<SavedProductRecord[]>('saved_products', [])
  );
  const [recentlyViewed, setRecentlyViewed] = useState<UniversalProduct[]>(() =>
    readLocal<UniversalProduct[]>('recently_viewed', [])
  );
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() =>
    readLocal<SearchHistoryEntry[]>('search_history', [])
  );
  const [conversations, setConversations] = useState<AiConversation[]>(() =>
    readLocal('convs', [DEMO_CONVERSATION])
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readLocal('msgs', DEMO_MESSAGES)
  );
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [liveHealth, setLiveHealth] = useState<BackendHealthStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setHealthLoading(true);
    void checkLiveSearchHealth().then((status) => {
      if (!active) return;
      setLiveHealth(status);
      setHealthLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => { writeLocal('household', household); }, [household]);
  useEffect(() => { writeLocal('budgets', budgets); }, [budgets]);
  useEffect(() => { writeLocal('expenses', expenses); }, [expenses]);
  useEffect(() => { writeLocal('shopping', shoppingItems); }, [shoppingItems]);
  useEffect(() => { writeLocal('avoided', avoidedPurchases); }, [avoidedPurchases]);
  useEffect(() => { writeLocal('goals', savingsGoals); }, [savingsGoals]);
  useEffect(() => { writeLocal('alerts', priceAlerts); }, [priceAlerts]);
  useEffect(() => { writeLocal('saved_products', savedProducts); }, [savedProducts]);
  useEffect(() => { writeLocal('recently_viewed', recentlyViewed); }, [recentlyViewed]);
  useEffect(() => { writeLocal('search_history', searchHistory); }, [searchHistory]);
  useEffect(() => { writeLocal('convs', conversations); }, [conversations]);
  useEffect(() => { writeLocal('msgs', messages); }, [messages]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'success') => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 3600);
    },
    [dismissToast]
  );

  const updateHousehold = useCallback((patch: Partial<Profile>) => {
    setHousehold((prev) => ({ ...prev, ...patch }));
  }, []);

  const setCurrency = useCallback(
    (c: CurrencyCode) => {
      setCurrencyState(c);
      setHousehold((prev) => ({ ...prev, currency: c }));
      notify(`Currency switched to ${c}`, 'info');
    },
    [notify]
  );

  const loadSampleData = useCallback(async () => {
    setIsDataLoading(true);
    try {
      setBudgets(createSeedBudgets(DEMO_USER_ID));
      setExpenses(createSeedExpenses(DEMO_USER_ID));
      setShoppingItems(createSeedShoppingItems(DEMO_USER_ID));
      setAvoidedPurchases(createSeedAvoidedPurchases(DEMO_USER_ID));
      setSavingsGoals(createSeedSavingsGoals(DEMO_USER_ID));
      setPriceAlerts(createSeedPriceAlerts(DEMO_USER_ID));
      setConversations([DEMO_CONVERSATION]);
      setMessages(DEMO_MESSAGES);
      notify('Sample INR household dataset restored');
    } finally {
      setIsDataLoading(false);
    }
  }, [notify]);

  // Budgets
  const upsertBudget = useCallback(
    async (input: Omit<BudgetAllocation, 'id' | 'userId'>) => {
      setBudgets((prev) => {
        const idx = prev.findIndex(
          (b) => b.month === input.month && b.category.toLowerCase() === input.category.toLowerCase()
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], ...input };
          return copy;
        }
        return [...prev, { ...input, id: uid('bud'), userId: DEMO_USER_ID }];
      });
      notify(`Budget saved for ${input.category}`);
    },
    [notify]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      notify('Budget allocation removed', 'info');
    },
    [notify]
  );

  // Expenses
  const addExpense = useCallback(
    async (input: Omit<Expense, 'id' | 'userId'>) => {
      setExpenses((prev) => [
        { ...input, id: uid('exp'), userId: DEMO_USER_ID, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      notify(`Logged expense: ${input.title}`);
    },
    [notify]
  );

  const updateExpense = useCallback(async (id: string, patch: Partial<Expense>) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      notify('Expense deleted', 'info');
    },
    [notify]
  );

  // Shopping list
  const addShoppingItem = useCallback(
    async (input: Omit<ShoppingItem, 'id' | 'userId'>) => {
      setShoppingItems((prev) => [
        { ...input, id: uid('shop'), userId: DEMO_USER_ID, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      notify(`Added "${input.name}" to shopping list`);
    },
    [notify]
  );

  const updateShoppingItem = useCallback(async (id: string, patch: Partial<ShoppingItem>) => {
    setShoppingItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  const deleteShoppingItem = useCallback(
    async (id: string) => {
      setShoppingItems((prev) => prev.filter((i) => i.id !== id));
      notify('Item removed from list', 'info');
    },
    [notify]
  );

  const confirmPurchaseToExpense = useCallback(
    async (
      item: ShoppingItem,
      actualPaidPrice: number,
      confirmedSavings: number,
      merchant: string
    ) => {
      await updateShoppingItem(item.id, {
        purchased: true,
        actualPaidPrice,
        confirmedSavings,
      });
      await addExpense({
        title: item.name,
        category: item.category,
        amount: actualPaidPrice,
        spentAt: todayIsoDate(),
        merchant: merchant || item.preferredRetailer || 'General Store',
        paymentMethod: 'UPI',
        familyMember: item.addedBy || household.familyMembers[0] || 'Family',
        isRecurring: item.isRecurring,
        savedAmount: Math.max(0, confirmedSavings),
        savingsConfirmed: true,
        productUrl: item.productUrl,
        dataProvider: item.dataProvider,
        notes: 'Confirmed from Smart Shopping List',
      });
    },
    [updateShoppingItem, addExpense, household.familyMembers]
  );

  // Avoided unnecessary purchases
  const addAvoidedPurchase = useCallback(
    async (input: Omit<AvoidedPurchase, 'id' | 'userId'>) => {
      setAvoidedPurchases((prev) => [
        { ...input, id: uid('avoid'), userId: DEMO_USER_ID, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      notify(`Tracked avoided purchase: ${input.productName}`);
    },
    [notify]
  );

  const deleteAvoidedPurchase = useCallback(
    async (id: string) => {
      setAvoidedPurchases((prev) => prev.filter((a) => a.id !== id));
      notify('Removed avoided purchase record', 'info');
    },
    [notify]
  );

  // Savings goals
  const addSavingsGoal = useCallback(
    async (input: Omit<SavingsGoal, 'id' | 'userId'>) => {
      setSavingsGoals((prev) => [
        ...prev,
        { ...input, id: uid('goal'), userId: DEMO_USER_ID, createdAt: new Date().toISOString() },
      ]);
      notify(`Created goal: ${input.title}`);
    },
    [notify]
  );

  const updateSavingsGoal = useCallback(async (id: string, patch: Partial<SavingsGoal>) => {
    setSavingsGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  }, []);

  const deleteSavingsGoal = useCallback(
    async (id: string) => {
      setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
      notify('Savings goal removed', 'info');
    },
    [notify]
  );

  const contributeToGoal = useCallback(
    async (id: string, amount: number) => {
      const target = savingsGoals.find((g) => g.id === id);
      if (!target || amount <= 0) return;
      await updateSavingsGoal(id, { currentAmount: target.currentAmount + amount });
      await addExpense({
        title: `Goal Deposit · ${target.title}`,
        category: 'Savings',
        amount,
        spentAt: todayIsoDate(),
        merchant: 'Savings Transfer',
        paymentMethod: 'Bank Transfer',
        familyMember: household.familyMembers[0] || 'Family',
        isRecurring: false,
        savingsConfirmed: false,
      });
    },
    [savingsGoals, updateSavingsGoal, addExpense, household.familyMembers]
  );

  // Price alerts
  const addPriceAlert = useCallback(
    async (input: Omit<PriceAlert, 'id' | 'userId'>) => {
      setPriceAlerts((prev) => [
        { ...input, id: uid('alert'), userId: DEMO_USER_ID, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      notify(`Price watch added for ${input.productName}`);
    },
    [notify]
  );

  const deletePriceAlert = useCallback(
    async (id: string) => {
      setPriceAlerts((prev) => prev.filter((a) => a.id !== id));
      notify('Price watch removed', 'info');
    },
    [notify]
  );

  // Universal discovery helpers
  const toggleSaveProduct = useCallback(
    (product: UniversalProduct) => {
      setSavedProducts((prev) => {
        const exists = prev.some((r) => r.product.id === product.id);
        if (exists) {
          notify('Removed from saved products', 'info');
          return prev.filter((r) => r.product.id !== product.id);
        }
        notify(`Saved "${product.title}"`);
        return [
          {
            id: uid('saved'),
            userId: DEMO_USER_ID,
            product,
            savedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [notify]
  );

  const recordRecentlyViewed = useCallback((product: UniversalProduct) => {
    setRecentlyViewed((prev) => [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 12));
  }, []);

  const recordSearchHistory = useCallback(
    (entry: Omit<SearchHistoryEntry, 'id' | 'searchedAt'>) => {
      if (!entry.query.trim()) return;
      setSearchHistory((prev) => {
        const next: SearchHistoryEntry = {
          ...entry,
          id: uid('srch'),
          searchedAt: new Date().toISOString(),
        };
        const deduped = prev.filter((h) => h.query.toLowerCase() !== entry.query.toLowerCase());
        return [next, ...deduped].slice(0, 16);
      });
    },
    []
  );

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    notify('Search history cleared', 'info');
  }, [notify]);

  // AI chat persistence
  const createConversation = useCallback(async (title: string): Promise<string> => {
    const id = uid('conv');
    const now = new Date().toISOString();
    setConversations((prev) => [{ id, title, createdAt: now, updatedAt: now }, ...prev]);
    return id;
  }, []);

  const appendMessage = useCallback(async (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    const now = new Date().toISOString();
    setMessages((prev) => [...prev, { ...msg, id: uid('msg'), createdAt: now }]);
  }, []);

  const syncMode: 'live' | 'unconfigured' | 'offline' | 'loading' | 'local' =
    isDataLoading || healthLoading
      ? 'loading'
      : liveHealth?.ok && liveHealth.hasSerpApiKey
        ? 'live'
        : liveHealth?.status === 'unconfigured'
          ? 'unconfigured'
          : 'offline';

  const hasNoRecords = useMemo(
    () => !isDataLoading && budgets.length === 0 && expenses.length === 0,
    [isDataLoading, budgets.length, expenses.length]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      household,
      updateHousehold,
      currency,
      setCurrency,
      selectedMonth,
      setSelectedMonth,
      syncMode,
      liveHealth,
      budgets,
      expenses,
      shoppingItems,
      avoidedPurchases,
      savingsGoals,
      priceAlerts,
      savedProducts,
      recentlyViewed,
      searchHistory,
      conversations,
      messages,
      toasts,
      notify,
      dismissToast,
      isDataLoading,
      hasNoRecords,
      loadSampleData,
      upsertBudget,
      deleteBudget,
      addExpense,
      updateExpense,
      deleteExpense,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      confirmPurchaseToExpense,
      addAvoidedPurchase,
      deleteAvoidedPurchase,
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      contributeToGoal,
      addPriceAlert,
      deletePriceAlert,
      toggleSaveProduct,
      recordRecentlyViewed,
      recordSearchHistory,
      clearSearchHistory,
      createConversation,
      appendMessage,
    }),
    [
      household,
      updateHousehold,
      currency,
      setCurrency,
      selectedMonth,
      syncMode,
      liveHealth,
      budgets,
      expenses,
      shoppingItems,
      avoidedPurchases,
      savingsGoals,
      priceAlerts,
      savedProducts,
      recentlyViewed,
      searchHistory,
      conversations,
      messages,
      toasts,
      notify,
      dismissToast,
      isDataLoading,
      hasNoRecords,
      loadSampleData,
      upsertBudget,
      deleteBudget,
      addExpense,
      updateExpense,
      deleteExpense,
      addShoppingItem,
      updateShoppingItem,
      deleteShoppingItem,
      confirmPurchaseToExpense,
      addAvoidedPurchase,
      deleteAvoidedPurchase,
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      contributeToGoal,
      addPriceAlert,
      deletePriceAlert,
      toggleSaveProduct,
      recordRecentlyViewed,
      recordSearchHistory,
      clearSearchHistory,
      createConversation,
      appendMessage,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
