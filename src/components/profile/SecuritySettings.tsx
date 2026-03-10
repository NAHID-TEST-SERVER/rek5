import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

export default function SecuritySettings() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">নিরাপত্তা</h3>
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        {[
          { label: 'বর্তমান পাসওয়ার্ড' },
          { label: 'নতুন পাসওয়ার্ড' },
          { label: 'পাসওয়ার্ড নিশ্চিত করুন' },
        ].map((field, i) => (
          <div key={i} className="space-y-1">
            <label className="text-xs text-gray-500 font-medium">{field.label}</label>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <Lock className="w-4 h-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                className="w-full bg-transparent text-sm font-medium outline-none"
              />
              <button onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="w-4 h-4 text-gray-400" /> : <Eye className="w-4 h-4 text-gray-400" />}
              </button>
            </div>
          </div>
        ))}
        <button className="w-full py-3 bg-primary text-white rounded-xl font-bold text-sm">
          পাসওয়ার্ড পরিবর্তন করুন
        </button>
      </div>
    </div>
  );
}
