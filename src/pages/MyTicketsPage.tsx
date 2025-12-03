import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QRTicket } from '@/components/tickets/qr-ticket';
import { Separator } from '@/components/ui/separator';
import { 
  Ticket, Calendar, Clock, MapPin, RefreshCw, 
  CheckCircle, XCircle, AlertCircle, Search 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/currency';

interface TicketData {
  id: string;
  ticket_code: string;
  from_station: string;
  to_station: string;
  travel_date: string;
  travel_time: string;
  fare: number;
  status: 'active' | 'used' | 'expired' | 'cancelled';
  qr_code: string | null;
  seat_number: string | null;
  created_at: string;
  route: {
    transport_type: string;
    route_code: string;
    name: string;
  };
}

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const { toast } = useToast();

  const fetchTickets = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: ticketsData, error } = await supabase
        .from('tickets')
        .select(`
          *,
          route:routes(transport_type, route_code, name)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setTickets((ticketsData as TicketData[]) || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast({
        title: "Error",
        description: "Failed to load tickets",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateTicketStatus = async (ticketId: string, newStatus: 'cancelled') => {
    try {
      const { error } = await supabase
        .from('tickets')
        .update({ status: newStatus })
        .eq('id', ticketId);

      if (error) throw error;

      // Update local state
      setTickets(prev => prev.map(ticket => 
        ticket.id === ticketId ? { ...ticket, status: newStatus } : ticket
      ));

      toast({
        title: "Success",
        description: `Ticket ${newStatus === 'cancelled' ? 'cancelled' : 'updated'} successfully`
      });
    } catch (error) {
      console.error('Error updating ticket:', error);
      toast({
        title: "Error",
        description: "Failed to update ticket",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'used': return <CheckCircle className="w-4 h-4 text-blue-600" />;
      case 'expired': return <AlertCircle className="w-4 h-4 text-orange-600" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-red-600" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'used': return 'secondary';
      case 'expired': return 'outline';
      case 'cancelled': return 'destructive';
      default: return 'outline';
    }
  };

  const getTransportEmoji = (type: string) => {
    switch (type) {
      case 'metro': return '🚇';
      case 'bus': return '🚌';
      case 'express': return '🚄';
      default: return '🚌';
    }
  };

  const filterTicketsByStatus = (status: string) => {
    if (status === 'all') return tickets;
    return tickets.filter(ticket => ticket.status === status);
  };

  const formatDateTime = (date: string, time: string) => {
    const ticketDate = new Date(`${date}T${time}`);
    return {
      date: ticketDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }),
      time: ticketDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    };
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          My Tickets
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchTickets}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {tickets.length === 0 ? (
        <Card className="p-12 text-center">
          <Ticket className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Tickets Yet</h2>
          <p className="text-muted-foreground mb-4">
            You haven't booked any tickets yet. Start your journey by searching for routes!
          </p>
          <Button>
            <Search className="w-4 h-4 mr-2" />
            Search Routes
          </Button>
        </Card>
      ) : (
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all">
              All ({tickets.length})
            </TabsTrigger>
            <TabsTrigger value="active">
              Active ({filterTicketsByStatus('active').length})
            </TabsTrigger>
            <TabsTrigger value="used">
              Used ({filterTicketsByStatus('used').length})
            </TabsTrigger>
            <TabsTrigger value="expired">
              Expired ({filterTicketsByStatus('expired').length})
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              Cancelled ({filterTicketsByStatus('cancelled').length})
            </TabsTrigger>
          </TabsList>

          {(['all', 'active', 'used', 'expired', 'cancelled'] as const).map((status) => (
            <TabsContent key={status} value={status} className="space-y-4">
              {selectedTicket ? (
                <div className="space-y-4">
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedTicket(null)}
                    className="mb-4"
                  >
                    ← Back to All Tickets
                  </Button>
                  <div className="flex justify-center">
                    <QRTicket
                      id={selectedTicket.ticket_code}
                      from={selectedTicket.from_station}
                      to={selectedTicket.to_station}
                      date={formatDateTime(selectedTicket.travel_date, selectedTicket.travel_time).date}
                      time={formatDateTime(selectedTicket.travel_date, selectedTicket.travel_time).time}
                      price={selectedTicket.fare}
                      type={selectedTicket.route.transport_type as 'metro' | 'bus' | 'express'}
                      status={selectedTicket.status as 'active' | 'used' | 'expired'}
                      qrCode={selectedTicket.qr_code || ''}
                    />
                  </div>
                  {selectedTicket.status === 'active' && (
                    <div className="flex justify-center mt-4">
                      <Button 
                        variant="destructive" 
                        onClick={() => updateTicketStatus(selectedTicket.id, 'cancelled')}
                      >
                        Cancel Ticket
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filterTicketsByStatus(status).map((ticket) => {
                    const { date, time } = formatDateTime(ticket.travel_date, ticket.travel_time);
                    
                    return (
                      <Card 
                        key={ticket.id} 
                        className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        <div className="space-y-4">
                          {/* Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{getTransportEmoji(ticket.route.transport_type)}</span>
                              <span className="font-semibold text-sm">{ticket.route.route_code}</span>
                            </div>
                            <Badge variant={getStatusBadgeVariant(ticket.status)} className="text-xs">
                              {getStatusIcon(ticket.status)}
                              <span className="ml-1">{ticket.status.toUpperCase()}</span>
                            </Badge>
                          </div>

                          {/* Route */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <div className="text-center">
                                <div className="text-xs text-muted-foreground">From</div>
                                <div className="font-medium">{ticket.from_station}</div>
                              </div>
                              <div className="flex items-center">
                                <div className="w-2 h-2 bg-primary rounded-full"></div>
                                <div className="flex-1 h-0.5 bg-border mx-2"></div>
                                <MapPin className="w-3 h-3 text-primary" />
                              </div>
                              <div className="text-center">
                                <div className="text-xs text-muted-foreground">To</div>
                                <div className="font-medium">{ticket.to_station}</div>
                              </div>
                            </div>
                          </div>

                          <Separator />

                          {/* Details */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-muted-foreground" />
                                <span>{date}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-muted-foreground" />
                                <span>{time}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center justify-between">
                              <div className="text-xs text-muted-foreground">
                                Ticket #{ticket.ticket_code}
                              </div>
                              <div className="text-lg font-bold text-primary">
                        {formatCurrency(ticket.fare)}
                      </div>
                            </div>

                            {ticket.seat_number && (
                              <div className="text-xs text-muted-foreground">
                                Seat: {ticket.seat_number}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              className="flex-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTicket(ticket);
                              }}
                            >
                              View QR Code
                            </Button>
                            {ticket.status === 'active' && (
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateTicketStatus(ticket.id, 'cancelled');
                                }}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

              {filterTicketsByStatus(status).length === 0 && !selectedTicket && (
                <Card className="p-8 text-center">
                  <Ticket className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">
                    No {status === 'all' ? '' : status} tickets found
                  </p>
                </Card>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}