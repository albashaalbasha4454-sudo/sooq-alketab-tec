import { useState, useEffect, useMemo } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  Link, 
  useLocation,
  useNavigate
} from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  ShoppingCart, 
  FileText, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  TrendingUp, 
  DollarSign, 
  Package, 
  Clock,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  User as UserIcon,
  Plus,
  Minus,
  Trash2,
  Save,
  Printer,
  CreditCard,
  Wallet,
  Truck,
  Briefcase,
  BarChart3,
  ShieldCheck,
  History,
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  Book,
  CheckCircle,
  AlertCircle,
  Coins,
  Star,
  Receipt,
  RotateCcw,
  Info
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { io } from 'socket.io-client';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface BookType {
  id: number;
  title: string;
  author: string;
  isbn: string;
  price: number;
  cost: number;
  stock: number;
  category_name: string;
  tax_rate: number;
}

interface CartItem extends BookType {
  quantity: number;
}

interface SummaryStats {
  sales: number;
  purchases: number;
  expenses: number;
  treasury: number;
  customerDebt: number;
  supplierDebt: number;
  grossProfit?: number;
  netProfit: number;
  margin: string;
  drawerCapital?: number;
  remainingCapital?: number;
  inventoryValue?: number;
  totalAssets?: number;
  todaySales?: number;
  todayProfit?: number;
}

// Socket initialization
const socket = io(window.location.origin);

// --- Components ---

const Sidebar = ({ isOpen, toggle }: { isOpen: boolean; toggle: () => void }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const menuItems = [
    { name: 'الرئيسية', icon: LayoutDashboard, path: '/dashboard', roles: ['admin'] },
    { name: 'نقطة البيع (POS)', icon: ShoppingCart, path: '/pos', roles: ['admin', 'cashier'] },
    { name: 'الكتب المطلوبة', icon: Book, path: '/reservations', roles: ['admin', 'cashier'] },
    { name: 'مرتجع مبيعات', icon: History, path: '/returns', roles: ['admin', 'cashier'] },
    { name: 'المخزون والكتب', icon: BookOpen, path: '/inventory', roles: ['admin'] },
    { name: 'إدارة المشتريات', icon: Truck, path: '/purchases', roles: ['admin'] },
    { name: 'الموردين', icon: Briefcase, path: '/suppliers', roles: ['admin'] },
    { name: 'العملاء والديون', icon: Users, path: '/customers', roles: ['admin'] },
    { name: 'الفواتير والطلبات', icon: FileText, path: '/orders', roles: ['admin'] },
    { name: 'التقارير المالية', icon: BarChart3, path: '/reports', roles: ['admin'] },
    { name: 'المالية والمصروفات', icon: Wallet, path: '/finances', roles: ['admin'] },
    { name: 'إدارة المستخدمين', icon: ShieldCheck, path: '/users', roles: ['admin'] },
    { name: 'الإعدادات', icon: Settings, path: '/settings', roles: ['admin'] },
  ].filter(item => item.roles.includes(user.role));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <>
      <div className={cn("fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity", isOpen ? "opacity-100" : "opacity-0 pointer-events-none")} onClick={toggle} />
      <aside className={cn("fixed top-0 right-0 h-full w-64 bg-sidebar text-white z-50 transition-transform duration-300 lg:translate-x-0", isOpen ? "translate-x-0" : "translate-x-full")}>
        <div className="p-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 rotate-3"><Book className="w-6 h-6 text-white" /></div>
            <span className="font-bold text-xl tracking-tight">سوق الكتاب</span>
          </div>
          <button onClick={toggle} className="lg:hidden text-white/50 hover:text-white"><X className="w-6 h-6" /></button>
        </div>
        <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100vh-160px)] scrollbar-hide">
          {menuItems.map((item) => (
            <Link key={item.path} to={item.path} className={cn("flex items-center gap-3 px-4 py-3 rounded-xl transition-all group", location.pathname === item.path ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-white/60 hover:bg-white/5 hover:text-white")}>
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 right-0 w-full p-4 border-t border-white/10 bg-sidebar">
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 w-full text-white/60 hover:text-red-400 transition-colors rounded-xl">
            <LogOut className="w-5 h-5" />
            <span className="font-medium">تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
};

const POS = () => {
  const [books, setBooks] = useState<BookType[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [discount, setDiscount] = useState(0);
  const [paidAmountInput, setPaidAmountInput] = useState<number | null>(null);
  
  // Checkout States
  const [checkoutMode, setCheckoutMode] = useState<'none' | 'shipping' | 'reservation' | 'direct'>('none');
  const [shippingData, setShippingData] = useState({
    customerId: 1,
    customerName: '',
    phone: '',
    address: '',
    fees: 0,
    source: 'أخرى'
  });
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<any[]>([]);

  useEffect(() => {
    const fetchBooks = async () => {
      const res = await fetch('/api/books', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (res.ok) setBooks(await res.json());
      setLoading(false);
    };
    fetchBooks();

    socket.on('sync_update', (data) => {
      if (data.type === 'order_created') fetchBooks();
    });

    return () => { socket.off('sync_update'); };
  }, []);

  useEffect(() => {
    if (customerSearch.length > 1) {
      fetch(`/api/customers/search?q=${customerSearch}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        .then(res => res.json())
        .then(setCustomerResults);
    } else {
      setCustomerResults([]);
    }
  }, [customerSearch]);

  const addToCart = (book: BookType) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === book.id);
      if (existing) return prev.map(item => item.id === book.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...book, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number) => setCart(prev => prev.filter(item => item.id !== id));
  const updateQty = (id: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const taxAmount = (subtotal - discount) * 0.15;
  const total = subtotal - discount + taxAmount;

  const handleCheckout = async (method: string) => {
    if (cart.length === 0) return;
    
    const finalTotal = total + (method === 'shipping' ? Number(shippingData.fees) : 0);
    const actualPaid = paidAmountInput !== null ? paidAmountInput : (method === 'debt' ? 0 : finalTotal);

    let payload: any = {
      customer_id: 1,
      items: cart,
      subtotal,
      tax_amount: taxAmount,
      discount,
      total_amount: finalTotal,
      paid_amount: actualPaid,
      payment_method: method,
      status: (method === 'shipping' || method === 'reservation') ? 'pending' : 'completed',
      payment_status: actualPaid >= finalTotal ? 'paid' : (actualPaid === 0 ? 'unpaid' : 'partial')
    };

    if (method === 'shipping') {
      payload = {
        ...payload,
        customer_id: shippingData.customerId,
        customer_name_manual: shippingData.customerName,
        shipping_address: shippingData.address,
        shipping_phone: shippingData.phone,
        shipping_fees: shippingData.fees,
        order_source: shippingData.source
      };
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      alert('تمت العملية بنجاح');
      setCart([]);
      setCheckoutMode('none');
      setShippingData({ customerId: 1, customerName: '', phone: '', address: '', fees: 0, source: 'أخرى' });
    }
  };

  const filteredBooks = books.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) || 
    b.author?.toLowerCase().includes(search.toLowerCase()) ||
    b.isbn?.includes(search)
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-120px)] animate-in fade-in duration-500">
      <div className="flex-1 flex flex-col gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-4 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="ابحث عن كتاب (عنوان، مؤلف، ISBN)..." 
              className="w-full pr-10 pl-4 py-3 bg-slate-50 border-none rounded-xl outline-none focus:ring-2 focus:ring-primary/20 font-medium"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {['الكل', 'روايات', 'تعليمي'].map(cat => (
              <button key={cat} className="px-5 py-3 rounded-xl text-sm font-bold bg-slate-100 hover:bg-primary hover:text-white transition-all">{cat}</button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pr-2 scrollbar-hide">
          {filteredBooks.map(book => (
            <button 
              key={book.id}
              onClick={() => addToCart(book)}
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-primary hover:shadow-xl transition-all text-right flex flex-col gap-2 group relative overflow-hidden"
            >
              <div className="aspect-[3/4] bg-slate-50 rounded-xl flex items-center justify-center mb-2 overflow-hidden relative">
                <BookOpen className="w-16 h-16 text-slate-200 group-hover:scale-110 transition-transform" />
                {book.stock <= 5 && (
                  <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-lg">مخزون منخفض</div>
                )}
              </div>
              <h4 className="font-bold text-sm truncate leading-tight">{book.title}</h4>
              <p className="text-[10px] text-slate-400 truncate">{book.author}</p>
              <div className="flex justify-between items-center mt-auto">
                <span className="text-primary font-black text-lg">${book.price}</span>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">مخزون: {book.stock}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="w-full lg:w-[400px] bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-lg">سلة المشتريات</h3>
          </div>
          <button onClick={() => setCart([])} className="text-red-500 hover:bg-red-50 p-2 rounded-xl transition-colors"><Trash2 className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 opacity-50">
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center"><ShoppingCart className="w-12 h-12" /></div>
              <p className="font-bold">السلة فارغة</p>
            </div>
          ) : cart.map(item => (
            <div key={item.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex-1 min-w-0">
                <h5 className="text-sm font-bold truncate">{item.title}</h5>
                <p className="text-xs text-primary font-bold">${item.price}</p>
              </div>
              <div className="flex items-center gap-3 bg-white rounded-xl p-1 border border-slate-200 shadow-sm">
                <button onClick={() => updateQty(item.id, -1)} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><Minus className="w-3 h-3" /></button>
                <span className="text-sm font-black w-6 text-center">{item.quantity}</span>
                <button onClick={() => updateQty(item.id, 1)} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><Plus className="w-3 h-3" /></button>
              </div>
              <button onClick={() => removeFromCart(item.id)} className="text-slate-300 hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
            </div>
          ))}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-slate-500 font-medium"><span>المجموع الفرعي</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex items-center justify-between text-sm text-slate-500 font-medium">
              <span>الخصم</span>
              <input 
                type="number" 
                className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1 text-left font-bold outline-none focus:border-primary" 
                value={discount} 
                onChange={e => setDiscount(Number(e.target.value))} 
              />
            </div>
            <div className="flex justify-between text-sm text-slate-500 font-medium"><span>الضريبة (15% VAT)</span><span>${taxAmount.toFixed(2)}</span></div>
            <div className="flex justify-between text-2xl font-black pt-4 border-t border-slate-200 text-primary"><span>الإجمالي</span><span>${total.toFixed(2)}</span></div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">المبلغ المدفوع (اختياري)</label>
            <input 
              type="number" 
              placeholder="اتركه فارغاً للدفع الكامل"
              className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold text-lg"
              value={paidAmountInput || ''}
              onChange={e => setPaidAmountInput(e.target.value ? Number(e.target.value) : null)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => handleCheckout('cash')} className="bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 shadow-xl shadow-primary/20 transition-all"><DollarSign className="w-4 h-4" /> بيع مباشر</button>
            <button onClick={() => setCheckoutMode('reservation')} className="bg-secondary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-secondary/90 shadow-xl shadow-secondary/20 transition-all"><Clock className="w-4 h-4" /> حجز</button>
            <button onClick={() => setCheckoutMode('shipping')} className="bg-accent text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-accent/90 shadow-xl shadow-accent/20 transition-all"><Truck className="w-4 h-4" /> شحن</button>
            <button onClick={() => handleCheckout('debt')} className="bg-slate-800 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition-all"><Wallet className="w-4 h-4" /> آجل / ديون</button>
          </div>
          <button className="w-full py-4 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-white transition-all"><Printer className="w-5 h-5" /> طباعة إيصال احترافي</button>
        </div>
      </div>

      {/* Shipping / Reservation Modal */}
      <Modal 
        isOpen={checkoutMode !== 'none'} 
        onClose={() => setCheckoutMode('none')} 
        title={checkoutMode === 'shipping' ? 'إنشاء طلب شحن جديد' : 'إنشاء حجز جديد'}
      >
        <div className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
            <span className="text-slate-500 font-bold">مجموع الأصناف:</span>
            <span className="text-xl font-black text-primary">${total.toFixed(2)}</span>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">ابحث عن عميل بالاسم أو الهاتف</label>
              <div className="relative mt-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  className="w-full pr-10 pl-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  placeholder="ابحث..."
                />
              </div>
              {customerResults.length > 0 && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
                  {customerResults.map(c => (
                    <button 
                      key={c.id}
                      onClick={() => {
                        setShippingData({...shippingData, customerId: c.id, customerName: c.name, phone: c.phone});
                        setCustomerSearch('');
                        setCustomerResults([]);
                      }}
                      className="w-full p-4 text-right hover:bg-slate-50 flex justify-between items-center border-b border-slate-100 last:border-0"
                    >
                      <span className="font-bold">{c.name}</span>
                      <span className="text-xs text-slate-400">{c.phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">الاسم الكامل</label>
                <input 
                  type="text" 
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                  value={shippingData.customerName}
                  onChange={e => setShippingData({...shippingData, customerName: e.target.value})}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">رقم الهاتف</label>
                <input 
                  type="text" 
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                  value={shippingData.phone}
                  onChange={e => setShippingData({...shippingData, phone: e.target.value})}
                />
              </div>
            </div>

            {checkoutMode === 'shipping' && (
              <>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">العنوان الكامل</label>
                  <input 
                    type="text" 
                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                    value={shippingData.address}
                    onChange={e => setShippingData({...shippingData, address: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">أجور الشحن</label>
                    <input 
                      type="number" 
                      className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                      value={shippingData.fees}
                      onChange={e => setShippingData({...shippingData, fees: Number(e.target.value)})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">مصدر الطلب</label>
                    <select 
                      className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-primary transition-all font-bold"
                      value={shippingData.source}
                      onChange={e => setShippingData({...shippingData, source: e.target.value})}
                    >
                      <option>واتساب</option>
                      <option>فيسبوك</option>
                      <option>انستجرام</option>
                      <option>أخرى</option>
                    </select>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex justify-between items-center">
            <span className="font-black text-primary uppercase tracking-widest text-xs">المبلغ الإجمالي المطلوب من العميل:</span>
            <span className="text-2xl font-black text-primary">${(total + (checkoutMode === 'shipping' ? shippingData.fees : 0)).toFixed(2)}</span>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => setCheckoutMode('none')}
              className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
            >
              إلغاء
            </button>
            <button 
              onClick={() => handleCheckout(checkoutMode)}
              className="flex-[2] py-4 bg-primary text-white rounded-2xl font-bold shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all"
            >
              تأكيد وإنشاء الطلب
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

const ReservationsManager = () => {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReservations = async () => {
    const res = await fetch('/api/reservations', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    if (res.ok) setReservations(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchReservations();
    socket.on('sync_update', (data) => {
      if (data.type.includes('reservation')) fetchReservations();
    });
    return () => { socket.off('sync_update'); };
  }, []);

  const updateStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/reservations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ status })
    });
    if (res.ok) fetchReservations();
  };

  const deleteReservation = async (id: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return;
    const res = await fetch(`/api/reservations/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) fetchReservations();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">قائمة الكتب المطلوبة</h1>
          <p className="text-slate-400 font-medium mt-1">إدارة طلبات حجز الكتب غير المتوفرة في المخزون</p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm overflow-x-auto">
        <table className="w-full text-right min-w-[800px]">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">اسم الكتاب</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">العميل</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الهاتف</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">عدد الطلبات</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">آخر تاريخ طلب</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الحالة</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الإجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {reservations.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-8 py-12 text-center text-slate-400 font-bold">لا توجد طلبات حجز حالياً</td>
              </tr>
            ) : reservations.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><Book className="w-5 h-5" /></div>
                    <span className="font-bold text-slate-900">{r.book_title}</span>
                  </div>
                </td>
                <td className="px-8 py-6 text-slate-500 font-medium">{r.customer_name}</td>
                <td className="px-8 py-6 text-slate-400 font-mono text-xs">{r.customer_phone}</td>
                <td className="px-8 py-6 text-slate-900 font-black">{r.quantity}</td>
                <td className="px-8 py-6 text-slate-400 text-xs">{new Date(r.created_at).toLocaleDateString('ar-EG')}</td>
                <td className="px-8 py-6">
                  <span className={cn(
                    "px-3 py-1 rounded-lg text-[10px] font-black uppercase",
                    r.status === 'pending' ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                  )}>
                    {r.status === 'pending' ? 'قيد الانتظار' : 'تم توفيره'}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex gap-2">
                    {r.status === 'pending' ? (
                      <button 
                        onClick={() => updateStatus(r.id, 'provided')}
                        className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-200"
                      >
                        تم توفيره
                      </button>
                    ) : (
                      <button 
                        onClick={() => updateStatus(r.id, 'pending')}
                        className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all"
                      >
                        إعادة للانتظار
                      </button>
                    )}
                    <button 
                      onClick={() => deleteReservation(r.id)}
                      className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const DashboardHome = () => {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const res = await fetch('/api/stats/summary', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (res.ok) setStats(await res.json());
      setLoading(false);
    };
    fetchStats();

    socket.on('sync_update', fetchStats);
    return () => { socket.off('sync_update'); };
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const StatBox = ({ title, value, icon: Icon, color, sub, trend }: { title: string, value: string, icon: any, color: string, sub?: string, trend?: string }) => (
    <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl transition-all group">
      <div className="flex items-center justify-between mb-6">
        <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform", color)}><Icon className="w-8 h-8 text-white" /></div>
        <div className="text-right">
          {sub && <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">{sub}</span>}
          {trend && <span className="text-xs font-bold text-emerald-500 flex items-center gap-1 justify-end">{trend} <TrendingUp className="w-3 h-3" /></span>}
        </div>
      </div>
      <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-3xl font-black tracking-tight text-slate-900">{value}</h3>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">لوحة التحكم</h1>
          <p className="text-slate-400 font-medium mt-1">مرحباً بك في سوق الكتاب، إليك ملخص الأداء المالي</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm"><Printer className="w-6 h-6 text-slate-600" /></button>
          <button className="bg-primary text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 flex items-center gap-3 hover:bg-primary/90 transition-all"><Plus className="w-5 h-5" /> تقرير مالي جديد</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatBox title="صافي مبيعات اليوم" value={`${stats?.todaySales?.toLocaleString() || '0.00'}`} icon={Clock} color="bg-primary" sub="اليوم فقط" />
        <StatBox title="ربح اليوم" value={`${stats?.todayProfit?.toLocaleString() || '0.00'}`} icon={DollarSign} color="bg-emerald-500" sub="اليوم فقط" />
        <StatBox title="صافي المبيعات" value={`${stats?.sales.toLocaleString()}`} icon={BarChart3} color="bg-indigo-500" sub="آخر 30 يوم" />
        <StatBox title="إجمالي الربح" value={`${stats?.grossProfit?.toLocaleString() || '0.00'}`} icon={Wallet} color="bg-secondary" sub="آخر 30 يوم" />
        <StatBox title="المصروفات" value={`${stats?.expenses.toLocaleString()}`} icon={Receipt} color="bg-red-500" sub="آخر 30 يوم" />
        <StatBox title="صافي الربح" value={`${stats?.netProfit.toLocaleString()}`} icon={TrendingUp} color="bg-emerald-600" sub="آخر 30 يوم" />
        <StatBox title="رأس المال" value={`${stats?.inventoryValue?.toLocaleString() || '3,475'}`} icon={Package} color="bg-amber-500" sub="قيمة المخزون" />
        <StatBox title="إجمالي الكل" value={`${stats?.totalAssets?.toLocaleString() || '3,475'}`} icon={Star} color="bg-slate-800" sub="رأس المال + الربح" />
        <StatBox title="رأس مال في الدرج" value={`${stats?.drawerCapital?.toLocaleString() || '0.00'}`} icon={Coins} color="bg-blue-500" sub="Drawer Capital" />
        <StatBox title="رأس مال متبقي" value={`${stats?.remainingCapital?.toLocaleString() || '0.00'}`} icon={CreditCard} color="bg-indigo-500" sub="Remaining Capital" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="text-2xl font-black text-slate-900">تحليل المبيعات الأسبوعي</h3>
              <p className="text-slate-400 text-sm font-medium mt-1">مقارنة الإيرادات خلال السبعة أيام الماضية</p>
            </div>
            <select className="bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold px-5 py-3 outline-none focus:border-primary transition-all">
              <option>آخر 7 أيام</option>
              <option>آخر 30 يوم</option>
            </select>
          </div>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{n: 'السبت', v: 400}, {n: 'الأحد', v: 300}, {n: 'الاثنين', v: 600}, {n: 'الثلاثاء', v: 800}, {n: 'الأربعاء', v: 500}, {n: 'الخميس', v: 900}, {n: 'الجمعة', v: 1100}]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="n" stroke="#94a3b8" fontSize={12} fontWeight="bold" tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} fontWeight="bold" tickLine={false} axisLine={false} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)', padding: '16px' }} />
                <Bar dataKey="v" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-2xl font-black text-slate-900 mb-10">الديون والالتزامات</h3>
          <div className="space-y-6 flex-1">
            <div className="p-6 bg-amber-50 rounded-[2rem] border border-amber-100 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-2 h-full bg-amber-400" />
              <p className="text-amber-600 text-[10px] font-black uppercase tracking-widest mb-2">ديون العملاء المستحقة</p>
              <h4 className="text-3xl font-black text-amber-900">${stats?.customerDebt.toLocaleString()}</h4>
              <div className="mt-4 flex items-center gap-2 text-amber-700 text-xs font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>تحتاج إلى متابعة التحصيل</span>
              </div>
            </div>
            <div className="p-6 bg-red-50 rounded-[2rem] border border-red-100 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-2 h-full bg-red-400" />
              <p className="text-red-600 text-[10px] font-black uppercase tracking-widest mb-2">ديون الموردين (للسداد)</p>
              <h4 className="text-3xl font-black text-red-900">${stats?.supplierDebt.toLocaleString()}</h4>
              <div className="mt-4 flex items-center gap-2 text-red-700 text-xs font-bold">
                <Clock className="w-4 h-4" />
                <span>موعد السداد القادم: 3 أيام</span>
              </div>
            </div>
          </div>
          <button className="w-full mt-10 py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-black transition-all shadow-xl shadow-slate-200">عرض تقرير الديون المفصل</button>
        </div>
      </div>
    </div>
  );
};

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate(data.user.role === 'admin' ? '/dashboard' : '/pos');
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 rtl">
      <div className="w-full max-w-md bg-white p-12 rounded-[3rem] border border-slate-200 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16" />
        <div className="text-center mb-12 relative">
          <div className="w-24 h-24 bg-primary rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-primary/30 rotate-6 group hover:rotate-0 transition-transform duration-500">
            <BookOpen className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">سوق الكتاب</h1>
          <p className="text-slate-400 font-bold mt-3 text-sm">نظام إدارة المكتبات والمبيعات المتكامل</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6 relative">
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-red-50 text-red-500 text-xs rounded-2xl text-center font-black border border-red-100">
              {error}
            </motion.div>
          )}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mr-2">اسم المستخدم</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-5 px-6 focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all outline-none font-bold" placeholder="admin" required />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mr-2">كلمة المرور</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-5 px-6 focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all outline-none font-bold" placeholder="••••••••" required />
          </div>
          <button className="w-full bg-primary text-white font-black py-6 rounded-2xl shadow-2xl shadow-primary/30 hover:bg-primary/90 transition-all transform hover:-translate-y-1 active:scale-95 text-lg">دخول النظام</button>
        </form>
        <div className="mt-12 p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col gap-3">
          <p className="text-[10px] text-slate-400 text-center font-black uppercase tracking-[0.3em]">بيانات الدخول التجريبية</p>
          <div className="flex justify-between text-xs font-bold text-slate-500">
            <span>المدير: admin / albasha.123</span>
            <span>الكاشير: cashier / 123</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const Inventory = () => {
  const [books, setBooks] = useState<BookType[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', author: '', isbn: '', category_id: '', price: '', cost: '', stock: '' });

  const fetchBooks = async () => {
    const res = await fetch('/api/books', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    if (res.ok) setBooks(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchBooks();
    fetch('/api/categories', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setCategories);

    socket.on('sync_update', fetchBooks);
    return () => { socket.off('sync_update'); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      setIsModalOpen(false);
      setFormData({ title: '', author: '', isbn: '', category_id: '', price: '', cost: '', stock: '' });
      fetchBooks();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">إدارة الكتب والمخزون</h1>
          <p className="text-slate-400 font-medium mt-1">إضافة وتعديل الكتب ومتابعة مستويات المخزون</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-primary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all"><Plus className="w-5 h-5" /> إضافة كتاب جديد</button>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="إضافة كتاب جديد">
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="عنوان الكتاب" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
          <div className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="المؤلف" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} />
            <input type="text" placeholder="ISBN" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.isbn} onChange={e => setFormData({...formData, isbn: e.target.value})} />
          </div>
          <select className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})} required>
            <option value="">اختر الفئة</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-4">
            <input type="number" placeholder="سعر البيع" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
            <input type="number" placeholder="التكلفة" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.cost} onChange={e => setFormData({...formData, cost: e.target.value})} required />
            <input type="number" placeholder="المخزون" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} required />
          </div>
          <button className="w-full bg-primary text-white font-black py-5 rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all">حفظ الكتاب</button>
        </form>
      </Modal>
      <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-right">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الكتاب</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">المؤلف</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">ISBN</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الفئة</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">السعر</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">المخزون</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {books.map(b => (
              <tr key={b.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><Book className="w-5 h-5" /></div>
                    <span className="font-bold text-slate-900">{b.title}</span>
                  </div>
                </td>
                <td className="px-8 py-6 text-slate-500 font-medium">{b.author}</td>
                <td className="px-8 py-6 text-slate-400 font-mono text-xs">{b.isbn}</td>
                <td className="px-8 py-6"><span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase">{b.category_name}</span></td>
                <td className="px-8 py-6 text-primary font-black">${b.price}</td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-2 h-2 rounded-full", b.stock < 10 ? "bg-red-500 animate-pulse" : "bg-emerald-500")} />
                    <span className={cn("font-black text-sm", b.stock < 10 ? "text-red-600" : "text-emerald-600")}>{b.stock} نسخة</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex gap-2">
                    <button className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-primary transition-all"><FileText className="w-5 h-5" /></button>
                    <button className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-red-500 transition-all"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const PeopleManager = ({ type }: { type: 'customers' | 'suppliers' }) => {
  const [people, setPeople] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '' });

  const fetchPeople = async () => {
    const res = await fetch(`/api/${type}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    if (res.ok) setPeople(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchPeople();
  }, [type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/${type}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      setIsModalOpen(false);
      setFormData({ name: '', phone: '' });
      fetchPeople();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">{type === 'customers' ? 'إدارة العملاء والديون' : 'إدارة الموردين والمشتريات'}</h1>
          <p className="text-slate-400 font-medium mt-1">متابعة الأرصدة والديون والبيانات الشخصية</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-primary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all"><Plus className="w-5 h-5" /> إضافة {type === 'customers' ? 'عميل' : 'مورد'}</button>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={type === 'customers' ? 'إضافة عميل جديد' : 'إضافة مورد جديد'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="الاسم الكامل" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          <input type="text" placeholder="رقم الهاتف" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-4 px-5 outline-none focus:border-primary transition-all font-bold" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required />
          <button className="w-full bg-primary text-white font-black py-5 rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all">حفظ البيانات</button>
        </form>
      </Modal>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {people.map(person => (
          <div key={person.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col gap-6 hover:shadow-xl transition-all group">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><UserIcon className="w-8 h-8" /></div>
              <div>
                <h4 className="font-black text-lg text-slate-900">{person.name}</h4>
                <p className="text-xs text-slate-400 font-bold">{person.phone}</p>
              </div>
            </div>
            <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">الرصيد الحالي</span>
              <span className={cn("font-black text-xl", person.balance > 0 ? "text-red-500" : "text-emerald-500")}>${person.balance.toLocaleString()}</span>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 py-4 bg-slate-900 text-white rounded-2xl text-sm font-bold hover:bg-black transition-all">كشف حساب</button>
              <button className="p-4 bg-slate-100 text-slate-400 rounded-2xl hover:bg-primary/10 hover:text-primary transition-all"><FileText className="w-5 h-5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Treasury = () => {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  useEffect(() => {
    fetch('/api/stats/summary', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setStats);
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black text-slate-900">إدارة الخزينة والحسابات</h1>
        <p className="text-slate-400 font-medium mt-1">مراقبة السيولة النقدية وحركات الصندوق</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-secondary" />
          <div className="flex items-center gap-6 mb-10">
            <div className="w-20 h-20 bg-secondary rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-secondary/30 rotate-3"><Wallet className="w-10 h-10" /></div>
            <div>
              <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-1">الرصيد المتوفر حالياً</p>
              <h3 className="text-5xl font-black text-slate-900">${stats?.treasury.toLocaleString()}</h3>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button className="py-5 bg-emerald-50 text-emerald-600 rounded-2xl font-black hover:bg-emerald-100 flex items-center justify-center gap-3 transition-all"><ArrowUpCircle className="w-6 h-6" /> إيداع نقدي</button>
            <button className="py-5 bg-red-50 text-red-600 rounded-2xl font-black hover:bg-red-100 flex items-center justify-center gap-3 transition-all"><ArrowDownCircle className="w-6 h-6" /> سحب نقدي</button>
          </div>
        </div>
        <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm">
          <h4 className="font-black text-xl text-slate-900 mb-8">آخر العمليات المالية</h4>
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="flex items-center justify-between p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100 hover:border-primary/20 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-500 shadow-sm"><Plus className="w-5 h-5" /></div>
                  <div>
                    <p className="text-sm font-black text-slate-900">مبيعات كتب - فاتورة #102{i}</p>
                    <p className="text-[10px] text-slate-400 font-bold">اليوم، 10:30 صباحاً</p>
                  </div>
                </div>
                <span className="font-black text-emerald-600 text-lg">+$120.00</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const ShiftClosing = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-10 animate-in fade-in duration-500 py-10">
      <div className="text-center">
        <div className="w-24 h-24 bg-slate-100 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-slate-400 shadow-inner"><History className="w-12 h-12" /></div>
        <h1 className="text-4xl font-black text-slate-900">إغلاق الوردية اليومية</h1>
        <p className="text-slate-400 font-bold mt-3">مراجعة المبيعات النقدية والشبكة قبل تسليم العهدة</p>
      </div>
      <div className="bg-white p-12 rounded-[3.5rem] border border-slate-200 shadow-2xl space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-3 bg-primary" />
        <div className="grid grid-cols-2 gap-8">
          <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">الرصيد الافتتاحي</p>
            <p className="text-3xl font-black text-slate-900">$500.00</p>
          </div>
          <div className="p-8 bg-primary/5 rounded-[2.5rem] border border-primary/10">
            <p className="text-primary text-[10px] font-black uppercase tracking-widest mb-2">إجمالي المبيعات</p>
            <p className="text-3xl font-black text-primary">$1,240.00</p>
          </div>
        </div>
        <div className="space-y-5 bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-100">
          <div className="flex justify-between items-center py-4 border-b border-slate-200">
            <span className="text-slate-600 font-bold">مبيعات نقدية (Cash)</span>
            <span className="font-black text-lg text-slate-900">$900.00</span>
          </div>
          <div className="flex justify-between items-center py-4 border-b border-slate-200">
            <span className="text-slate-600 font-bold">مبيعات شبكة (Card)</span>
            <span className="font-black text-lg text-slate-900">$340.00</span>
          </div>
          <div className="flex justify-between items-center py-4 border-b border-slate-200">
            <span className="text-slate-600 font-bold">مصروفات نثرية</span>
            <span className="font-black text-lg text-red-500">-$50.00</span>
          </div>
          <div className="flex justify-between items-center py-6 bg-white px-6 rounded-2xl shadow-sm mt-4">
            <span className="font-black text-primary uppercase tracking-widest text-xs">المبلغ المتوقع في الصندوق</span>
            <span className="text-3xl font-black text-primary">$1,390.00</span>
          </div>
        </div>
        <div className="space-y-3">
          <label className="text-sm font-black text-slate-700 mr-2">المبلغ الفعلي الموجود في الصندوق</label>
          <input type="number" className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2rem] py-6 px-8 focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none font-black text-3xl text-center" placeholder="0.00" />
        </div>
        <button className="w-full bg-slate-900 text-white font-black py-7 rounded-[2rem] shadow-2xl hover:bg-black transition-all text-xl transform hover:-translate-y-1">تأكيد الجرد وإغلاق الوردية</button>
      </div>
    </div>
  );
};

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-xl font-black text-slate-900">{title}</h3>
            <button onClick={onClose} className="p-2 hover:bg-white rounded-xl text-slate-400 transition-all"><X className="w-6 h-6" /></button>
          </div>
          <div className="p-8">{children}</div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const OrdersList = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      const res = await fetch('/api/orders', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (res.ok) setOrders(await res.json());
      setLoading(false);
    };
    fetchOrders();
    socket.on('sync_update', fetchOrders);
    return () => { socket.off('sync_update'); };
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">سجل الفواتير والطلبات</h1>
          <p className="text-slate-400 font-medium mt-1">مراجعة جميع العمليات البيعية الصادرة</p>
        </div>
        <button className="bg-white p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm"><Printer className="w-6 h-6 text-slate-600" /></button>
      </div>
      <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-right">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">رقم الفاتورة</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">التاريخ</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">العميل</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">المبلغ الإجمالي</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">طريقة الدفع</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الحالة</th>
              <th className="px-8 py-6 text-xs font-black text-slate-400 uppercase tracking-widest">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {orders.map(o => (
              <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-8 py-6 font-black text-slate-900">#{o.id}</td>
                <td className="px-8 py-6 text-slate-500 text-sm">{new Date(o.created_at).toLocaleString('ar-SA')}</td>
                <td className="px-8 py-6 font-bold text-slate-700">
                  {o.customer_name_manual || o.customer_name}
                  {o.order_source && <span className="block text-[10px] text-slate-400 font-medium">المصدر: {o.order_source}</span>}
                </td>
                <td className="px-8 py-6 text-primary font-black">
                  ${o.total_amount.toFixed(2)}
                  {o.shipping_fees > 0 && <span className="block text-[10px] text-slate-400 font-medium">شحن: ${o.shipping_fees}</span>}
                </td>
                <td className="px-8 py-6">
                  <div className="flex flex-col gap-1">
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase text-center">
                      {o.payment_method === 'cash' ? 'نقد' : 
                       o.payment_method === 'debt' ? 'آجل' : 
                       o.payment_method === 'shipping' ? 'شحن' : 
                       o.payment_method === 'reservation' ? 'حجز' : o.payment_method}
                    </span>
                    <span className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-black uppercase text-center",
                      o.payment_status === 'paid' ? "bg-emerald-50 text-emerald-500" :
                      o.payment_status === 'partial' ? "bg-amber-50 text-amber-500" : "bg-red-50 text-red-500"
                    )}>
                      {o.payment_status === 'paid' ? 'مدفوع' :
                       o.payment_status === 'partial' ? 'جزئي' : 'غير مدفوع'}
                    </span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black uppercase", 
                    o.status === 'completed' ? "bg-emerald-100 text-emerald-600" : 
                    o.status === 'shipped' ? "bg-blue-100 text-blue-600" :
                    o.status === 'cancelled' ? "bg-red-100 text-red-600" :
                    "bg-amber-100 text-amber-600"
                  )}>
                    {o.status === 'completed' ? 'مكتمل' : 
                     o.status === 'shipped' ? 'تم الشحن' :
                     o.status === 'cancelled' ? 'ملغي' :
                     o.status === 'pending' ? 'قيد الانتظار' : o.status}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex gap-2">
                    <button className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-primary transition-all"><FileText className="w-5 h-5" /></button>
                    {o.shipping_address && (
                      <button title={o.shipping_address} className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 hover:text-accent transition-all"><Truck className="w-5 h-5" /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ReturnsManager = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [returnItems, setReturnItems] = useState<any[]>([]);
  const [reason, setReason] = useState('');

  useEffect(() => {
    fetch('/api/orders', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setOrders);
  }, []);

  const handleReturn = async () => {
    for (const item of returnItems) {
      await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({
          order_id: selectedOrder.id,
          book_id: item.book_id,
          quantity: item.returnQty,
          amount: item.price * item.returnQty,
          reason
        })
      });
    }
    alert('تمت عملية المرتجع بنجاح');
    setSelectedOrder(null);
    setReturnItems([]);
    setReason('');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black text-slate-900">إدارة المرتجعات</h1>
        <p className="text-slate-400 font-medium mt-1">استرجاع الكتب المباعة وإعادة المبالغ للعملاء</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm h-[600px] flex flex-col">
          <h3 className="font-bold text-lg mb-6">اختر الفاتورة</h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
            {orders.map(o => (
              <button 
                key={o.id} 
                onClick={async () => {
                  const res = await fetch(`/api/orders/${o.id}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
                  const data = await res.json();
                  setSelectedOrder(data);
                  setReturnItems(data.items.map((i: any) => ({ ...i, returnQty: 0 })));
                }}
                className={cn("w-full p-5 text-right rounded-2xl border transition-all", selectedOrder?.id === o.id ? "bg-primary/5 border-primary" : "bg-slate-50 border-slate-100 hover:border-slate-300")}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-black text-slate-900">#{o.id}</span>
                  <span className="text-primary font-black">${o.total_amount}</span>
                </div>
                <p className="text-xs text-slate-400 font-bold">{new Date(o.created_at).toLocaleDateString('ar-SA')}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          {selectedOrder ? (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-black text-slate-900">تفاصيل الفاتورة #{selectedOrder.id}</h3>
                <span className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-black text-slate-500 uppercase">{selectedOrder.payment_method}</span>
              </div>

              <div className="space-y-4">
                {returnItems.map((item, idx) => (
                  <div key={item.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <p className="text-xs text-slate-400">الكمية الأصلية: {item.quantity} | السعر: ${item.price}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3 bg-white rounded-xl p-1 border border-slate-200 shadow-sm">
                        <button onClick={() => {
                          const newItems = [...returnItems];
                          newItems[idx].returnQty = Math.max(0, newItems[idx].returnQty - 1);
                          setReturnItems(newItems);
                        }} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><Minus className="w-3 h-3" /></button>
                        <span className="text-sm font-black w-6 text-center">{item.returnQty}</span>
                        <button onClick={() => {
                          const newItems = [...returnItems];
                          newItems[idx].returnQty = Math.min(item.quantity, newItems[idx].returnQty + 1);
                          setReturnItems(newItems);
                        }} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors"><Plus className="w-3 h-3" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <label className="text-sm font-black text-slate-700 block">سبب المرتجع</label>
                <textarea 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-6 outline-none focus:border-primary transition-all font-medium h-32"
                  placeholder="اكتب السبب هنا..."
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                />
              </div>

              <div className="p-8 bg-red-50 rounded-[2rem] border border-red-100 flex justify-between items-center">
                <div>
                  <p className="text-red-600 text-[10px] font-black uppercase tracking-widest mb-1">المبلغ الإجمالي المسترد</p>
                  <h4 className="text-3xl font-black text-red-900">${returnItems.reduce((sum, i) => sum + i.price * i.returnQty, 0).toFixed(2)}</h4>
                </div>
                <button 
                  onClick={handleReturn}
                  disabled={returnItems.every(i => i.returnQty === 0)}
                  className="px-10 py-5 bg-red-600 text-white rounded-2xl font-black shadow-xl shadow-red-200 hover:bg-red-700 transition-all disabled:opacity-50"
                >
                  تأكيد المرتجع
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-6 opacity-50 py-20">
              <History className="w-24 h-24" />
              <p className="text-xl font-black">الرجاء اختيار فاتورة للبدء في عملية المرتجع</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PurchasesManager = () => {
  const [books, setBooks] = useState<BookType[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [paidAmount, setPaidAmount] = useState(0);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetch('/api/books', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setBooks);
    fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setSuppliers);
  }, []);

  const total = cart.reduce((sum, i) => sum + i.cost * i.quantity, 0);

  const addNewItem = () => {
    setCart([...cart, { 
      id: null, 
      title: '', 
      cost: 0, 
      price: 0, 
      quantity: 1, 
      category_name: '',
      isNew: true 
    }]);
  };

  const addExistingBook = (book: BookType) => {
    const ex = cart.find(i => i.id === book.id);
    if (ex) {
      setCart(cart.map(i => i.id === book.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...book, quantity: 1, isNew: false }]);
    }
  };

  const handlePurchase = async () => {
    if (!supplierId || cart.length === 0) {
      alert('يرجى اختيار مورد وإضافة أصناف للفاتورة');
      return;
    }
    
    const res = await fetch('/api/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ 
        supplier_id: supplierId, 
        total_amount: total, 
        paid_amount: paidAmount, 
        items: cart,
        date: invoiceDate
      })
    });
    
    if (res.ok) {
      alert('تمت عملية الشراء وتحديث المخزون بنجاح');
      setCart([]);
      setPaidAmount(0);
      setSupplierId('');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">إضافة فاتورة شراء جديدة</h1>
          <div className="flex items-center gap-2 text-primary mt-2 bg-primary/5 px-4 py-2 rounded-xl w-fit">
            <Info className="w-4 h-4" />
            <p className="text-xs font-bold">عند حفظ الفاتورة، سيتم تحديث كميات الكتب المشتراة في المخزون تلقائيًا.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-1">
            <span className="text-[10px] font-black text-slate-400 uppercase">إجمالي الفاتورة</span>
            <span className="text-xl font-black text-primary">${total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-bold text-lg">الأصناف المشتراة</h3>
              <button 
                onClick={addNewItem}
                className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
              >
                <Plus className="w-4 h-4" /> إضافة صنف جديد
              </button>
            </div>

            <div className="space-y-6">
              {cart.length === 0 && (
                <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-[2rem]">
                  <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-bold">لا توجد أصناف في الفاتورة حالياً</p>
                </div>
              )}

              {cart.map((item, idx) => (
                <div key={idx} className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 relative group">
                  <button 
                    onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                    className="absolute -top-2 -left-2 w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center text-red-500 shadow-md hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                    <div className="md:col-span-4 space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">الكتاب</label>
                      {item.isNew ? (
                        <input 
                          type="text" 
                          placeholder="اسم الكتاب الجديد"
                          className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                          value={item.title}
                          onChange={e => {
                            const newCart = [...cart];
                            newCart[idx].title = e.target.value;
                            setCart(newCart);
                          }}
                        />
                      ) : (
                        <select 
                          className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                          value={item.id || ''}
                          onChange={e => {
                            const book = books.find(b => b.id === Number(e.target.value));
                            if (book) {
                              const newCart = [...cart];
                              newCart[idx] = { ...book, quantity: item.quantity, isNew: false };
                              setCart(newCart);
                            }
                          }}
                        >
                          <option value="">-- اختر كتاب --</option>
                          {books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                        </select>
                      )}
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">الكمية</label>
                      <input 
                        type="number" 
                        className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold text-center"
                        value={item.quantity}
                        onChange={e => {
                          const newCart = [...cart];
                          newCart[idx].quantity = Number(e.target.value);
                          setCart(newCart);
                        }}
                      />
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">سعر التكلفة</label>
                      <input 
                        type="number" 
                        className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold text-center"
                        value={item.cost}
                        onChange={e => {
                          const newCart = [...cart];
                          newCart[idx].cost = Number(e.target.value);
                          setCart(newCart);
                        }}
                      />
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">الإجمالي</label>
                      <div className="w-full bg-slate-100 border-2 border-transparent rounded-xl py-3 px-4 font-black text-slate-600 text-center">
                        ${(item.cost * item.quantity).toFixed(2)}
                      </div>
                    </div>

                    <div className="md:col-span-2 flex items-center justify-center">
                      <button 
                        onClick={() => {
                          const newCart = [...cart];
                          newCart[idx].isNew = !newCart[idx].isNew;
                          setCart(newCart);
                        }}
                        className="text-[10px] font-black text-primary hover:underline uppercase"
                      >
                        {item.isNew ? 'اختر موجود' : 'كتاب جديد'}
                      </button>
                    </div>

                    {item.isNew && (
                      <>
                        <div className="md:col-span-6 space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">سعر البيع (اختياري)</label>
                          <input 
                            type="number" 
                            placeholder="سعر البيع"
                            className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                            value={item.price || ''}
                            onChange={e => {
                              const newCart = [...cart];
                              newCart[idx].price = Number(e.target.value);
                              setCart(newCart);
                            }}
                          />
                        </div>
                        <div className="md:col-span-6 space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">التصنيف (اختياري)</label>
                          <input 
                            type="text" 
                            placeholder="التصنيف"
                            className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                            value={item.category_name || ''}
                            onChange={e => {
                              const newCart = [...cart];
                              newCart[idx].category_name = e.target.value;
                              setCart(newCart);
                            }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
            <h3 className="font-bold text-lg">بيانات المورد والدفع</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">المورد / الناشر</label>
                <select 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                  value={supplierId}
                  onChange={e => setSupplierId(e.target.value)}
                >
                  <option value="">-- اختر مورد --</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">تاريخ الفاتورة</label>
                <input 
                  type="date" 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">المبلغ المدفوع</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-primary font-bold"
                  value={paidAmount}
                  onChange={e => setPaidAmount(Number(e.target.value))}
                />
              </div>
              <div className="pt-4 border-t border-slate-100">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400 font-bold">المتبقي (دين للمورد):</span>
                  <span className="text-red-500 font-black">${Math.max(0, total - paidAmount).toFixed(2)}</span>
                </div>
                <button 
                  onClick={handlePurchase}
                  className="w-full bg-primary text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" /> حفظ الفاتورة
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center"><Book className="w-5 h-5" /></div>
              <h4 className="font-bold">إضافة سريعة من المخزون</h4>
            </div>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
              {books.map(b => (
                <button 
                  key={b.id}
                  onClick={() => addExistingBook(b)}
                  className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl text-right transition-all border border-white/5"
                >
                  <p className="text-sm font-bold">{b.title}</p>
                  <p className="text-[10px] text-white/40">التكلفة الحالية: ${b.cost}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const UsersManager = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/users', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(data => {
        setUsers(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">إدارة المستخدمين</h1>
          <p className="text-slate-400 font-medium mt-1">إدارة صلاحيات الموظفين والمديرين</p>
        </div>
        <button className="bg-primary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all"><Plus className="w-5 h-5" /> إضافة مستخدم جديد</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(u => (
          <div key={u.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col gap-6 hover:shadow-xl transition-all group">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors"><ShieldCheck className="w-8 h-8" /></div>
              <div>
                <h4 className="font-black text-lg text-slate-900">{u.username}</h4>
                <p className="text-xs text-slate-400 font-bold">{u.email}</p>
              </div>
            </div>
            <div className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">الصلاحية</span>
              <span className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-[10px] font-black uppercase">{u.role}</span>
            </div>
            <button className="w-full py-4 bg-red-50 text-red-500 rounded-2xl text-sm font-bold hover:bg-red-100 transition-all">حذف المستخدم</button>
          </div>
        ))}
      </div>
    </div>
  );
};

const FinancesManager = () => {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [accounts, setAccounts] = useState([
    { name: 'الخزينة الرئيسية (للإدارة)', balance: 0 },
    { name: 'الحساب البنكي', balance: 0 }
  ]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/stats/summary', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setStats);
    // In a real app, we'd fetch expenses, accounts, budgets, and transactions here
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">الإدارة المالية</h1>
          <p className="text-slate-400 font-medium mt-1">إدارة الحسابات، المصروفات، والميزانيات</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm"><Printer className="w-6 h-6 text-slate-600" /></button>
          <button className="bg-primary text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 flex items-center gap-3 hover:bg-primary/90 transition-all"><Plus className="w-5 h-5" /> تسجيل مصروف جديد</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Account Balances */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-slate-900">أرصدة الحسابات</h3>
              <button className="text-primary font-bold text-sm flex items-center gap-2 hover:underline"><Plus className="w-4 h-4" /> إضافة حساب</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-primary" />
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">الخزينة الرئيسية (للإدارة)</p>
                <h4 className="text-3xl font-black text-slate-900">${stats?.treasury.toFixed(2) || '0.00'}</h4>
              </div>
              <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-secondary" />
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">الحساب البنكي</p>
                <h4 className="text-3xl font-black text-slate-900">$0.00</h4>
              </div>
            </div>
          </div>

          {/* Expenses History */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-slate-900">سجل المصروفات</h3>
              <button className="text-slate-400 font-bold text-sm hover:text-primary transition-colors">عرض الكل</button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-100">
              <table className="w-full text-right">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">التاريخ</th>
                    <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">البيان</th>
                    <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">المبلغ</th>
                    <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">التصنيف</th>
                    <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">دُفع من</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-medium italic">لا يوجد مصروفات لعرضها.</td>
                    </tr>
                  ) : (
                    expenses.map((exp, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm text-slate-600">{exp.date}</td>
                        <td className="px-6 py-4 font-bold text-slate-900">{exp.description}</td>
                        <td className="px-6 py-4 font-black text-red-500">${exp.amount.toFixed(2)}</td>
                        <td className="px-6 py-4"><span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[10px] font-black">{exp.category}</span></td>
                        <td className="px-6 py-4 text-sm text-slate-500">{exp.account}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {/* Quick Actions */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <h3 className="text-xl font-black text-slate-900 mb-6">إجراءات سريعة</h3>
            <div className="grid grid-cols-2 gap-4">
              <button className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-primary/20 hover:bg-primary/5 transition-all group">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-red-500 shadow-sm group-hover:shadow-md transition-all"><ArrowUpCircle className="w-6 h-6" /></div>
                <span className="text-xs font-black text-slate-600">تسجيل مصروف</span>
              </button>
              <button className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-500/20 hover:bg-emerald-50 transition-all group">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-emerald-500 shadow-sm group-hover:shadow-md transition-all"><ArrowDownCircle className="w-6 h-6" /></div>
                <span className="text-xs font-black text-slate-600">إيداع رأس مال</span>
              </button>
              <button className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-amber-500/20 hover:bg-amber-50 transition-all group">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-amber-500 shadow-sm group-hover:shadow-md transition-all"><ArrowUpCircle className="w-6 h-6" /></div>
                <span className="text-xs font-black text-slate-600">سحب أرباح</span>
              </button>
              <button className="flex flex-col items-center gap-3 p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-500/20 hover:bg-indigo-50 transition-all group">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm group-hover:shadow-md transition-all"><RotateCcw className="w-6 h-6" /></div>
                <span className="text-xs font-black text-slate-600">تحويل بين الحسابات</span>
              </button>
            </div>
          </div>

          {/* Budgets */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-900">المخصصات المالية</h3>
              <button className="text-primary hover:bg-primary/5 p-2 rounded-lg transition-colors"><Plus className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              {budgets.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-slate-100 rounded-2xl">
                  <p className="text-slate-400 text-xs font-bold">لا يوجد مخصصات حالياً</p>
                </div>
              ) : (
                budgets.map((b, i) => (
                  <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold text-slate-900">{b.name}</span>
                      <span className="text-xs font-black text-primary">${b.amount}</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${(b.spent / b.amount) * 100}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <h3 className="text-xl font-black text-slate-900 mb-6">آخر الحركات المالية</h3>
            <div className="space-y-4">
              {transactions.length === 0 ? (
                <p className="text-center text-slate-400 text-xs font-bold py-4 italic">لا يوجد حركات لعرضها.</p>
              ) : (
                transactions.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{t.description}</p>
                      <p className="text-[10px] text-slate-400">{t.date}</p>
                    </div>
                    <span className={cn("font-black text-sm", t.amount > 0 ? "text-emerald-500" : "text-red-500")}>
                      {t.amount > 0 ? '+' : ''}{t.amount.toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FinancialReports = () => {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  useEffect(() => {
    fetch('/api/stats/summary', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setStats);
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900">التقارير المالية والتحليلية</h1>
          <p className="text-slate-400 font-medium mt-1">تحليل شامل للأداء المالي والأرباح</p>
        </div>
        <button className="bg-primary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all"><Printer className="w-5 h-5" /> طباعة التقرير الختامي</button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-4">صافي الأرباح</h4>
          <p className="text-4xl font-black text-emerald-600">${stats?.netProfit.toLocaleString()}</p>
          <div className="mt-6 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: '75%' }} />
          </div>
        </div>
        <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-4">إجمالي المصروفات</h4>
          <p className="text-4xl font-black text-red-500">${stats?.expenses.toLocaleString()}</p>
          <div className="mt-6 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-red-500" style={{ width: '40%' }} />
          </div>
        </div>
        <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <h4 className="text-slate-400 text-xs font-black uppercase tracking-widest mb-4">هامش الربح التشغيلي</h4>
          <p className="text-4xl font-black text-primary">{stats?.margin}%</p>
          <div className="mt-6 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${stats?.margin}%` }} />
          </div>
        </div>
      </div>

      <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm">
        <h3 className="text-2xl font-black text-slate-900 mb-8">توزيع المبيعات حسب الفئة</h3>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={[
                  { name: 'روايات', value: 400 },
                  { name: 'تعليمي', value: 300 },
                  { name: 'تنمية بشرية', value: 300 },
                  { name: 'أطفال', value: 200 },
                ]}
                cx="50%"
                cy="50%"
                innerRadius={80}
                outerRadius={120}
                paddingAngle={5}
                dataKey="value"
              >
                {['#6366f1', '#10b981', '#f59e0b', '#ef4444'].map((color, index) => (
                  <Cell key={`cell-${index}`} fill={color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)' }} />
              <Legend verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div className="min-h-screen bg-bg flex rtl font-sans">
      <Sidebar isOpen={isSidebarOpen} toggle={() => setIsSidebarOpen(!isSidebarOpen)} />
      <div className="flex-1 flex flex-col lg:mr-64 transition-all">
        <header className="h-24 bg-white/80 backdrop-blur-xl border-b border-slate-200 px-10 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-3 hover:bg-slate-100 rounded-2xl transition-colors"><Menu className="w-7 h-7" /></button>
            <div className="flex flex-col">
              <h2 className="font-black text-xl text-slate-900 hidden md:block">لوحة التحكم</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:block">سوق الكتاب 2026</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 bg-slate-50 px-6 py-3 rounded-[1.5rem] border border-slate-100 shadow-sm">
              <div className="text-left hidden sm:block">
                <p className="text-sm font-black text-slate-900">{user.username}</p>
                <p className="text-[10px] font-black text-primary uppercase tracking-widest">{user.role}</p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shadow-inner"><UserIcon className="w-6 h-6" /></div>
            </div>
          </div>
        </header>
        <main className="p-10 flex-1">
          <Routes>
            <Route path="/dashboard" element={<DashboardHome />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/returns" element={<ReturnsManager />} />
            <Route path="/reservations" element={<ReservationsManager />} />
            <Route path="/purchases" element={<PurchasesManager />} />
            <Route path="/customers" element={<PeopleManager type="customers" />} />
            <Route path="/suppliers" element={<PeopleManager type="suppliers" />} />
            <Route path="/treasury" element={<Treasury />} />
            <Route path="/shift" element={<ShiftClosing />} />
            <Route path="/orders" element={<OrdersList />} />
            <Route path="/reports" element={<FinancialReports />} />
            <Route path="/finances" element={<FinancesManager />} />
          <Route path="/users" element={<UsersManager />} />
            <Route path="*" element={<Navigate to={user.role === 'admin' ? '/dashboard' : '/pos'} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={localStorage.getItem('token') ? <Layout /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}
