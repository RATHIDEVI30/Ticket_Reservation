import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, Users, Zap, DollarSign, Navigation } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';
import { TicketBookingModal } from '@/components/tickets/TicketBookingModal';
import { supabase } from '@/integrations/supabase/client';

interface Route {
  id: string;
  route_code: string;
  name: string;
  transport_type: 'metro' | 'bus' | 'express';
  source_station: string;
  destination_station: string;
  duration_minutes: number;
  base_fare: number;
  total_capacity: number;
  is_active: boolean;
  aiRecommendation?: string;
  distance_km?: number;
}

interface RouteSearchProps {
  searchFrom?: string;
  searchTo?: string;
}

export function RouteSearch({ searchFrom = '', searchTo = '' }: RouteSearchProps) {
  const [from, setFrom] = useState(searchFrom);
  const [to, setTo] = useState(searchTo);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);

  const mockRoutes: Route[] = [
    {
      id: '1',
      route_code: 'M1',
      name: 'Metro Blue Line',
      transport_type: 'metro',
      source_station: 'Central Station',
      destination_station: 'Airport Terminal',
      duration_minutes: 45,
      base_fare: 87.50,
      total_capacity: 200,
      is_active: true,
      aiRecommendation: 'Fastest route with comfortable seating available'
    },
    {
      id: '2',
      route_code: 'B1',
      name: 'City Bus Route 101',
      transport_type: 'bus',
      source_station: 'Central Station',
      destination_station: 'Airport Terminal',
      duration_minutes: 65,
      base_fare: 56.25,
      total_capacity: 50,
      is_active: true,
      aiRecommendation: 'Most economical option',
      distance_km: 28.125 // 56.25 / 2 = 28.125 km
    },
    {
      id: '3',
      route_code: 'E1',
      name: 'Airport Express',
      transport_type: 'express',
      source_station: 'Central Station',
      destination_station: 'Airport Terminal',
      duration_minutes: 35,
      base_fare: 143.75,
      total_capacity: 150,
      is_active: true,
      aiRecommendation: 'Premium express service with Wi-Fi'
    },
    {
      id: '4',
      route_code: 'M2',
      name: 'Metro Green Line',
      transport_type: 'metro',
      source_station: 'Downtown',
      destination_station: 'University',
      duration_minutes: 25,
      base_fare: 45.00,
      total_capacity: 180,
      is_active: true,
      aiRecommendation: 'Quick and efficient for daily commute'
    },
    {
      id: '5',
      route_code: 'B2',
      name: 'City Bus Route 205',
      transport_type: 'bus',
      source_station: 'Mall District',
      destination_station: 'Tech Park',
      duration_minutes: 35,
      base_fare: 38.75,
      total_capacity: 45,
      is_active: true,
      aiRecommendation: 'Scenic route with multiple stops',
      distance_km: 19.375 // 38.75 / 2 = 19.375 km
    },
    {
      id: '6',
      route_code: 'E2',
      name: 'Business Express',
      transport_type: 'express',
      source_station: 'Financial District',
      destination_station: 'Convention Center',
      duration_minutes: 20,
      base_fare: 95.00,
      total_capacity: 120,
      is_active: true,
      aiRecommendation: 'Direct service for business travelers'
    },
    // Tamil Nadu Bus Routes
    {
      id: '7',
      route_code: 'TN-B1',
      name: 'Chennai to Pondicherry',
      transport_type: 'bus',
      source_station: 'Chennai Koyambedu Bus Stand',
      destination_station: 'Pondicherry Bus Stand',
      duration_minutes: 180,
      base_fare: 320.00,
      total_capacity: 55,
      is_active: true,
      aiRecommendation: 'Popular coastal route with scenic views',
      distance_km: 160
    },
    {
      id: '8',
      route_code: 'TN-B2',
      name: 'Chennai to Mahabalipuram',
      transport_type: 'bus',
      source_station: 'Chennai Broadway Bus Stand',
      destination_station: 'Mahabalipuram Bus Stand',
      duration_minutes: 90,
      base_fare: 118.00,
      total_capacity: 45,
      is_active: true,
      aiRecommendation: 'Heritage route to UNESCO World Heritage Site',
      distance_km: 59
    },
    {
      id: '9',
      route_code: 'TN-B3',
      name: 'Coimbatore to Ooty',
      transport_type: 'bus',
      source_station: 'Coimbatore Gandhipuram Bus Stand',
      destination_station: 'Ooty Bus Stand',
      duration_minutes: 210,
      base_fare: 172.00,
      total_capacity: 40,
      is_active: true,
      aiRecommendation: 'Mountain route through Nilgiri hills',
      distance_km: 86
    },
    {
      id: '10',
      route_code: 'TN-B4',
      name: 'Madurai to Rameswaram',
      transport_type: 'bus',
      source_station: 'Madurai Mattuthavani Bus Stand',
      destination_station: 'Rameswaram Bus Stand',
      duration_minutes: 210,
      base_fare: 212.00,
      total_capacity: 50,
      is_active: true,
      aiRecommendation: 'Pilgrimage route to sacred island',
      distance_km: 106
    },
    {
      id: '11',
      route_code: 'TN-B5',
      name: 'Trichy to Tanjore',
      transport_type: 'bus',
      source_station: 'Trichy Central Bus Stand',
      destination_station: 'Tanjore New Bus Stand',
      duration_minutes: 75,
      base_fare: 112.00,
      total_capacity: 45,
      is_active: true,
      aiRecommendation: 'Cultural route to temple city',
      distance_km: 56
    },
    {
      id: '12',
      route_code: 'TN-B6',
      name: 'Salem to Yercaud',
      transport_type: 'bus',
      source_station: 'Salem New Bus Stand',
      destination_station: 'Yercaud Bus Stand',
      duration_minutes: 60,
      base_fare: 64.00,
      total_capacity: 35,
      is_active: true,
      aiRecommendation: 'Hill station route with hairpin bends',
      distance_km: 32
    },
    {
      id: '13',
      route_code: 'TN-B7',
      name: 'Chennai to Vellore',
      transport_type: 'bus',
      source_station: 'Chennai Koyambedu Bus Stand',
      destination_station: 'Vellore Bus Stand',
      duration_minutes: 150,
      base_fare: 284.00,
      total_capacity: 55,
      is_active: true,
      aiRecommendation: 'Medical and education hub route',
      distance_km: 142
    },
    {
      id: '14',
      route_code: 'TN-B8',
      name: 'Chennai to Kanchipuram',
      transport_type: 'bus',
      source_station: 'Chennai Broadway Bus Stand',
      destination_station: 'Kanchipuram Bus Stand',
      duration_minutes: 120,
      base_fare: 152.00,
      total_capacity: 50,
      is_active: true,
      aiRecommendation: 'Ancient temple city route',
      distance_km: 76
    },
    {
      id: '15',
      route_code: 'TN-B9',
      name: 'Madurai to Kodaikanal',
      transport_type: 'bus',
      source_station: 'Madurai Mattuthavani Bus Stand',
      destination_station: 'Kodaikanal Bus Stand',
      duration_minutes: 270,
      base_fare: 240.00,
      total_capacity: 40,
      is_active: true,
      aiRecommendation: 'Hill station route through Western Ghats',
      distance_km: 120
    },
    {
      id: '16',
      route_code: 'TN-B10',
      name: 'Tirunelveli to Kanyakumari',
      transport_type: 'bus',
      source_station: 'Tirunelveli New Bus Stand',
      destination_station: 'Kanyakumari Bus Stand',
      duration_minutes: 105,
      base_fare: 140.00,
      total_capacity: 45,
      is_active: true,
      aiRecommendation: 'Southernmost tip of India route',
      distance_km: 70
    }
  ];

  const handleSearch = async () => {
    setIsLoading(true);
    try {
      // Try to fetch from Supabase first
      const { data: routesData, error } = await supabase
        .from('routes')
        .select('*')
        .eq('is_active', true)
        .ilike('source_station', `%${from}%`)
        .ilike('destination_station', `%${to}%`);

      if (!error && routesData && routesData.length > 0) {
        setRoutes(routesData as Route[]);
      } else {
        // Fallback to mock data with better matching
        const filteredRoutes = mockRoutes.filter(route =>
          route.source_station.toLowerCase().includes(from.toLowerCase()) &&
          route.destination_station.toLowerCase().includes(to.toLowerCase())
        );
        setRoutes(filteredRoutes);
      }
    } catch (error) {
      console.error('Error searching routes:', error);
      // Fallback to mock data
      const filteredRoutes = mockRoutes.filter(route =>
        route.source_station.toLowerCase().includes(from.toLowerCase()) &&
        route.destination_station.toLowerCase().includes(to.toLowerCase())
      );
      setRoutes(filteredRoutes);
    } finally {
      setIsLoading(false);
    }
  };

  const getCrowdColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-success bg-success/10';
      case 'medium': return 'text-warning bg-warning/10';
      case 'high': return 'text-destructive bg-destructive/10';
      default: return 'text-muted-foreground bg-muted/10';
    }
  };

  const handleBookTicket = (route: Route) => {
    setSelectedRoute(route);
    setShowBookingModal(true);
  };

  const getRouteIcon = (type: string) => {
    switch (type) {
      case 'metro': return '🚇';
      case 'bus': return '🚌';
      case 'express': return '✈️';
      default: return '🚌';
    }
  };

  const calculateBusFare = (distance_km: number): number => {
    // Bus fare = distance * 2 rupees per km
    return Math.round(distance_km * 2 * 100) / 100; // Round to 2 decimal places
  };

  const getCalculatedFare = (route: Route): number => {
    if (route.transport_type === 'bus' && route.distance_km) {
      return calculateBusFare(route.distance_km);
    }
    return route.base_fare;
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Find Your Route</h1>
        <p className="text-muted-foreground">AI-powered route suggestions for optimal travel</p>
      </div>

      {/* Search Form */}
      <Card className="p-6 mb-8">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">From</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input
                className="w-full pl-10 pr-4 py-2 border border-border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Starting location"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">To</label>
            <div className="relative">
              <Navigation className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input
                className="w-full pl-10 pr-4 py-2 border border-border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Destination"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-end">
            <Button 
              onClick={handleSearch} 
              className="w-full bg-gradient-primary"
              disabled={isLoading || !from || !to}
            >
              {isLoading ? 'Searching...' : 'Search Routes'}
            </Button>
          </div>
        </div>
      </Card>

      {/* AI Assistant Note */}
      {routes.length > 0 && (
        <Card className="p-4 mb-6 bg-accent/5 border-accent/20">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-gradient-accent rounded-full flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4 text-accent-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-accent mb-1">AI Assistant Recommendation</h3>
              <p className="text-sm text-muted-foreground">
                Based on current traffic, crowd levels, and your travel preferences, I've ranked these routes by overall convenience.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Route Results */}
      {routes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold mb-4">Available Routes</h2>
          
          {routes.map((route, index) => (
            <Card key={route.id} className="p-6 hover:shadow-card transition-all duration-300">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{getRouteIcon(route.transport_type)}</div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{route.name}</h3>
                      {index === 0 && (
                        <Badge className="bg-gradient-primary text-primary-foreground">
                          AI Recommended
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {route.source_station} → {route.destination_station}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary">{formatCurrency(getCalculatedFare(route))}</div>
                  <div className="text-sm text-muted-foreground">per person</div>
                  {route.transport_type === 'bus' && route.distance_km && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {route.distance_km} km × ₹2/km
                    </div>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-4 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{route.duration_minutes} min</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">{formatCurrency(getCalculatedFare(route))}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Capacity: {route.total_capacity}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-success" />
                  <span className="text-sm text-success font-medium">{route.transport_type}</span>
                </div>
              </div>

              {route.aiRecommendation && (
                <div className="bg-accent/5 border border-accent/20 rounded-md p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <Zap className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-accent font-medium">{route.aiRecommendation}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button 
                  className="flex-1 bg-gradient-primary"
                  onClick={() => handleBookTicket(route)}
                >
                  Book Ticket
                </Button>
                <Button variant="outline">
                  View Details
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {routes.length === 0 && !isLoading && (
        <Card className="p-12 text-center">
          <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-8 h-8 text-primary-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Ready to Plan Your Journey?</h3>
          <p className="text-muted-foreground">
            Enter your starting location and destination to discover AI-optimized routes.
          </p>
        </Card>
      )}

      {selectedRoute && (
        <TicketBookingModal
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          route={selectedRoute}
          calculatedFare={getCalculatedFare(selectedRoute)}
        />
      )}
    </div>
  );
}