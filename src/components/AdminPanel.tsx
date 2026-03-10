import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  updateDoc, 
  limit, 
  addDoc, 
  deleteDoc, 
  where,
  getDocs
} from 'firebase/firestore';
import { ref, onValue, push, set, remove, update } from 'firebase/database';
import { db, auth, rtdb } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Users, 
  ShoppingCart, 
  Palette, 
  LogOut, 
  TrendingUp,
  Clock,
  Check,
  X,
  Menu,
  Package,
  Plus,
  Edit,
  Trash2,
  Settings,
  Bell,
  Search,
  Filter,
  Info,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Image as ImageIcon,
  Save,
  MapPin,
  MessageSquare,
  Loader2
} from 'lucide-react';
import { toBanglaNumber, formatPrice, cn } from '../utils';

export default function AdminPanel() {
  const { userData, logoutAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showMenu, setShowMenu] = useState(false);
  const [stats, setStats] = useState({ 
    users: 0, 
    orders: 0, 
    pending: 0, 
    products: 0, 
    delivered: 0,
    lowStock: 0,
    newUsers: 0,
    newNotifs: 0
  });
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [bulkMessages, setBulkMessages] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [siteSettings, setSiteSettings] = useState<any>({});
  const [themeSettings, setThemeSettings] = useState<any>({});
  const [productSearch, setProductSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  
  // Form states
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newProduct, setNewProduct] = useState({
    productName: '',
    productDescription: '',
    productPrice: '',
    discount: '0',
    stock: '',
    category: '',
    productImage: 'https://picsum.photos/seed/product/400/400',
    status: 'সক্রিয়'
  });

  const [newNotif, setNewNotif] = useState({
    title: '',
    message: '',
    type: 'সাধারণ',
    buttonText: '',
    buttonLink: ''
  });

  const [newPromotion, setNewPromotion] = useState({
    title: '',
    description: '',
    discount: '',
    startDate: '',
    endDate: '',
    productId: '',
    isActive: true
  });

  const [newBulkMessage, setNewBulkMessage] = useState({
    title: '',
    message: ''
  });

  useEffect(() => {
    // Fetch all necessary data
    const unsubOrders = onSnapshot(collection(db, 'orders'), (s) => {
      console.log("Orders snapshot received. Count:", s.docs.length);
      const o = s.docs.map(d => ({ id: d.id, ...d.data() }));
      console.log("Fetched Orders:", o);
      setOrders(o);
      setStats(prev => ({ 
        ...prev, 
        orders: o.length,
        pending: o.filter((ord: any) => ord.status === 'পেন্ডিং' || ord.status === 'Pending').length,
        delivered: o.filter((ord: any) => ord.status === 'ডেলিভার্ড' || ord.status === 'Delivered').length
      }));
      setIsLoadingOrders(false);
    }, (error) => {
      console.error("Admin Orders error:", error);
      setIsLoadingOrders(false);
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (s) => {
      const u = s.docs.map(d => ({ id: d.id, ...d.data() }));
      setUsers(u);
      setStats(prev => ({ 
        ...prev, 
        users: u.length,
        newUsers: u.filter((usr: any) => {
          const regDate = new Date(usr.createdAt);
          const today = new Date();
          return regDate.toDateString() === today.toDateString();
        }).length
      }));
    }, (error) => console.error("Admin Users error:", error));

    const unsubProducts = onValue(ref(rtdb, 'products'), (snapshot) => {
      const data = snapshot.val();
      const p = data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : [];
      setProducts(p);
      setStats(prev => ({ 
        ...prev, 
        products: p.length,
        lowStock: p.filter((prod: any) => Number(prod.stock) < 5).length
      }));
    }, (error) => {
      console.error("Admin Products RTDB error:", error);
    });

    const unsubPromotions = onSnapshot(collection(db, 'promotions'), (s) => {
      setPromotions(s.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => console.error("Admin Promotions error:", error));
    const unsubBulkMessages = onSnapshot(collection(db, 'bulkMessages'), (s) => {
      setBulkMessages(s.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => console.error("Admin BulkMessages error:", error));
    const unsubOffers = onSnapshot(collection(db, 'offers'), (s) => {
      setOffers(s.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => console.error("Admin Offers error:", error));

    const unsubNotifs = onSnapshot(query(collection(db, 'notifications'), orderBy('createdAt', 'desc')), (s) => {
      const n = s.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(n);
      setStats(prev => ({ ...prev, newNotifs: n.length }));
    }, (error) => console.error("Admin Notifications error:", error));

    const unsubSettings = onSnapshot(doc(db, 'settings', 'site'), (s) => {
      if (s.exists()) setSiteSettings(s.data());
    }, (error) => console.error("Admin Settings error:", error));

    const unsubTheme = onSnapshot(doc(db, 'settings', 'theme'), (s) => {
      if (s.exists()) setThemeSettings(s.data());
    }, (error) => console.error("Admin Theme error:", error));

    return () => {
      unsubOrders();
      unsubUsers();
      unsubProducts();
      unsubPromotions();
      unsubBulkMessages();
      unsubOffers();
      unsubNotifs();
      unsubSettings();
      unsubTheme();
    };
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProductId) {
        await update(ref(rtdb, `products/${editingProductId}`), {
          ...newProduct,
          productPrice: Number(newProduct.productPrice),
          discount: Number(newProduct.discount),
          stock: Number(newProduct.stock),
          updatedAt: new Date().toISOString()
        });
      } else {
        const newProductRef = push(ref(rtdb, 'products'));
        await set(newProductRef, {
          ...newProduct,
          productPrice: Number(newProduct.productPrice),
          discount: Number(newProduct.discount),
          stock: Number(newProduct.stock),
          createdAt: new Date().toISOString()
        });
      }
      setShowAddProduct(false);
      setEditingProductId(null);
      setNewProduct({
        productName: '',
        productDescription: '',
        productPrice: '',
        discount: '0',
        stock: '',
        category: '',
        productImage: 'https://picsum.photos/seed/product/400/400',
        status: 'সক্রিয়'
      });
    } catch (err) { console.error(err); }
  };

  const editProduct = (product: any) => {
    setNewProduct({
      productName: product.productName,
      productDescription: product.productDescription,
      productPrice: String(product.productPrice),
      discount: String(product.discount || 0),
      stock: String(product.stock),
      category: product.category,
      productImage: product.productImage,
      status: product.status || 'সক্রিয়'
    });
    setEditingProductId(product.id);
    setShowAddProduct(true);
  };

  const deleteProduct = async (id: string) => {
    if (confirm('আপনি কি এই প্রোডাক্টটি মুছে ফেলতে চান?')) {
      await remove(ref(rtdb, `products/${id}`));
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status,
        orderStatus: status,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  const handleCreateNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'notifications'), {
        ...newNotif,
        createdAt: new Date().toISOString()
      });
      setNewNotif({ 
        title: '', 
        message: '', 
        type: 'সাধারণ',
        buttonText: '',
        buttonLink: ''
      });
      alert('নোটিফিকেশন পাঠানো হয়েছে!');
    } catch (err) { console.error(err); }
  };

  const handleCreatePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'promotions'), {
        ...newPromotion,
        createdAt: new Date().toISOString()
      });
      // Trigger notification
      await addDoc(collection(db, 'notifications'), {
        title: 'নতুন প্রমোশন: ' + newPromotion.title,
        message: newPromotion.description,
        type: 'অফার',
        createdAt: new Date().toISOString()
      });
      setNewPromotion({
        title: '',
        description: '',
        discount: '',
        startDate: '',
        endDate: '',
        productId: '',
        isActive: true
      });
      alert('প্রমোশন তৈরি হয়েছে!');
    } catch (err) { console.error(err); }
  };

  const handleCreateBulkMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'bulkMessages'), {
        ...newBulkMessage,
        createdAt: new Date().toISOString()
      });
      // Trigger notification for all users
      await addDoc(collection(db, 'notifications'), {
        title: 'নতুন বার্তা: ' + newBulkMessage.title,
        message: newBulkMessage.message,
        type: 'সাধারণ',
        createdAt: new Date().toISOString()
      });
      setNewBulkMessage({ title: '', message: '' });
      alert('বাল্ক মেসেজ পাঠানো হয়েছে!');
    } catch (err) { console.error(err); }
  };

  const updateTheme = (key: string, value: string) => {
    setThemeSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const saveThemeSettings = async () => {
    try {
      await updateDoc(doc(db, 'settings', 'theme'), themeSettings);
      alert('থিম সেটিংস সেভ করা হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('থিম সেটিংস সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const updateSiteSettings = (key: string, value: string) => {
    setSiteSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const saveSiteSettings = async () => {
    try {
      await updateDoc(doc(db, 'settings', 'site'), siteSettings);
      alert('সাইট সেটিংস সেভ করা হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('সাইট সেটিংস সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const toggleUserBlock = async (userId: string, currentStatus: boolean) => {
    if (confirm(`আপনি কি এই ইউজারকে ${currentStatus ? 'আনব্লক' : 'ব্লক'} করতে চান?`)) {
      await updateDoc(doc(db, 'users', userId), { isBlocked: !currentStatus });
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'products', label: 'প্রোডাক্ট ম্যানেজমেন্ট', icon: Package },
    { id: 'orders', label: 'অর্ডার ম্যানেজমেন্ট', icon: ShoppingCart },
    { id: 'users', label: 'ইউজার ম্যানেজমেন্ট', icon: Users },
    { id: 'promotions', label: 'প্রমোশন', icon: TrendingUp },
    { id: 'bulkMessages', label: 'বাল্ক মেসেজ', icon: MessageSquare },
    { id: 'offers', label: 'অফার ক্যাম্পেইন', icon: Info },
    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell },
    { id: 'theme', label: 'থিম / কালার সেটিংস', icon: Palette },
    { id: 'settings', label: 'সাইট সেটিংস', icon: Settings },
  ];

  const renderDashboard = () => (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-primary to-secondary p-8 rounded-[40px] text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">আসসালামু আলাইকুম, অ্যাডমিন!</h2>
          <p className="opacity-90">আপনার স্টোরের আজকের সারসংক্ষেপ এখানে দেখুন।</p>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'মোট প্রোডাক্ট', value: stats.products, icon: Package, color: 'bg-blue-500', tab: 'products' },
          { label: 'মোট অর্ডার', value: stats.orders, icon: ShoppingCart, color: 'bg-purple-500', tab: 'orders' },
          { label: 'মোট ইউজার', value: stats.users, icon: Users, color: 'bg-green-500', tab: 'users' },
          { label: 'পেন্ডিং অর্ডার', value: stats.pending, icon: Clock, color: 'bg-orange-500', tab: 'orders' },
          { label: 'ডেলিভার্ড অর্ডার', value: stats.delivered, icon: Check, color: 'bg-emerald-500', tab: 'orders' },
          { label: 'কম স্টক', value: stats.lowStock, icon: Info, color: 'bg-red-500', tab: 'products' },
          { label: 'নতুন ইউজার', value: stats.newUsers, icon: TrendingUp, color: 'bg-cyan-500', tab: 'users' },
          { label: 'নোটিফিকেশন', value: stats.newNotifs, icon: Bell, color: 'bg-pink-500', tab: 'notifications' },
        ].map((item, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setActiveTab(item.tab)}
            className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center group hover:shadow-lg transition-all cursor-pointer"
          >
            <div className={`${item.color} p-2 rounded-lg text-white mb-1 group-hover:scale-110 transition-transform`}>
              <item.icon className="w-4 h-4" />
            </div>
            <span className="text-lg font-black text-gray-800 leading-none">{toBanglaNumber(item.value)}</span>
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1">{item.label}</span>
          </motion.div>
        ))}
      </div>

      <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
          <Settings className="text-primary w-6 h-6" />
          অ্যাডমিন টুলস
        </h3>
        <p className="text-gray-500 text-sm">এখানে নতুন অ্যাডমিন ফাংশন যুক্ত করা হবে।</p>
      </div>

      <div className="flex justify-center flex-wrap gap-2 mt-2 mb-6">
        <button className="px-4 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-600 hover:bg-primary hover:text-white hover:border-primary transition-colors">১ দিনের হিস্ট্রি</button>
        <button className="px-4 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-600 hover:bg-primary hover:text-white hover:border-primary transition-colors">৭ দিনের হিস্ট্রি</button>
        <button className="px-4 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-600 hover:bg-primary hover:text-white hover:border-primary transition-colors">৩০ দিনের হিস্ট্রি</button>
      </div>

      <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
          <TrendingUp className="text-primary w-6 h-6" />
          সাম্প্রতিক অর্ডারসমূহ
        </h3>
        <div className="space-y-4">
          {orders.slice(0, 5).map((order) => (
            <div key={order.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-3xl hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                  <ShoppingCart className="text-primary w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-gray-800">{order.customerName} <span className="text-xs text-gray-400 font-normal ml-2">#{toBanglaNumber(order.id.slice(-6).toUpperCase())}</span></p>
                  <p className="text-xs text-gray-400">{toBanglaNumber(order.items?.length || 0)} টি প্রোডাক্ট</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-black text-primary">{formatPrice(order.total)}</p>
                <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase ${
                  order.status === 'Pending' || order.status === 'পেন্ডিং' ? 'bg-orange-100 text-orange-600' :
                  order.status === 'Delivered' || order.status === 'ডেলিভার্ড' ? 'bg-green-100 text-green-600' :
                  order.status === 'Cancelled' || order.status === 'বাতিল' ? 'bg-red-100 text-red-600' :
                  'bg-blue-100 text-blue-600'
                }`}>
                  {order.status}
                </span>
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="text-center text-gray-400 py-8">কোনো অর্ডার পাওয়া যায়নি</p>}
        </div>
      </div>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">প্রোডাক্ট ম্যানেজমেন্ট</h2>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => {
              setEditingProductId(null);
              setNewProduct({
                productName: '',
                productDescription: '',
                productPrice: '',
                discount: '0',
                stock: '',
                category: '',
                productImage: 'https://picsum.photos/seed/product/400/400',
                status: 'সক্রিয়'
              });
              setShowAddProduct(true);
            }}
            className="bg-primary text-white px-6 py-3 rounded-2xl shadow-lg shadow-primary/30 flex items-center gap-2 font-bold hover:scale-105 transition-transform"
          >
            <Plus className="w-5 h-5" />
            নতুন প্রোডাক্ট
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="প্রোডাক্টের নাম বা ক্যাটাগরি দিয়ে খুঁজুন..." 
          className="w-full pl-12 pr-4 py-4 bg-white rounded-3xl shadow-sm border border-gray-100 outline-none focus:ring-2 focus:ring-primary/20"
          value={productSearch}
          onChange={(e) => setProductSearch(e.target.value)}
        />
      </div>

      <div className="w-[95%] mx-auto bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="grid grid-cols-7 gap-2 p-2 bg-gray-50 text-[10px] font-bold text-gray-500 uppercase border-b border-gray-100">
          <div className="col-span-1">নং</div>
          <div className="col-span-1">ছবি</div>
          <div className="col-span-2">প্রোডাক্টের নাম</div>
          <div className="col-span-1">মূল্য</div>
          <div className="col-span-1">স্টক</div>
          <div className="col-span-1 text-right">অ্যাকশন</div>
        </div>
        <div className="divide-y divide-gray-50">
          {products.filter(p => 
            p.productName?.toLowerCase().includes(productSearch.toLowerCase()) || 
            p.category?.toLowerCase().includes(productSearch.toLowerCase())
          ).map((product, index) => (
            <div key={product.id} className="grid grid-cols-7 gap-2 items-center px-2 h-[30px] hover:bg-gray-50 transition-colors text-[11px]">
              <div className="col-span-1 text-gray-400 font-mono">{toBanglaNumber(index + 1)}</div>
              <div className="col-span-1">
                <img src={product.productImage} className="w-5 h-5 object-cover rounded" alt="" />
              </div>
              <div className="col-span-2 font-bold text-gray-800 truncate">{product.productName}</div>
              <div className="col-span-1 font-bold text-primary">{formatPrice(product.productPrice)}</div>
              <div className={cn("col-span-1 font-bold", Number(product.stock) < 5 ? "text-red-600" : "text-gray-600")}>
                {toBanglaNumber(product.stock)}
              </div>
              <div className="col-span-1 flex justify-end gap-1">
                <button onClick={() => editProduct(product)} className="p-1 text-blue-600 hover:bg-blue-100 rounded">
                  <Edit className="w-3 h-3" />
                </button>
                <button onClick={() => deleteProduct(product.id)} className="p-1 text-red-600 hover:bg-red-100 rounded">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showAddProduct && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-2xl rounded-[40px] p-10 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-gray-800">{editingProductId ? 'প্রোডাক্ট এডিট করুন' : 'নতুন প্রোডাক্ট যোগ করুন'}</h3>
                <button onClick={() => {
                  setShowAddProduct(false);
                  setEditingProductId(null);
                  setNewProduct({
                    productName: '',
                    productDescription: '',
                    productPrice: '',
                    discount: '0',
                    stock: '',
                    category: '',
                    productImage: 'https://picsum.photos/seed/product/400/400',
                    status: 'সক্রিয়'
                  });
                }} className="p-2 bg-gray-100 rounded-full hover:bg-red-100 hover:text-red-500 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">প্রোডাক্টের নাম</label>
                  <input 
                    type="text" 
                    placeholder="যেমন: স্মার্ট ওয়াচ, টি-শার্ট" 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.productName}
                    onChange={e => setNewProduct({...newProduct, productName: e.target.value})}
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">বিবরণ</label>
                  <textarea 
                    placeholder="প্রোডাক্টের বিস্তারিত বিবরণ লিখুন..." 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-32 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.productDescription}
                    onChange={e => setNewProduct({...newProduct, productDescription: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">মূল্য (৳)</label>
                  <input 
                    type="number" 
                    placeholder="যেমন: ৫০০" 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.productPrice}
                    onChange={e => setNewProduct({...newProduct, productPrice: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">ডিসকাউন্ট (%)</label>
                  <input 
                    type="number" 
                    placeholder="যেমন: ১০" 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.discount}
                    onChange={e => setNewProduct({...newProduct, discount: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">স্টক সংখ্যা</label>
                  <input 
                    type="number" 
                    placeholder="যেমন: ৫০" 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.stock}
                    onChange={e => setNewProduct({...newProduct, stock: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">ক্যাটাগরি</label>
                  <select 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={newProduct.category}
                    onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                    required
                  >
                    <option value="">সিলেক্ট করুন</option>
                    <option value="ইলেকট্রনিক্স">ইলেকট্রনিক্স</option>
                    <option value="ফ্যাশন">ফ্যাশন</option>
                    <option value="ঘর সাজানো">ঘর সাজানো</option>
                    <option value="সৌন্দর্য">সৌন্দর্য</option>
                    <option value="খাদ্য">খাদ্য</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">প্রোডাক্টের ছবি</label>
                  <div className="flex items-center gap-4">
                    {newProduct.productImage && !newProduct.productImage.includes('picsum') && (
                      <img src={newProduct.productImage} alt="Preview" className="w-20 h-20 object-cover rounded-2xl border border-gray-100" />
                    )}
                    <input 
                      type="file" 
                      accept="image/*"
                      className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setNewProduct({...newProduct, productImage: reader.result as string});
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <button type="submit" className="w-full py-5 bg-primary text-white rounded-3xl font-bold text-lg shadow-xl shadow-primary/30 hover:scale-[1.02] transition-transform">
                    প্রোডাক্ট সংরক্ষণ করুন
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderOrders = () => {
    const filteredOrders = orders.filter(order => {
      const matchesSearch = 
        order.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
        order.customerName?.toLowerCase().includes(orderSearch.toLowerCase()) ||
        order.mobile?.includes(orderSearch) ||
        order.items?.some((item: any) => item.productName?.toLowerCase().includes(orderSearch.toLowerCase()));
      
      const matchesFilter = orderFilter === 'All' || order.status === orderFilter;
      
      return matchesSearch && matchesFilter;
    });

    return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h2 className="text-2xl font-bold text-gray-800">অর্ডার ম্যানেজমেন্ট</h2>
            <button 
              onClick={() => {
                setIsLoadingOrders(true);
                getDocs(collection(db, 'orders')).then(s => {
                  const o = s.docs.map(d => ({ id: d.id, ...d.data() }));
                  setOrders(o);
                  setIsLoadingOrders(false);
                }).catch(error => {
                  console.error("Admin Orders getDocs error:", error);
                  setIsLoadingOrders(false);
                });
              }}
              className="p-2 bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
              title="রিফ্রেশ করুন"
            >
              <Clock className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="অর্ডার আইডি, নাম বা মোবাইল..." 
                className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 outline-none text-sm"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>
            <select 
              className="px-4 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 outline-none text-sm font-bold text-gray-600"
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
            >
              <option value="All">সব অর্ডার</option>
              <option value="Pending">Pending (পেন্ডিং)</option>
              <option value="Confirmed">Confirmed (নিশ্চিত)</option>
              <option value="Processing">Processing (প্রক্রিয়াধীন)</option>
              <option value="Shipped">Shipped (পাঠানো হয়েছে)</option>
              <option value="Delivered">Delivered (ডেলিভার্ড)</option>
              <option value="Cancelled">Cancelled (বাতিল)</option>
            </select>
          </div>
        </div>

        <div className="space-y-6">
          {isLoadingOrders ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[40px] border border-gray-100">
              <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
              <p className="text-gray-400">অর্ডার লোড হচ্ছে...</p>
            </div>
          ) : filteredOrders.length > 0 ? (
            filteredOrders.map((order) => (
              <motion.div 
                layout
                key={order.id} 
                className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 space-y-6 group hover:shadow-2xl transition-all"
              >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                      <ShoppingCart className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-black text-lg text-gray-800">{order.customerName}</p>
                        {order.isFromSavedProfile && (
                          <span className="bg-blue-100 text-blue-600 text-[8px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-1">
                            <ShieldCheck className="w-2 h-2" /> প্রোফাইল থেকে
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-400">
                        {order.mobile} 
                        {order.userEmail && <span className="mx-1">• {order.userEmail}</span>}
                        • অর্ডার #{toBanglaNumber(order.id.slice(-6).toUpperCase())}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">স্ট্যাটাস:</label>
                    <select
                      value={['পেন্ডিং', 'নিশ্চিত', 'প্রক্রিয়াধীন', 'পাঠানো হয়েছে', 'ডেলিভার্ড', 'বাতিল'].includes(order.status) ? {
                        'পেন্ডিং': 'Pending',
                        'নিশ্চিত': 'Confirmed',
                        'প্রক্রিয়াধীন': 'Processing',
                        'পাঠানো হয়েছে': 'Shipped',
                        'ডেলিভার্ড': 'Delivered',
                        'বাতিল': 'Cancelled'
                      }[order.status as string] : order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-[10px] font-bold outline-none border transition-all",
                        order.status === 'Pending' || order.status === 'পেন্ডিং' ? "bg-orange-50 text-orange-600 border-orange-200" :
                        order.status === 'Confirmed' || order.status === 'নিশ্চিত' ? "bg-blue-50 text-blue-600 border-blue-200" :
                        order.status === 'Processing' || order.status === 'প্রক্রিয়াধীন' ? "bg-purple-50 text-purple-600 border-purple-200" :
                        order.status === 'Shipped' || order.status === 'পাঠানো হয়েছে' ? "bg-cyan-50 text-cyan-600 border-cyan-200" :
                        order.status === 'Delivered' || order.status === 'ডেলিভার্ড' ? "bg-green-50 text-green-600 border-green-200" :
                        order.status === 'Cancelled' || order.status === 'বাতিল' ? "bg-red-50 text-red-600 border-red-200" :
                        "bg-gray-50 text-gray-600 border-gray-200"
                      )}
                    >
                      <option value="Pending">Pending (পেন্ডিং)</option>
                      <option value="Confirmed">Confirmed (নিশ্চিত)</option>
                      <option value="Processing">Processing (প্রক্রিয়াধীন)</option>
                      <option value="Shipped">Shipped (পাঠানো হয়েছে)</option>
                      <option value="Delivered">Delivered (ডেলিভার্ড)</option>
                      <option value="Cancelled">Cancelled (বাতিল)</option>
                    </select>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-3xl p-6 space-y-4">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">অর্ডারকৃত আইটেমসমূহ</p>
                  {order.items?.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center gap-4 bg-white p-3 rounded-2xl border border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                          <img 
                            src={item.productImage || 'https://picsum.photos/seed/product/400/400'} 
                            className="w-full h-full object-cover" 
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">{item.productName}</p>
                          <p className="text-[10px] text-gray-400">মূল্য: {formatPrice(item.productPrice)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-primary">x{toBanglaNumber(item.quantity)}</p>
                        <p className="text-[10px] font-bold text-gray-800">{formatPrice(item.productPrice * item.quantity)}</p>
                      </div>
                    </div>
                  ))}
                  {order.note && (
                    <div className="mt-4 p-3 bg-white rounded-xl border border-gray-100">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">নোট:</p>
                      <p className="text-xs text-gray-600 italic">"{order.note}"</p>
                    </div>
                  )}
                  <div className="border-t border-gray-200 mt-4 pt-4 flex justify-between items-center">
                    <span className="font-bold text-gray-400">সর্বমোট</span>
                    <span className="font-black text-2xl text-primary">{formatPrice(order.total)}</span>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-gray-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    <span>{order.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>অর্ডার তারিখ: {new Date(order.createdAt).toLocaleDateString('bn-BD')}</span>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-20 bg-white rounded-[40px] border border-dashed border-gray-200">
              <ShoppingCart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <p className="text-gray-400">কোনো অর্ডার পাওয়া যায়নি</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUsers = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">ইউজার ম্যানেজমেন্ট</h2>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="নাম বা মোবাইল নাম্বার দিয়ে খুঁজুন..." 
            className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 outline-none text-sm"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.filter(u => 
          u.name?.toLowerCase().includes(userSearch.toLowerCase()) || 
          u.mobile?.includes(userSearch)
        ).map((user) => (
          <div key={user.id} className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 flex flex-col items-center text-center group hover:shadow-2xl transition-all">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-3xl flex items-center justify-center text-white text-3xl font-black mb-4 shadow-xl">
              {user.name?.charAt(0) || 'U'}
            </div>
            <h4 className="font-black text-lg text-gray-800">{user.name}</h4>
            <p className="text-primary font-bold text-sm mb-2">{user.mobile}</p>
            
            {/* Display User Addresses */}
            <div className="w-full mt-2 mb-4 text-left space-y-2">
              <p className="text-[10px] font-bold text-gray-400 uppercase px-2">ঠিকানাসমূহ:</p>
              <div className="max-h-24 overflow-y-auto space-y-1 px-1">
                {user.addresses && user.addresses.length > 0 ? (
                  user.addresses.map((addr: any, idx: number) => (
                    <div key={idx} className="bg-gray-50 p-2 rounded-xl border border-gray-100 flex items-start gap-2">
                      <MapPin className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-gray-700">{addr.label}</p>
                        <p className="text-[9px] text-gray-500 leading-tight">{addr.fullAddress}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[10px] text-gray-400 italic px-2">কোনো ঠিকানা নেই</p>
                )}
              </div>
            </div>

            <p className="text-xs text-gray-400 mb-6 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              জয়েন করেছেন: {new Date(user.createdAt).toLocaleDateString('bn-BD')}
            </p>
            <div className="w-full flex gap-3">
              <button 
                onClick={() => toggleUserBlock(user.id, user.isBlocked)}
                className={cn(
                  "flex-1 py-3 rounded-2xl font-bold text-xs transition-all",
                  user.isBlocked 
                    ? "bg-green-50 text-green-600 hover:bg-green-600 hover:text-white" 
                    : "bg-red-50 text-red-500 hover:bg-red-500 hover:text-white"
                )}
              >
                {user.isBlocked ? 'আনব্লক করুন' : 'ব্লক করুন'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPromotions = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">প্রমোশন ম্যানেজমেন্ট</h2>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-8">নতুন প্রমোশন তৈরি করুন</h3>
        <form onSubmit={handleCreatePromotion} className="space-y-6">
          <input type="text" placeholder="প্রমোশনের শিরোনাম" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.title} onChange={e => setNewPromotion({...newPromotion, title: e.target.value})} required />
          <textarea placeholder="বিবরণ" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.description} onChange={e => setNewPromotion({...newPromotion, description: e.target.value})} required />
          <div className="grid grid-cols-2 gap-4">
            <input type="number" placeholder="ডিসকাউন্ট (%)" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.discount} onChange={e => setNewPromotion({...newPromotion, discount: e.target.value})} required />
            <input type="text" placeholder="প্রোডাক্ট আইডি" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.productId} onChange={e => setNewPromotion({...newPromotion, productId: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input type="date" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.startDate} onChange={e => setNewPromotion({...newPromotion, startDate: e.target.value})} required />
            <input type="date" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newPromotion.endDate} onChange={e => setNewPromotion({...newPromotion, endDate: e.target.value})} required />
          </div>
          <button type="submit" className="w-full py-5 bg-primary text-white rounded-3xl font-bold text-lg shadow-xl shadow-primary/30 hover:scale-[1.02] transition-transform">
            প্রমোশন তৈরি করুন
          </button>
        </form>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-8">প্রমোশন লিস্ট</h3>
        <div className="space-y-4">
          {promotions.map((p) => (
            <div key={p.id} className="p-4 bg-gray-50 rounded-2xl flex justify-between items-center">
              <div>
                <p className="font-bold text-gray-800">{p.title}</p>
                <p className="text-xs text-gray-500">{p.description}</p>
              </div>
              <span className="text-primary font-bold">{p.discount}% ছাড়</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderBulkMessages = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">বাল্ক মেসেজ</h2>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-8">নতুন বাল্ক মেসেজ পাঠান</h3>
        <form onSubmit={handleCreateBulkMessage} className="space-y-6">
          <input type="text" placeholder="মেসেজের শিরোনাম" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newBulkMessage.title} onChange={e => setNewBulkMessage({...newBulkMessage, title: e.target.value})} required />
          <textarea placeholder="মেসেজ" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100" value={newBulkMessage.message} onChange={e => setNewBulkMessage({...newBulkMessage, message: e.target.value})} required />
          <button type="submit" className="w-full py-5 bg-primary text-white rounded-3xl font-bold text-lg shadow-xl shadow-primary/30 hover:scale-[1.02] transition-transform">
            মেসেজ পাঠান
          </button>
        </form>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-8">মেসেজ হিস্ট্রি</h3>
        <div className="space-y-4">
          {bulkMessages.map((m) => (
            <div key={m.id} className="p-4 bg-gray-50 rounded-2xl flex justify-between items-center">
              <div>
                <p className="font-bold text-gray-800">{m.title}</p>
                <p className="text-xs text-gray-500">{m.message}</p>
              </div>
              <span className="text-gray-400 text-xs">{new Date(m.createdAt).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderOffers = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">অফার ক্যাম্পেইন</h2>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <p className="text-gray-500">অফার ক্যাম্পেইন তৈরির ফর্ম এখানে যুক্ত হবে।</p>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">নোটিফিকেশন</h2>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-8">নতুন নোটিফিকেশন পাঠান</h3>
        <form onSubmit={handleCreateNotif} className="space-y-6">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">শিরোনাম</label>
            <input 
              type="text" 
              placeholder="যেমন: নতুন অফার! ৫০% ছাড়" 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
              value={newNotif.title}
              onChange={e => setNewNotif({...newNotif, title: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">মেসেজ</label>
            <textarea 
              placeholder="নোটিফিকেশনের বিস্তারিত মেসেজ লিখুন..." 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-32 focus:ring-2 focus:ring-primary/20"
              value={newNotif.message}
              onChange={e => setNewNotif({...newNotif, message: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">টাইপ</label>
            <select 
              className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
              value={newNotif.type}
              onChange={e => setNewNotif({...newNotif, type: e.target.value})}
            >
              <option value="সাধারণ">সাধারণ</option>
              <option value="অফার">অফার</option>
              <option value="জরুরি">জরুরি</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">বাটন টেক্সট (ঐচ্ছিক)</label>
              <input 
                type="text" 
                placeholder="যেমন: এখনই কিনুন / বিস্তারিত দেখুন" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                value={newNotif.buttonText}
                onChange={e => setNewNotif({...newNotif, buttonText: e.target.value})}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">বাটন লিংক (ঐচ্ছিক)</label>
              <input 
                type="text" 
                placeholder="যেমন: /offers বা /products" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                value={newNotif.buttonLink}
                onChange={e => setNewNotif({...newNotif, buttonLink: e.target.value})}
              />
            </div>
          </div>
          <button type="submit" className="w-full py-5 bg-primary text-white rounded-3xl font-bold text-lg shadow-xl shadow-primary/30 flex items-center justify-center gap-3 hover:scale-[1.02] transition-transform">
            <Bell className="w-6 h-6" /> নোটিফিকেশন পাঠান
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold mb-4">আগের নোটিফিকেশনসমূহ</h3>
        <div className="space-y-2">
          {notifications.map((n) => (
            <div 
              key={n.id} 
              onClick={() => {
                if (n.type === 'admin_order') {
                  setActiveTab('orders');
                }
              }}
              className={cn(
                "p-3 bg-gray-50 rounded-xl flex justify-between items-center gap-3 transition-all",
                n.type === 'admin_order' ? "cursor-pointer hover:bg-primary/5 border border-transparent hover:border-primary/20" : ""
              )}
            >
              <div className="overflow-hidden flex items-center gap-3">
                {n.type === 'admin_order' && (
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary shrink-0">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                )}
                <div className="overflow-hidden">
                  <h4 className="font-bold text-sm text-gray-800 truncate">{n.title}</h4>
                  <p className="text-xs text-gray-500 truncate">{n.message}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[9px] px-2 py-1 bg-white rounded-lg font-bold text-primary shadow-sm mb-1 inline-block">
                  {n.type}
                </span>
                <p className="text-[9px] text-gray-400">{new Date(n.createdAt).toLocaleDateString('bn-BD')}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderTheme = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-2xl font-bold text-gray-800">থিম / কালার সেটিংস</h2>
        </div>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-8">
        {[
          { label: 'প্রাইমারি কালার', key: 'primaryColor', desc: 'বাটন এবং হাইলাইটের জন্য' },
          { label: 'সেকেন্ডারি কালার', key: 'secondaryColor', desc: 'হেডার এবং কার্ডের জন্য' },
          { label: 'হেডার কালার', key: 'headerColor', desc: 'উপরের নেভিগেশন বারের জন্য' },
          { label: 'বাটন কালার', key: 'buttonColor', desc: 'অ্যাকশন বাটনের জন্য' },
          { label: 'কার্ড কালার', key: 'cardColor', desc: 'কন্টেন্ট কার্ডের জন্য' },
          { label: 'ব্যাকগ্রাউন্ড কালার', key: 'bgColor', desc: 'পুরো সাইটের ব্যাকগ্রাউন্ড' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between p-6 bg-gray-50 rounded-3xl border border-gray-100">
            <div>
              <p className="font-bold text-gray-800">{item.label}</p>
              <p className="text-[10px] text-gray-400">{item.desc}</p>
            </div>
            <input 
              type="color" 
              className="w-14 h-14 rounded-2xl border-none cursor-pointer shadow-lg"
              value={themeSettings[item.key] || '#000000'}
              onChange={(e) => updateTheme(item.key, e.target.value)}
            />
          </div>
        ))}
        <div className="md:col-span-2 pt-6">
          <button 
            type="button"
            onClick={saveThemeSettings}
            className="w-full py-5 bg-primary text-white rounded-3xl font-bold text-lg shadow-xl shadow-primary/30 flex items-center justify-center gap-3"
          >
            <Save className="w-6 h-6" /> থিম সেটিংস সেভ করুন
          </button>
        </div>
      </div>
    </div>
  );

  const renderSiteSettings = () => (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <button 
          onClick={() => setActiveTab('dashboard')} 
          className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h2 className="text-2xl font-bold text-gray-800">সাইট সেটিংস</h2>
      </div>
      <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
        <form className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">সাইটের নাম</label>
              <input 
                type="text" 
                placeholder="যেমন: আমার ই-কমার্স" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                value={siteSettings.siteName || ''}
                onChange={e => updateSiteSettings('siteName', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">সাপোর্ট নাম্বার</label>
              <input 
                type="text" 
                placeholder="যেমন: 01xxxxxxxxx" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                value={siteSettings.supportNumber || ''}
                onChange={e => updateSiteSettings('supportNumber', e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">ব্যানার টেক্সট</label>
              <input 
                type="text" 
                placeholder="যেমন: ঈদ উপলক্ষে সকল পণ্যে ৫০% ছাড়!" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                value={siteSettings.bannerText || ''}
                onChange={e => updateSiteSettings('bannerText', e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">যোগাযোগের ঠিকানা</label>
              <textarea 
                placeholder="আপনার অফিসের বা দোকানের ঠিকানা" 
                className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-24 focus:ring-2 focus:ring-primary/20"
                value={siteSettings.contactInfo || ''}
                onChange={e => updateSiteSettings('contactInfo', e.target.value)}
              />
            </div>
          </div>
          <button 
            type="button" 
            onClick={saveSiteSettings}
            className="w-full py-5 bg-secondary text-white rounded-3xl font-bold text-lg shadow-xl shadow-secondary/30 flex items-center justify-center gap-3"
          >
            <Save className="w-6 h-6" /> সাইট সেটিংস সেভ করুন
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white p-6 sticky top-0 z-[60] shadow-sm flex justify-between items-center border-b border-gray-100">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-secondary rounded-2xl flex items-center justify-center text-white shadow-lg shadow-secondary/30">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-black text-secondary leading-none">অ্যাডমিন প্যানেল</h1>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">ম্যানেজমেন্ট ড্যাশবোর্ড</p>
          </div>
        </div>
        <button 
          onClick={() => setShowMenu(!showMenu)}
          className="p-3 bg-gray-50 rounded-2xl text-secondary hover:bg-secondary hover:text-white transition-all"
        >
          {showMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Menu Overlay */}
      <AnimatePresence>
        {showMenu && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMenu(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-80 bg-white z-[80] shadow-2xl flex flex-col"
            >
              <div className="p-10 flex flex-col h-full">
                <div className="flex justify-between items-center mb-12">
                  <h3 className="text-2xl font-black text-secondary">মেনু</h3>
                  <button onClick={() => setShowMenu(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
                </div>
                <nav className="flex-1 space-y-2">
                  {menuItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => { setActiveTab(item.id); setShowMenu(false); }}
                      className={cn(
                        "w-full p-5 rounded-3xl flex items-center gap-4 font-bold transition-all",
                        activeTab === item.id 
                          ? "bg-primary text-white shadow-xl shadow-primary/30 scale-[1.02]" 
                          : "text-gray-400 hover:bg-gray-50 hover:text-secondary"
                      )}
                    >
                      <item.icon className="w-6 h-6" />
                      {item.label}
                    </button>
                  ))}
                </nav>
                <button 
                  onClick={() => {
                    logoutAdmin();
                    auth.signOut();
                  }}
                  className="mt-auto w-full p-5 bg-red-50 text-red-500 rounded-3xl flex items-center gap-4 font-bold hover:bg-red-500 hover:text-white transition-all"
                >
                  <LogOut className="w-6 h-6" /> লগআউট
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-12 max-w-7xl mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'products' && renderProducts()}
            {activeTab === 'orders' && renderOrders()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'promotions' && renderPromotions()}
            {activeTab === 'bulkMessages' && renderBulkMessages()}
            {activeTab === 'offers' && renderOffers()}
            {activeTab === 'notifications' && renderNotifications()}
            {activeTab === 'theme' && renderTheme()}
            {activeTab === 'settings' && renderSiteSettings()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
