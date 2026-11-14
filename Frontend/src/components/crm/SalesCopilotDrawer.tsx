import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Send,
  Bot,
  User,
  Mail,
  Building2,
  Calendar,
  Loader2,
  DollarSign,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { useSalesCopilot } from '../../hooks/useCrm';

interface Message {
  id: string;
  sender: 'user' | 'copilot';
  text: string;
  timestamp: string;
  suggestedFollowUps?: string[];
  dataPoints?: Array<{ label: string; value: string | number }>;
}

interface SalesCopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

// ─────────────────────────────────────────────────────────
// Inline Markdown & Badges Parser
// ─────────────────────────────────────────────────────────
const parseInlineText = (rawText: string): React.ReactNode[] => {
  const parts = rawText.split(/(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      const content = part.slice(1, -1);
      const upper = content.toUpperCase();

      // Color-coded status badge
      let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-200';
      if (upper.includes('WON') || upper.includes('APPROVED')) {
        badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      } else if (upper.includes('NEGOTIATION') || upper.includes('PROPOSAL') || upper.includes('PENDING')) {
        badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';
      } else if (upper.includes('NEW') || upper.includes('DISCOVERY') || upper.includes('OPEN')) {
        badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
      } else if (upper.includes('LOST') || upper.includes('REJECTED')) {
        badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200';
      } else if (content.includes('/100')) {
        badgeStyle = 'bg-orange-50 text-orange-700 border-orange-200 font-bold';
      }

      return (
        <span
          key={idx}
          className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium border ${badgeStyle} mx-0.5`}
        >
          {content}
        </span>
      );
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return (
        <em key={idx} className="italic text-slate-600">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
};

// ─────────────────────────────────────────────────────────
// Structured Human-Readable Copilot Message Renderer
// ─────────────────────────────────────────────────────────
const FormattedCopilotMessage: React.FC<{ text: string }> = ({ text }) => {
  // Split raw text into paragraph blocks
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
      {blocks.map((block, blockIdx) => {
        // 1. Header with emoji detection (e.g. 🔥 **Top Leads Needing Follow-up**)
        const headerMatch = block.match(/^([🔥🎯📝💼💡✅👋📊])\s*(?:\*\*)?([^*]+?)(?:\*\*)?$/m);
        if (headerMatch && block.split('\n').length === 1) {
          const emoji = headerMatch[1];
          const title = headerMatch[2].replace(/\*\*/g, '').trim();
          return (
            <div
              key={blockIdx}
              className="flex items-center gap-2 pb-2 border-b border-orange-100 font-bold text-sm text-slate-900 bg-gradient-to-r from-orange-50/50 to-transparent p-1.5 -mx-1.5 rounded-lg"
            >
              <span className="text-base">{emoji}</span>
              <span>{title}</span>
            </div>
          );
        }

        // 2. Multi-item numbered list (e.g., 1. **Lead** (Company)\n • Email: ...)
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const hasNumberedItems = lines.some((l) => /^\d+\.\s+\*\*/.test(l));

        if (hasNumberedItems) {
          // Group lines into distinct items
          const items: Array<{ titleLine: string; detailLines: string[] }> = [];
          lines.forEach((line) => {
            if (/^\d+\.\s+\*\*/.test(line)) {
              items.push({ titleLine: line, detailLines: [] });
            } else if (items.length > 0) {
              items[items.length - 1].detailLines.push(line);
            } else {
              // Standalone pre-text line
              items.push({ titleLine: line, detailLines: [] });
            }
          });

          return (
            <div key={blockIdx} className="space-y-2 my-2">
              {items.map((item, itemIdx) => {
                const itemMatch = item.titleLine.match(
                  /^(\d+)\.\s+\*\*([^*]+)\*\*(?:\s*[—–-]\s*\*\*([^*]+)\*\*)?(?:\s*\(([^)]+)\))?/
                );

                if (!itemMatch) {
                  return (
                    <div key={itemIdx} className="text-xs text-slate-700">
                      {parseInlineText(item.titleLine)}
                    </div>
                  );
                }

                const rank = itemMatch[1];
                const name = itemMatch[2];
                const extraHighlight = itemMatch[3]; // e.g. amount $50,000
                const subtitle = itemMatch[4]; // e.g. company name

                // Parse detail line attributes (split by | or •)
                const detailText = item.detailLines.join(' ').replace(/^[•\s*-]+/, '');
                const attributes = detailText
                  ? detailText.split(/\s*\|\s*/).map((a) => a.trim()).filter(Boolean)
                  : [];

                return (
                  <div
                    key={itemIdx}
                    className="p-3 rounded-xl bg-orange-50/40 border border-orange-100/80 hover:border-orange-200 transition-colors shadow-2xs"
                  >
                    {/* Item Header */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                          {rank}
                        </span>
                        <span className="font-semibold text-slate-900 truncate text-xs">
                          {name}
                        </span>
                        {subtitle && (
                          <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                            ({subtitle})
                          </span>
                        )}
                      </div>
                      {extraHighlight && (
                        <span className="text-xs font-bold text-orange-700 bg-orange-100/80 px-2 py-0.5 rounded-md border border-orange-200 shrink-0">
                          {extraHighlight}
                        </span>
                      )}
                    </div>

                    {/* Subtitle on mobile if not shown above */}
                    {subtitle && (
                      <div className="text-[11px] text-slate-500 mb-1.5 sm:hidden pl-7">
                        {subtitle}
                      </div>
                    )}

                    {/* Attributes Row */}
                    {attributes.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] pl-7">
                        {attributes.map((attr, aIdx) => {
                          const lower = attr.toLowerCase();
                          let icon = <Tag className="w-3 h-3 text-slate-400" />;

                          if (lower.startsWith('email:')) {
                            icon = <Mail className="w-3 h-3 text-orange-500" />;
                          } else if (lower.startsWith('target:') || lower.startsWith('close:')) {
                            icon = <Calendar className="w-3 h-3 text-blue-500" />;
                          } else if (lower.startsWith('stage:') || lower.startsWith('status:')) {
                            icon = <CheckCircle2 className="w-3 h-3 text-emerald-500" />;
                          } else if (lower.startsWith('company:') || lower.startsWith('account:')) {
                            icon = <Building2 className="w-3 h-3 text-indigo-500" />;
                          } else if (lower.startsWith('score:')) {
                            icon = <Sparkles className="w-3 h-3 text-amber-500" />;
                          }

                          return (
                            <span
                              key={aIdx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200/80 text-slate-700 shadow-2xs"
                            >
                              {icon}
                              <span>{parseInlineText(attr)}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        }

        // 3. Bullet list block (lines starting with • or -)
        if (lines.some((l) => l.startsWith('•') || l.startsWith('-'))) {
          return (
            <div key={blockIdx} className="space-y-1.5 my-1.5 pl-1">
              {lines.map((line, lIdx) => {
                const cleanLine = line.replace(/^[•\s*-]+/, '').trim();
                return (
                  <div key={lIdx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0 mt-1.5" />
                    <div className="flex-1 text-slate-700">{parseInlineText(cleanLine)}</div>
                  </div>
                );
              })}
            </div>
          );
        }

        // 4. Regular paragraph
        return (
          <p key={blockIdx} className="text-slate-700 leading-relaxed">
            {parseInlineText(block)}
          </p>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────────────────
// Main Drawer Component
// ─────────────────────────────────────────────────────────
export const SalesCopilotDrawer: React.FC<SalesCopilotDrawerProps> = ({ isOpen, onClose }) => {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg-welcome',
      sender: 'copilot',
      text: "👋 Hi! I am your **Nebula Sales Copilot**.\n\nAsk me anything about your deals pipeline, upcoming renewals, quotes pending approval, or lead follow-ups.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestedFollowUps: [
        'Deals closing this month',
        'Quotes pending approval',
        'Pipeline value by stage',
        'Top leads without follow-up',
      ],
    },
  ]);

  const copilotMutation = useSalesCopilot();
  const isLoading = isThinking || copilotMutation.isPending;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll strictly to bottom when messages or loading state change
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior, block: 'end' });
    } else if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages, isLoading]);

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || isLoading) return;

    setIsThinking(true);
    setInput('');

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);

    // Force immediate smooth scroll so user sees their message and the thinking state
    setTimeout(() => scrollToBottom('smooth'), 40);

    try {
      // Strictly enforce 3.2s to 4.7s (3-5s) analysis window
      const artificialDelayMs = Math.floor(Math.random() * 1500) + 3200;
      const [res] = await Promise.all([
        copilotMutation.mutateAsync(textToSend),
        new Promise((resolve) => setTimeout(resolve, artificialDelayMs)),
      ]);

      const answerText =
        res?.answer ||
        (res as any)?.explanation ||
        (res as any)?.data?.answer ||
        (res as any)?.data?.explanation ||
        'I evaluated your CRM pipeline. Let me know if you would like more details on your deals, quotes, or leads.';

      const copilotMessage: Message = {
        id: `msg-${Date.now() + 1}`,
        sender: 'copilot',
        text: answerText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedFollowUps: res?.suggestedFollowUps || (res as any)?.data?.suggestedFollowUps,
        dataPoints: res?.dataPoints || (res as any)?.data?.dataPoints,
      };

      setMessages((prev) => [...prev, copilotMessage]);
    } catch {
      // Error handled by mutation toast
    } finally {
      setIsThinking(false);
      setTimeout(() => scrollToBottom('smooth'), 60);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Sales Copilot"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-[1px] transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-screen max-w-md min-w-0 bg-white shadow-2xl flex flex-col border-l border-[#ECE0D6]"
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-orange-50/70 to-amber-50/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-xs">
                    <Sparkles className="w-4 h-4 text-orange-200" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-900">Sales Copilot</h3>
                      <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-orange-100 text-orange-700 border border-orange-200">
                        AI
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">Pipeline intelligence & deal forecasting</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Messages Body */}
              <div
                ref={chatContainerRef}
                className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 bg-slate-50"
              >
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-start gap-2 max-w-[94%]">
                      {m.sender === 'copilot' && (
                        <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div
                          className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                            m.sender === 'user'
                              ? 'bg-orange-600 text-white rounded-br-xs shadow-xs'
                              : 'bg-white border border-[#ECE0D6] rounded-tl-xs shadow-2xs'
                          }`}
                        >
                          {m.sender === 'user' ? (
                            <span>{m.text}</span>
                          ) : (
                            <FormattedCopilotMessage text={m.text} />
                          )}
                        </div>

                        {/* Optional KPI Data Chips */}
                        {m.dataPoints && m.dataPoints.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 mt-2">
                            {m.dataPoints.map((dp, i) => (
                              <div
                                key={i}
                                className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/70 text-left shadow-2xs"
                              >
                                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                                  {dp.label}
                                </p>
                                <p className="text-sm font-extrabold text-orange-700 mt-0.5">
                                  {dp.value}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <span className="text-[10px] text-slate-400 mt-1 block px-1">
                          {m.timestamp}
                        </span>
                      </div>
                      {m.sender === 'user' && (
                        <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    {/* Follow-up suggestions */}
                    {m.suggestedFollowUps && m.suggestedFollowUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2 pl-9">
                        {m.suggestedFollowUps.map((promptText, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleSend(promptText)}
                            className="text-[11px] px-2.5 py-1 rounded-full border border-orange-200 bg-white text-orange-700 hover:bg-orange-50 transition-colors shadow-2xs"
                          >
                            {promptText}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Small Round Thinking Card */}
                {isLoading && (
                  <div className="flex items-center gap-2 animate-in fade-in duration-200">
                    <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0 shadow-2xs">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#ECE0D6] shadow-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600 shrink-0" />
                      <span className="text-xs font-medium text-slate-700">Thinking...</span>
                      <div className="flex items-center gap-1 pl-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-bounce" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Bottom Anchor for Auto-Scroll */}
                <div ref={messagesEndRef} className="h-1" />
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 border-t border-slate-200 bg-white">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Ask about deals, quotes, leads..."
                    className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="p-2.5 rounded-xl bg-orange-600 text-white hover:bg-orange-700 transition-all disabled:opacity-50 shadow-xs flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Send message"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
