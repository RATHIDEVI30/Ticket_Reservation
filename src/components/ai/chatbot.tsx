import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Send, Bot, User, Zap } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export function AIChatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hi! I'm your TransitAI assistant. I can help you with bookings, route suggestions, travel passes, and answer any questions about our transportation network. How can I assist you today?",
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const suggestedQueries = [
    "Book a ticket from Central to Airport",
    "What's the cheapest route to University?",
    "Show me weekly pass options",
    "Which route has the least crowd right now?",
    "Help me find lost ticket",
    "What time does the last train run?"
  ];

  const generateAIResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('book') && (lowerMessage.includes('ticket') || lowerMessage.includes('from') || lowerMessage.includes('to'))) {
      return "I'd be happy to help you book a ticket! To find the best routes, I need to know your starting location and destination. You can say something like 'Book from Central Station to Airport' and I'll show you all available options with real-time pricing and crowd levels.";
    }
    
    if (lowerMessage.includes('cheapest') || lowerMessage.includes('cheap')) {
      return "For the most economical travel, I recommend checking our bus routes which are typically 30-40% cheaper than metro or express services. Would you like me to show you the cheapest routes between specific locations? Just let me know your starting point and destination!";
    }
    
    if (lowerMessage.includes('pass') || lowerMessage.includes('weekly') || lowerMessage.includes('monthly')) {
      return `Great question! We offer several pass options:\n\n🎫 Weekly Pass (${formatCurrency(1125)}) - Unlimited rides for 7 days\n🎫 Monthly Pass (${formatCurrency(4000)}) - Best value for regular commuters\n🎫 Student Pass (${formatCurrency(625)}/month) - 50% discount with valid ID\n\nBased on your travel history, I can recommend the most cost-effective option. Would you like me to analyze your usage pattern?`;
    }
    
    if (lowerMessage.includes('crowd') || lowerMessage.includes('busy') || lowerMessage.includes('crowded')) {
      return "I can help you avoid crowds! Currently, our AI predicts:\n\n🟢 Low crowd: Routes 2, 5, 8\n🟡 Medium crowd: Routes 1, 4, 7\n🔴 High crowd: Routes 3, 6 (rush hour)\n\nFor real-time crowd updates on specific routes, just tell me which line you're planning to take!";
    }
    
    if (lowerMessage.includes('lost') || lowerMessage.includes('ticket') || lowerMessage.includes('help')) {
      return "I'm here to help with lost tickets! If you have your booking reference or the email used for purchase, I can help you recover your digital ticket. For physical tickets, you can get a replacement at any station counter with valid ID. Would you like me to check your recent bookings?";
    }
    
    if (lowerMessage.includes('time') || lowerMessage.includes('schedule') || lowerMessage.includes('last') || lowerMessage.includes('first')) {
      return "Here are the general operating hours:\n\n🚇 Metro: 5:00 AM - 12:30 AM (daily)\n🚌 Bus: 4:30 AM - 1:00 AM (daily)\n🚄 Express: 6:00 AM - 11:00 PM (weekdays)\n\nFor specific route timings, tell me which line you're interested in and I'll provide exact departure times!";
    }
    
    return "I understand you're asking about our transportation services. I can help you with:\n\n• Booking tickets and passes\n• Finding optimal routes\n• Checking crowd levels and delays\n• Travel recommendations\n• Account and wallet management\n\nCould you please be more specific about what you'd like assistance with?";
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Simulate AI processing time
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    const aiResponse: Message = {
      id: (Date.now() + 1).toString(),
      text: generateAIResponse(inputText),
      sender: 'ai',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, aiResponse]);
    setIsTyping(false);
  };

  const handleSuggestedQuery = (query: string) => {
    setInputText(query);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-accent rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-accent-foreground" />
          </div>
          AI Assistant
        </h1>
        <p className="text-muted-foreground">
          Get intelligent help with bookings, routes, and travel planning
        </p>
      </div>

      <Card className="h-[70vh] flex flex-col">
        {/* Messages Area */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.sender === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.sender === 'ai' 
                  ? 'bg-gradient-accent' 
                  : 'bg-gradient-primary'
              }`}>
                {message.sender === 'ai' ? (
                  <Bot className="w-4 h-4 text-accent-foreground" />
                ) : (
                  <User className="w-4 h-4 text-primary-foreground" />
                )}
              </div>
              
              <div className={`max-w-[80%] ${
                message.sender === 'user' ? 'text-right' : ''
              }`}>
                <div className={`inline-block p-4 rounded-lg ${
                  message.sender === 'ai'
                    ? 'bg-muted text-foreground'
                    : 'bg-gradient-primary text-primary-foreground'
                }`}>
                  <p className="whitespace-pre-line">{message.text}</p>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {message.timestamp.toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-accent rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-accent-foreground" />
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-accent rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Queries */}
        {messages.length === 1 && (
          <div className="px-6 pb-4">
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent" />
              Try asking:
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {suggestedQueries.map((query, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="justify-start text-left h-auto py-2 px-3"
                  onClick={() => handleSuggestedQuery(query)}
                >
                  {query}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-6 border-t border-border">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Ask me anything about routes, tickets, or travel..."
              className="flex-1 px-4 py-3 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!inputText.trim() || isTyping}
              className="bg-gradient-primary"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}