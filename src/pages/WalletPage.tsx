import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { 
  Wallet, CreditCard, Plus, History, Calendar, 
  ArrowUpRight, ArrowDownLeft, Gift, Shield 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/currency';

interface WalletData {
  id: string;
  balance: number;
}

interface Transaction {
  id: string;
  amount: number;
  transaction_type: 'credit' | 'debit';
  description: string;
  created_at: string;
}

interface Pass {
  id: string;
  pass_type: 'weekly' | 'monthly' | 'annual';
  price: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

export function WalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [passes, setPasses] = useState<Pass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [addAmount, setAddAmount] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('card');
  const { toast } = useToast();

  const fetchWalletData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch wallet
      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (walletError) throw walletError;

      // Fetch transactions
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (transactionsError) throw transactionsError;

      // Fetch passes
      const { data: passesData, error: passesError } = await supabase
        .from('passes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (passesError) throw passesError;

      setWallet(walletData);
      setTransactions((transactionsData as Transaction[]) || []);
      setPasses((passesData as Pass[]) || []);
    } catch (error) {
      console.error('Error fetching wallet data:', error);
      toast({
        title: "Error",
        description: "Failed to load wallet data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addMoney = async () => {
    try {
      const amount = parseFloat(addAmount);
      if (isNaN(amount) || amount <= 0) {
        toast({
          title: "Error",
          description: "Please enter a valid amount",
          variant: "destructive"
        });
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !wallet) return;

      // Update wallet balance
      const newBalance = wallet.balance + amount;
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('user_id', user.id);

      if (walletError) throw walletError;

      // Add transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: user.id,
          wallet_id: wallet.id,
          amount: amount,
          transaction_type: 'credit',
          description: `Money added via ${selectedPaymentMethod === 'card' ? 'Credit Card' : 'UPI'}`
        }]);

      if (transactionError) throw transactionError;

      setWallet({ ...wallet, balance: newBalance });
      setIsAddMoneyOpen(false);
      setAddAmount('');
      fetchWalletData(); // Refresh to get latest transactions
      
      toast({
        title: "Success",
        description: `${formatCurrency(amount)} added to your wallet`
      });
    } catch (error) {
      console.error('Error adding money:', error);
      toast({
        title: "Error",
        description: "Failed to add money to wallet",
        variant: "destructive"
      });
    }
  };

  const purchasePass = async (passType: 'weekly' | 'monthly' | 'annual') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !wallet) return;

      const prices = { weekly: 625, monthly: 2125, annual: 21250 }; // Converted to INR (25*25, 85*25, 850*25)
      const price = prices[passType];

      if (wallet.balance < price) {
        toast({
          title: "Insufficient Balance",
          description: "Please add money to your wallet first",
          variant: "destructive"
        });
        return;
      }

      // Calculate validity dates
      const validFrom = new Date();
      const validUntil = new Date();
      switch (passType) {
        case 'weekly':
          validUntil.setDate(validFrom.getDate() + 7);
          break;
        case 'monthly':
          validUntil.setMonth(validFrom.getMonth() + 1);
          break;
        case 'annual':
          validUntil.setFullYear(validFrom.getFullYear() + 1);
          break;
      }

      // Deduct from wallet
      const newBalance = wallet.balance - price;
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('user_id', user.id);

      if (walletError) throw walletError;

      // Create pass
      const { error: passError } = await supabase
        .from('passes')
        .insert([{
          user_id: user.id,
          pass_type: passType,
          price: price,
          valid_from: validFrom.toISOString().split('T')[0],
          valid_until: validUntil.toISOString().split('T')[0],
          is_active: true
        }]);

      if (passError) throw passError;

      // Add transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: user.id,
          wallet_id: wallet.id,
          amount: price,
          transaction_type: 'debit',
          description: `${passType.charAt(0).toUpperCase() + passType.slice(1)} pass purchase`
        }]);

      if (transactionError) throw transactionError;

      setWallet({ ...wallet, balance: newBalance });
      fetchWalletData();
      
      toast({
        title: "Success",
        description: `${passType.charAt(0).toUpperCase() + passType.slice(1)} pass purchased successfully`
      });
    } catch (error) {
      console.error('Error purchasing pass:', error);
      toast({
        title: "Error",
        description: "Failed to purchase pass",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPassBadgeVariant = (passType: string) => {
    switch (passType) {
      case 'weekly': return 'default';
      case 'monthly': return 'secondary';
      case 'annual': return 'destructive';
      default: return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!wallet) {
    return (
      <div className="container mx-auto p-6">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-2">Wallet Not Found</h2>
          <p className="text-muted-foreground">Please log in to view your wallet.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          My Wallet
        </h1>
        <Dialog open={isAddMoneyOpen} onOpenChange={setIsAddMoneyOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Money
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Money to Wallet</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={addAmount}
                  onChange={(e) => setAddAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Payment Method</Label>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant={selectedPaymentMethod === 'card' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPaymentMethod('card')}
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    Card
                  </Button>
                  <Button
                    variant={selectedPaymentMethod === 'upi' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPaymentMethod('upi')}
                  >
                    📱 UPI
                  </Button>
                </div>
              </div>
              <Button onClick={addMoney} className="w-full">
                Add Money
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Wallet Balance Card */}
      <Card className="p-6 mb-6 bg-gradient-primary text-primary-foreground">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm opacity-90">Available Balance</p>
            <p className="text-3xl font-bold">{formatCurrency(wallet.balance)}</p>
          </div>
          <Wallet className="w-12 h-12 opacity-80" />
        </div>
      </Card>

      <Tabs defaultValue="transactions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="passes">Travel Passes</TabsTrigger>
          <TabsTrigger value="offers">Offers & Rewards</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <History className="w-5 h-5" />
              Recent Transactions
            </h2>
            <div className="space-y-4">
              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No transactions yet</p>
              ) : (
                transactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${
                        transaction.transaction_type === 'credit' 
                          ? 'bg-green-100 text-green-600' 
                          : 'bg-red-100 text-red-600'
                      }`}>
                        {transaction.transaction_type === 'credit' ? 
                          <ArrowDownLeft className="w-4 h-4" /> : 
                          <ArrowUpRight className="w-4 h-4" />
                        }
                      </div>
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(transaction.created_at)}
                        </p>
                      </div>
                    </div>
                    <p className={`font-semibold ${
                      transaction.transaction_type === 'credit' 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`}>
                      {transaction.transaction_type === 'credit' ? '+' : '-'}
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="passes" className="space-y-6">
          {/* Active Passes */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Active Passes</h2>
            <div className="space-y-4">
              {passes.filter(pass => pass.is_active && new Date(pass.valid_until) > new Date()).length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No active passes</p>
              ) : (
                passes
                  .filter(pass => pass.is_active && new Date(pass.valid_until) > new Date())
                  .map((pass) => (
                    <div key={pass.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5 text-primary" />
                          <div>
                            <p className="font-medium">
                              {pass.pass_type.charAt(0).toUpperCase() + pass.pass_type.slice(1)} Pass
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Valid until {new Date(pass.valid_until).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge variant={getPassBadgeVariant(pass.pass_type)}>
                          Active
                        </Badge>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </Card>

          {/* Purchase New Pass */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Purchase Travel Pass</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4 border-2 hover:border-primary cursor-pointer transition-colors"
                    onClick={() => purchasePass('weekly')}>
                <div className="text-center space-y-2">
                  <h3 className="font-semibold">Weekly Pass</h3>
                  <p className="text-2xl font-bold text-primary">{formatCurrency(625)}</p>
                  <p className="text-sm text-muted-foreground">7 days unlimited travel</p>
                  <Button size="sm" className="w-full">Purchase</Button>
                </div>
              </Card>
              <Card className="p-4 border-2 hover:border-primary cursor-pointer transition-colors"
                    onClick={() => purchasePass('monthly')}>
                <div className="text-center space-y-2">
                  <h3 className="font-semibold">Monthly Pass</h3>
                  <p className="text-2xl font-bold text-primary">{formatCurrency(2125)}</p>
                  <p className="text-sm text-muted-foreground">30 days unlimited travel</p>
                  <Button size="sm" className="w-full">Purchase</Button>
                </div>
              </Card>
              <Card className="p-4 border-2 hover:border-primary cursor-pointer transition-colors"
                    onClick={() => purchasePass('annual')}>
                <div className="text-center space-y-2">
                  <h3 className="font-semibold">Annual Pass</h3>
                  <p className="text-2xl font-bold text-primary">{formatCurrency(21250)}</p>
                  <p className="text-sm text-muted-foreground">365 days unlimited travel</p>
                  <Button size="sm" className="w-full">Purchase</Button>
                </div>
              </Card>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="offers" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Gift className="w-5 h-5" />
              Available Offers
            </h2>
            <div className="space-y-4">
              <div className="border rounded-lg p-4 bg-gradient-to-r from-yellow-50 to-yellow-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-yellow-800">Welcome Bonus</h3>
                    <p className="text-sm text-yellow-600">Get {formatCurrency(125)} credit on your first top-up of {formatCurrency(500)} or more</p>
                  </div>
                  <Badge className="bg-yellow-200 text-yellow-800">New User</Badge>
                </div>
              </div>
              <div className="border rounded-lg p-4 bg-gradient-to-r from-blue-50 to-blue-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-blue-800">Referral Reward</h3>
                    <p className="text-sm text-blue-600">Earn {formatCurrency(75)} for every friend you refer to TransitAI</p>
                  </div>
                  <Badge className="bg-blue-200 text-blue-800">Active</Badge>
                </div>
              </div>
              <div className="border rounded-lg p-4 bg-gradient-to-r from-green-50 to-green-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-green-800">Eco Traveler</h3>
                    <p className="text-sm text-green-600">Get 2% cashback on all metro journeys</p>
                  </div>
                  <Badge className="bg-green-200 text-green-800">Environmental</Badge>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security Features
            </h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm">256-bit SSL encryption</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm">Secure payment processing</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm">Real-time transaction alerts</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm">Automatic fraud detection</span>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}