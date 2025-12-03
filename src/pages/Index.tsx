import { useState } from 'react';
import { Navigation } from '@/components/ui/navigation';
import { HomePage } from '@/pages/HomePage';
import { RouteSearch } from '@/components/routes/route-search';
import { AIChatbot } from '@/components/ai/chatbot';
import { ProfilePage } from '@/pages/ProfilePage';
import { AdminPage } from '@/pages/AdminPage';
import { CouponPage } from '@/pages/CouponPage';
import { MyTicketsPage } from '@/pages/MyTicketsPage';
import { LoginModal } from '@/components/auth/LoginModal';
import { useAuth } from '@/contexts/AuthContext';

const Index = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [pageParams, setPageParams] = useState<any>({});
  const [showLoginModal, setShowLoginModal] = useState(false);
  const { user, signOut } = useAuth();

  const handleNavigate = (page: string, params?: any) => {
    setCurrentPage(page);
    setPageParams(params || {});
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} />;
      case 'routes':
        return <RouteSearch searchFrom={pageParams.from} searchTo={pageParams.to} />;
      case 'tickets':
        return <MyTicketsPage />;
      case 'coupons':
        return <CouponPage />;
      case 'profile':
        return <ProfilePage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  const handleNavigation = (page: string) => {
    // Check if user needs to be authenticated for certain pages
    if ((page === 'admin' || page === 'profile' || page === 'coupons' || page === 'tickets') && !user) {
      setShowLoginModal(true);
      return;
    }
    setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation 
        currentPage={currentPage} 
        onPageChange={handleNavigation}
        user={user}
        onLoginClick={() => setShowLoginModal(true)}
        onLogout={signOut}
      />
      {renderCurrentPage()}
      <LoginModal 
        isOpen={showLoginModal} 
        onClose={() => setShowLoginModal(false)} 
      />
      
      {/* Floating AI Chatbot Button */}
      {currentPage !== 'chatbot' && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setCurrentPage('chatbot')}
            className="w-14 h-14 bg-gradient-accent rounded-full shadow-elegant flex items-center justify-center hover:scale-110 transition-transform duration-300"
          >
            <span className="text-2xl">🤖</span>
          </button>
        </div>
      )}
      
      {/* AI Chatbot Modal */}
      {currentPage === 'chatbot' && (
        <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] relative">
            <button
              onClick={() => setCurrentPage('home')}
              className="absolute -top-12 right-0 text-foreground/60 hover:text-foreground text-2xl"
            >
              ✕
            </button>
            <AIChatbot />
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
