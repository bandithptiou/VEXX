import React, { useState } from 'react';
import { Send, Bot } from 'lucide-react';
import { BankState, CurrencyCode, FinancialKPIs } from '../types/banking';
import { generateSimulatedAIInsight } from '../utils/financialCalculations';

interface AiAssistantModuleProps {
  state: BankState;
  kpis: FinancialKPIs;
  currency: CurrencyCode;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

const SUGGESTED_PROMPTS = [
  'Explain ROA, ROE, and financial indicators',
  'Identify potential financial risks in demo data',
  'Summarize income, expenses, and net profit',
  'Suggest ways to improve bank performance',
];

export function AiAssistantModule({
  state,
  kpis,
  currency,
}: AiAssistantModuleProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-1',
      role: 'assistant',
      text: generateSimulatedAIInsight('executive briefing', state, kpis, currency),
      timestamp: 'Now',
    },
  ]);

  const sendPrompt = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const aiReply = generateSimulatedAIInsight(trimmed, state, kpis, currency);
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: aiReply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Assistant Conversation Panel */}
      <section className="xl:col-span-8 vexx-card flex flex-col h-[620px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#222224] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#DFFF35] text-[#000000] flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                VEXX AI Financial Analyst
              </h2>
              <p className="text-xs text-[#8E9299]">
                Simulated AI Analysis Mode · Grounded directly in your live demonstration data
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#DFFF35] whitespace-nowrap">
            Simulated Mode
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#0A0A0A]/60">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#DFFF35] text-[#000000]'
                    : 'bg-[#1C1C1E] border border-[#222224] text-[#FFFFFF]'
                }`}
              >
                {msg.text}
                <div
                  className={`mt-2 text-[11px] font-mono ${
                    msg.role === 'user' ? 'text-[#DFFF35]' : 'text-[#636366]'
                  }`}
                >
                  {msg.role === 'assistant' ? 'Simulated AI Response · ' : ''}
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#222224] bg-[#1C1C1E] flex gap-2.5">
          <label htmlFor="ai-prompt-input" className="sr-only">
            Ask AI Financial Assistant
          </label>
          <input
            id="ai-prompt-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about ROA, ROE, NPL credit risk, expenses, or strategic recommendations..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-[#222224] rounded-xl focus:outline-none focus:ring-2 focus:border-[#3A3A3C] focus:ring-2 focus:ring-[#3A3A3C]/45"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFFF35] hover:bg-[#C5E32B] text-[#000000] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Analyze</span>
          </button>
        </form>
      </section>

      {/* Quick Prompts & Scope */}
      <aside className="xl:col-span-4 space-y-4">
        <div className="vexx-card p-5 space-y-3">
          <h3 className="text-sm font-display font-semibold text-[#FFFFFF]">
            Quick Financial Diagnostics
          </h3>
          <p className="text-xs text-[#8E9299]">
            Select a topic to evaluate the current demonstration ledger immediately.
          </p>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendPrompt(prompt)}
                className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#222224] hover:border-[#DFFF35]/60 hover:bg-[#DFFF35]/8 text-xs font-medium text-[#FFFFFF] transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div className="vexx-card p-5 space-y-2">
          <h3 className="text-sm font-display font-semibold text-[#FFFFFF]">
            Transparency &amp; Demo Notice
          </h3>
          <p className="text-xs text-[#8E9299] leading-relaxed">
            All responses are generated by VEXX&apos;s deterministic financial diagnostic engine using your current in-browser demonstration balances, loans, and digital asset records. No external customer data or live API keys are required.
          </p>
        </div>
      </aside>
    </div>
  );
}
