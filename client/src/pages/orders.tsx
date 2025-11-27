import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Filter,
  Eye,
  Printer,
  ShoppingCart,
  Clock,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Order, OrderItem } from "@shared/schema";

interface OrderWithDetails extends Order {
  items?: OrderItem[];
  tableName?: string;
  waiterName?: string;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString("en-KE", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function getStatusColor(status: string): string {
  switch (status) {
    case "draft":
      return "bg-muted text-muted-foreground";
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
    case "cancelled":
      return "bg-red-500/20 text-red-500";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function getPaymentStatusColor(status: string): string {
  switch (status) {
    case "paid":
      return "bg-green-500/20 text-green-500";
    case "partial":
      return "bg-amber-500/20 text-amber-500";
    case "unpaid":
      return "bg-red-500/20 text-red-500";
    case "refunded":
      return "bg-purple-500/20 text-purple-500";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export default function Orders() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null);

  const { data: orders, isLoading } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
  });

  const filteredOrders = orders?.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.tableName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const todayOrders = orders?.filter((order) => {
    const today = new Date().toDateString();
    const orderDate = new Date(order.createdAt || "").toDateString();
    return today === orderDate;
  }) || [];

  const todayRevenue = todayOrders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + parseFloat(o.totalAmount || "0"), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Orders</h1>
          <p className="mt-1 text-muted-foreground">
            View and manage all orders
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Today's Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{todayOrders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Today's Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(todayRevenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Active Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {orders?.filter((o) => !["paid", "cancelled"].includes(o.status || "")).length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              Pending Payment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-amber-500">
              {orders?.filter((o) => o.paymentStatus === "unpaid").length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="preparing">Preparing</TabsTrigger>
            <TabsTrigger value="ready">Ready</TabsTrigger>
            <TabsTrigger value="paid">Paid</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by order # or table..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-orders"
          />
        </div>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <Card>
          <CardContent className="p-0">
            <div className="h-[400px] animate-pulse bg-muted" />
          </CardContent>
        </Card>
      ) : filteredOrders.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id} data-testid={`order-row-${order.id}`}>
                    <TableCell className="font-mono font-bold">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell>{order.tableName || "-"}</TableCell>
                    <TableCell className="capitalize">{order.orderType?.replace("_", " ")}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(order.status || "draft")}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPaymentStatusColor(order.paymentStatus || "unpaid")}>
                        {order.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(parseFloat(order.totalAmount || "0"))}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {order.createdAt ? formatDateTime(order.createdAt.toString()) : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedOrder(order)}
                          data-testid={`view-order-${order.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" data-testid={`print-order-${order.id}`}>
                          <Printer className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex h-[300px] flex-col items-center justify-center text-muted-foreground">
            <ShoppingCart className="h-12 w-12 opacity-50" />
            <p className="mt-4">No orders found</p>
          </CardContent>
        </Card>
      )}

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Order #{selectedOrder?.orderNumber}
              <Badge className={getStatusColor(selectedOrder?.status || "")}>
                {selectedOrder?.status}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {selectedOrder?.tableName || selectedOrder?.orderType?.replace("_", " ")} •{" "}
              {selectedOrder?.createdAt
                ? formatDateTime(selectedOrder.createdAt.toString())
                : ""}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[400px] pr-4">
            <div className="space-y-4">
              {selectedOrder?.items?.map((item: OrderItem) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div className="flex-1">
                    <p className="font-medium">
                      <span className="font-mono">{item.quantity}x</span> {item.productName}
                    </p>
                    {item.specialInstructions && (
                      <p className="text-sm text-muted-foreground italic">
                        {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <span className="font-mono">
                    {formatCurrency(parseFloat(item.unitPrice) * item.quantity)}
                  </span>
                </div>
              )) || (
                <p className="text-center text-muted-foreground py-4">
                  No items to display
                </p>
              )}
            </div>
          </ScrollArea>

          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono">
                {formatCurrency(parseFloat(selectedOrder?.subtotal || "0"))}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax</span>
              <span className="font-mono">
                {formatCurrency(parseFloat(selectedOrder?.taxAmount || "0"))}
              </span>
            </div>
            {parseFloat(selectedOrder?.discountAmount || "0") > 0 && (
              <div className="flex justify-between text-sm text-green-500">
                <span>Discount</span>
                <span className="font-mono">
                  -{formatCurrency(parseFloat(selectedOrder?.discountAmount || "0"))}
                </span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold pt-2">
              <span>Total</span>
              <span className="font-mono text-primary">
                {formatCurrency(parseFloat(selectedOrder?.totalAmount || "0"))}
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
