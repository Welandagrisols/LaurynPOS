import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  ChefHat,
  Clock,
  Check,
  AlertCircle,
  Volume2,
  VolumeX,
  RefreshCw,
  UtensilsCrossed,
  Wine,
  Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Order, OrderItem } from "@shared/schema";

interface KitchenOrder {
  id: string;
  orderNumber: string;
  tableName: string | null;
  tableId: string | null;
  orderType: string;
  status: string;
  createdAt: string;
  sentToKitchenAt: string | null;
  items: KitchenOrderItem[];
}

interface KitchenOrderItem {
  id: string;
  productName: string;
  quantity: number;
  station: string;
  status: string;
  specialInstructions: string | null;
}

type Station = "all" | "kitchen" | "bar" | "grill";

function getStationIcon(station: string) {
  switch (station) {
    case "bar":
      return Wine;
    case "grill":
      return Flame;
    default:
      return UtensilsCrossed;
  }
}

function getElapsedTime(timestamp: string | null): { minutes: number; display: string; urgent: boolean } {
  if (!timestamp) return { minutes: 0, display: "0m", urgent: false };
  const elapsed = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000);
  const urgent = elapsed > 15;
  if (elapsed < 60) {
    return { minutes: elapsed, display: `${elapsed}m`, urgent };
  }
  const hours = Math.floor(elapsed / 60);
  const mins = elapsed % 60;
  return { minutes: elapsed, display: `${hours}h ${mins}m`, urgent: true };
}

function OrderItemRow({
  item,
  onStatusChange,
}: {
  item: KitchenOrderItem;
  onStatusChange: (itemId: string, status: string) => void;
}) {
  const isPreparing = item.status === "preparing";
  const isReady = item.status === "ready";

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-3 ${
        isReady
          ? "border-green-500/50 bg-green-500/10"
          : isPreparing
          ? "border-blue-500/50 bg-blue-500/10"
          : "border-border bg-card"
      }`}
    >
      <Checkbox
        checked={isReady}
        onCheckedChange={() => {
          if (isReady) return;
          onStatusChange(item.id, isPreparing ? "ready" : "preparing");
        }}
        className="mt-1"
        data-testid={`item-checkbox-${item.id}`}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-lg">{item.quantity}x</span>
          <span className={`font-medium ${isReady ? "line-through opacity-50" : ""}`}>
            {item.productName}
          </span>
        </div>
        {item.specialInstructions && (
          <p className="mt-1 text-sm text-amber-500 italic">
            Note: {item.specialInstructions}
          </p>
        )}
      </div>
      <Badge
        className={
          isReady
            ? "bg-green-500/20 text-green-500"
            : isPreparing
            ? "bg-blue-500/20 text-blue-500"
            : "bg-amber-500/20 text-amber-500"
        }
      >
        {item.status}
      </Badge>
    </div>
  );
}

function KitchenOrderCard({
  order,
  onItemStatusChange,
  onMarkAllReady,
}: {
  order: KitchenOrder;
  onItemStatusChange: (orderId: string, itemId: string, status: string) => void;
  onMarkAllReady: (orderId: string) => void;
}) {
  const { minutes, display, urgent } = getElapsedTime(order.sentToKitchenAt || order.createdAt);
  const allReady = order.items.every((item) => item.status === "ready");
  const hasPreparingItems = order.items.some((item) => item.status === "preparing");

  return (
    <Card
      className={`${
        urgent ? "border-red-500/50 animate-pulse" : allReady ? "border-green-500/50" : ""
      }`}
      data-testid={`kitchen-order-${order.id}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="font-mono font-bold">#{order.orderNumber}</span>
              {order.tableName && (
                <Badge variant="outline">{order.tableName}</Badge>
              )}
              {order.orderType === "takeaway" && (
                <Badge variant="secondary">Takeaway</Badge>
              )}
            </CardTitle>
          </div>
          <div
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-sm font-mono ${
              urgent
                ? "bg-red-500/20 text-red-500"
                : minutes > 10
                ? "bg-amber-500/20 text-amber-500"
                : "bg-muted text-muted-foreground"
            }`}
          >
            <Clock className="h-3 w-3" />
            {display}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {order.items.map((item) => (
          <OrderItemRow
            key={item.id}
            item={item}
            onStatusChange={(itemId, status) => onItemStatusChange(order.id, itemId, status)}
          />
        ))}

        <div className="flex gap-2 pt-2">
          {allReady ? (
            <Button className="flex-1 bg-green-600 hover:bg-green-700" data-testid={`order-served-${order.id}`}>
              <Check className="mr-2 h-4 w-4" />
              Mark Served
            </Button>
          ) : (
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onMarkAllReady(order.id)}
              data-testid={`order-mark-ready-${order.id}`}
            >
              <Check className="mr-2 h-4 w-4" />
              Mark All Ready
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Kitchen() {
  const { toast } = useToast();
  const [station, setStation] = useState<Station>("all");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data: orders, isLoading, refetch } = useQuery<KitchenOrder[]>({
    queryKey: ["/api/kitchen/orders"],
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const updateItemStatusMutation = useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      status,
    }: {
      orderId: string;
      itemId: string;
      status: string;
    }) => {
      const response = await apiRequest(
        "PUT",
        `/api/orders/${orderId}/items/${itemId}/status`,
        { status }
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kitchen/orders"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update item status",
        variant: "destructive",
      });
    },
  });

  const markAllReadyMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/mark-ready`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kitchen/orders"] });
      toast({
        title: "Order Ready",
        description: "All items marked as ready",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to mark order ready",
        variant: "destructive",
      });
    },
  });

  const handleItemStatusChange = (orderId: string, itemId: string, status: string) => {
    updateItemStatusMutation.mutate({ orderId, itemId, status });
  };

  const handleMarkAllReady = (orderId: string) => {
    markAllReadyMutation.mutate(orderId);
  };

  const filteredOrders = orders?.filter((order) => {
    if (station === "all") return true;
    return order.items.some((item) => item.station === station);
  }) || [];

  const stationCounts = {
    all: orders?.length || 0,
    kitchen: orders?.filter((o) => o.items.some((i) => i.station === "kitchen")).length || 0,
    bar: orders?.filter((o) => o.items.some((i) => i.station === "bar")).length || 0,
    grill: orders?.filter((o) => o.items.some((i) => i.station === "grill")).length || 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl flex items-center gap-3">
            <ChefHat className="h-8 w-8 text-primary" />
            Kitchen Display
          </h1>
          <p className="mt-1 text-muted-foreground">
            Real-time order tracking for kitchen staff
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={soundEnabled ? "default" : "outline"}
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
            data-testid="button-toggle-sound"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="icon"
            onClick={() => setAutoRefresh(!autoRefresh)}
            data-testid="button-toggle-refresh"
          >
            <RefreshCw className={`h-4 w-4 ${autoRefresh ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="outline" onClick={() => refetch()} data-testid="button-manual-refresh">
            Refresh Now
          </Button>
        </div>
      </div>

      {/* Station Tabs */}
      <Tabs value={station} onValueChange={(v) => setStation(v as Station)}>
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-flex">
          <TabsTrigger value="all" className="gap-2" data-testid="station-all">
            All
            <Badge variant="secondary" className="text-xs">
              {stationCounts.all}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="kitchen" className="gap-2" data-testid="station-kitchen">
            <UtensilsCrossed className="h-4 w-4" />
            Kitchen
            <Badge variant="secondary" className="text-xs">
              {stationCounts.kitchen}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="bar" className="gap-2" data-testid="station-bar">
            <Wine className="h-4 w-4" />
            Bar
            <Badge variant="secondary" className="text-xs">
              {stationCounts.bar}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="grill" className="gap-2" data-testid="station-grill">
            <Flame className="h-4 w-4" />
            Grill
            <Badge variant="secondary" className="text-xs">
              {stationCounts.grill}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Orders Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="h-40 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              onItemStatusChange={handleItemStatusChange}
              onMarkAllReady={handleMarkAllReady}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex h-[400px] flex-col items-center justify-center text-muted-foreground">
            <ChefHat className="h-16 w-16 opacity-50" />
            <p className="mt-4 text-lg">No active orders</p>
            <p className="text-sm">New orders will appear here automatically</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
