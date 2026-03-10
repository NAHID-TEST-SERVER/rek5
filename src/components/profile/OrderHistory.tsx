import React from 'react';
import { Package } from 'lucide-react';
import { toBanglaNumber, formatPrice } from '../../utils';

export default function OrderHistory({ userData }: { userData: any }) {
  const orders = [
    { id: 'ORD-12345', date: '১০ মার্চ, ২০২৬', total: 1250, status: 'ডেলিভার্ড' },
    { id: 'ORD-67890', date: '০৫ মার্চ, ২০২৬', total: 890, status: 'প্রক্রিয়াধীন' }
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold">অর্ডার ইতিহাস</h3>
      <div className="w-[95%] mx-auto bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="grid grid-cols-6 gap-2 p-2 bg-gray-50 text-[10px] font-bold text-gray-500 uppercase border-b border-gray-100">
          <div className="col-span-1">নং</div>
          <div className="col-span-2">অর্ডার আইডি</div>
          <div className="col-span-1">তারিখ</div>
          <div className="col-span-1">মোট</div>
          <div className="col-span-1 text-right">স্ট্যাটাস</div>
        </div>
        <div className="divide-y divide-gray-50">
          {orders.map((order, index) => (
            <div key={order.id} className="grid grid-cols-6 gap-2 items-center px-2 h-[30px] hover:bg-gray-50 transition-colors text-[11px]">
              <div className="col-span-1 text-gray-400 font-mono">{toBanglaNumber(index + 1)}</div>
              <div className="col-span-2 font-bold text-gray-800 truncate">{order.id}</div>
              <div className="col-span-1 text-gray-600">{order.date}</div>
              <div className="col-span-1 font-bold text-primary">{formatPrice(order.total)}</div>
              <div className="col-span-1 text-right">
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  order.status === 'ডেলিভার্ড' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                }`}>
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
