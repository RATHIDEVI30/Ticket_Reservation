import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Users, Route, TrendingUp, AlertTriangle, Plus, Edit, Trash2, 
  Activity, DollarSign, Clock, MapPin, Shield 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/currency';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { UserManagement } from '@/components/admin/UserManagement';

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
  distance_km?: number;
}

interface DashboardStats {
  totalUsers: number;
  totalRoutes: number;
  totalTickets: number;
  totalRevenue: number;
}

export function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();

  // Redirect to home if not authenticated
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalRoutes: 0,
    totalTickets: 0,
    totalRevenue: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAddRouteOpen, setIsAddRouteOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [newRoute, setNewRoute] = useState({
    route_code: '',
    name: '',
    transport_type: 'bus',
    source_station: '',
    destination_station: '',
    duration_minutes: 30,
    base_fare: 3.00,
    total_capacity: 50,
    distance_km: 0
  });
  const { toast } = useToast();

  const fetchAdminData = async () => {
    try {
      // Check if current user has admin role
      if (!user) {
        toast({
          title: "Authentication Error",
          description: "Please log in to access admin features",
          variant: "destructive"
        });
        return;
      }

      // Check admin role
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (roleData?.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "You need admin privileges to access this page",
          variant: "destructive"
        });
        return;
      }

      setIsAdmin(true);

      // Fetch routes
      const { data: routesData, error: routesError } = await supabase
        .from('routes')
        .select('*')
        .order('created_at', { ascending: false });

      if (routesError) throw routesError;

      // Fetch dashboard stats
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: ticketsCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true });

      const { data: revenueData } = await supabase
        .from('tickets')
        .select('fare');

      const totalRevenue = revenueData?.reduce((sum, ticket) => sum + Number(ticket.fare), 0) || 0;

      setRoutes(routesData || []);
      setStats({
        totalUsers: usersCount || 0,
        totalRoutes: routesData?.length || 0,
        totalTickets: ticketsCount || 0,
        totalRevenue
      });
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addRoute = async () => {
    try {
      // Check admin privileges
      if (!isAdmin) {
        toast({
          title: "Access Denied",
          description: "You need admin privileges to add routes",
          variant: "destructive"
        });
        return;
      }

      // Validate required fields
      if (!newRoute.route_code || !newRoute.name || !newRoute.source_station || 
          !newRoute.destination_station || !newRoute.transport_type) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('routes')
        .insert([{
          ...newRoute,
          stops: [newRoute.source_station, newRoute.destination_station],
          is_active: true,
          distance_km: newRoute.distance_km
        }]);

      if (error) throw error;

      setIsAddRouteOpen(false);
      setNewRoute({
        route_code: '',
        name: '',
        transport_type: 'bus',
        source_station: '',
        destination_station: '',
        duration_minutes: 30,
        base_fare: 3.00,
        total_capacity: 50,
        distance_km: 0
      });
      fetchAdminData();
      toast({
        title: "Success",
        description: "Route added successfully"
      });
    } catch (error) {
      console.error('Error adding route:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to add route';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const toggleRouteStatus = async (routeId: string, currentStatus: boolean) => {
    try {
      // Check admin privileges
      if (!isAdmin) {
        toast({
          title: "Access Denied",
          description: "You need admin privileges to modify routes",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('routes')
        .update({ is_active: !currentStatus })
        .eq('id', routeId);

      if (error) throw error;

      fetchAdminData();
      toast({
        title: "Success",
        description: `Route ${!currentStatus ? 'activated' : 'deactivated'} successfully`
      });
    } catch (error) {
      console.error('Error updating route status:', error);
      toast({
        title: "Error",
        description: "Failed to update route status",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchAdminData();
    }
  }, [user, authLoading]);

  const getTransportEmoji = (type: string) => {
    switch (type) {
      case 'metro': return '🚇';
      case 'bus': return '🚌';
      case 'express': return '🚄';
      default: return '🚌';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto p-6 text-center">
        <Card className="p-8">
          <Shield className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Access Denied</h2>
          <p className="text-muted-foreground mb-4">
            You need admin privileges to access this page.
          </p>
          <p className="text-sm text-muted-foreground">
            If you believe this is an error, please contact support.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Admin Dashboard
        </h1>
        <Badge variant="destructive" className="text-sm">
          Admin Access
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Users</p>
              <p className="text-2xl font-bold">{stats.totalUsers}</p>
            </div>
            <Users className="w-8 h-8 text-primary" />
          </div>
        </Card>
        <Card className="p-6">  
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Routes</p>
              <p className="text-2xl font-bold">{stats.totalRoutes}</p>
            </div>
            <Route className="w-8 h-8 text-primary" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Tickets</p>
              <p className="text-2xl font-bold">{stats.totalTickets}</p>
            </div>
            <Activity className="w-8 h-8 text-primary" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Revenue</p>
              <p className="text-2xl font-bold">{formatCurrency(stats.totalRevenue * 25)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-primary" />
          </div>
        </Card>
      </div>

      <Tabs defaultValue="routes" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="routes">Route Management</TabsTrigger>
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="alerts">System Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="routes" className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Routes Management</h2>
              <Dialog open={isAddRouteOpen} onOpenChange={setIsAddRouteOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Route
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Route</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="route_code">Route Code</Label>
                        <Input
                          id="route_code"
                          value={newRoute.route_code}
                          onChange={(e) => setNewRoute({...newRoute, route_code: e.target.value})}
                          placeholder="B102"
                        />
                      </div>
                      <div>
                        <Label htmlFor="transport_type">Type</Label>
                        <Select value={newRoute.transport_type} onValueChange={(value) => setNewRoute({...newRoute, transport_type: value})}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="metro">Metro</SelectItem>
                            <SelectItem value="bus">Bus</SelectItem>
                            <SelectItem value="express">Express</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="name">Route Name</Label>
                      <Input
                        id="name"
                        value={newRoute.name}
                        onChange={(e) => setNewRoute({...newRoute, name: e.target.value})}
                        placeholder="Downtown Express"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="source">Source Station</Label>
                        <Input
                          id="source"
                          value={newRoute.source_station}
                          onChange={(e) => setNewRoute({...newRoute, source_station: e.target.value})}
                          placeholder="Central Station"
                        />
                      </div>
                      <div>
                        <Label htmlFor="destination">Destination</Label>
                        <Input
                          id="destination"
                          value={newRoute.destination_station}
                          onChange={(e) => setNewRoute({...newRoute, destination_station: e.target.value})}
                          placeholder="Airport Terminal"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label htmlFor="duration">Duration (min)</Label>
                        <Input
                          id="duration"
                          type="number"
                          value={newRoute.duration_minutes}
                          onChange={(e) => setNewRoute({...newRoute, duration_minutes: parseInt(e.target.value)})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="distance">Distance (km)</Label>
                        <Input
                          id="distance"
                          type="number"
                          step="0.1"
                          value={newRoute.distance_km}
                          onChange={(e) => setNewRoute({...newRoute, distance_km: parseFloat(e.target.value)})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="fare">Base Fare (₹)</Label>
                        <Input
                          id="fare"
                          type="number"
                          step="0.01"
                          value={newRoute.base_fare}
                          onChange={(e) => setNewRoute({...newRoute, base_fare: parseFloat(e.target.value)})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="capacity">Capacity</Label>
                        <Input
                          id="capacity"
                          type="number"
                          value={newRoute.total_capacity}
                          onChange={(e) => setNewRoute({...newRoute, total_capacity: parseInt(e.target.value)})}
                        />
                      </div>
                    </div>
                    <Button onClick={addRoute} className="w-full">
                      Add Route
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Distance</TableHead>
                  <TableHead>Fare</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routes.map((route) => (
                  <TableRow key={route.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <span className="text-lg">{getTransportEmoji(route.transport_type)}</span>
                      {route.route_code}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {route.transport_type.charAt(0).toUpperCase() + route.transport_type.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-3 h-3" />
                        {route.source_station} → {route.destination_station}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {route.duration_minutes}m
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {route.distance_km ? `${route.distance_km} km` : '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {route.transport_type === 'bus' && route.distance_km ? (
                        <div>
                          <div>{formatCurrency(route.distance_km * 2)}</div>
                          <div className="text-xs text-muted-foreground">
                            {route.distance_km} km × ₹2/km
                          </div>
                        </div>
                      ) : (
                        formatCurrency(route.base_fare)
                      )}
                    </TableCell>
                    <TableCell>{route.total_capacity}</TableCell>
                    <TableCell>
                      <Badge variant={route.is_active ? "default" : "secondary"}>
                        {route.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleRouteStatus(route.id, route.is_active)}
                        >
                          {route.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <UserManagement />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">System Analytics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-medium flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Usage Statistics
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Peak Hours</span>
                    <span className="text-sm font-medium">8AM - 10AM, 5PM - 7PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Most Popular Route</span>
                    <span className="text-sm font-medium">Red Line North</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Average Trip Duration</span>
                    <span className="text-sm font-medium">32 minutes</span>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="font-medium">Revenue Breakdown</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Metro Lines</span>
                    <span className="text-sm font-medium">65%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Bus Routes</span>
                    <span className="text-sm font-medium">25%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Express Services</span>
                    <span className="text-sm font-medium">10%</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              System Alerts
            </h2>
            <div className="space-y-4">
              <div className="border-l-4 border-l-yellow-500 bg-yellow-50 p-4 rounded">
                <div className="flex">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      <strong>High Demand Alert:</strong> Route M001 showing 85% capacity utilization during peak hours.
                    </p>
                    <p className="text-xs text-yellow-600 mt-1">2 hours ago</p>
                  </div>
                </div>
              </div>
              <div className="border-l-4 border-l-blue-500 bg-blue-50 p-4 rounded">
                <div className="flex">
                  <Activity className="w-5 h-5 text-blue-400" />
                  <div className="ml-3">
                    <p className="text-sm text-blue-800">
                      <strong>System Update:</strong> Route B101 schedule updated successfully.
                    </p>
                    <p className="text-xs text-blue-600 mt-1">5 hours ago</p>
                  </div>
                </div>
              </div>
              <div className="border-l-4 border-l-green-500 bg-green-50 p-4 rounded">
                <div className="flex">
                  <Users className="w-5 h-5 text-green-400" />
                  <div className="ml-3">
                    <p className="text-sm text-green-800">
                      <strong>System Health:</strong> All routes operating normally. No service disruptions.
                    </p>
                    <p className="text-xs text-green-600 mt-1">1 day ago</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}