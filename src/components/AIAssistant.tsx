import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Bot, Phone, MessageSquare } from 'lucide-react';
import { getSiteData, askAI } from '../services/aiService';
import { toBanglaNumber } from '../utils';

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
    { role: 'ai', text: 'স্বাগতম! আমি আপনার সহকারী। পণ্যের দাম, বিস্তারিত, অফার, অর্ডার, অ্যাডমিন যোগাযোগ বা ডেভেলপার যোগাযোগ সম্পর্কে জানতে প্রশ্ন করুন।' }
  ]);
  const [input, setInput] = useState('');
  const [siteData, setSiteData] = useState<any>(null);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSiteData().then(setSiteData);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setAskedQuestions(prev => [...prev, text]);
    
    const response = await askAI(text, siteData);
    setMessages(prev => [...prev, { role: 'ai', text: response }]);
  };

  const quickQuestions = [
    'Total products?',
    'Admin contact',
    'Developer contact',
    'How to order?'
  ];

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-primary text-white p-2 rounded-full shadow-2xl z-[9999]"
      >
        <Phone className="w-5 h-5" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className="fixed bottom-24 right-6 w-96 max-w-[calc(100vw-3rem)] bg-white rounded-3xl shadow-2xl z-[9999] overflow-hidden border border-gray-100 flex flex-col h-[500px]"
          >
            <div className="bg-primary p-6 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg flex items-center gap-2"><Phone className="w-4 h-4" /> এআই সহকারী</h3>
              <button onClick={() => setIsOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4" ref={scrollRef}>
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`p-4 rounded-2xl max-w-[80%] ${m.role === 'user' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-800'}`}>
                    {m.text.split('\n').map((line, idx) => {
                      const waMatch = line.match(/\[(.*?)\]\((https:\/\/wa\.me\/.*?)\)/);
                      if (waMatch) {
                        const [fullMatch, text, url] = waMatch;
                        return (
                          <div key={idx} className="my-2">
                            {line.replace(fullMatch, '')}
                            <a href={url} target="_blank" rel="noopener noreferrer" className="block mt-2 bg-green-500 text-white text-center py-2 rounded-lg text-xs font-medium hover:bg-green-600 transition-colors">
                              WhatsApp-এ যোগাযোগ
                            </a>
                          </div>
                        );
                      }
                      return <p key={idx}>{line}</p>;
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-gray-100">
              <div className="flex flex-wrap gap-2 mb-4">
                {quickQuestions
                  .filter(q => !askedQuestions.includes(q))
                  .map((q, i) => (
                    <button key={i} onClick={() => handleSend(q)} className="text-[10px] bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100 hover:bg-primary/10 hover:text-primary transition-colors">
                      {q}
                    </button>
                  ))}
              </div>
              <div className="flex gap-2">
                <input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleSend(input)}
                  className="flex-1 p-3 bg-gray-50 rounded-2xl outline-none border border-gray-100"
                  placeholder="আপনার প্রশ্ন লিখুন..."
                />
                <button onClick={() => handleSend(input)} className="p-3 bg-primary text-white rounded-2xl"><Send className="w-5 h-5" /></button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
