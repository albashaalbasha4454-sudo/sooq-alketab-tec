import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Server } from "socket.io";
import { createServer } from "http";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("book_market.db");
const JWT_SECRET = "book-market-secret-2026";

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'admin' -- 'admin', 'cashier'
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT,
    isbn TEXT,
    category_id INTEGER,
    price REAL NOT NULL,
    cost REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    tax_rate REAL DEFAULT 0.15, -- 15% VAT
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    customer_id INTEGER,
    subtotal REAL NOT NULL,
    tax_amount REAL NOT NULL,
    discount REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    paid_amount REAL NOT NULL,
    payment_method TEXT NOT NULL, -- 'cash', 'reservation', 'shipping', 'debt'
    status TEXT DEFAULT 'completed', -- 'completed', 'pending', 'cancelled', 'shipped'
    payment_status TEXT DEFAULT 'paid', -- 'paid', 'unpaid', 'partial'
    shipping_address TEXT,
    shipping_phone TEXT,
    shipping_fees REAL DEFAULT 0,
    order_source TEXT,
    customer_name_manual TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    book_id INTEGER,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    cost REAL NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(book_id) REFERENCES books(id)
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER,
    total_amount REAL NOT NULL,
    paid_amount REAL NOT NULL,
    status TEXT DEFAULT 'completed',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS debts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type TEXT NOT NULL, -- 'customer', 'supplier'
    entity_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    paid REAL DEFAULT 0,
    due_date DATETIME,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    book_id INTEGER,
    quantity INTEGER NOT NULL,
    amount REAL NOT NULL,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(book_id) REFERENCES books(id)
  );

  CREATE TABLE IF NOT EXISTS treasuries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER,
    customer_name TEXT,
    customer_phone TEXT,
    quantity INTEGER DEFAULT 1,
    status TEXT DEFAULT 'pending', -- 'pending', 'provided', 'cancelled'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(book_id) REFERENCES books(id)
  );
`);

// Seed initial data and specific credentials
async function seed() {
  const usersCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
  if (usersCount.count === 0) {
    const adminPass = await bcrypt.hash("albasha.123", 10);
    const cashierPass = await bcrypt.hash("123", 10);
    
    db.prepare("INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)").run("admin", adminPass, "admin@bookmarket.com", "admin");
    db.prepare("INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)").run("cashier", cashierPass, "cashier@bookmarket.com", "cashier");
    
    db.prepare("INSERT INTO categories (name) VALUES (?), (?), (?)").run('روايات', 'تعليمي', 'أدوات مكتبية');
    
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('الأمير الصغير', 'أنطوان دي سانت إكزوبيري', 45.0, 30.0, 0, 1);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('ثلاثية غرناطة', 'رضوى عاشور', 90.0, 65.0, 3, 1);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('خدمة تغليف احترافي', 'خدمة', 30.0, 0, 999, 3);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('قلم تحديد فوسفوري', 'ماركة', 15.0, 8.0, 50, 3);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('كتاب ألف ليلة وليلة', 'تراث', 80.0, 50.0, 15, 1);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('لا تحزن', 'عائض القرني', 60.0, 40.0, 25, 2);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('مجموعة ستيكي نوت', 'مكتبية', 25.0, 15.0, 30, 3);
    db.prepare("INSERT INTO books (title, author, price, cost, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)").run('مقدمة ابن خلدون', 'ابن خلدون', 120.0, 85.0, 8, 2);
    
    db.prepare("INSERT INTO treasuries (name, balance) VALUES (?, ?)").run('الخزينة الرئيسية', 3475.00);
    db.prepare("INSERT INTO customers (name, phone) VALUES (?, ?)").run('عميل نقدي', '000000');
    db.prepare("INSERT INTO suppliers (name, phone) VALUES (?, ?)").run('دار النشر العالمية', '0123456789');
  }
}
seed();

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });

  const PORT = 3000;
  app.use(express.json());

  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // Socket.io connection
  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    socket.on("disconnect", () => console.log("Client disconnected"));
  });

  // Auth
  app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
    }
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  });

  // Books
  app.get("/api/books", authenticateToken, (req, res) => {
    res.json(db.prepare("SELECT b.*, c.name as category_name FROM books b LEFT JOIN categories c ON b.category_id = c.id").all());
  });

  // POS - Create Order
  app.post("/api/orders", authenticateToken, (req, res) => {
    const { 
      customer_id, 
      items, 
      subtotal, 
      tax_amount, 
      discount,
      total_amount, 
      paid_amount, 
      payment_method,
      status,
      payment_status,
      shipping_address,
      shipping_phone,
      shipping_fees,
      order_source,
      customer_name_manual
    } = req.body;

    const transaction = db.transaction(() => {
      const order = db.prepare(`
        INSERT INTO orders (
          user_id, customer_id, subtotal, tax_amount, discount, total_amount, 
          paid_amount, payment_method, status, payment_status, shipping_address, 
          shipping_phone, shipping_fees, order_source, customer_name_manual
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        (req as any).user.id, 
        customer_id || 1, 
        subtotal, 
        tax_amount, 
        discount || 0,
        total_amount, 
        paid_amount, 
        payment_method, 
        status || 'completed',
        payment_status || 'paid',
        shipping_address,
        shipping_phone,
        shipping_fees || 0,
        order_source,
        customer_name_manual
      );
      
      const orderId = order.lastInsertRowid;
      
      for (const item of items) {
        db.prepare("INSERT INTO order_items (order_id, book_id, quantity, price, cost) VALUES (?, ?, ?, ?, ?)").run(orderId, item.id, item.quantity, item.price, item.cost);
        db.prepare("UPDATE books SET stock = stock - ? WHERE id = ?").run(item.quantity, item.id);
      }

      if (payment_method === 'debt' || (paid_amount < total_amount && payment_method !== 'shipping')) {
        const debtAmount = total_amount - paid_amount;
        if (customer_id && customer_id !== 1) {
          db.prepare("UPDATE customers SET balance = balance + ? WHERE id = ?").run(debtAmount, customer_id);
          db.prepare("INSERT INTO debts (entity_type, entity_id, amount, status) VALUES (?, ?, ?, ?)").run('customer', customer_id, debtAmount, 'pending');
        }
      }

      if (paid_amount > 0) {
        db.prepare("UPDATE treasuries SET balance = balance + ? WHERE id = 1").run(paid_amount);
      }
      
      return orderId;
    });

    try {
      const id = transaction();
      io.emit("sync_update", { type: "order_created", id });
      res.json({ id, success: true });
    } catch (err) {
      res.status(500).json({ error: "فشلت عملية البيع" });
    }
  });

  // Returns
  app.post("/api/returns", authenticateToken, (req, res) => {
    const { order_id, book_id, quantity, amount, reason } = req.body;
    const transaction = db.transaction(() => {
      const result = db.prepare("INSERT INTO returns (order_id, book_id, quantity, amount, reason) VALUES (?, ?, ?, ?, ?)").run(order_id, book_id, quantity, amount, reason);
      db.prepare("UPDATE books SET stock = stock + ? WHERE id = ?").run(quantity, book_id);
      db.prepare("UPDATE treasuries SET balance = balance - ? WHERE id = 1").run(amount);
      return result.lastInsertRowid;
    });
    try {
      const id = transaction();
      io.emit("sync_update", { type: "return_created", id });
      res.json({ id, success: true });
    } catch (err) {
      res.status(500).json({ error: "فشلت عملية المرتجع" });
    }
  });

  // Purchases
  app.post("/api/purchases", authenticateToken, (req, res) => {
    const { supplier_id, total_amount, paid_amount, items, date } = req.body;
    const transaction = db.transaction(() => {
      const purchase = db.prepare("INSERT INTO purchases (supplier_id, total_amount, paid_amount, created_at) VALUES (?, ?, ?, ?)").run(
        supplier_id, 
        total_amount, 
        paid_amount,
        date || new Date().toISOString()
      );
      const purchaseId = purchase.lastInsertRowid;
      
      for (const item of items) {
        let bookId = item.id;
        
        // If it's a new book (no ID provided)
        if (!bookId) {
          // Handle category if provided
          let categoryId = item.category_id;
          if (item.category_name && !categoryId) {
            const existingCat = db.prepare("SELECT id FROM categories WHERE name = ?").get(item.category_name) as any;
            if (existingCat) {
              categoryId = existingCat.id;
            } else {
              const newCat = db.prepare("INSERT INTO categories (name) VALUES (?)").run(item.category_name);
              categoryId = newCat.lastInsertRowid;
            }
          }

          const newBook = db.prepare(`
            INSERT INTO books (title, author, isbn, category_id, price, cost, stock) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(
            item.title, 
            item.author || '', 
            item.isbn || '', 
            categoryId || null, 
            item.price || 0, 
            item.cost || 0, 
            item.quantity
          );
          bookId = newBook.lastInsertRowid;
        } else {
          // Update existing book stock and optionally cost/price
          db.prepare("UPDATE books SET stock = stock + ?, cost = ? WHERE id = ?").run(item.quantity, item.cost, bookId);
          if (item.price) {
            db.prepare("UPDATE books SET price = ? WHERE id = ?").run(item.price, bookId);
          }
        }
      }

      if (paid_amount < total_amount) {
        const debtAmount = total_amount - paid_amount;
        db.prepare("UPDATE suppliers SET balance = balance + ? WHERE id = ?").run(debtAmount, supplier_id);
        db.prepare("INSERT INTO debts (entity_type, entity_id, amount, status) VALUES (?, ?, ?, ?)").run('supplier', supplier_id, debtAmount, 'pending');
      }

      db.prepare("UPDATE treasuries SET balance = balance - ? WHERE id = 1").run(paid_amount);
      return purchaseId;
    });
    try {
      const id = transaction();
      io.emit("sync_update", { type: "purchase_created", id });
      res.json({ id, success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "فشلت عملية الشراء" });
    }
  });

  // Stats & Reports
  app.get("/api/stats/summary", authenticateToken, (req, res) => {
    const sales = db.prepare("SELECT SUM(total_amount) as total FROM orders").get() as any;
    const purchases = db.prepare("SELECT SUM(total_amount) as total FROM purchases").get() as any;
    const expenses = db.prepare("SELECT SUM(amount) as total FROM expenses").get() as any;
    const treasury = db.prepare("SELECT balance FROM treasuries WHERE id = 1").get() as any;
    const customerDebt = db.prepare("SELECT SUM(balance) as total FROM customers").get() as any;
    const supplierDebt = db.prepare("SELECT SUM(balance) as total FROM suppliers").get() as any;
    
    // Profit calculation: (Sales Revenue - Cost of Goods Sold) - Expenses
    const cogs = db.prepare("SELECT SUM(quantity * cost) as total FROM order_items").get() as any;
    const inventoryValue = db.prepare("SELECT SUM(stock * cost) as total FROM books").get() as any;

    const totalSales = sales.total || 0;
    const totalCogs = cogs.total || 0;
    const totalExpenses = expenses.total || 0;
    const currentTreasury = treasury.balance || 0;
    const invVal = inventoryValue.total || 0;

    const netProfit = totalSales - totalCogs - totalExpenses;

    const today = new Date().toISOString().split('T')[0];
    const todaySales = db.prepare("SELECT SUM(total_amount) as total FROM orders WHERE DATE(created_at) = ?").get(today) as any;
    const todayCogs = db.prepare("SELECT SUM(oi.quantity * oi.cost) as total FROM order_items oi JOIN orders o ON oi.order_id = o.id WHERE DATE(o.created_at) = ?").get(today) as any;
    const todayExpenses = db.prepare("SELECT SUM(amount) as total FROM expenses WHERE DATE(created_at) = ?").get(today) as any;

    const tSales = todaySales.total || 0;
    const tProfit = tSales - (todayCogs.total || 0) - (todayExpenses.total || 0);

    res.json({
      sales: totalSales,
      purchases: purchases.total || 0,
      expenses: totalExpenses,
      treasury: currentTreasury,
      customerDebt: customerDebt.total || 0,
      supplierDebt: supplierDebt.total || 0,
      grossProfit: totalSales - totalCogs,
      netProfit: netProfit,
      margin: totalSales ? (((totalSales - totalCogs) / totalSales) * 100).toFixed(2) : 0,
      inventoryValue: invVal,
      drawerCapital: currentTreasury, // Assuming treasury balance is what's in the drawer
      remainingCapital: invVal + currentTreasury - (supplierDebt.total || 0),
      totalAssets: invVal + currentTreasury + (customerDebt.total || 0),
      todaySales: tSales,
      todayProfit: tProfit
    });
  });

  app.get("/api/categories", authenticateToken, (req, res) => res.json(db.prepare("SELECT * FROM categories").all()));
  app.post("/api/categories", authenticateToken, (req, res) => {
    const { name } = req.body;
    const result = db.prepare("INSERT INTO categories (name) VALUES (?)").run(name);
    res.json({ id: result.lastInsertRowid });
  });

  // Books CRUD
  app.post("/api/books", authenticateToken, (req, res) => {
    const { title, author, isbn, category_id, price, cost, stock } = req.body;
    const result = db.prepare("INSERT INTO books (title, author, isbn, category_id, price, cost, stock) VALUES (?, ?, ?, ?, ?, ?, ?)").run(title, author, isbn, category_id, price, cost, stock);
    io.emit("sync_update", { type: "book_created" });
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/books/:id", authenticateToken, (req, res) => {
    const { title, author, isbn, category_id, price, cost, stock } = req.body;
    db.prepare("UPDATE books SET title = ?, author = ?, isbn = ?, category_id = ?, price = ?, cost = ?, stock = ? WHERE id = ?").run(title, author, isbn, category_id, price, cost, stock, req.params.id);
    io.emit("sync_update", { type: "book_updated" });
    res.json({ success: true });
  });

  app.delete("/api/books/:id", authenticateToken, (req, res) => {
    db.prepare("DELETE FROM books WHERE id = ?").run(req.params.id);
    io.emit("sync_update", { type: "book_deleted" });
    res.json({ success: true });
  });

  // Customers CRUD
  app.post("/api/customers", authenticateToken, (req, res) => {
    const { name, phone } = req.body;
    const result = db.prepare("INSERT INTO customers (name, phone) VALUES (?, ?)").run(name, phone);
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/customers/search", authenticateToken, (req, res) => {
    const { q } = req.query;
    res.json(db.prepare("SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? LIMIT 10").all(`%${q}%`, `%${q}%`));
  });

  // Suppliers CRUD
  app.post("/api/suppliers", authenticateToken, (req, res) => {
    const { name, phone } = req.body;
    const result = db.prepare("INSERT INTO suppliers (name, phone) VALUES (?, ?)").run(name, phone);
    res.json({ id: result.lastInsertRowid });
  });

  // Orders List
  app.get("/api/orders", authenticateToken, (req, res) => {
    res.json(db.prepare(`
      SELECT o.*, c.name as customer_name, u.username as user_name 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      LEFT JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `).all());
  });

  app.get("/api/orders/:id", authenticateToken, (req, res) => {
    const order = db.prepare("SELECT o.*, c.name as customer_name FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE o.id = ?").get(req.params.id);
    const items = db.prepare("SELECT oi.*, b.title FROM order_items oi LEFT JOIN books b ON oi.book_id = b.id WHERE oi.order_id = ?").all(req.params.id);
    res.json({ ...order, items });
  });

  // Expenses
  app.get("/api/expenses", authenticateToken, (req, res) => res.json(db.prepare("SELECT * FROM expenses ORDER BY created_at DESC").all()));
  app.post("/api/expenses", authenticateToken, (req, res) => {
    const { title, amount, category } = req.body;
    const transaction = db.transaction(() => {
      const result = db.prepare("INSERT INTO expenses (title, amount, category) VALUES (?, ?, ?)").run(title, amount, category);
      db.prepare("UPDATE treasuries SET balance = balance - ? WHERE id = 1").run(amount);
      return result.lastInsertRowid;
    });
    const id = transaction();
    io.emit("sync_update", { type: "expense_created" });
    res.json({ id });
  });

  // Users Management
  app.get("/api/users", authenticateToken, (req, res) => {
    if ((req as any).user.role !== 'admin') return res.sendStatus(403);
    res.json(db.prepare("SELECT id, username, email, role FROM users").all());
  });

  app.post("/api/users", authenticateToken, async (req, res) => {
    if ((req as any).user.role !== 'admin') return res.sendStatus(403);
    const { username, password, email, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      const result = db.prepare("INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)").run(username, hashedPassword, email, role);
      res.json({ id: result.lastInsertRowid });
    } catch (err) {
      res.status(400).json({ error: "Username or email already exists" });
    }
  });

  app.delete("/api/users/:id", authenticateToken, (req, res) => {
    if ((req as any).user.role !== 'admin') return res.sendStatus(403);
    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/customers", authenticateToken, (req, res) => res.json(db.prepare("SELECT * FROM customers").all()));
  app.get("/api/suppliers", authenticateToken, (req, res) => res.json(db.prepare("SELECT * FROM suppliers").all()));
  app.get("/api/debts", authenticateToken, (req, res) => res.json(db.prepare("SELECT * FROM debts").all()));

  // Reservations
  app.get("/api/reservations", authenticateToken, (req, res) => {
    res.json(db.prepare(`
      SELECT r.*, b.title as book_title 
      FROM reservations r 
      LEFT JOIN books b ON r.book_id = b.id 
      ORDER BY r.created_at DESC
    `).all());
  });

  app.post("/api/reservations", authenticateToken, (req, res) => {
    const { book_id, customer_name, customer_phone, quantity } = req.body;
    const result = db.prepare(`
      INSERT INTO reservations (book_id, customer_name, customer_phone, quantity) 
      VALUES (?, ?, ?, ?)
    `).run(book_id, customer_name, customer_phone, quantity || 1);
    io.emit("sync_update", { type: "reservation_created" });
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/reservations/:id", authenticateToken, (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE reservations SET status = ? WHERE id = ?").run(status, req.params.id);
    io.emit("sync_update", { type: "reservation_updated" });
    res.json({ success: true });
  });

  app.delete("/api/reservations/:id", authenticateToken, (req, res) => {
    db.prepare("DELETE FROM reservations WHERE id = ?").run(req.params.id);
    io.emit("sync_update", { type: "reservation_deleted" });
    res.json({ success: true });
  });

  // Vite
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => res.sendFile(path.join(__dirname, "dist", "index.html")));
  }

  httpServer.listen(PORT, "0.0.0.0", () => console.log(`Book Market ERP running on port ${PORT}`));
}

startServer();
