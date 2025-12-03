import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/currency';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, Users, MapPin, CreditCard, Tag, QrCode } from 'lucide-react';

interface Route {
  id: string;
  route_code: string;
  name: string;
  transport_type: string;
  source_station: string;
  destination_station: string;
  duration_minutes: number;
  base_fare: number;
  total_capacity: number;
  is_active: boolean;
}

interface TicketBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  route: Route;
  calculatedFare?: number;
  onBookingSuccess: () => void;
}

export function TicketBookingModal({ isOpen, onClose, route, calculatedFare, onBookingSuccess }: TicketBookingModalProps) {
  const [travelDate, setTravelDate] = useState('');
  const [travelTime, setTravelTime] = useState('');
  const [passengerName, setPassengerName] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'coupon'>('upi');
  const [upiId, setUpiId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  
  const { user } = useAuth();
  const { toast } = useToast();

  // Generate available time slots based on transport type
  useEffect(() => {
    const generateTimeSlots = () => {
      const times = [];
      const startHour = route.transport_type === 'express' ? 6 : 5;
      const endHour = route.transport_type === 'express' ? 23 : route.transport_type === 'metro' ? 24 : 25;
      
      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute of [0, 15, 30, 45]) {
          const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
          times.push(time);
        }
      }
      setAvailableTimes(times);
    };

    if (isOpen) {
      generateTimeSlots();
      // Set default date to tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setTravelDate(tomorrow.toISOString().split('T')[0]);
      
      // Set default time to next available slot
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const nextSlot = Math.ceil(currentMinute / 15) * 15;
      const defaultTime = `${(currentHour + 1).toString().padStart(2, '0')}:${nextSlot === 60 ? '00' : nextSlot.toString().padStart(2, '0')}`;
      setTravelTime(defaultTime);
      
      // Pre-fill passenger info if user is logged in
      if (user?.email) {
        setPassengerEmail(user.email);
      }
    }
  }, [isOpen, route.transport_type, user?.email]);

  const handleBooking = async () => {
    try {
      setIsLoading(true);

      // Validate inputs
      if (!travelDate || !travelTime || !passengerName || !passengerEmail) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      if (paymentMethod === 'upi' && !upiId) {
        toast({
          title: "Validation Error",
          description: "Please enter your UPI ID",
          variant: "destructive"
        });
        return;
      }

      if (paymentMethod === 'coupon' && !couponCode) {
        toast({
          title: "Validation Error",
          description: "Please enter a coupon code",
          variant: "destructive"
        });
        return;
      }

      // Generate ticket code
      const ticketCode = `TKT-${Date.now().toString(36).toUpperCase()}`;
      
      // Calculate fare
      let finalFare = route.base_fare;
      
      // Apply coupon discount if using coupon
      if (paymentMethod === 'coupon') {
        // For now, apply 20% discount with coupon
        finalFare = route.base_fare * 0.8;
        
        // In a real implementation, you would validate the coupon code here
        // and apply the appropriate discount
      }

      // Create ticket
      const { data: ticketData, error: ticketError } = await supabase
        .from('tickets')
        .insert({
          ticket_code: ticketCode,
          user_id: user?.id || null,
          route_id: route.id,
          from_station: route.source_station,
          to_station: route.destination_station,
          travel_date: travelDate,
          travel_time: travelTime,
          fare: finalFare,
          status: 'active',
          passenger_name: passengerName,
          passenger_email: passengerEmail,
          qr_code: `QR-${ticketCode}`,
          seat_number: `${Math.floor(Math.random() * route.total_capacity) + 1}A`
        })
        .select()
        .single();

      if (ticketError) throw ticketError;

      // Create transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user?.id,
          wallet_id: user?.id, // Using user ID as wallet ID for now
          amount: finalFare,
          transaction_type: paymentMethod === 'upi' ? 'upi_payment' : 'coupon_payment',
          description: `Ticket booking: ${route.route_code} - ${route.source_station} to ${route.destination_station}`,
          reference_id: ticketData.id
        });

      if (transactionError) throw transactionError;

      toast({
        title: "Booking Successful!",
        description: `Your ticket ${ticketCode} has been booked successfully.`,
      });

      onBookingSuccess();
      onClose();
      
    } catch (error) {
      console.error('Booking error:', error);
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Failed to book ticket",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Book Your Ticket
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Route Summary */}
          <Card className="p-4 bg-gradient-to-r from-primary/5 to-accent/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-2xl">{route.transport_type === 'metro' ? '🚇' : route.transport_type === 'bus' ? '🚌' : '🚄'}</div>
                <div>
                  <h3 className="font-semibold">{route.route_code} - {route.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {route.source_station} → {route.destination_station}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{formatCurrency(calculatedFare || route.base_fare)}</div>
                <div className="text-sm text-muted-foreground">Base fare</div>
                {route.transport_type === 'bus' && route.distance_km && (
                  <div className="text-xs text-muted-foreground mt-1">
                    {route.distance_km} km × ₹2/km
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Passenger Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Users className="w-5 h-5" />
              Passenger Information
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="passengerName">Full Name *</Label>
                <Input
                  id="passengerName"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              <div>
                <Label htmlFor="passengerEmail">Email *</Label>
                <Input
                  id="passengerEmail"
                  type="email"
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  placeholder="john@example.com"
                />
              </div>
            </div>
          </div>

          {/* Travel Details */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Travel Details
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="travelDate">Travel Date *</Label>
                <Input
                  id="travelDate"
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="travelTime">Travel Time *</Label>
                <Select value={travelTime} onValueChange={setTravelTime}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTimes.map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Payment Method
            </h3>
            
            <div className="grid md:grid-cols-2 gap-4">
              <Card 
                className={`p-4 cursor-pointer transition-all ${
                  paymentMethod === 'upi' ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                onClick={() => setPaymentMethod('upi')}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    paymentMethod === 'upi' ? 'bg-primary border-primary' : 'border-border'
                  }`} />
                  <div>
                    <h4 className="font-medium">UPI Payment</h4>
                    <p className="text-sm text-muted-foreground">Pay with any UPI app</p>
                  </div>
                </div>
              </Card>
              
              <Card 
                className={`p-4 cursor-pointer transition-all ${
                  paymentMethod === 'coupon' ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                onClick={() => setPaymentMethod('coupon')}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    paymentMethod === 'coupon' ? 'bg-primary border-primary' : 'border-border'
                  }`} />
                  <div>
                    <h4 className="font-medium">Coupon Payment</h4>
                    <p className="text-sm text-muted-foreground">Use coupon code (20% off)</p>
                  </div>
                </div>
              </Card>
            </div>

            {paymentMethod === 'upi' && (
              <div>
                <Label htmlFor="upiId">UPI ID *</Label>
                <Input
                  id="upiId"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="username@upi"
                />
              </div>
            )}

            {paymentMethod === 'coupon' && (
              <div>
                <Label htmlFor="couponCode">Coupon Code *</Label>
                <div className="flex gap-2">
                  <Input
                    id="couponCode"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1"
                  />
                  <Button variant="outline">
                    <Tag className="w-4 h-4 mr-2" />
                    Apply
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Get 20% discount on your ticket
                </p>
              </div>
            )}
          </div>

          {/* Booking Summary */}
          <Card className="p-4 bg-muted/50">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Base Fare:</span>
                <span>{formatCurrency(calculatedFare || route.base_fare)}</span>
              </div>
              {paymentMethod === 'coupon' && (
                <div className="flex justify-between text-success">
                  <span>Coupon Discount (20%):</span>
                  <span>-{formatCurrency((calculatedFare || route.base_fare) * 0.2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total Amount:</span>
                <span className="text-primary">
                  {formatCurrency(paymentMethod === 'coupon' ? (calculatedFare || route.base_fare) * 0.8 : (calculatedFare || route.base_fare))}
                </span>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleBooking}
              disabled={isLoading}
              className="flex-1 bg-gradient-primary"
            >
              {isLoading ? (
                <>
                  <QrCode className="w-4 h-4 mr-2 animate-spin" />
                  Booking...
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4 mr-2" />
                  Book Ticket
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}