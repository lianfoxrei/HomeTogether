import { apiFetch, getAccessToken, type PageResponse } from './authApi';

export interface FinanceCategory {
  id: number;
  name: string;
  type: 'INCOME' | 'EXPENSE' | string;
  source: 'SYSTEM' | 'CUSTOM' | string;
  icon: string | null;
}

export interface TransactionContributorItem {
  userId: number;
  fullName: string;
  amount: number;
  note: string | null;
}

export interface FinanceTransactionItem {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryIcon: string | null;
  createdBy: number;
  createdByName: string;
  type: 'INCOME' | 'EXPENSE' | string;
  amount: number;
  title: string;
  description: string | null;
  transactionDate: string;
  status: 'ACTIVE' | 'CANCELLED' | string;
  contributors: TransactionContributorItem[];
  createdAt: string;
  receiptUrl?: string | null;
  canEdit?: boolean;
}

export interface TrashedTransactionItem {
  id: number;
  categoryId: number;
  categoryName: string | null;
  categoryArchived: boolean;
  categoryMissing: boolean;
  type: 'INCOME' | 'EXPENSE' | string;
  amount: number;
  title: string;
  transactionDate: string;
  deletedAt: string | null;
  canRestore: boolean;
  canPermanentDelete: boolean;
}

export interface CategoryBreakdown {
  categoryId: number;
  categoryName: string;
  type: 'INCOME' | 'EXPENSE' | string;
  total: number;
}

export interface MonthlyFinancePoint {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export interface FinanceSummary {
  fromDate: string;
  toDate: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  breakdown: CategoryBreakdown[];
  monthlySeries: MonthlyFinancePoint[];
}

export interface BudgetItem {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  name: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  usagePercent: number;
  warningPercent: number;
  warningTriggered: boolean;
  exceeded: boolean;
  startDate: string;
  endDate: string;
  status: string;
}

export interface SavingsGoalItem {
  id: number;
  name: string;
  description: string | null;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  startDate: string | null;
  targetDate: string | null;
  status: string;
  deletedAt?: string | null;
}

export interface GoalContributionItem {
  id: number;
  goalId: number;
  userId: number;
  fullName: string;
  amount: number;
  contributedAt: string;
  note: string | null;
  createdAt: string;
  deletedAt: string | null;
  canEdit: boolean;
}

export interface MemberContributionTotal {
  userId: number;
  fullName: string;
  totalAmount: number;
  count: number;
}

export interface SavingsGoalContributionsResponse {
  items: GoalContributionItem[];
  trashedItems: GoalContributionItem[];
  memberTotals: MemberContributionTotal[];
  totalContributed: number;
}

export interface EventParticipantItem {
  userId: number;
  fullName: string;
  responseStatus: string;
}

export interface FamilyEventItem {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string | null;
  allDay: boolean;
  createdBy: number;
  createdByName: string;
  status: string;
  participants: EventParticipantItem[];
  createdAt: string;
  eventType?: 'EVENT' | 'BIRTHDAY';
  readOnly?: boolean;
  relatedUserId?: number | null;
}

export interface FamilyTaskItem {
  id: number;
  title: string;
  description: string | null;
  assignedTo: number | null;
  assignedToName: string | null;
  assignedToIds?: number[];
  assignedToNames?: string[];
  createdBy: number;
  createdByName: string;
  dueAt: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  important?: boolean;
  completedAt: string | null;
  createdAt: string;
  deletedAt?: string | null;
  overdue?: boolean;
  canEdit?: boolean;
}

export const financeApi = {
  listCategories: (familyId: number) =>
    apiFetch<FinanceCategory[]>(`/api/families/${familyId}/finance/categories`, { method: 'GET' }),
  createCategory: (familyId: number, payload: { name: string; type: 'INCOME' | 'EXPENSE'; icon?: string | null }) =>
    apiFetch<FinanceCategory>(`/api/families/${familyId}/finance/categories`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (familyId: number, categoryId: number, payload: { name: string; icon?: string | null }) =>
    apiFetch<FinanceCategory>(`/api/families/${familyId}/finance/categories/${categoryId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (familyId: number, categoryId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/finance/categories/${categoryId}`, {
      method: 'DELETE',
    }),
  listDeletedCategories: (familyId: number) =>
    apiFetch<FinanceCategory[]>(`/api/families/${familyId}/finance/categories/deleted`, {
      method: 'GET',
    }),
  restoreCategory: (familyId: number, categoryId: number) =>
    apiFetch<FinanceCategory>(
      `/api/families/${familyId}/finance/categories/${categoryId}/restore`,
      { method: 'POST' }
    ),
  permanentDeleteCategory: (familyId: number, categoryId: number) =>
    apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/categories/${categoryId}/permanent`,
      { method: 'DELETE' }
    ),
  listTransactions: (
    familyId: number,
    params?: {
      type?: string;
      categoryId?: number;
      createdBy?: number;
      q?: string;
      from?: string;
      to?: string;
      page?: number;
      size?: number;
    }
  ) => {
    const qs = new URLSearchParams();
    if (params?.type) qs.set('type', params.type);
    if (params?.categoryId) qs.set('categoryId', String(params.categoryId));
    if (params?.createdBy) qs.set('createdBy', String(params.createdBy));
    if (params?.q && params.q.trim()) qs.set('q', params.q.trim());
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 10));
    return apiFetch<PageResponse<FinanceTransactionItem>>(
      `/api/families/${familyId}/finance/transactions?${qs.toString()}`,
      { method: 'GET' }
    );
  },
  uploadReceipt: async (familyId: number, txId: number, file: File): Promise<FinanceTransactionItem> => {
    const token = getAccessToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/families/${familyId}/finance/transactions/${txId}/receipt`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) {
      let msg = 'Upload failed';
      try {
        const body = await res.json();
        msg = body.message || body.error || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return res.json();
  },
  createTransaction: (
    familyId: number,
    payload: {
      categoryId: number;
      type: 'INCOME' | 'EXPENSE';
      amount: number;
      title: string;
      description?: string | null;
      transactionDate: string;
    }
  ) =>
    apiFetch<FinanceTransactionItem>(`/api/families/${familyId}/finance/transactions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTransaction: (
    familyId: number,
    txId: number,
    payload: {
      categoryId?: number;
      amount?: number;
      title?: string;
      description?: string | null;
      transactionDate?: string;
      status?: string;
    }
  ) =>
    apiFetch<FinanceTransactionItem>(`/api/families/${familyId}/finance/transactions/${txId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteTransaction: (familyId: number, txId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/finance/transactions/${txId}`, {
      method: 'DELETE',
    }),
  listTrashedTransactions: (familyId: number) =>
    apiFetch<TrashedTransactionItem[]>(`/api/families/${familyId}/finance/transactions/trash`, {
      method: 'GET',
    }),
  restoreTransaction: (familyId: number, txId: number, replacementCategoryId?: number) =>
    apiFetch<FinanceTransactionItem>(
      `/api/families/${familyId}/finance/transactions/${txId}/restore`,
      {
        method: 'POST',
        body: JSON.stringify(
          replacementCategoryId ? { replacementCategoryId } : {}
        ),
      }
    ),
  permanentDeleteTransaction: (familyId: number, txId: number) =>
    apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/transactions/${txId}/permanent`,
      { method: 'DELETE' }
    ),
  getSummary: (familyId: number, from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<FinanceSummary>(`/api/families/${familyId}/finance/summary${q}`, {
      method: 'GET',
    });
  },
  listBudgets: (familyId: number) =>
    apiFetch<BudgetItem[]>(`/api/families/${familyId}/finance/budgets`, { method: 'GET' }),
  createBudget: (
    familyId: number,
    payload: {
      categoryId?: number | null;
      name: string;
      limitAmount: number;
      warningPercent?: number;
      startDate: string;
      endDate: string;
    }
  ) =>
    apiFetch<BudgetItem>(`/api/families/${familyId}/finance/budgets`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBudget: (
    familyId: number,
    budgetId: number,
    payload: {
      name?: string;
      limitAmount: number;
      warningPercent?: number;
      startDate?: string;
      endDate?: string;
    }
  ) =>
    apiFetch<BudgetItem>(`/api/families/${familyId}/finance/budgets/${budgetId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteBudget: (familyId: number, budgetId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/finance/budgets/${budgetId}`, {
      method: 'DELETE',
    }),
  listTrashedBudgets: (familyId: number) =>
    apiFetch<BudgetItem[]>(`/api/families/${familyId}/finance/budgets/trash`, { method: 'GET' }),
  restoreBudget: (familyId: number, budgetId: number) =>
    apiFetch<BudgetItem>(`/api/families/${familyId}/finance/budgets/${budgetId}/restore`, {
      method: 'POST',
    }),
  permanentDeleteBudget: (familyId: number, budgetId: number) =>
    apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/budgets/${budgetId}/permanent`,
      { method: 'DELETE' }
    ),
  listSavingsGoals: (familyId: number) =>
    apiFetch<SavingsGoalItem[]>(`/api/families/${familyId}/finance/savings-goals`, {
      method: 'GET',
    }),
  listTrashedSavingsGoals: (familyId: number) =>
    apiFetch<SavingsGoalItem[]>(`/api/families/${familyId}/finance/savings-goals/trash`, {
      method: 'GET',
    }),
  createSavingsGoal: (
    familyId: number,
    payload: {
      name: string;
      description?: string | null;
      targetAmount: number;
      currentAmount?: number;
      targetDate?: string | null;
    }
  ) =>
    apiFetch<SavingsGoalItem>(`/api/families/${familyId}/finance/savings-goals`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSavingsGoal: (
    familyId: number,
    goalId: number,
    payload: {
      name?: string;
      description?: string | null;
      targetAmount?: number;
      currentAmount?: number;
      targetDate?: string | null;
      status?: string;
      reason?: string | null;
    }
  ) =>
    apiFetch<SavingsGoalItem>(`/api/families/${familyId}/finance/savings-goals/${goalId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteSavingsGoal: (familyId: number, goalId: number, reason?: string) => {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}${qs}`,
      { method: 'DELETE' }
    );
  },
  restoreSavingsGoal: (familyId: number, goalId: number) =>
    apiFetch<SavingsGoalItem>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/restore`,
      { method: 'POST' }
    ),
  permanentDeleteSavingsGoal: (familyId: number, goalId: number) =>
    apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/permanent`,
      { method: 'DELETE' }
    ),
  listGoalContributions: (familyId: number, goalId: number) =>
    apiFetch<SavingsGoalContributionsResponse>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/contributions`,
      { method: 'GET' }
    ),
  addGoalContribution: (
    familyId: number,
    goalId: number,
    payload: { amount: number; contributedAt?: string; note?: string | null }
  ) =>
    apiFetch<GoalContributionItem>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/contributions`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  updateGoalContribution: (
    familyId: number,
    goalId: number,
    contribId: number,
    payload: { amount?: number; contributedAt?: string; note?: string | null; reason?: string | null }
  ) =>
    apiFetch<GoalContributionItem>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/contributions/${contribId}`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),
  deleteGoalContribution: (familyId: number, goalId: number, contribId: number, reason?: string) => {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return apiFetch<{ message: string }>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/contributions/${contribId}${qs}`,
      { method: 'DELETE' }
    );
  },
  restoreGoalContribution: (familyId: number, goalId: number, contribId: number) =>
    apiFetch<GoalContributionItem>(
      `/api/families/${familyId}/finance/savings-goals/${goalId}/contributions/${contribId}/restore`,
      { method: 'POST' }
    ),
};

export const calendarApi = {
  listEvents: (familyId: number, from?: string, to?: string, year?: number, month?: number) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (year != null) qs.set('year', String(year));
    if (month != null) qs.set('month', String(month));
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<FamilyEventItem[]>(`/api/families/${familyId}/events${q}`, { method: 'GET' });
  },
  createEvent: (
    familyId: number,
    payload: {
      title: string;
      description?: string | null;
      location?: string | null;
      startAt: string;
      endAt?: string | null;
      allDay?: boolean;
      participantUserIds?: number[];
    }
  ) =>
    apiFetch<FamilyEventItem>(`/api/families/${familyId}/events`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateEvent: (
    familyId: number,
    eventId: number,
    payload: {
      title?: string;
      description?: string | null;
      location?: string | null;
      startAt?: string;
      endAt?: string | null;
      allDay?: boolean;
    }
  ) =>
    apiFetch<FamilyEventItem>(`/api/families/${familyId}/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteEvent: (familyId: number, eventId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/events/${eventId}`, {
      method: 'DELETE',
    }),
  listTrashedEvents: (familyId: number) =>
    apiFetch<FamilyEventItem[]>(`/api/families/${familyId}/events/trash`, { method: 'GET' }),
  restoreEvent: (familyId: number, eventId: number) =>
    apiFetch<FamilyEventItem>(`/api/families/${familyId}/events/${eventId}/restore`, {
      method: 'POST',
    }),
  permanentDeleteEvent: (familyId: number, eventId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/events/${eventId}/permanent`, {
      method: 'DELETE',
    }),
};

export const taskApi = {
  listTasks: (
    familyId: number,
    params?: {
      status?: string;
      priority?: string;
      assignedToMe?: boolean;
      sortBy?: string;
      q?: string;
      page?: number;
      size?: number;
    }
  ) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.priority) qs.set('priority', params.priority);
    if (params?.assignedToMe) qs.set('assignedToMe', 'true');
    if (params?.sortBy) qs.set('sortBy', params.sortBy);
    if (params?.q) qs.set('q', params.q);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 30));
    return apiFetch<PageResponse<FamilyTaskItem>>(
      `/api/families/${familyId}/tasks?${qs.toString()}`,
      { method: 'GET' }
    );
  },
  listTrashedTasks: (familyId: number) =>
    apiFetch<FamilyTaskItem[]>(`/api/families/${familyId}/tasks/trash`, { method: 'GET' }),
  restoreTask: (familyId: number, taskId: number) =>
    apiFetch<FamilyTaskItem>(`/api/families/${familyId}/tasks/${taskId}/restore`, { method: 'POST' }),
  createTask: (
    familyId: number,
    payload: {
      title: string;
      description?: string | null;
      assignedTo?: number | null;
      assignedToIds?: number[];
      dueAt?: string | null;
      priority?: string;
      important?: boolean;
    }
  ) =>
    apiFetch<FamilyTaskItem>(`/api/families/${familyId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTask: (
    familyId: number,
    taskId: number,
    payload: {
      status?: string;
      title?: string;
      description?: string | null;
      assignedTo?: number | null;
      assignedToIds?: number[];
      clearAssignee?: boolean;
      dueAt?: string | null;
      clearDueAt?: boolean;
      priority?: string;
      important?: boolean;
    }
  ) =>
    apiFetch<FamilyTaskItem>(`/api/families/${familyId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteTask: (familyId: number, taskId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/tasks/${taskId}`, {
      method: 'DELETE',
    }),
  permanentDeleteTask: (familyId: number, taskId: number) =>
    apiFetch<{ message: string }>(`/api/families/${familyId}/tasks/${taskId}/permanent`, {
      method: 'DELETE',
    }),
};
