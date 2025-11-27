import { useQuery } from "@tanstack/react-query";
import {
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Users,
  Clock,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  UtensilsCrossed,
  Package,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import type { Order, OrderItem, Product } from "@shared/schema";

interface DashboardStats {
  todaySales: number;
  todayOrders: number;
  averageOrderValue: number;
  activeOrders: number;
  salesTrend: number;
  ordersTrend: number;
  lowStockItems: number;
  customersServed: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  tableId: string | null;
  tableName?: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  itemCount: number;
}

interface TopProduct {
  id: string;
  name: string;
  totalSold: number;
  revenue: number;
}

interface HourlySales {
  hour: string;
  sales: number;
  orders: number;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusColor(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-500/20 text-amber-500";
    case "preparing":
      return "bg-blue-500/20 text-blue-500";
    case "ready":
      return "bg-green-500/20 text-green-500";
    case "served":
      return "bg-purple-500/20 text-purple-500";
    case "paid":
      return "bg-primary/20 text-primary";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  trendUp,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  trend?: string;
  trendUp?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold font-mono">{value}</div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          {trend && (
            <span
              className={`flex items-center gap-0.5 ${
                trendUp ? "text-green-500" : "text-red-500"
              }`}
            >
              {trendUp ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {trend}
            </span>
          )}
          <span>{description}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/reports/dashboard"],
  });

  const { data: recentOrders, isLoading: ordersLoading } = useQuery<RecentOrder[]>({
    queryKey: ["/api/orders/recent"],
  });

  const { data: topProducts, isLoading: productsLoading } = useQuery<TopProduct[]>({
    queryKey: ["/api/reports/top-products"],
  });

  const { data: hourlySales } = useQuery<HourlySales[]>({
    queryKey: ["/api/reports/hourly-sales"],
  });

  const mockHourlySales = hourlySales || [
    { hour: "10AM", sales: 12500, orders: 5 },
    { hour: "11AM", sales: 18200, orders: 8 },
    { hour: "12PM", sales: 45600, orders: 18 },
    { hour: "1PM", sales: 52300, orders: 22 },
    { hour: "2PM", sales: 38900, orders: 15 },
    { hour: "3PM", sales: 22100, orders: 9 },
    { hour: "4PM", sales: 15800, orders: 6 },
    { hour: "5PM", sales: 28400, orders: 12 },
    { hour: "6PM", sales: 48200, orders: 20 },
    { hour: "7PM", sales: 62500, orders: 25 },
    { hour: "8PM", sales: 55000, orders: 22 },
    { hour: "9PM", sales: 42000, orders: 17 },
  ];

  const defaultStats: DashboardStats = {
    todaySales: 0,
    todayOrders: 0,
    averageOrderValue: 0,
    activeOrders: 0,
    salesTrend: 0,
    ordersTrend: 0,
    lowStockItems: 0,
    customersServed: 0,
  };

  const displayStats = stats || defaultStats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Overview of your business performance today
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/pos">
            <Button data-testid="button-new-order">
              <ShoppingCart className="mr-2 h-4 w-4" />
              New Order
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="mt-2 h-3 w-20" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <StatsCard
              title="Today's Sales"
              value={formatCurrency(displayStats.todaySales)}
              description="vs yesterday"
              icon={DollarSign}
              trend={displayStats.salesTrend > 0 ? `+${displayStats.salesTrend}%` : `${displayStats.salesTrend}%`}
              trendUp={displayStats.salesTrend > 0}
            />
            <StatsCard
              title="Orders"
              value={displayStats.todayOrders.toString()}
              description="completed today"
              icon={ShoppingCart}
              trend={displayStats.ordersTrend > 0 ? `+${displayStats.ordersTrend}%` : `${displayStats.ordersTrend}%`}
              trendUp={displayStats.ordersTrend > 0}
            />
            <StatsCard
              title="Average Order"
              value={formatCurrency(displayStats.averageOrderValue)}
              description="per transaction"
              icon={TrendingUp}
            />
            <StatsCard
              title="Active Orders"
              value={displayStats.activeOrders.toString()}
              description="in progress"
              icon={Clock}
            />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Hourly Sales Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Hourly Sales</CardTitle>
            <CardDescription>Today's sales performance by hour</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockHourlySales}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="hour"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                    formatter={(value: number) => [formatCurrency(value), "Sales"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#salesGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Top Products</CardTitle>
              <CardDescription>Best sellers today</CardDescription>
            </div>
            <Link href="/products">
              <Button variant="ghost" size="sm" data-testid="link-view-all-products">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {productsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="mt-1 h-3 w-20" />
                    </div>
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : topProducts && topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.slice(0, 5).map((product, index) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-4"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted font-mono text-sm font-bold text-muted-foreground">
                      #{index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {product.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {product.totalSold} sold
                      </p>
                    </div>
                    <span className="font-mono text-sm font-medium text-foreground">
                      {formatCurrency(product.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[200px] flex-col items-center justify-center text-muted-foreground">
                <Package className="h-12 w-12 opacity-50" />
                <p className="mt-2">No sales data yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders & Alerts */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Recent Orders</CardTitle>
              <CardDescription>Latest transactions</CardDescription>
            </div>
            <Link href="/orders">
              <Button variant="ghost" size="sm" data-testid="link-view-all-orders">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {ordersLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 rounded-lg border border-border p-3">
                    <Skeleton className="h-10 w-16 rounded" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="mt-1 h-3 w-16" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : recentOrders && recentOrders.length > 0 ? (
              <div className="space-y-3">
                {recentOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center gap-4 rounded-lg border border-border p-3"
                  >
                    <div className="flex h-10 min-w-16 items-center justify-center rounded bg-muted font-mono text-sm font-bold">
                      {order.orderNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">
                        {order.tableName || "Takeaway"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.itemCount} items • {formatTime(order.createdAt)}
                      </p>
                    </div>
                    <Badge className={`${getStatusColor(order.status)}`}>
                      {order.status}
                    </Badge>
                    <span className="font-mono text-sm font-medium">
                      {formatCurrency(parseFloat(order.totalAmount))}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[200px] flex-col items-center justify-center text-muted-foreground">
                <ShoppingCart className="h-12 w-12 opacity-50" />
                <p className="mt-2">No orders yet today</p>
                <Link href="/pos">
                  <Button variant="outline" className="mt-4" data-testid="button-create-first-order">
                    Create First Order
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats & Alerts */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>Customers Served</span>
                </div>
                <span className="font-mono font-medium">{displayStats.customersServed}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <UtensilsCrossed className="h-4 w-4" />
                  <span>Active Kitchen Orders</span>
                </div>
                <span className="font-mono font-medium">{displayStats.activeOrders}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Package className="h-4 w-4" />
                  <span>Low Stock Items</span>
                </div>
                <span className={`font-mono font-medium ${displayStats.lowStockItems > 0 ? "text-amber-500" : ""}`}>
                  {displayStats.lowStockItems}
                </span>
              </div>
            </CardContent>
          </Card>

          {displayStats.lowStockItems > 0 && (
            <Card className="border-amber-500/50 bg-amber-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg text-amber-500">
                  <AlertCircle className="h-5 w-5" />
                  Low Stock Alert
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {displayStats.lowStockItems} items are running low on stock.
                </p>
                <Link href="/inventory">
                  <Button variant="outline" size="sm" className="mt-3" data-testid="button-view-inventory">
                    View Inventory
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
