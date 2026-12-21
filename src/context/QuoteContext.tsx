import { createContext, useContext, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

export interface QuoteItem {
  id: string; // product id + color + size
  productId: string;
  name: string;
  code?: string;
  color?: string;
  size?: string;
  qty: number | string;
  image: string;
}

interface QuoteContextType {
  items: QuoteItem[];
  quoteCount: number;
  addToQuote: (item: Omit<QuoteItem, 'id'>) => void;
  removeFromQuote: (id: string) => void;
  updateQuantity: (id: string, qty: number | string) => void;
  isQuoteOpen: boolean;
  setIsQuoteOpen: (isOpen: boolean) => void;
}

const STORAGE_KEY = 'bunny-quote-list';

function loadItems(): QuoteItem[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((item) => item?.id && item?.name && item?.qty)
      // Lists saved before photos moved to Supabase point to files that no longer exist
      .map((item) => (item.image?.startsWith('/') ? { ...item, image: '' } : item));
  } catch {
    return []; // storage blocked or corrupted
  }
}

// Kept outside React: the server renders an empty list, and the browser then shows the saved one
const EMPTY: QuoteItem[] = [];
let savedItems: QuoteItem[] | undefined;
const listeners = new Set<() => void>();

const readItems = () => (savedItems ??= loadItems());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

function setItems(change: (items: QuoteItem[]) => QuoteItem[]) {
  savedItems = change(readItems());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems));
  } catch {
    // storage blocked or full: the list still works for this visit
  }
  listeners.forEach((listener) => listener());
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export function QuoteProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, readItems, () => EMPTY);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  const quoteCount = items.reduce((total, item) => {
    if (typeof item.qty === 'number') return total + item.qty;
    return total + 1; // if it's a range/string, just count as 1 item
  }, 0);

  const addToQuote = (newItem: Omit<QuoteItem, 'id'>) => {
    const id = [newItem.productId, newItem.color, newItem.size].filter(Boolean).join('-');
    setItems(currentItems => {
      if (!currentItems.some(item => item.id === id)) return [...currentItems, { ...newItem, id }];
      return currentItems.map(item => {
        if (item.id !== id) return item;
        const qty = typeof item.qty === 'number' && typeof newItem.qty === 'number'
          ? item.qty + newItem.qty
          : newItem.qty; // ranges replace each other
        return { ...item, ...newItem, qty };
      });
    });
    setIsQuoteOpen(true);
  };

  const removeFromQuote = (id: string) => {
    setItems(currentItems => currentItems.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, qty: number | string) => {
    setItems(currentItems =>
      currentItems.map(item =>
        item.id === id ? { ...item, qty: typeof qty === 'number' ? Math.max(1, qty) : qty } : item
      )
    );
  };

  return (
    <QuoteContext.Provider value={{
      items,
      quoteCount,
      addToQuote,
      removeFromQuote,
      updateQuantity,
      isQuoteOpen,
      setIsQuoteOpen
    }}>
      {children}
    </QuoteContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useQuote() {
  const context = useContext(QuoteContext);
  if (context === undefined) {
    throw new Error('useQuote must be used within a QuoteProvider');
  }
  return context;
}
