import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  X,
  Coffee,
  Pizza,
  Wine,
  Beef,
  ChevronRight,
  Send,
  CreditCard,
  Banknote,
  Smartphone,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Product, Category, Table, Order, OrderItem, InsertOrderItem } from "@shared/schema";

interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  station: string;
  specialInstructions?: string;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(amount);
}

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("drink") || lower.includes("beverage") || lower.includes("coffee")) return Coffee;
  if (lower.includes("food") || lower.includes("meal")) return Pizza;
  if (lower.includes("alcohol") || lower.includes("wine") || lower.includes("beer") || lower.includes("spirit")) return Wine;
  if (lower.includes("grill") || lower.includes("nyama") || lower.includes("meat")) return Beef;
  return Pizza;
}

function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product) => void;
}) {
  const isAvailable = product.available;

  return (
    <Card
      className={`hover-elevate cursor-pointer transition-all ${
        !isAvailable ? "opacity-50 pointer-events-none" : ""
      }`}
      onClick={() => isAvailable && onAdd(product)}
      data-testid={`product-card-${product.id}`}
    >
      <CardContent className="p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium text-foreground line-clamp-2">{product.name}</h3>
            {product.isPopular && (
              <Badge variant="secondary" className="shrink-0 text-[10px]">
                Popular
              </Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold font-mono text-primary">
              {formatCurrency(parseFloat(product.price))}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Plus className="h-4 w-4" />
            </div>
          </div>
          {!isAvailable && (
            <Badge variant="destructive" className="w-fit text-[10px]">
              Out of Stock
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
  onUpdateInstructions,
}: {
  item: CartItem;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onUpdateInstructions: (id: string, instructions: string) => void;
}) {
  const [showInstructions, setShowInstructions] = useState(false);

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground truncate">{item.name}</p>
          <p className="text-sm text-muted-foreground font-mono">
            {formatCurrency(item.price)} each
          </p>
          {item.specialInstructions && (
            <p className="text-xs text-muted-foreground italic mt-1">
              {item.specialInstructions}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onUpdateQuantity(item.id, -1)}
            data-testid={`cart-item-decrease-${item.id}`}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-8 text-center font-mono font-bold">{item.quantity}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onUpdateQuantity(item.id, 1)}
            data-testid={`cart-item-increase-${item.id}`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="text-right">
          <p className="font-mono font-bold text-foreground">
            {formatCurrency(item.price * item.quantity)}
          </p>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(item.id)}
            data-testid={`cart-item-remove-${item.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="text-xs text-muted-foreground"
        onClick={() => setShowInstructions(!showInstructions)}
      >
        {showInstructions ? "Hide" : "Add"} special instructions
      </Button>
      {showInstructions && (
        <Textarea
          placeholder="E.g., No onions, extra spicy..."
          value={item.specialInstructions || ""}
          onChange={(e) => onUpdateInstructions(item.id, e.target.value)}
          className="text-sm"
          data-testid={`cart-item-instructions-${item.id}`}
        />
      )}
    </div>
  );
}

export default function POS() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>("");
  const [orderType, setOrderType] = useState<string>("dine_in");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [mpesaPhone, setMpesaPhone] = useState("");

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: tables } = useQuery<Table[]>({
    queryKey: ["/api/tables"],
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: {
      tableId: string | null;
      orderType: string;
      items: CartItem[];
    }) => {
      const response = await apiRequest("POST", "/api/orders", orderData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
      setCart([]);
      setSelectedTable("");
      toast({
        title: "Order Created",
        description: "Order has been sent to the kitchen",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create order",
        variant: "destructive",
      });
    },
  });

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let filtered = products;

    if (selectedCategory) {
      filtered = filtered.filter((p) => p.categoryId === selectedCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [products, selectedCategory, searchQuery]);

  const addToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.productId === product.id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.id === existingItem.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          id: crypto.randomUUID(),
          productId: product.id,
          name: product.name,
          price: parseFloat(product.price),
          quantity: 1,
          station: product.station || "kitchen",
        },
      ]);
    }
    toast({
      title: "Added to order",
      description: product.name,
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(
      cart
        .map((item) =>
          item.id === id
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const updateInstructions = (id: string, instructions: string) => {
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, specialInstructions: instructions } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  const handleSendToKitchen = () => {
    if (cart.length === 0) {
      toast({
        title: "Empty Order",
        description: "Add items to the order first",
        variant: "destructive",
      });
      return;
    }

    if (orderType === "dine_in" && !selectedTable) {
      toast({
        title: "Select a Table",
        description: "Please select a table for dine-in orders",
        variant: "destructive",
      });
      return;
    }

    createOrderMutation.mutate({
      tableId: orderType === "dine_in" ? selectedTable : null,
      orderType,
      items: cart,
    });
  };

  const handlePayment = () => {
    setShowPaymentModal(true);
  };

  const processPayment = () => {
    // For now, just process the order
    handleSendToKitchen();
    setShowPaymentModal(false);
  };

  const availableTables = tables?.filter((t) => t.status === "available") || [];

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-4">
      {/* Products Section */}
      <div className="flex flex-1 flex-col gap-4 overflow-hidden">
        {/* Search and Category Tabs */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-product-search"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={orderType} onValueChange={setOrderType}>
              <SelectTrigger className="w-[140px]" data-testid="select-order-type">
                <SelectValue placeholder="Order type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dine_in">Dine In</SelectItem>
                <SelectItem value="takeaway">Takeaway</SelectItem>
                <SelectItem value="delivery">Delivery</SelectItem>
              </SelectContent>
            </Select>
            {orderType === "dine_in" && (
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger className="w-[140px]" data-testid="select-table">
                  <SelectValue placeholder="Select table" />
                </SelectTrigger>
                <SelectContent>
                  {availableTables.map((table) => (
                    <SelectItem key={table.id} value={table.id}>
                      {table.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-2">
            <Button
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className="shrink-0"
              data-testid="category-all"
            >
              All
            </Button>
            {categories?.map((category) => {
              const Icon = getCategoryIcon(category.name);
              return (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.id)}
                  className="shrink-0"
                  data-testid={`category-${category.id}`}
                >
                  <Icon className="mr-1 h-4 w-4" />
                  {category.name}
                </Button>
              );
            })}
          </div>
        </ScrollArea>

        {/* Products Grid */}
        <ScrollArea className="flex-1">
          {productsLoading ? (
            <div className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="h-20 animate-pulse rounded bg-muted" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={addToCart} />
              ))}
            </div>
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center text-muted-foreground">
              <ShoppingCart className="h-12 w-12 opacity-50" />
              <p className="mt-4">No products found</p>
              {searchQuery && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => setSearchQuery("")}
                >
                  Clear search
                </Button>
              )}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Cart Section */}
      <Card className="flex w-[400px] flex-col shrink-0">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Current Order
              {cart.length > 0 && (
                <Badge variant="secondary">{cart.length}</Badge>
              )}
            </CardTitle>
            {cart.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCart}
                className="text-muted-foreground"
                data-testid="button-clear-cart"
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </CardHeader>

        <ScrollArea className="flex-1 p-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-muted-foreground">
              <ShoppingCart className="h-12 w-12 opacity-50" />
              <p className="mt-4">No items in order</p>
              <p className="text-sm">Click products to add them</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <CartItemRow
                  key={item.id}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeFromCart}
                  onUpdateInstructions={updateInstructions}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {cart.length > 0 && (
          <div className="border-t border-border p-4 space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>VAT (16%)</span>
                <span className="font-mono">{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="font-mono text-primary">{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={handleSendToKitchen}
                disabled={createOrderMutation.isPending}
                className="touch-target"
                data-testid="button-send-to-kitchen"
              >
                {createOrderMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Send Order
              </Button>
              <Button
                onClick={handlePayment}
                className="touch-target"
                data-testid="button-pay"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Pay Now
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              Total amount: {formatCurrency(total)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant={paymentMethod === "cash" ? "default" : "outline"}
                onClick={() => setPaymentMethod("cash")}
                className="flex flex-col gap-2 h-auto py-4 touch-target"
                data-testid="payment-method-cash"
              >
                <Banknote className="h-6 w-6" />
                <span>Cash</span>
              </Button>
              <Button
                variant={paymentMethod === "mpesa" ? "default" : "outline"}
                onClick={() => setPaymentMethod("mpesa")}
                className="flex flex-col gap-2 h-auto py-4 touch-target"
                data-testid="payment-method-mpesa"
              >
                <Smartphone className="h-6 w-6" />
                <span>M-Pesa</span>
              </Button>
              <Button
                variant={paymentMethod === "card" ? "default" : "outline"}
                onClick={() => setPaymentMethod("card")}
                className="flex flex-col gap-2 h-auto py-4 touch-target"
                data-testid="payment-method-card"
              >
                <CreditCard className="h-6 w-6" />
                <span>Card</span>
              </Button>
            </div>

            {paymentMethod === "mpesa" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone Number</label>
                <Input
                  placeholder="254712345678"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  data-testid="input-mpesa-phone"
                />
                <p className="text-xs text-muted-foreground">
                  Enter M-Pesa registered phone number
                </p>
              </div>
            )}

            <div className="rounded-lg border border-border p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">VAT (16%)</span>
                <span className="font-mono">{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                <span>Total</span>
                <span className="font-mono text-primary">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentModal(false)}>
              Cancel
            </Button>
            <Button onClick={processPayment} data-testid="button-confirm-payment">
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
