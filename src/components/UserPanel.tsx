import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, doc, updateDoc, getDocs, where, limit } from 'firebase/firestore';
import { ref, onValue } from 'firebase/database';
import { db, auth, rtdb } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  ShoppingCart, 
  Bell, 
  User as UserIcon, 
  Menu, 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  Star,
  Package,
  LogOut,
  ArrowLeft,
  Search,
  Check,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { toBanglaNumber, formatPrice, cn } from '../utils';
import ProfileDashboard from './profile/ProfileDashboard';
import AuthScreen from './AuthScreen';

// --- Sub-components ---

const CategoryList = ({ selectedCategory, onSelectCategory }: any) => {
  const categories = [
    'সব', 'ইলেকট্রনিক্স', 'ফ্যাশন', 'ঘর সাজানো', 'সৌন্দর্য', 'খাদ্য', 
    'মোবাইল', 'ল্যাপটপ', 'ঘড়ি', 'জুতা', 'ব্যাগ', 'চশমা', 'বই', 'খেলনা'
  ];

  return (
    <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
      {categories.map((cat, i) => (
        <button 
          key={i} 
          onClick={() => onSelectCategory(cat === 'সব' ? '' : cat)}
          className={cn(
            "px-4 py-2 rounded-full border shadow-sm text-xs font-medium whitespace-nowrap transition-colors",
            (selectedCategory === cat || (cat === 'সব' && !selectedCategory))
              ? "bg-primary text-white border-primary" 
              : "bg-white text-gray-600 border-gray-100 hover:bg-primary/10"
          )}
        >
          {cat}
        </button>
      ))}
    </div>
  );
};

const ProductCard = ({ product, onClick }: any) => {
  const offerPrice = product.discount 
    ? product.productPrice - (product.productPrice * product.discount / 100)
    : product.productPrice;

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white rounded-[2px] p-3 shadow-sm border border-gray-100 flex flex-col gap-2"
    >
      <div className="relative aspect-square rounded-[2px] overflow-hidden bg-gray-50 cursor-pointer" onClick={onClick}>
        <img src={product.productImage} className="w-full h-full object-cover" alt={product.productName} referrerPolicy="no-referrer" />
        {product.discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-[2px]">
            -{toBanglaNumber(product.discount)}%
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 flex-1">
        <h3 className="text-xs font-bold text-gray-800 line-clamp-1">{product.productName}</h3>
        <div className="flex flex-col mt-auto">
          {product.discount > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-primary">{formatPrice(offerPrice)}</span>
              <span className="text-[10px] text-gray-400 line-through">{formatPrice(product.productPrice)}</span>
            </div>
          ) : (
            <span className="text-sm font-bold text-primary">{formatPrice(product.productPrice)}</span>
          )}
        </div>
        <button 
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          className="mt-2 w-full bg-primary text-white py-2 rounded-[2px] text-xs font-bold hover:bg-primary/90 transition-colors"
        >
          এখনই কিনুন
        </button>
      </div>
    </motion.div>
  );
};

// --- Main User Panel ---

export default function UserPanel() {
  const { user, userData, logoutAdmin } = useAuth();
  const { showToast } = useToast();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [useSavedInfo, setUseSavedInfo] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [checkoutData, setCheckoutData] = useState({ name: '', mobile: '', address: '', note: '' });
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderId, setLastOrderId] = useState('');
  const [profileData, setProfileData] = useState({ name: '', address: '' });
  const [orders, setOrders] = useState<any[]>([]);
  const [showProfileUpdate, setShowProfileUpdate] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const hasProfileInfo = userData?.name && userData?.mobile && userData?.addresses && userData.addresses.length > 0;

  useEffect(() => {
    if (showCheckout && hasProfileInfo) {
      setUseSavedInfo(true);
      if (userData.addresses.length > 0) {
        setSelectedAddressId(userData.addresses[0].id);
      }
    } else if (showCheckout && !hasProfileInfo) {
      setUseSavedInfo(false);
      setCheckoutData({
        ...checkoutData,
        name: userData?.name || '',
        mobile: userData?.mobile || '',
        address: userData?.address || ''
      });
    }
  }, [showCheckout, userData]);

  const checkAuth = (action: () => void) => {
    if (!user) {
      setPendingAction(() => action);
      setShowAuthModal(true);
      return false;
    }
    action();
    return true;
  };

  useEffect(() => {
    if (userData) {
      setProfileData({
        name: userData.name || '',
        address: userData.address || ''
      });
    }
  }, [userData]);

  useEffect(() => {
    const unsubProducts = onValue(ref(rtdb, 'products'), (snapshot) => {
      const data = snapshot.val();
      setProducts(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : []);
    }, (error) => {
      console.error("Products RTDB error:", error);
    });

    let unsubNotifs = () => {};
    if (userData?.uid) {
      unsubNotifs = onSnapshot(query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(10)), (s) => {
        setNotifications(s.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (error) => {
        console.error("Notifications Firestore error:", error);
      });
    }

    let unsubOrders = () => {};
    if (userData?.uid) {
      unsubOrders = onSnapshot(query(collection(db, 'orders'), where('userId', '==', userData.uid)), (s) => {
        setOrders(s.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (error) => {
        console.error("Orders Firestore error:", error);
      });
    }

    return () => { unsubProducts(); unsubNotifs(); unsubOrders(); };
  }, [userData]);

  const addToCart = (product: any) => {
    if (!checkAuth(() => {
      const existing = cart.find(item => item.id === product.id);
      if (existing) {
        setCart(cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
      } else {
        setCart([...cart, { ...product, quantity: 1 }]);
      }
      showToast('কার্টে যোগ করা হয়েছে!');
    })) return;
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
    showToast('কার্ট থেকে সরানো হয়েছে', 'error');
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.productPrice * item.quantity), 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkAuth(() => {})) return;
    console.log("Starting checkout process...", { cartCount: cart.length, hasUserData: !!userData, hasUser: !!auth.currentUser });
    if (cart.length === 0) return;
    if (!userData && !auth.currentUser) {
      showToast('অর্ডার করতে লগইন করুন', 'error');
      return;
    }
    
    setIsCheckingOut(true);
    try {
      const currentUid = userData?.uid || auth.currentUser?.uid;
      const currentName = userData?.name || checkoutData.name || 'Anonymous';
      const currentEmail = userData?.email || auth.currentUser?.email || '';
      
      let finalName = checkoutData.name || currentName;
      let finalMobile = checkoutData.mobile;
      let finalAddress = checkoutData.address;

      if (useSavedInfo && userData && userData.addresses) {
        finalName = userData.name;
        finalMobile = userData.mobile;
        const selectedAddr = userData.addresses.find((a: any) => a.id === selectedAddressId) || userData.addresses[0];
        if (selectedAddr) {
          finalAddress = `${selectedAddr.label}: ${selectedAddr.fullAddress}`;
        }
      }

      if (!finalName || !finalMobile || !finalAddress) {
        showToast('সবগুলো তথ্য সঠিকভাবে পূরণ করুন', 'error');
        setIsCheckingOut(false);
        return;
      }

      const orderData = {
        userId: currentUid,
        userName: currentName,
        userEmail: currentEmail,
        userPhone: finalMobile,
        customerName: finalName,
        mobile: finalMobile,
        address: finalAddress,
        deliveryName: finalName,
        deliveryPhone: finalMobile,
        deliveryAddress: finalAddress,
        note: checkoutData.note,
        optionalNote: checkoutData.note,
        items: cart.map(item => ({
          id: item.id,
          productId: item.id,
          productName: item.productName,
          productPrice: item.productPrice,
          unitPrice: item.productPrice,
          productImage: item.productImage || 'https://picsum.photos/seed/product/400/400',
          quantity: item.quantity,
          totalPrice: item.productPrice * item.quantity
        })),
        total: cartTotal + 60,
        paymentMethod: 'Cash on Delivery',
        status: 'Pending',
        orderStatus: 'Pending',
        isFromSavedProfile: useSavedInfo,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log("Submitting order to Firestore:", orderData);
      const orderRef = await addDoc(collection(db, 'orders'), orderData);
      console.log("Order created with ID:", orderRef.id);
      setLastOrderId(orderRef.id);
      
      try {
        // Update with orderId
        await updateDoc(doc(db, 'orders', orderRef.id), {
          orderId: orderRef.id
        });
      } catch (updateErr) {
        console.warn("Failed to update orderId, but order was created:", updateErr);
      }

      // Save user profile info if it's missing
      if (!useSavedInfo && currentUid) {
        try {
          const updateData: any = {};
          if (!userData?.name || userData.name !== finalName) updateData.name = finalName;
          if (!userData?.mobile || userData.mobile !== finalMobile) updateData.mobile = finalMobile;
          
          if (!userData?.addresses || userData.addresses.length === 0) {
            updateData.addresses = [{
              id: Date.now().toString(),
              label: 'বাসা',
              fullAddress: finalAddress,
              isDefault: true
            }];
          }

          if (Object.keys(updateData).length > 0) {
            await updateDoc(doc(db, 'users', currentUid), updateData);
            console.log("User profile updated with checkout info");
          }
        } catch (profileErr) {
          console.warn("Failed to update user profile:", profileErr);
        }
      }
      
      try {
        // Add Admin Notification
        await addDoc(collection(db, 'notifications'), {
          title: 'নতুন অর্ডার এসেছে',
          message: `${finalName} একটি নতুন অর্ডার প্লেস করেছেন। মোট মূল্য: ${formatPrice(cartTotal + 60)}`,
          type: 'admin_order',
          orderId: orderRef.id,
          createdAt: new Date().toISOString()
        });
      } catch (notifErr) {
        console.warn("Failed to create admin notification:", notifErr);
      }

      setCart([]);
      setOrderSuccess(true);
      showToast('অর্ডার সফলভাবে সম্পন্ন হয়েছে!', 'success');

    } catch (err) {
      console.error("Checkout Error:", err);
      showToast('অর্ডার করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'error');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleTabChange = (id: string) => {
    if (id === 'home') {
      setActiveTab(id);
    } else {
      checkAuth(() => setActiveTab(id));
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.productName?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const matchesCategory = selectedCategory ? p.category === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const renderHome = () => (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input 
          type="text" 
          placeholder="প্রোডাক্ট খুঁজুন..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white rounded-xl shadow-sm border border-gray-100 outline-none focus:ring-2 focus:ring-primary/20 text-xs"
        />
      </div>

      <CategoryList selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

      <section>
        <div className="grid grid-cols-2 gap-2">
          {filteredProducts.map((p) => (
            <ProductCard 
              key={p.id} 
              product={p} 
              onClick={() => setSelectedProduct(p)}
            />
          ))}
        </div>
        {filteredProducts.length === 0 && (
          <div className="text-center py-8 bg-white rounded-xl border border-dashed border-gray-200">
            <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">কোনো পণ্য পাওয়া যায়নি</p>
          </div>
        )}
      </section>
    </div>
  );

  const renderCart = () => (
    <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-lg font-bold">আপনার কার্ট</h2>
      <div className="space-y-2">
        {cart.map((item) => (
          <div key={item.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex gap-3 items-center">
            <img src={item.productImage} className="w-16 h-16 rounded-lg object-cover" alt="" />
            <div className="flex-1">
              <h4 className="font-bold text-xs line-clamp-1">{item.productName}</h4>
              <p className="text-primary font-bold text-xs">{formatPrice(item.productPrice)}</p>
              <div className="flex items-center gap-2 mt-1">
                <button onClick={() => updateQuantity(item.id, -1)} className="p-1 bg-gray-100 rounded-md"><Minus className="w-3 h-3" /></button>
                <span className="font-bold text-xs">{toBanglaNumber(item.quantity)}</span>
                <button onClick={() => updateQuantity(item.id, 1)} className="p-1 bg-gray-100 rounded-md"><Plus className="w-3 h-3" /></button>
              </div>
            </div>
            <button onClick={() => removeFromCart(item.id)} className="text-red-400 p-2"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {cart.length === 0 && (
          <div className="text-center py-12">
            <ShoppingCart className="w-12 h-12 text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">আপনার কার্ট খালি</p>
            <button onClick={() => setActiveTab('home')} className="mt-2 text-primary font-bold text-xs">কেনাকাটা শুরু করুন</button>
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex justify-between items-center text-gray-500 text-xs">
            <span>সাবটোটাল</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="flex justify-between items-center text-gray-500 text-xs">
            <span>ডেলিভারি চার্জ</span>
            <span>{formatPrice(60)}</span>
          </div>
          <div className="border-t border-gray-50 pt-3 flex justify-between items-center font-bold text-sm">
            <span>মোট</span>
            <span className="text-primary">{formatPrice(cartTotal + 60)}</span>
          </div>
          <button 
            onClick={() => setShowCheckout(true)}
            className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-sm shadow-primary/30 active:scale-95 transition-transform text-xs"
          >
            অর্ডার কনফার্ম করুন
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      <AnimatePresence>
        {showCheckout && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto shadow-xl"
            >
              {orderSuccess ? (
                <div className="py-12 text-center space-y-6 animate-in zoom-in duration-500">
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <ShieldCheck className="w-12 h-12" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-gray-800">অর্ডার সফল হয়েছে!</h3>
                    <p className="text-sm text-gray-500">আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।</p>
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest">অর্ডার আইডি: #{lastOrderId.slice(-6).toUpperCase()}</p>
                  </div>
                  <div className="pt-4">
                    <button 
                      onClick={() => {
                        setShowCheckout(false);
                        setOrderSuccess(false);
                        setActiveTab('profile');
                      }}
                      className="w-full py-4 bg-gray-800 text-white rounded-2xl font-bold shadow-lg active:scale-95 transition-transform"
                    >
                      অর্ডার লিস্ট দেখুন
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">ডেলিভারি তথ্য</h3>
                    <button onClick={() => setShowCheckout(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-4 h-4" /></button>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-4">
                    {hasProfileInfo && (
                      <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <div className="relative flex items-center justify-center">
                            <input 
                              type="checkbox" 
                              checked={useSavedInfo}
                              onChange={(e) => setUseSavedInfo(e.target.checked)}
                              className="peer appearance-none w-5 h-5 border-2 border-primary rounded-md checked:bg-primary transition-all"
                            />
                            <Check className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                          </div>
                          <span className="text-xs font-bold text-gray-700">Saved address use করুন</span>
                        </label>

                        {useSavedInfo && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="space-y-4 pt-4 border-t border-primary/10"
                          >
                            <div className="flex flex-col gap-1">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">নাম ও মোবাইল</p>
                              <p className="text-xs font-black text-gray-800">{userData.name} • {userData.mobile}</p>
                            </div>
                            <div className="flex flex-col gap-2">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">ঠিকানা নির্বাচন করুন</p>
                              <div className="grid grid-cols-1 gap-2">
                                {userData.addresses.map((addr: any) => (
                                  <button
                                    key={addr.id}
                                    type="button"
                                    onClick={() => setSelectedAddressId(addr.id)}
                                    className={cn(
                                      "p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3",
                                      selectedAddressId === addr.id 
                                        ? "bg-white border-primary shadow-md ring-2 ring-primary/10" 
                                        : "bg-gray-50 border-gray-100 opacity-60 hover:opacity-100"
                                    )}
                                  >
                                    <div className="flex-1 overflow-hidden">
                                      <span className="text-[10px] font-black text-primary uppercase block mb-0.5">{addr.label}</span>
                                      <p className="text-xs text-gray-700 font-medium truncate">{addr.fullAddress}</p>
                                    </div>
                                    <div className={cn(
                                      "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
                                      selectedAddressId === addr.id ? "border-primary bg-primary text-white" : "border-gray-200"
                                    )}>
                                      {selectedAddressId === addr.id && <Check className="w-3 h-3" />}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    )}

                    {(!useSavedInfo || !hasProfileInfo) && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">আপনার নাম</label>
                          <input 
                            type="text" 
                            placeholder="আপনার নাম লিখুন"
                            required
                            className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 text-xs focus:ring-2 focus:ring-primary/20"
                            value={checkoutData.name}
                            onChange={e => setCheckoutData({...checkoutData, name: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">মোবাইল নাম্বার</label>
                          <input 
                            type="tel" 
                            placeholder="আপনার মোবাইল নাম্বার"
                            required
                            className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 text-xs focus:ring-2 focus:ring-primary/20"
                            value={checkoutData.mobile}
                            onChange={e => setCheckoutData({...checkoutData, mobile: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">ডেলিভারি ঠিকানা</label>
                          <textarea 
                            placeholder="আপনার সম্পূর্ণ ঠিকানা লিখুন (বাড়ি নং, রাস্তা, এলাকা)" 
                            required
                            className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-24 focus:ring-2 focus:ring-primary/20 text-xs"
                            value={checkoutData.address}
                            onChange={e => setCheckoutData({...checkoutData, address: e.target.value})}
                          />
                        </div>
                      </motion.div>
                    )}

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">অতিরিক্ত নোট (ঐচ্ছিক)</label>
                      <input 
                        type="text" 
                        placeholder="যেমন: কলিং বেল বাজাবেন" 
                        className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20 text-xs"
                        value={checkoutData.note}
                        onChange={e => setCheckoutData({...checkoutData, note: e.target.value})}
                      />
                    </div>

                    <div className="pt-4">
                      <button disabled={isCheckingOut} type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2 disabled:opacity-50">
                        {isCheckingOut ? (
                          <><Loader2 className="w-5 h-5 animate-spin" /> অপেক্ষা করুন...</>
                        ) : (
                          <><Check className="w-5 h-5" /> অর্ডার প্লেস করুন</>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderProfile = () => (
    <ProfileDashboard userData={userData} />
  );

  const renderNotifications = () => (
    <div className="space-y-4 animate-in fade-in duration-500">
      <h2 className="text-xl font-bold text-gray-800 mb-4">নোটিফিকেশন</h2>
      <div className="space-y-2">
        {notifications.map((notif) => (
          <div key={notif.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-sm truncate">{notif.title}</h4>
                <p className="text-xs text-gray-500 truncate">{notif.message}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[9px] text-gray-400 mb-1">{new Date(notif.createdAt).toLocaleDateString('bn-BD')}</p>
              {notif.buttonText && (
                <button 
                  onClick={() => { if (notif.buttonLink) window.location.href = notif.buttonLink; }}
                  className="px-3 py-1 bg-primary text-white rounded-lg text-[10px] font-bold shadow-sm"
                >
                  {notif.buttonText}
                </button>
              )}
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="text-center py-8 bg-white rounded-xl border border-gray-100">
            <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">কোনো নোটিফিকেশন নেই</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-3xl overflow-hidden relative"
            >
              <button 
                onClick={() => setShowAuthModal(false)}
                className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full z-10"
              >
                <X className="w-4 h-4" />
              </button>
              <AuthScreen onAuthSuccess={() => {
                setShowAuthModal(false);
                if (pendingAction) {
                  pendingAction();
                  setPendingAction(null);
                }
              }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md p-6 sticky top-0 z-40 flex justify-between items-center border-b border-gray-100">
        <div className="flex items-center gap-3">
          <img src="/Media/icon.jpeg" alt="Logo" className="w-10 h-10 object-cover rounded-[50px] border border-blue-500" onError={(e) => { (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/logo/100/100'; }} />
          <div className="flex flex-col">
            <h1 className="text-xs font-bold text-secondary">REK RADIANT TRADERS</h1>
            <p className="text-[10px] text-gray-500">০১৭১৫৮৩৬৮৯৭</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('notifications')} 
            className="p-2 text-gray-600 relative"
          >
            <Bell className="w-6 h-6" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                {toBanglaNumber(notifications.length)}
              </span>
            )}
          </button>
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-2 text-gray-600">
              <Menu className="w-6 h-6" />
            </button>
          
          <AnimatePresence>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)}></div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden"
                >
                  {[
                    { id: 'home', label: 'ড্যাশবোর্ড', icon: Home },
                    { id: 'cart', label: 'কার্ট', icon: ShoppingCart },
                    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell },
                    { id: 'profile', label: 'প্রোফাইল', icon: UserIcon },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => { handleTabChange(item.id); setShowMenu(false); }}
                      className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-700 font-medium border-b border-gray-50 last:border-none text-xs"
                    >
                      <item.icon className="w-4 h-4 text-primary" />
                      {item.label}
                    </button>
                  ))}
                  <button 
                    onClick={() => { 
                      auth.signOut(); 
                      logoutAdmin(); 
                      showToast('লগআউট সফল হয়েছে', 'success');
                    }}
                    className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-red-50 text-red-500 font-medium text-xs"
                  >
                    <LogOut className="w-4 h-4" /> লগআউট
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'cart' && renderCart()}
        {activeTab === 'profile' && renderProfile()}
        {activeTab === 'notifications' && renderNotifications()}
      </main>

      {/* Product Details Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-4">
                <button onClick={() => setSelectedProduct(null)} className="p-2 bg-gray-100 rounded-full"><ArrowLeft className="w-4 h-4" /></button>
                <h3 className="text-base font-bold">পণ্যের বিবরণ</h3>
                <button onClick={() => addToCart(selectedProduct)} className="p-2 bg-primary/10 text-primary rounded-full"><ShoppingCart className="w-4 h-4" /></button>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <img src={selectedProduct.productImage} className="w-full aspect-square object-cover rounded-xl shadow-md" alt="" />
                  {selectedProduct.discount > 0 && (
                    <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm">
                      -{toBanglaNumber(selectedProduct.discount)}% ছাড়
                    </span>
                  )}
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <h2 className="text-lg font-bold text-gray-800 leading-tight">{selectedProduct.productName}</h2>
                    <div className="flex items-center gap-1 bg-yellow-400/10 text-yellow-600 px-2 py-1 rounded-lg shrink-0">
                      <Star className="w-3 h-3 fill-yellow-400" />
                      <span className="text-[10px] font-bold">{toBanglaNumber(4.5)}</span>
                    </div>
                  </div>
                  <p className="text-primary font-medium text-[10px] bg-primary/10 inline-block px-2 py-0.5 rounded-lg">{selectedProduct.category}</p>
                </div>

                <div className="flex items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <div className="flex flex-col">
                    <span className="text-gray-500 text-[9px] mb-0.5">মূল্য</span>
                    <div className="flex items-end gap-2">
                      <span className="text-xl font-bold text-primary">
                        {formatPrice(selectedProduct.discount ? selectedProduct.productPrice - (selectedProduct.productPrice * selectedProduct.discount / 100) : selectedProduct.productPrice)}
                      </span>
                      {selectedProduct.discount > 0 && (
                        <span className="text-[10px] text-gray-400 line-through mb-0.5">
                          {formatPrice(selectedProduct.productPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bg-green-100 text-green-700 px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    স্টক আছে
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                    <div className="w-1 h-3 bg-primary rounded-full"></div>
                    বিবরণ
                  </h4>
                  <p className="text-gray-600 text-xs leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-100">
                    {selectedProduct.productDescription || 'কোনো বিবরণ দেওয়া নেই।'}
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => { 
                      checkAuth(() => {
                        addToCart(selectedProduct); 
                        setSelectedProduct(null); 
                      });
                    }}
                    className="flex-1 py-2.5 bg-secondary text-white rounded-xl font-bold active:scale-95 transition-transform flex items-center justify-center gap-2 shadow-sm text-xs"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    কার্টে যোগ করুন
                  </button>
                  <button 
                    onClick={() => { 
                      checkAuth(() => {
                        addToCart(selectedProduct); 
                        setActiveTab('cart'); 
                        setSelectedProduct(null); 
                      });
                    }}
                    className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold shadow-sm shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2 text-xs"
                  >
                    <Package className="w-4 h-4" />
                    এখনই কিনুন
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
