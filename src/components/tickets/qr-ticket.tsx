import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, User, QrCode, CheckCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';

interface TicketProps {
  id: string;
  from: string;
  to: string;
  date: string;
  time: string;
  price: number;
  type: 'metro' | 'bus' | 'express';
  status: 'active' | 'used' | 'expired';
  qrCode?: string;
}

export function QRTicket({ id, from, to, date, time, price, type, status }: TicketProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'active': return 'bg-success text-success-foreground';
      case 'used': return 'bg-muted text-muted-foreground';
      case 'expired': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getTypeEmoji = () => {
    switch (type) {
      case 'metro': return '🚇';
      case 'bus': return '🚌';
      case 'express': return '🚄';
      default: return '🚌';
    }
  };

  return (
    <Card className="max-w-sm mx-auto overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-primary text-primary-foreground p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getTypeEmoji()}</span>
            <span className="font-semibold capitalize">{type} Ticket</span>
          </div>
          <Badge className={getStatusColor()}>
            {status === 'active' && <CheckCircle className="w-3 h-3 mr-1" />}
            {status.toUpperCase()}
          </Badge>
        </div>
        <div className="text-sm opacity-90">Ticket #{id}</div>
      </div>

      {/* Route Information */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-1">From</div>
            <div className="font-semibold">{from}</div>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <div className="flex-1 h-0.5 bg-border mx-2"></div>
              <MapPin className="w-4 h-4 text-primary" />
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-1">To</div>
            <div className="font-semibold">{to}</div>
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-sm text-muted-foreground">Date</div>
              <div className="font-medium">{date}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-sm text-muted-foreground">Time</div>
              <div className="font-medium">{time}</div>
            </div>
          </div>
        </div>

        {/* QR Code */}
        <div className="text-center mb-4">
          <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center mx-auto mb-3">
            <QrCode className="w-16 h-16 text-muted-foreground" />
          </div>
          <div className="text-sm text-muted-foreground">
            Scan at station for validation
          </div>
        </div>

        {/* Price */}
          <div className="text-center">
            <div className="text-2xl font-bold text-primary">{formatCurrency(price)}</div>
            <div className="text-sm text-muted-foreground">Total Fare</div>
          </div>
      </div>

      {/* Footer */}
      <div className="bg-muted/30 p-4 text-center">
        <div className="text-xs text-muted-foreground">
          Valid for single journey • Keep this ticket until end of travel
        </div>
      </div>
    </Card>
  );
}