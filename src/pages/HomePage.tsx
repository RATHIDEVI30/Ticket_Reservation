import { HeroSection } from '@/components/home/hero-section';

interface HomePageProps {
  onNavigate: (page: string, params?: any) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const handleSearch = (from: string, to: string) => {
    onNavigate('routes', { from, to });
  };

  return <HeroSection onSearch={handleSearch} />;
}