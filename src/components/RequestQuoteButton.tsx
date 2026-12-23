import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useQuote } from '../context/QuoteContext';

/** Opens the quote list when it has items, otherwise sends the buyer to the products. */
export function RequestQuoteButton({ className, children }: { className?: string; children: ReactNode }) {
  const { items, setIsQuoteOpen } = useQuote();
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className={className}
      onClick={() => (items.length > 0 ? setIsQuoteOpen(true) : navigate('/products', { viewTransition: true }))}
    >
      {children}
    </button>
  );
}
