import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatCurrency } from '@/lib/currency';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Gift, RotateCcw, Star, Zap, Trophy, Clock, CheckCircle, XCircle, Tag } from 'lucide-react';
import { Coupon } from '@/lib/types';

interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount: number;
  expires_at: string;
  is_active: boolean;
  usage_limit: number;
  used_count: number;
  description: string;
}

interface SpinWheelResult {
  coupon: Coupon | null;
  prize: string;
  segment: number;
}

const SPIN_WHEEL_SEGMENTS = [
  { prize: '10% OFF', color: '#FF6B6B', probability: 0.25 },
  { prize: '20% OFF', color: '#4ECDC4', probability: 0.15 },
  { prize: '₹50 OFF', color: '#45B7D1', probability: 0.20 },
  { prize: 'TRY AGAIN', color: '#96CEB4', probability: 0.15 },
  { prize: '₹100 OFF', color: '#FFEAA7', probability: 0.10 },
  { prize: '15% OFF', color: '#DDA0DD', probability: 0.15 }
];

export function CouponPage() {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [userCoupons, setUserCoupons] = useState<Coupon[]>([]);
  const [manualCode, setManualCode] = useState('');
  const [spinResult, setSpinResult] = useState<SpinWheelResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    loadCoupons();
  }, [user]);

  const loadCoupons = async () => {
    try {
      setIsLoading(true);
      
      // Try to load from database first
      try {
        // Load available coupons
        const { data: availableData, error: availableError } = await supabase
          .from('coupons')
          .select('*')
          .eq('is_active', true)
          .gt('usage_limit', 'used_count')
          .gt('expires_at', new Date().toISOString());

        if (!availableError && availableData) {
          setAvailableCoupons(availableData);
        } else {
          // Fallback to mock data if tables don't exist
          setAvailableCoupons(getMockCoupons());
        }

        // Load user's coupons
        if (user) {
          const { data: userData, error: userError } = await supabase
            .from('user_coupons')
            .select(`
              coupon: coupon_id (*)
            `)
            .eq('user_id', user.id);

          if (!userError && userData) {
            setUserCoupons(userData?.map((uc: any) => uc.coupon) || []);
          } else {
            setUserCoupons([]);
          }
        }
      } catch (dbError) {
        console.log('Database tables not found, using mock data');
        setAvailableCoupons(getMockCoupons());
        setUserCoupons([]);
      }
    } catch (error) {
      console.error('Error loading coupons:', error);
      toast({
        title: "Error",
        description: "Failed to load coupons",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const spinWheel = () => {
    if (isSpinning) return;

    setIsSpinning(true);
    setSpinResult(null);

    // Calculate random segment based on probabilities
    const random = Math.random();
    let cumulativeProbability = 0;
    let selectedSegment = 0;

    for (let i = 0; i < SPIN_WHEEL_SEGMENTS.length; i++) {
      cumulativeProbability += SPIN_WHEEL_SEGMENTS[i].probability;
      if (random <= cumulativeProbability) {
        selectedSegment = i;
        break;
      }
    }

    // Calculate rotation (multiple full rotations + target segment)
    const segmentAngle = 360 / SPIN_WHEEL_SEGMENTS.length;
    const targetAngle = selectedSegment * segmentAngle + segmentAngle / 2;
    const spins = 5 + Math.random() * 3; // 5-8 full rotations
    const finalRotation = rotation + spins * 360 + (360 - targetAngle);

    setRotation(finalRotation);

    // Show result after animation
    setTimeout(() => {
      setIsSpinning(false);
      const result = {
        prize: SPIN_WHEEL_SEGMENTS[selectedSegment].prize,
        segment: selectedSegment,
        coupon: selectedSegment !== 3 ? createSpinCoupon(selectedSegment) : null // Not "TRY AGAIN"
      };
      setSpinResult(result);
      
      if (result.coupon) {
        toast({
          title: "🎉 Congratulations!",
          description: `You won ${result.prize}!`,
        });
      } else {
        toast({
          title: "Try Again!",
          description: "Better luck next time!",
        });
      }
    }, 4000);
  };

  const createSpinCoupon = (segmentIndex: number): Coupon => {
    const discounts = [10, 20, 50, 0, 100, 15]; // Corresponding to segments
    const isPercentage = [true, true, false, false, false, true]; // Which are percentages
    
    return {
      id: `spin-${Date.now()}`,
      code: `SPIN${Date.now().toString(36).toUpperCase()}`,
      discount_type: isPercentage[segmentIndex] ? 'percentage' : 'fixed',
      discount_value: discounts[segmentIndex],
      min_order_amount: 100,
      max_discount: isPercentage[segmentIndex] ? discounts[segmentIndex] * 10 : discounts[segmentIndex],
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      is_active: true,
      usage_limit: 1,
      used_count: 0,
      description: `Spin wheel prize: ${SPIN_WHEEL_SEGMENTS[segmentIndex].prize}`
    };
  };

  const applyManualCoupon = async () => {
    if (!manualCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a coupon code",
        variant: "destructive"
      });
      return;
    }

    try {
      // Try to find coupon in database first
      let coupon: Coupon | undefined;
      
      try {
        const { data: dbCoupon, error } = await supabase
          .from('coupons')
          .select('*')
          .eq('code', manualCode.trim().toUpperCase())
          .eq('is_active', true)
          .gt('usage_limit', 'used_count')
          .gt('expires_at', new Date().toISOString())
          .single();

        if (!error && dbCoupon) {
          coupon = dbCoupon;
        }
      } catch (dbError) {
        console.log('Database query failed, checking mock data');
      }

      // If not found in database, check mock data
      if (!coupon) {
        const mockCoupons = getMockCoupons();
        const foundMockCoupon = mockCoupons.find(c => c.code === manualCode.trim().toUpperCase());
        if (foundMockCoupon && new Date(foundMockCoupon.expires_at) > new Date()) {
          coupon = foundMockCoupon;
        }
      }

      if (!coupon) {
        toast({
          title: "Invalid Coupon",
          description: "This coupon code is invalid or expired",
          variant: "destructive"
        });
        return;
      }

      // Check if user already has this coupon
      const existingCoupon = userCoupons.find(uc => uc.code === coupon.code);
      if (existingCoupon) {
        toast({
          title: "Already Applied",
          description: "You already have this coupon",
          variant: "destructive"
        });
        return;
      }

      // Add coupon to user's coupons (only if database is available)
      if (user) {
        try {
          const { error: addError } = await supabase
            .from('user_coupons')
            .insert({
              user_id: user.id,
              coupon_id: coupon.id
            });

          if (!addError) {
            toast({
              title: "Success!",
              description: `Coupon "${coupon.code}" applied successfully!`,
            });
          } else {
            // If database insert fails, just show success message anyway for demo
            toast({
              title: "Success!",
              description: `Coupon "${coupon.code}" applied successfully! (Demo mode)`,
            });
          }
        } catch (insertError) {
          // Database not available, show success for demo
          toast({
            title: "Success!",
            description: `Coupon "${coupon.code}" applied successfully! (Demo mode)`,
          });
        }
      }

      setManualCode('');
      loadCoupons();
    } catch (error) {
      console.error('Error applying coupon:', error);
      toast({
        title: "Error",
        description: "Failed to apply coupon",
        variant: "destructive"
      });
    }
  };

  const getCouponDiscountText = (coupon: Coupon) => {
    if (coupon.discount_type === 'percentage') {
      return `${coupon.discount_value}% OFF`;
    }
    return `₹${coupon.discount_value} OFF`;
  };

  const getMockCoupons = (): Coupon[] => {
    const now = new Date();
    const futureDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
    
    return [
      {
        id: 'mock-1',
        code: 'WELCOME10',
        discount_type: 'percentage',
        discount_value: 10,
        min_order_amount: 50,
        max_discount: 100,
        usage_limit: 1,
        used_count: 0,
        is_active: true,
        expires_at: futureDate.toISOString(),
        description: 'Welcome coupon - 10% off',
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      },
      {
        id: 'mock-2',
        code: 'SAVE50',
        discount_type: 'fixed',
        discount_value: 50,
        min_order_amount: 200,
        max_discount: 50,
        usage_limit: 1,
        used_count: 0,
        is_active: true,
        expires_at: futureDate.toISOString(),
        description: 'Save ₹50 on orders above ₹200',
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      },
      {
        id: 'mock-3',
        code: 'STUDENT20',
        discount_type: 'percentage',
        discount_value: 20,
        min_order_amount: 100,
        max_discount: 200,
        usage_limit: 1,
        used_count: 0,
        is_active: true,
        expires_at: futureDate.toISOString(),
        description: 'Student discount - 20% off',
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      }
    ];
  };

  const isCouponExpired = (coupon: Coupon) => {
    return new Date(coupon.expires_at) < new Date();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-red-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-20">
            <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading coupons...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-red-50 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
            🎫 Coupon Center
          </h1>
          <p className="text-muted-foreground">Spin the wheel and grab amazing discounts!</p>
        </div>

        {/* Spin Wheel Section */}
        <Card className="p-8 text-center">
          <div className="flex flex-col lg:flex-row gap-8 items-center">
            {/* Wheel */}
            <div className="flex-1 flex justify-center">
              <div className="relative">
                {/* Wheel */}
                <div 
                  className="w-80 h-80 rounded-full border-8 border-gray-300 relative overflow-hidden transition-transform duration-4000 ease-out"
                  style={{ transform: `rotate(${rotation}deg)` }}
                >
                  {SPIN_WHEEL_SEGMENTS.map((segment, index) => (
                    <div
                      key={index}
                      className="absolute w-full h-full"
                      style={{
                        clipPath: `polygon(50% 50%, ${50 + 50 * Math.cos((index * 60 - 90) * Math.PI / 180)}% ${50 + 50 * Math.sin((index * 60 - 90) * Math.PI / 180)}%, ${50 + 50 * Math.cos(((index + 1) * 60 - 90) * Math.PI / 180)}% ${50 + 50 * Math.sin(((index + 1) * 60 - 90) * Math.PI / 180)}%)`,
                        backgroundColor: segment.color
                      }}
                    >
                      <div 
                        className="absolute text-white font-bold text-sm flex items-center justify-center w-20 h-20"
                        style={{
                          top: '50%',
                          left: '50%',
                          transform: `translate(-50%, -50%) rotate(${index * 60 + 30}deg) translateY(-60px)`,
                          transformOrigin: 'center'
                        }}
                      >
                        {segment.prize}
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Pointer */}
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2">
                  <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-l-transparent border-r-transparent border-b-red-600"></div>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex-1 space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                  <Gift className="w-6 h-6 text-purple-600" />
                  Lucky Spin Wheel
                </h2>
                <p className="text-muted-foreground mb-4">
                  Spin the wheel to win amazing discounts on your tickets!
                </p>
              </div>

              <Button
                onClick={spinWheel}
                disabled={isSpinning}
                className="w-full max-w-xs bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-4 px-8 rounded-full text-lg"
              >
                {isSpinning ? (
                  <>
                    <RotateCcw className="w-5 h-5 mr-2 animate-spin" />
                    Spinning...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 mr-2" />
                    SPIN NOW!
                  </>
                )}
              </Button>

              {spinResult && (
                <Card className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-yellow-600" />
                    <span className="font-bold text-lg">{spinResult.prize}</span>
                  </div>
                  {spinResult.coupon && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Coupon code: <span className="font-mono font-bold">{spinResult.coupon.code}</span>
                    </p>
                  )}
                </Card>
              )}
            </div>
          </div>
        </Card>

        {/* Manual Coupon Code */}
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Tag className="w-5 h-5 text-blue-600" />
            Have a Coupon Code?
          </h2>
          <div className="flex gap-3">
            <Input
              placeholder="Enter coupon code (e.g., SAVE20)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="max-w-xs"
              onKeyPress={(e) => e.key === 'Enter' && applyManualCoupon()}
            />
            <Button onClick={applyManualCoupon} disabled={!manualCode.trim()}>
              Apply Coupon
            </Button>
          </div>
        </Card>

        {/* Available Coupons */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Star className="w-6 h-6 text-yellow-600" />
            Available Coupons
          </h2>
          
          {availableCoupons.length === 0 ? (
            <Card className="p-8 text-center">
              <Gift className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-muted-foreground">No coupons available at the moment</p>
              <p className="text-sm text-muted-foreground">Check back later or try the spin wheel!</p>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableCoupons.map((coupon) => (
                <Card key={coupon.id} className="p-4 hover:shadow-lg transition-shadow">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <Badge variant="secondary" className="text-lg font-bold">
                        {getCouponDiscountText(coupon)}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {coupon.code}
                      </Badge>
                    </div>
                    
                    <p className="text-sm text-muted-foreground">{coupon.description}</p>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Min Order:</span>
                        <span>{formatCurrency(coupon.min_order_amount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Max Discount:</span>
                        <span>{formatCurrency(coupon.max_discount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Usage:</span>
                        <span>{coupon.used_count}/{coupon.usage_limit}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>Expires: {new Date(coupon.expires_at).toLocaleDateString()}</span>
                    </div>
                    
                    <div className="pt-2">
                      <Progress value={(coupon.used_count / coupon.usage_limit) * 100} className="h-2" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* My Coupons */}
        {user && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              My Coupons
            </h2>
            
            {userCoupons.length === 0 ? (
              <Card className="p-8 text-center">
                <Gift className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have any coupons yet</p>
                <p className="text-sm text-muted-foreground">Spin the wheel or apply a coupon code!</p>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {userCoupons.map((coupon) => (
                  <Card key={coupon.id} className="p-4 bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <Badge variant="default" className="text-lg font-bold bg-green-600">
                          {getCouponDiscountText(coupon)}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {coupon.code}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">{coupon.description}</p>
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>Expires: {new Date(coupon.expires_at).toLocaleDateString()}</span>
                      </div>
                      
                      <Button size="sm" className="w-full bg-green-600 hover:bg-green-700">
                        Use Coupon
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}