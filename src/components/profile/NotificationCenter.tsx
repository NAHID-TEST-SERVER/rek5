import React from 'react';
import { Bell } from 'lucide-react';

export default function NotificationCenter({ userData }: { userData: any }) {
  const notifications = [
    { title: 'অর্ডার কনফার্ম', time: '১০ মিনিট আগে' },
    { title: 'নতুন অফার', time: '১ ঘণ্টা আগে' }
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">নোটিফিকেশন</h3>
      <div className="space-y-4">
        {notifications.map((n, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-full">
              <Bell className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-[10px] text-gray-500">{n.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
