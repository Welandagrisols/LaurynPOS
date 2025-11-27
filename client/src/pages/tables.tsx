import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Users,
  Clock,
  RefreshCw,
  Filter,
  Grid3X3,
  LayoutGrid,
  Eye,
  ShoppingCart,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import type { Table, Order } from "@shared/schema";

type TableStatus = "available" | "occupied" | "reserved" | "cleaning";
type Section = "all" | "indoor" | "outdoor" | "vip" | "bar";

function getStatusColor(status: string): string {
  switch (status) {
    case "available":
      return "bg-green-500";
    case "occupied":
      return "bg-red-500";
    case "reserved":
      return "bg-blue-500";
    case "cleaning":
      return "bg-amber-500";
    default:
      return "bg-muted";
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "available":
      return "bg-green-500/20 text-green-500";
    case "occupied":
      return "bg-red-500/20 text-red-500";
    case "reserved":
      return "bg-blue-500/20 text-blue-500";
    case "cleaning":
      return "bg-amber-500/20 text-amber-500";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function TableCard({
  table,
  onStatusChange,
  onViewOrder,
}: {
  table: Table;
  onStatusChange: (tableId: string, status: TableStatus) => void;
  onViewOrder: (tableId: string) => void;
}) {
  const occupancyTime = table.status === "occupied" && table.updatedAt
    ? Math.floor((Date.now() - new Date(table.updatedAt).getTime()) / 60000)
    : 0;

  return (
    <Card
      className={`hover-elevate cursor-pointer transition-all relative overflow-visible`}
      data-testid={`table-card-${table.id}`}
    >
      <div
        className={`absolute -left-1 top-4 bottom-4 w-1 rounded-full ${getStatusColor(table.status || "available")}`}
      />
      <CardContent className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-foreground">{table.name}</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>{table.capacity} seats</span>
              </div>
            </div>
            <Badge className={`${getStatusBadgeClass(table.status || "available")}`}>
              {table.status || "available"}
            </Badge>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground capitalize">{table.section}</span>
            {table.status === "occupied" && occupancyTime > 0 && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>{occupancyTime}m</span>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            {table.status === "occupied" ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => onViewOrder(table.id)}
                  data-testid={`table-view-order-${table.id}`}
                >
                  <Eye className="mr-1 h-4 w-4" />
                  View Order
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onStatusChange(table.id, "cleaning")}
                  data-testid={`table-mark-cleaning-${table.id}`}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </>
            ) : table.status === "available" ? (
              <Link href={`/pos?table=${table.id}`} className="flex-1">
                <Button
                  variant="default"
                  size="sm"
                  className="w-full"
                  data-testid={`table-new-order-${table.id}`}
                >
                  <ShoppingCart className="mr-1 h-4 w-4" />
                  New Order
                </Button>
              </Link>
            ) : table.status === "cleaning" ? (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onStatusChange(table.id, "available")}
                data-testid={`table-mark-available-${table.id}`}
              >
                Mark Available
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => onStatusChange(table.id, "available")}
                data-testid={`table-cancel-reservation-${table.id}`}
              >
                Cancel Reservation
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Tables() {
  const { toast } = useToast();
  const [section, setSection] = useState<Section>("all");
  const [viewMode, setViewMode] = useState<"grid" | "floor">("grid");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newTable, setNewTable] = useState({
    name: "",
    capacity: 4,
    section: "indoor",
  });

  const { data: tables, isLoading } = useQuery<Table[]>({
    queryKey: ["/api/tables"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ tableId, status }: { tableId: string; status: TableStatus }) => {
      const response = await apiRequest("PUT", `/api/tables/${tableId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
      toast({
        title: "Status Updated",
        description: "Table status has been updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update table status",
        variant: "destructive",
      });
    },
  });

  const createTableMutation = useMutation({
    mutationFn: async (tableData: typeof newTable) => {
      const response = await apiRequest("POST", "/api/tables", tableData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
      setShowAddDialog(false);
      setNewTable({ name: "", capacity: 4, section: "indoor" });
      toast({
        title: "Table Created",
        description: "New table has been added",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create table",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (tableId: string, status: TableStatus) => {
    updateStatusMutation.mutate({ tableId, status });
  };

  const handleViewOrder = (tableId: string) => {
    window.location.href = `/pos?table=${tableId}`;
  };

  const filteredTables = tables?.filter((table) => {
    if (section === "all") return true;
    return table.section === section;
  }) || [];

  const statusCounts = {
    available: tables?.filter((t) => t.status === "available").length || 0,
    occupied: tables?.filter((t) => t.status === "occupied").length || 0,
    reserved: tables?.filter((t) => t.status === "reserved").length || 0,
    cleaning: tables?.filter((t) => t.status === "cleaning").length || 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Tables</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your restaurant floor and table assignments
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-table">
              <Plus className="mr-2 h-4 w-4" />
              Add Table
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Table</DialogTitle>
              <DialogDescription>
                Create a new table for your restaurant floor
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Table Name</label>
                <Input
                  placeholder="e.g., Table 1, VIP Booth"
                  value={newTable.name}
                  onChange={(e) => setNewTable({ ...newTable, name: e.target.value })}
                  data-testid="input-table-name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Capacity</label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={newTable.capacity}
                  onChange={(e) => setNewTable({ ...newTable, capacity: parseInt(e.target.value) })}
                  data-testid="input-table-capacity"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Section</label>
                <Select
                  value={newTable.section}
                  onValueChange={(value) => setNewTable({ ...newTable, section: value })}
                >
                  <SelectTrigger data-testid="select-table-section">
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="indoor">Indoor</SelectItem>
                    <SelectItem value="outdoor">Outdoor</SelectItem>
                    <SelectItem value="vip">VIP</SelectItem>
                    <SelectItem value="bar">Bar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createTableMutation.mutate(newTable)}
                disabled={!newTable.name || createTableMutation.isPending}
                data-testid="button-create-table"
              >
                {createTableMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create Table
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Status Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="text-2xl font-bold font-mono text-foreground">
              {statusCounts.available}
            </div>
            <p className="text-sm text-muted-foreground">Available</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="text-2xl font-bold font-mono text-foreground">
              {statusCounts.occupied}
            </div>
            <p className="text-sm text-muted-foreground">Occupied</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="text-2xl font-bold font-mono text-foreground">
              {statusCounts.reserved}
            </div>
            <p className="text-sm text-muted-foreground">Reserved</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4">
            <div className="text-2xl font-bold font-mono text-foreground">
              {statusCounts.cleaning}
            </div>
            <p className="text-sm text-muted-foreground">Cleaning</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and View Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={section} onValueChange={(v) => setSection(v as Section)}>
          <TabsList>
            <TabsTrigger value="all" data-testid="section-all">All</TabsTrigger>
            <TabsTrigger value="indoor" data-testid="section-indoor">Indoor</TabsTrigger>
            <TabsTrigger value="outdoor" data-testid="section-outdoor">Outdoor</TabsTrigger>
            <TabsTrigger value="vip" data-testid="section-vip">VIP</TabsTrigger>
            <TabsTrigger value="bar" data-testid="section-bar">Bar</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "default" : "outline"}
            size="icon"
            onClick={() => setViewMode("grid")}
            data-testid="view-mode-grid"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "floor" ? "default" : "outline"}
            size="icon"
            onClick={() => setViewMode("floor")}
            data-testid="view-mode-floor"
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Tables Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="h-24 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredTables.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              onStatusChange={handleStatusChange}
              onViewOrder={handleViewOrder}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex h-[300px] flex-col items-center justify-center text-muted-foreground">
            <Grid3X3 className="h-12 w-12 opacity-50" />
            <p className="mt-4">No tables found</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => setShowAddDialog(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Table
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
