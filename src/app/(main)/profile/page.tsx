'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { User, Phone, Shield, LogOut, UserPlus, Loader2 } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import type { User as UserType } from '@/types';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ listings: 0, claims: 0, locks: 0 });

  // Register dialog
  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({ phone: '', password: '', name: '', role: 'sale' as 'sale' | 'admin' });
  const [regLoading, setRegLoading] = useState(false);
  const [regMessage, setRegMessage] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      const supabase = createClient();
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const { data } = await supabase.from('users').select('*').eq('id', authUser.id).single();
      if (data) setUser(data);

      // Fetch stats
      const { count: listingsCount } = await supabase.from('listings').select('*', { count: 'exact', head: true }).eq('created_by', authUser.id);
      const { count: claimsCount } = await supabase.from('claims').select('*', { count: 'exact', head: true }).eq('user_id', authUser.id).eq('status', 'active');
      const { count: locksCount } = await supabase.from('locks').select('*', { count: 'exact', head: true }).eq('user_id', authUser.id).eq('status', 'active');

      setStats({
        listings: listingsCount || 0,
        claims: claimsCount || 0,
        locks: locksCount || 0,
      });

      setLoading(false);
    };

    fetchProfile();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegLoading(true);
    setRegMessage('');

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email: `${regForm.phone}@bdsmatrix.local`,
      password: regForm.password,
      options: {
        data: { name: regForm.name, role: regForm.role },
      },
    });

    if (error) {
      setRegMessage('❌ Lỗi: ' + error.message);
    } else {
      setRegMessage(`✅ Đã tạo tài khoản cho ${regForm.name} (${regForm.phone})`);
      setRegForm({ phone: '', password: '', name: '', role: 'sale' });
    }
    setRegLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Profile Card */}
      <div className="glass-card p-6 text-center">
        <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center mx-auto mb-3">
          <User className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-lg font-bold">{user?.name}</h2>
        <div className="flex items-center justify-center gap-1 text-muted-foreground text-sm mt-1">
          <Phone className="w-3 h-3" /> {user?.phone}
        </div>
        <span className={`inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
          user?.role === 'admin' ? 'gradient-primary text-white' : 'bg-muted text-muted-foreground'
        }`}>
          {user?.role === 'admin' ? '👑 Admin' : '💼 Sale'}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="glass-card p-3 text-center">
          <div className="text-xl font-bold text-primary">{stats.listings}</div>
          <div className="text-[10px] text-muted-foreground">Listings</div>
        </div>
        <div className="glass-card p-3 text-center">
          <div className="text-xl font-bold text-emerald-400">{stats.claims}</div>
          <div className="text-[10px] text-muted-foreground">Claims</div>
        </div>
        <div className="glass-card p-3 text-center">
          <div className="text-xl font-bold text-amber-400">{stats.locks}</div>
          <div className="text-[10px] text-muted-foreground">Locks</div>
        </div>
      </div>

      {/* Info */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Ngày tham gia</span>
          <span>{user?.created_at ? formatDateTime(user.created_at) : '—'}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Trạng thái</span>
          <span className="text-emerald-400">● Hoạt động</span>
        </div>
      </div>

      {/* Admin: Register New User */}
      {user?.role === 'admin' && (
        <div className="glass-card p-4">
          <button
            onClick={() => setShowRegister(!showRegister)}
            className="btn-secondary w-full"
          >
            <UserPlus className="w-4 h-4" /> Thêm thành viên mới
          </button>

          {showRegister && (
            <form onSubmit={handleRegister} className="mt-4 space-y-3 animate-slide-up">
              <input
                value={regForm.name}
                onChange={(e) => setRegForm(prev => ({ ...prev, name: e.target.value }))}
                className="input-field text-sm"
                placeholder="Họ tên"
                required
              />
              <input
                type="tel"
                value={regForm.phone}
                onChange={(e) => setRegForm(prev => ({ ...prev, phone: e.target.value }))}
                className="input-field text-sm"
                placeholder="Số điện thoại"
                required
              />
              <input
                type="password"
                value={regForm.password}
                onChange={(e) => setRegForm(prev => ({ ...prev, password: e.target.value }))}
                className="input-field text-sm"
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                required
                minLength={6}
              />
              <select
                value={regForm.role}
                onChange={(e) => setRegForm(prev => ({ ...prev, role: e.target.value as 'sale' | 'admin' }))}
                className="input-field text-sm"
              >
                <option value="sale">💼 Sale</option>
                <option value="admin">👑 Admin</option>
              </select>

              {regMessage && (
                <div className={`text-sm p-2 rounded-lg ${
                  regMessage.startsWith('✅') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {regMessage}
                </div>
              )}

              <button type="submit" disabled={regLoading} className="btn-primary w-full">
                {regLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                Tạo tài khoản
              </button>
            </form>
          )}
        </div>
      )}

      {/* Logout */}
      <button onClick={handleLogout} className="btn-danger w-full py-3">
        <LogOut className="w-4 h-4" /> Đăng xuất
      </button>
    </div>
  );
}
