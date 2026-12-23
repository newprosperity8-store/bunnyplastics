import { X, ClipboardList, Send, Mail, CheckCircle2, Copy, ShieldCheck } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useQuote } from '../context/QuoteContext';
import { Button } from './ui/Button';
import { formatUnits, generateGmailWebUrl, generateMessengerText, generateMessengerUrl, type QuoteCustomerDetails } from '../utils/quoteEmail';
import { ProductPhoto } from './ProductPhoto';
import { QuantityPicker } from './QuantityPicker';

const EMPTY_DETAILS: QuoteCustomerDetails = { name: '', company: '', contact: '', location: '', notes: '' };

const FIELDS: { key: keyof QuoteCustomerDetails; label: string; placeholder: string; autoComplete: string; required: boolean }[] = [
  { key: 'name', label: 'Your Name', placeholder: 'e.g. Maria Santos', autoComplete: 'name', required: true },
  { key: 'company', label: 'Company Name', placeholder: 'e.g. Santos General Merchandise', autoComplete: 'organization', required: true },
  { key: 'contact', label: 'Contact Number / Email', placeholder: 'e.g. 09171234567 or email@domain.com', autoComplete: 'tel', required: true },
  { key: 'location', label: 'Location', placeholder: 'e.g. Quezon City, Metro Manila', autoComplete: 'address-level2', required: true },
  { key: 'notes', label: 'Additional Notes (Optional)', placeholder: 'e.g. Inquiring for wholesale volume discount', autoComplete: 'off', required: false },
];

/** The note appears under the buttons, so bring it into view as soon as it is there. */
const showNote = (note: HTMLElement | null) => note?.scrollIntoView({ block: 'end', behavior: 'smooth' });

export function QuoteDrawer() {
  const { items, isQuoteOpen, setIsQuoteOpen, removeFromQuote, updateQuantity, quoteCount } = useQuote();
  const navigate = useNavigate();
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [details, setDetails] = useState<QuoteCustomerDetails>(EMPTY_DETAILS);
  const [sentVia, setSentVia] = useState<'gmail' | 'messenger' | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const fieldId = useId();

  const copyMessage = () => {
    setIsCopied(false);
    navigator.clipboard?.writeText(generateMessengerText(items, details)).then(() => setIsCopied(true), () => {});
  };

  // The browser checks the required fields first; the button pressed decides where the request opens
  const handleSend = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const via = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (via === 'messenger') {
      // Messenger does not fill in the message on every device, so it is also ready to paste
      copyMessage();
      window.open(generateMessengerUrl(items, details), '_blank', 'noopener,noreferrer');
      setSentVia('messenger');
    } else {
      window.open(generateGmailWebUrl(items, details), '_blank', 'noopener,noreferrer');
      setSentVia('gmail');
    }
  };

  return (
    <>
      {/* Drawer Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-90 transition-opacity ${
          isQuoteOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => {
          setIsQuoteOpen(false);
          setShowQuoteModal(false);
        }}
      />
      
      {/* Main Drawer */}
      <div 
        inert={!isQuoteOpen}
        className={`fixed inset-y-0 right-0 w-full md:w-100 bg-white z-100 flex flex-col transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isQuoteOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ClipboardList className="w-6 h-6" />
            Quote List ({quoteCount})
          </h2>
          <button 
            onClick={() => {
              setIsQuoteOpen(false);
              setShowQuoteModal(false);
            }}
            className="text-slate-400 hover:text-primary transition-colors p-2 cursor-pointer"
            aria-label="Close quote list"
          >
            <X className="w-8 h-8 pointer-events-none" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6 flex flex-col gap-6">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-4">
              <ClipboardList className="w-16 h-16 opacity-20" />
              <p>Your quote list is empty.</p>
              <button 
                onClick={() => {
                  setIsQuoteOpen(false);
                  navigate('/products');
                }}
                className="inline-flex items-center justify-center px-10 py-4 mt-4 border-2 border-[#1A1A1A] rounded-full text-[#1A1A1A] font-bold text-sm tracking-widest uppercase hover:bg-primary hover:border-primary hover:text-white transition-colors group cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex flex-col gap-4 p-4 border border-slate-100 rounded-2xl bg-slate-50/50">
                <div className="flex gap-4">
                  <div className="photo-box w-20 h-20 bg-white rounded-xl flex items-center justify-center p-2 border border-slate-100 shrink-0">
                    <ProductPhoto compact loading="lazy" src={item.image} alt={item.name} className="w-full h-full object-contain mix-blend-multiply" />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-bold text-[#1A1A1A] leading-snug">{item.name}</h3>
                      <button
                        onClick={() => removeFromQuote(item.id)}
                        className="text-slate-400 hover:text-red-500 transition-colors p-1 -mr-2 -mt-1 cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {item.code && <p className="text-xs text-slate-500 mb-1">Product Code: {item.code}</p>}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                      {item.color && <span>Color: {item.color}</span>}
                      {item.color && item.size && <span className="w-1 h-1 rounded-full bg-slate-300"></span>}
                      {item.size && <span>Size: {item.size}</span>}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Quantity (units)</p>
                  <QuantityPicker qty={item.qty} productName={item.name} onChange={(qty) => updateQuantity(item.id, qty)} />
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-slate-100 bg-white">
            <Button 
              onClick={() => setShowQuoteModal(true)}
              className="w-full h-14 text-lg rounded-full shadow-md bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-5 h-5" />
              Request Quote ({quoteCount})
            </Button>
          </div>
        )}
      </div>

      {/* Quote Request Modal */}
      {showQuoteModal && (
        <div className="fixed inset-0 bg-black/60 z-110 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby={`${fieldId}-title`} className="bg-white rounded-3xl max-w-lg w-full shadow-2xl relative animate-subtle-fade flex flex-col max-h-[90dvh] overflow-hidden">
            <button 
              onClick={() => setShowQuoteModal(false)}
              aria-label="Close quote request"
              className="absolute top-4 right-4 text-slate-400 hover:text-primary transition-colors p-2 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            {/* The title stays in place; only the form below it scrolls */}
            <div className="flex items-center gap-3 shrink-0 pl-6 pr-14 md:pl-8 py-5 border-b border-slate-100">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Send className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 id={`${fieldId}-title`} className="text-lg sm:text-xl font-bold text-[#1A1A1A]">Send Quote Request</h3>
                <p className="text-xs text-slate-500">By Gmail or Facebook Messenger</p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [&::-webkit-scrollbar-track]:my-5 px-6 md:px-8 py-6 flex flex-col gap-5">

            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2 text-xs shrink-0">
              <div className="flex items-center justify-between font-bold text-slate-700 pb-1 border-b border-slate-200">
                <span>Selected Items ({quoteCount}):</span>
                <span className="text-primary font-semibold">Ready to Send</span>
              </div>
              <ul className="max-h-32 overflow-y-auto divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item.id} className="py-1.5 flex justify-between text-slate-600">
                    <span className="font-medium">{[item.name, item.size, item.color].filter(Boolean).join(', ')}</span>
                    <span className="font-bold text-slate-800 ml-2 whitespace-nowrap">{formatUnits(item.qty)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <form onSubmit={handleSend} className="flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                {FIELDS.map(({ key, label, placeholder, autoComplete, required }) => (
                  <div key={key}>
                    <label htmlFor={`${fieldId}-${key}`} className="text-xs font-bold text-slate-700 block mb-1">
                      {label}
                      {required && <span className="text-primary" aria-hidden> *</span>}
                    </label>
                    <input
                      id={`${fieldId}-${key}`}
                      type="text"
                      required={required}
                      maxLength={200}
                      autoComplete={autoComplete}
                      value={details[key]}
                      onChange={(e) => setDetails({ ...details, [key]: e.target.value })}
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-[16px] transition-colors focus:outline-none focus:border-primary"
                    />
                  </div>
                ))}
              </div>

              {/* Security Badge */}
              <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Inputs are sanitized & protected against header injection and spam.</span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  value="gmail"
                  className="w-full py-3.5 px-3 bg-primary text-white font-bold rounded-full text-xs min-[400px]:text-sm uppercase tracking-wider hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <Mail className="w-4 h-4" />
                  Open & Send in Gmail
                </button>

                <button
                  type="submit"
                  value="messenger"
                  className="w-full py-3 px-3 bg-slate-100 text-slate-800 font-bold rounded-full text-xs min-[400px]:text-sm uppercase tracking-wide min-[400px]:tracking-wider hover:bg-slate-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <img src="/images/icons/facebook_icon.webp" alt="" width={96} height={96} className="w-5 h-5 object-contain" />
                  Contact us on Facebook
                </button>
              </div>
            </form>

            <div role="status" className="shrink-0 empty:hidden">
              {sentVia && (
                <div key={sentVia} ref={showNote} className="scroll-mb-6 flex items-start gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {sentVia === 'gmail' ? (
                    <span>Gmail opened in a new tab with your request. Press Send there to finish.</span>
                  ) : (
                    <div className="flex flex-col items-start gap-1">
                      <span>Messenger opened in a new tab. If your message is not there or not complete, copy it here and paste it in the chat.</span>
                      <button type="button" onClick={copyMessage} className="py-2 inline-flex items-center gap-1.5 font-bold underline cursor-pointer">
                        <Copy className="w-3.5 h-3.5" />
                        {isCopied ? 'Message copied' : 'Copy message'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
