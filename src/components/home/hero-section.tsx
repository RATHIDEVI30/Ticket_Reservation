import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { MapPin, ArrowRight, Clock, Zap, Users } from 'lucide-react';

interface HeroSectionProps {
  onSearch: (from: string, to: string) => void;
}

export function HeroSection({ onSearch }: HeroSectionProps) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const handleSearch = () => {
    if (from && to) {
      onSearch(from, to);
    }
  };

  const popularRoutes = [
    { from: 'Central Station', to: 'Airport', time: '45 min', crowd: 'Low' },
    { from: 'Downtown', to: 'University', time: '25 min', crowd: 'Medium' },
    { from: 'Mall District', to: 'Tech Park', time: '35 min', crowd: 'High' },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Hero Background */}
      <div className="bg-gradient-hero min-h-[70vh] flex items-center justify-center relative">
        <div className="absolute inset-0 bg-primary/5 backdrop-blur-3xl"></div>
        
        <div className="relative z-10 text-center max-w-4xl mx-auto px-4">
          <h1 className="text-4xl md:text-6xl font-bold text-primary-foreground mb-6">
            Smart Transit with{' '}
            <span className="bg-gradient-accent bg-clip-text text-transparent">
              AI Intelligence
            </span>
          </h1>
          <p className="text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
            Experience the future of public transportation with AI-powered route optimization, 
            crowd prediction, and intelligent booking assistance.
          </p>

          {/* Search Card */}
          <Card className="bg-card/95 backdrop-blur-sm p-6 max-w-2xl mx-auto shadow-elegant">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Plan Your Journey
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">From</label>
                  <Input
                    placeholder="Enter starting location"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">To</label>
                  <Input
                    placeholder="Enter destination"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                onClick={handleSearch} 
                className="w-full bg-gradient-primary hover:shadow-elegant transition-all duration-300"
                size="lg"
              >
                Find Routes <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose TransitAI?</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="p-6 text-center hover:shadow-card transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">AI-Powered Routes</h3>
              <p className="text-muted-foreground">
                Get intelligent route suggestions based on real-time traffic, crowd levels, and your preferences.
              </p>
            </Card>

            <Card className="p-6 text-center hover:shadow-card transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-accent-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Crowd Prediction</h3>
              <p className="text-muted-foreground">
                Know expected crowd levels before you travel and get alternative suggestions for comfort.
              </p>
            </Card>

            <Card className="p-6 text-center hover:shadow-card transition-all duration-300">
              <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Real-Time Updates</h3>
              <p className="text-muted-foreground">
                Get live updates on delays, schedule changes, and optimal travel times.
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* Popular Routes */}
      <div className="py-16 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Popular Routes</h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            {popularRoutes.map((route, index) => (
              <Card key={index} className="p-6 hover:shadow-card transition-all duration-300 cursor-pointer">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold">{route.from}</h3>
                    <ArrowRight className="w-4 h-4 text-muted-foreground my-1" />
                    <h3 className="font-semibold">{route.to}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Travel Time</div>
                    <div className="font-semibold text-primary">{route.time}</div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className={`text-sm font-medium ${
                      route.crowd === 'Low' ? 'text-success' :
                      route.crowd === 'Medium' ? 'text-warning' : 'text-destructive'
                    }`}>
                      {route.crowd} Crowd
                    </span>
                  </div>
                  <Button variant="outline" size="sm">Book Now</Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}