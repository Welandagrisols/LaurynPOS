import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Edit,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { InventoryItem, StockMovement } from "@shared/schema";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(amount);
}

function getStockStatus(current: number, min: number): { label: string; color: string } {
  if (current <= 0) return { label: "Out of Stock", color: "bg-red-500/20 text-red-500" };
  if (current <= min) return { label: "Low Stock", color: "bg-amber-500/20 text-amber-500" };
  return { label: "In Stock", color: "bg-green-500/20 text-green-500" };
}

export default function Inventory() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustmentData, setAdjustmentData] = useState({
    quantity: "",
    type: "purchase",
    reason: "",
  });
  const [formData, setFormData] = useState({
    name: "",
    sku: "",
    category: "",
    unitOfMeasure: "pieces",
    currentStock: "",
    minimumStock: "",
    costPerUnit: "",
  });

  const { data: inventoryItems, isLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const createItemMutation = useMutation({
    mutationFn: async (itemData: typeof formData) => {
      const response = await apiRequest("POST", "/api/inventory", {
        ...itemData,
        currentStock: parseFloat(itemData.currentStock) || 0,
        minimumStock: parseFloat(itemData.minimumStock) || 0,
        costPerUnit: itemData.costPerUnit ? parseFloat(itemData.costPerUnit) : null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      setShowAddDialog(false);
      setFormData({
        name: "",
        sku: "",
        category: "",
        unitOfMeasure: "pieces",
        currentStock: "",
        minimumStock: "",
        costPerUnit: "",
      });
      toast({
        title: "Item Created",
        description: "New inventory item has been added",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create item",
        variant: "destructive",
      });
    },
  });

  const adjustStockMutation = useMutation({
    mutationFn: async ({
      itemId,
      data,
    }: {
      itemId: string;
      data: typeof adjustmentData;
    }) => {
      const endpoint = data.type === "purchase" ? "stock-in" : "stock-out";
      const response = await apiRequest("POST", `/api/inventory/${itemId}/${endpoint}`, {
        quantity: parseFloat(data.quantity),
        reason: data.reason,
        movementType: data.type,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      setShowAdjustDialog(false);
      setSelectedItem(null);
      setAdjustmentData({ quantity: "", type: "purchase", reason: "" });
      toast({
        title: "Stock Adjusted",
        description: "Inventory has been updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to adjust stock",
        variant: "destructive",
      });
    },
  });

  const filteredItems = inventoryItems?.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "low") {
      const current = parseFloat(item.currentStock || "0");
      const min = parseFloat(item.minimumStock || "0");
      return matchesSearch && current <= min;
    }
    
    return matchesSearch;
  }) || [];

  const lowStockCount = inventoryItems?.filter((item) => {
    const current = parseFloat(item.currentStock || "0");
    const min = parseFloat(item.minimumStock || "0");
    return current <= min;
  }).length || 0;

  const totalValue = inventoryItems?.reduce((sum, item) => {
    const stock = parseFloat(item.currentStock || "0");
    const cost = parseFloat(item.costPerUnit || "0");
    return sum + stock * cost;
  }, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Inventory</h1>
          <p className="mt-1 text-muted-foreground">
            Track and manage your stock levels
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-inventory">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Inventory Item</DialogTitle>
              <DialogDescription>
                Add a new item to track in inventory
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Item Name</label>
                  <Input
                    placeholder="e.g., Tusker Lager 500ml"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    data-testid="input-inventory-name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">SKU</label>
                  <Input
                    placeholder="e.g., TUSK-500"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    data-testid="input-inventory-sku"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Input
                    placeholder="e.g., Beer"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    data-testid="input-inventory-category"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Unit of Measure</label>
                  <Select
                    value={formData.unitOfMeasure}
                    onValueChange={(value) => setFormData({ ...formData, unitOfMeasure: value })}
                  >
                    <SelectTrigger data-testid="select-inventory-unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="bottles">Bottles</SelectItem>
                      <SelectItem value="kg">Kilograms</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Current Stock</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                    data-testid="input-inventory-stock"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Min Stock</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.minimumStock}
                    onChange={(e) => setFormData({ ...formData, minimumStock: e.target.value })}
                    data-testid="input-inventory-min"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Cost/Unit (KES)</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.costPerUnit}
                    onChange={(e) => setFormData({ ...formData, costPerUnit: e.target.value })}
                    data-testid="input-inventory-cost"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createItemMutation.mutate(formData)}
                disabled={!formData.name || createItemMutation.isPending}
                data-testid="button-save-inventory"
              >
                {createItemMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stock Adjustment Dialog */}
      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              {selectedItem?.name} - Current: {selectedItem?.currentStock} {selectedItem?.unitOfMeasure}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Adjustment Type</label>
              <Select
                value={adjustmentData.type}
                onValueChange={(value) => setAdjustmentData({ ...adjustmentData, type: value })}
              >
                <SelectTrigger data-testid="select-adjustment-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="purchase">Stock In (Purchase)</SelectItem>
                  <SelectItem value="adjustment">Adjustment</SelectItem>
                  <SelectItem value="waste">Waste / Loss</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantity</label>
              <Input
                type="number"
                placeholder="0"
                value={adjustmentData.quantity}
                onChange={(e) => setAdjustmentData({ ...adjustmentData, quantity: e.target.value })}
                data-testid="input-adjustment-quantity"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Reason</label>
              <Input
                placeholder="e.g., Weekly restock"
                value={adjustmentData.reason}
                onChange={(e) => setAdjustmentData({ ...adjustmentData, reason: e.target.value })}
                data-testid="input-adjustment-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdjustDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => selectedItem && adjustStockMutation.mutate({
                itemId: selectedItem.id,
                data: adjustmentData,
              })}
              disabled={!adjustmentData.quantity || adjustStockMutation.isPending}
              data-testid="button-confirm-adjustment"
            >
              {adjustStockMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm Adjustment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{inventoryItems?.length || 0}</div>
          </CardContent>
        </Card>
        <Card className={lowStockCount > 0 ? "border-amber-500/50" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className={`h-4 w-4 ${lowStockCount > 0 ? "text-amber-500" : ""}`} />
              Low Stock Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-mono ${lowStockCount > 0 ? "text-amber-500" : ""}`}>
              {lowStockCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{formatCurrency(totalValue)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all" data-testid="tab-all">All Items</TabsTrigger>
            <TabsTrigger value="low" data-testid="tab-low">
              Low Stock
              {lowStockCount > 0 && (
                <Badge variant="destructive" className="ml-2">{lowStockCount}</Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-inventory"
          />
        </div>
      </div>

      {/* Inventory Table */}
      {isLoading ? (
        <Card>
          <CardContent className="p-0">
            <div className="h-[400px] animate-pulse bg-muted" />
          </CardContent>
        </Card>
      ) : filteredItems.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Min</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const current = parseFloat(item.currentStock || "0");
                  const min = parseFloat(item.minimumStock || "0");
                  const status = getStockStatus(current, min);
                  
                  return (
                    <TableRow key={item.id} data-testid={`inventory-row-${item.id}`}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {item.sku || "-"}
                      </TableCell>
                      <TableCell>{item.category || "-"}</TableCell>
                      <TableCell className="text-right font-mono">
                        {current} {item.unitOfMeasure}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {min}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {item.costPerUnit ? formatCurrency(parseFloat(item.costPerUnit)) : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge className={status.color}>{status.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedItem(item);
                            setShowAdjustDialog(true);
                          }}
                          data-testid={`adjust-stock-${item.id}`}
                        >
                          <TrendingUp className="mr-1 h-4 w-4" />
                          Adjust
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex h-[300px] flex-col items-center justify-center text-muted-foreground">
            <Package className="h-12 w-12 opacity-50" />
            <p className="mt-4">No inventory items found</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => setShowAddDialog(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Item
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
