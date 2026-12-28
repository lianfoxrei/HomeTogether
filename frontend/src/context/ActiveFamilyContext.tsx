import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { familyApi, type FamilySummary } from '../services/authApi';

const STORAGE_KEY = 'hometogether_active_family_id';

interface ActiveFamilyContextValue {
  families: FamilySummary[];
  activeFamily: FamilySummary | null;
  activeFamilyId: number | null;
  loading: boolean;
  setActiveFamilyId: (id: number) => void;
  reloadFamilies: () => Promise<FamilySummary[]>;
}

const GLOBAL_CTX_KEY = '__hometogether_active_family_context__';
const ActiveFamilyContext: React.Context<ActiveFamilyContextValue> =
  ((globalThis as Record<string, unknown>)[GLOBAL_CTX_KEY] as React.Context<ActiveFamilyContextValue>) ||
  (((globalThis as Record<string, unknown>)[GLOBAL_CTX_KEY] =
    createContext<ActiveFamilyContextValue>({
      families: [],
      activeFamily: null,
      activeFamilyId: null,
      loading: true,
      setActiveFamilyId: () => {},
      reloadFamilies: async () => [],
    })) as React.Context<ActiveFamilyContextValue>);

export const useActiveFamily = () => useContext(ActiveFamilyContext);

export const ActiveFamilyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [activeFamilyId, setActiveFamilyIdState] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const setActiveFamilyId = useCallback((id: number) => {
    setActiveFamilyIdState(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // ignore storage errors
    }
  }, []);

  const reloadFamilies = useCallback(async (): Promise<FamilySummary[]> => {
    try {
      const list = await familyApi.list();
      setFamilies(list);
      setActiveFamilyIdState((prev) => {
        if (list.length === 0) {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore
          }
          return null;
        }
        if (prev && list.some((f) => f.id === prev)) {
          return prev;
        }
        const firstId = list[0].id;
        try {
          window.localStorage.setItem(STORAGE_KEY, String(firstId));
        } catch {
          // ignore
        }
        return firstId;
      });
      return list;
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadFamilies();
  }, [reloadFamilies]);

  const activeFamily = families.find((f) => f.id === activeFamilyId) || families[0] || null;

  return (
    <ActiveFamilyContext.Provider
      value={{
        families,
        activeFamily,
        activeFamilyId: activeFamily?.id ?? null,
        loading,
        setActiveFamilyId,
        reloadFamilies,
      }}
    >
      {children}
    </ActiveFamilyContext.Provider>
  );
};
