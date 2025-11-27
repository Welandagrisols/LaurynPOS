import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import {
  insertUserSchema,
  insertCategorySchema,
  insertProductSchema,
  insertTableSchema,
  insertCustomerSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  insertPaymentSchema,
  insertInventoryItemSchema,
} from "@shared/schema";

// Helper to handle async route errors
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<void> {
  // Setup authentication
  await setupAuth(app);

  // Auth endpoints
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Users endpoints
  app.get("/api/users", isAuthenticated, asyncHandler(async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users);
  }));

  app.post("/api/users", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertUserSchema.parse(req.body);
    const user = await storage.createUser(validatedData);
    res.status(201).json(user);
  }));

  app.put("/api/users/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const user = await storage.updateUser(req.params.id, req.body);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  }));

  // Categories endpoints
  app.get("/api/categories", asyncHandler(async (req, res) => {
    const categories = await storage.getAllCategories();
    res.json(categories);
  }));

  app.post("/api/categories", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertCategorySchema.parse(req.body);
    const category = await storage.createCategory(validatedData);
    res.status(201).json(category);
  }));

  app.put("/api/categories/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const category = await storage.updateCategory(req.params.id, req.body);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.json(category);
  }));

  app.delete("/api/categories/:id", isAuthenticated, asyncHandler(async (req, res) => {
    await storage.deleteCategory(req.params.id);
    res.status(204).send();
  }));

  // Products endpoints
  app.get("/api/products", asyncHandler(async (req, res) => {
    const products = await storage.getAllProducts();
    res.json(products);
  }));

  app.get("/api/products/:id", asyncHandler(async (req, res) => {
    const product = await storage.getProduct(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
  }));

  app.post("/api/products", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertProductSchema.parse(req.body);
    const product = await storage.createProduct(validatedData);
    res.status(201).json(product);
  }));

  app.put("/api/products/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const product = await storage.updateProduct(req.params.id, req.body);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
  }));

  app.delete("/api/products/:id", isAuthenticated, asyncHandler(async (req, res) => {
    await storage.deleteProduct(req.params.id);
    res.status(204).send();
  }));

  // Tables endpoints
  app.get("/api/tables", asyncHandler(async (req, res) => {
    const tables = await storage.getAllTables();
    res.json(tables);
  }));

  app.get("/api/tables/:id", asyncHandler(async (req, res) => {
    const table = await storage.getTable(req.params.id);
    if (!table) {
      return res.status(404).json({ error: "Table not found" });
    }
    res.json(table);
  }));

  app.post("/api/tables", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertTableSchema.parse(req.body);
    const table = await storage.createTable(validatedData);
    res.status(201).json(table);
  }));

  app.put("/api/tables/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const table = await storage.updateTable(req.params.id, req.body);
    if (!table) {
      return res.status(404).json({ error: "Table not found" });
    }
    res.json(table);
  }));

  app.put("/api/tables/:id/status", isAuthenticated, asyncHandler(async (req, res) => {
    const { status } = req.body;
    const table = await storage.updateTableStatus(req.params.id, status);
    if (!table) {
      return res.status(404).json({ error: "Table not found" });
    }
    res.json(table);
  }));

  app.delete("/api/tables/:id", isAuthenticated, asyncHandler(async (req, res) => {
    await storage.deleteTable(req.params.id);
    res.status(204).send();
  }));

  // Customers endpoints
  app.get("/api/customers", isAuthenticated, asyncHandler(async (req, res) => {
    const customers = await storage.getAllCustomers();
    res.json(customers);
  }));

  app.get("/api/customers/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const customer = await storage.getCustomer(req.params.id);
    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }
    res.json(customer);
  }));

  app.post("/api/customers", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertCustomerSchema.parse(req.body);
    
    // Check if customer with phone already exists
    const existing = await storage.getCustomerByPhone(validatedData.phone);
    if (existing) {
      return res.status(400).json({ error: "Customer with this phone already exists" });
    }
    
    const customer = await storage.createCustomer(validatedData);
    res.status(201).json(customer);
  }));

  app.put("/api/customers/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const customer = await storage.updateCustomer(req.params.id, req.body);
    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }
    res.json(customer);
  }));

  // Orders endpoints
  app.get("/api/orders", isAuthenticated, asyncHandler(async (req, res) => {
    const orderList = await storage.getAllOrders();
    
    // Enrich with table names and item counts
    const enrichedOrders = await Promise.all(
      orderList.map(async (order) => {
        const items = await storage.getOrderItems(order.id);
        const table = order.tableId ? await storage.getTable(order.tableId) : null;
        return {
          ...order,
          tableName: table?.name || null,
          itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
          items,
        };
      })
    );
    
    res.json(enrichedOrders);
  }));

  app.get("/api/orders/recent", isAuthenticated, asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 10;
    const orderList = await storage.getRecentOrders(limit);
    
    const enrichedOrders = await Promise.all(
      orderList.map(async (order) => {
        const items = await storage.getOrderItems(order.id);
        const table = order.tableId ? await storage.getTable(order.tableId) : null;
        return {
          ...order,
          tableName: table?.name || null,
          itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
        };
      })
    );
    
    res.json(enrichedOrders);
  }));

  app.get("/api/orders/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const order = await storage.getOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    const items = await storage.getOrderItems(order.id);
    const payments = await storage.getPaymentsByOrder(order.id);
    const table = order.tableId ? await storage.getTable(order.tableId) : null;
    
    res.json({
      ...order,
      items,
      payments,
      tableName: table?.name || null,
    });
  }));

  app.post("/api/orders", isAuthenticated, asyncHandler(async (req: any, res) => {
    const { tableId, orderType, items } = req.body;
    
    // Calculate totals
    const subtotal = items.reduce(
      (sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity,
      0
    );
    const taxAmount = subtotal * 0.16;
    const totalAmount = subtotal + taxAmount;
    
    // Get user ID from session
    const userId = req.user?.claims?.sub;
    
    // Create order
    const order = await storage.createOrder({
      tableId: tableId || null,
      orderType: orderType || "dine_in",
      waiterId: userId || null,
      status: "pending",
      paymentStatus: "unpaid",
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      totalAmount: totalAmount.toString(),
      sentToKitchenAt: new Date(),
    });
    
    // Create order items
    for (const item of items) {
      await storage.createOrderItem({
        orderId: order.id,
        productId: item.productId,
        productName: item.name,
        quantity: item.quantity,
        unitPrice: item.price.toString(),
        station: item.station || "kitchen",
        specialInstructions: item.specialInstructions || null,
        status: "pending",
      });
    }
    
    // Update table status if dine-in
    if (tableId) {
      await storage.updateTableStatus(tableId, "occupied");
    }
    
    res.status(201).json(order);
  }));

  app.put("/api/orders/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const order = await storage.updateOrder(req.params.id, req.body);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json(order);
  }));

  app.put("/api/orders/:id/items/:itemId/status", isAuthenticated, asyncHandler(async (req, res) => {
    const { status } = req.body;
    const item = await storage.updateOrderItem(req.params.itemId, { status });
    if (!item) {
      return res.status(404).json({ error: "Order item not found" });
    }
    res.json(item);
  }));

  app.put("/api/orders/:id/mark-ready", isAuthenticated, asyncHandler(async (req, res) => {
    const items = await storage.getOrderItems(req.params.id);
    
    for (const item of items) {
      await storage.updateOrderItem(item.id, { status: "ready" });
    }
    
    const order = await storage.updateOrder(req.params.id, { status: "ready" });
    res.json(order);
  }));

  // Kitchen Display endpoints
  app.get("/api/kitchen/orders", isAuthenticated, asyncHandler(async (req, res) => {
    const kitchenOrders = await storage.getKitchenOrders();
    
    const enrichedOrders = await Promise.all(
      kitchenOrders.map(async (order) => {
        const items = await storage.getOrderItems(order.id);
        const table = order.tableId ? await storage.getTable(order.tableId) : null;
        return {
          id: order.id,
          orderNumber: order.orderNumber,
          tableName: table?.name || null,
          tableId: order.tableId,
          orderType: order.orderType,
          status: order.status,
          createdAt: order.createdAt,
          sentToKitchenAt: order.sentToKitchenAt,
          items: items.map((item) => ({
            id: item.id,
            productName: item.productName,
            quantity: item.quantity,
            station: item.station,
            status: item.status,
            specialInstructions: item.specialInstructions,
          })),
        };
      })
    );
    
    res.json(enrichedOrders);
  }));

  // Payments endpoints
  app.post("/api/payments", isAuthenticated, asyncHandler(async (req: any, res) => {
    const validatedData = insertPaymentSchema.parse(req.body);
    const userId = req.user?.claims?.sub;
    
    const payment = await storage.createPayment({
      ...validatedData,
      cashierId: userId || null,
      status: "completed",
    });
    
    // Update order payment status
    const order = await storage.getOrder(payment.orderId);
    if (order) {
      const payments = await storage.getPaymentsByOrder(order.id);
      const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      const orderTotal = parseFloat(order.totalAmount || "0");
      
      if (totalPaid >= orderTotal) {
        await storage.updateOrder(order.id, {
          paymentStatus: "paid",
          status: "paid",
          paidAt: new Date(),
        });
        
        // Free up table
        if (order.tableId) {
          await storage.updateTableStatus(order.tableId, "cleaning");
        }
      } else if (totalPaid > 0) {
        await storage.updateOrder(order.id, { paymentStatus: "partial" });
      }
    }
    
    res.status(201).json(payment);
  }));

  // Inventory endpoints
  app.get("/api/inventory", isAuthenticated, asyncHandler(async (req, res) => {
    const items = await storage.getAllInventoryItems();
    res.json(items);
  }));

  app.get("/api/inventory/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const item = await storage.getInventoryItem(req.params.id);
    if (!item) {
      return res.status(404).json({ error: "Inventory item not found" });
    }
    res.json(item);
  }));

  app.post("/api/inventory", isAuthenticated, asyncHandler(async (req, res) => {
    const validatedData = insertInventoryItemSchema.parse(req.body);
    const item = await storage.createInventoryItem(validatedData);
    res.status(201).json(item);
  }));

  app.put("/api/inventory/:id", isAuthenticated, asyncHandler(async (req, res) => {
    const item = await storage.updateInventoryItem(req.params.id, req.body);
    if (!item) {
      return res.status(404).json({ error: "Inventory item not found" });
    }
    res.json(item);
  }));

  app.post("/api/inventory/:id/stock-in", isAuthenticated, asyncHandler(async (req: any, res) => {
    const { quantity, reason, movementType } = req.body;
    const userId = req.user?.claims?.sub;
    
    const item = await storage.adjustStock(
      req.params.id,
      parseFloat(quantity),
      movementType || "purchase",
      reason,
      userId
    );
    
    if (!item) {
      return res.status(404).json({ error: "Inventory item not found" });
    }
    res.json(item);
  }));

  app.post("/api/inventory/:id/stock-out", isAuthenticated, asyncHandler(async (req: any, res) => {
    const { quantity, reason, movementType } = req.body;
    const userId = req.user?.claims?.sub;
    
    const item = await storage.adjustStock(
      req.params.id,
      parseFloat(quantity),
      movementType || "usage",
      reason,
      userId
    );
    
    if (!item) {
      return res.status(404).json({ error: "Inventory item not found" });
    }
    res.json(item);
  }));

  // Reports endpoints
  app.get("/api/reports/dashboard", isAuthenticated, asyncHandler(async (req, res) => {
    const stats = await storage.getDashboardStats();
    res.json(stats);
  }));

  app.get("/api/reports/top-products", isAuthenticated, asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 5;
    const products = await storage.getTopProducts(limit);
    res.json(products);
  }));

  app.get("/api/reports/sales", isAuthenticated, asyncHandler(async (req, res) => {
    // Return mock sales report for now
    res.json({
      totalSales: 185420,
      totalOrders: 87,
      averageOrderValue: 2131,
      topProducts: [],
      salesByCategory: [],
      salesByPaymentMethod: [],
      dailySales: [],
    });
  }));

  app.get("/api/reports/hourly-sales", isAuthenticated, asyncHandler(async (req, res) => {
    // Return mock hourly sales
    res.json([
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
    ]);
  }));
}
