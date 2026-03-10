import React from 'react';
import { Heart, ShoppingCart } from 'lucide-react';
import { toBanglaNumber } from '../../utils';

export default function Wishlist({ userData }: { userData: any }) {
  const products = [
    { name: 'টি-শার্ট', price: '৫৫০' },
    { name: 'জিন্স প্যান্ট', price: '১২০০' }
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">উইশলিস্ট</h3>
      <div className="grid grid-cols-2 gap-4">
        {products.map((product, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-2">
            <div className="w-full h-32 bg-gray-100 rounded-xl flex items-center justify-center">
              <Heart className="w-8 h-8 text-primary" />
            </div>
            <p className="font-bold text-sm">{product.name}</p>
            <p className="text-xs text-gray-500">{toBanglaNumber(product.price)} টাকা</p>
            <button className="w-full py-2 bg-primary text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2">
              <ShoppingCart className="w-3 h-3" /> কিনুন
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
