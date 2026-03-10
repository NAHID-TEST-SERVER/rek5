import React, { useState } from 'react';
import { MapPin, Plus, Trash2, X, Home, Briefcase, Map, Check, ArrowLeft } from 'lucide-react';
import { db } from '../../firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from '../../context/ToastContext';

export default function AddressManagement({ userData }: { userData: any }) {
  const { showToast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'বাসা',
    fullAddress: '',
    isDefault: false
  });

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData?.uid || !newAddress.fullAddress) return;

    setIsSubmitting(true);
    try {
      const addressToAdd = {
        ...newAddress,
        id: Date.now().toString()
      };

      await updateDoc(doc(db, 'users', userData.uid), {
        addresses: arrayUnion(addressToAdd)
      });

      setShowAddForm(false);
      setNewAddress({ label: 'বাসা', fullAddress: '', isDefault: false });
      showToast('ঠিকানা সফলভাবে যোগ করা হয়েছে!', 'success');
    } catch (error) {
      console.error("Error adding address:", error);
      showToast('ঠিকানা যোগ করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAddress = async (address: any) => {
    if (!userData?.uid) return;
    if (!confirm('আপনি কি এই ঠিকানাটি মুছে ফেলতে চান?')) return;

    try {
      await updateDoc(doc(db, 'users', userData.uid), {
        addresses: arrayRemove(address)
      });
      showToast('ঠিকানা মুছে ফেলা হয়েছে।', 'success');
    } catch (error) {
      console.error("Error deleting address:", error);
      showToast('ঠিকানা মুছতে সমস্যা হয়েছে।', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section as requested */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center space-y-3">
        <img 
          src="/Media/icon.jpeg" 
          alt="Logo" 
          className="w-16 h-16 object-cover rounded-full border-2 border-primary shadow-md" 
          onError={(e) => { (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/logo/100/100'; }} 
        />
        <div>
          <h2 className="text-lg font-black text-secondary uppercase tracking-tight">REK RADIANT TRADERS</h2>
          <p className="text-sm font-bold text-primary">০১৭১৫৮৩৬৮৯৭</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800">ঠিকানা ব্যবস্থাপনা</h3>
        {!showAddForm && (
          <button 
            onClick={() => setShowAddForm(true)}
            className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {showAddForm ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100 space-y-4"
          >
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold text-gray-700">নতুন ঠিকানা যোগ করুন</h4>
              <button onClick={() => setShowAddForm(false)} className="p-1 bg-gray-100 rounded-full">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleAddAddress} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">ঠিকানার ধরন</label>
                <div className="flex gap-2">
                  {[
                    { label: 'বাসা', icon: Home },
                    { label: 'অফিস', icon: Briefcase },
                    { label: 'অন্যান্য', icon: Map }
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setNewAddress({ ...newAddress, label: item.label })}
                      className={`flex-1 py-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        newAddress.label === item.label 
                          ? 'bg-primary/10 border-primary text-primary' 
                          : 'bg-gray-50 border-gray-100 text-gray-400'
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      <span className="text-[10px] font-bold">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">সম্পূর্ণ ঠিকানা</label>
                <textarea
                  placeholder="যেমন: বাড়ি নং-১০, রোড নং-৫, সেক্টর-৩, উত্তরা, ঢাকা"
                  required
                  className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-24 focus:ring-2 focus:ring-primary/20 text-sm"
                  value={newAddress.fullAddress}
                  onChange={e => setNewAddress({ ...newAddress, fullAddress: e.target.value })}
                />
              </div>

              <button 
                disabled={isSubmitting}
                type="submit" 
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? 'অপেক্ষা করুন...' : <><Check className="w-5 h-5" /> ঠিকানা সেভ করুন</>}
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {userData?.addresses && userData.addresses.length > 0 ? (
              userData.addresses.map((addr: any, i: number) => (
                <div key={i} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-md transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                      {addr.label === 'বাসা' ? <Home className="w-6 h-6" /> : 
                       addr.label === 'অফিস' ? <Briefcase className="w-6 h-6" /> : 
                       <MapPin className="w-6 h-6" />}
                    </div>
                    <div>
                      <p className="text-sm font-black text-gray-800">{addr.label}</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{addr.fullAddress}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteAddress(addr)}
                    className="text-red-400 p-2 hover:bg-red-50 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <div className="bg-white p-12 rounded-[40px] border border-dashed border-gray-200 text-center">
                <MapPin className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-400 text-sm">কোনো ঠিকানা পাওয়া যায়নি</p>
                <button 
                  onClick={() => setShowAddForm(true)}
                  className="mt-4 text-primary font-bold text-sm"
                >
                  নতুন ঠিকানা যোগ করুন
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
