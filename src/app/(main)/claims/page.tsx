'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDateTime, getDaysRemaining } from '@/lib/utils';
import { ClipboardList, Clock, MapPin, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import type { Claim } from '@/types';

export default function ClaimsPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'active' | 'expired' | 'all'>('active');

  useEffect(() => {
    const fetchClaims = async () => {
      setLoading(true);
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('claims')
        .select('*, listing:listings!listing_id(id, title, status, address)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data } = await query;
      if (data) {
        setClaims(data.map(c => ({
          ...c,
          days_remaining: getDaysRemaining(c.expired_at),
        })));
      }
      setLoading(false);
    };

    fetchClaims();
  }, [filter]);

  const filterTabs = [
    { value: 'active' as const, label: '🟢 Còn hạn' },
    { value: 'expired' as const, label: '⚫ Hết hạn' },
    { value: 'all' as const, label: 'Tất cả' },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <ClipboardList className="w-5 h-5 text-primary" />
        <h1 className="text-lg font-bold">Khách đã Claim</h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full transition-all ${
              filter === tab.value
                ? 'gradient-primary text-white'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Claims List */}
      {loading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass-card p-4 animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2" />
            <div className="h-3 bg-muted rounded w-3/4" />
          </div>
        ))
      ) : claims.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Chưa báo khách nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {claims.map((claim) => (
            <Link key={claim.id} href={`/listings/${claim.listing_id}`}>
              <div className="glass-card p-4 hover:border-[oklch(0.5_0.15_250_/_0.4)] transition-all cursor-pointer animate-slide-up">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-sm line-clamp-1">
                      📞 •••• {claim.phone_last4}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {claim.listing?.title || 'Listing đã xóa'}
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    claim.status === 'active'
                      ? 'status-available'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {claim.status === 'active' ? 'Còn hạn' : 'Hết hạn'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Báo ngày {formatDateTime(claim.claimed_at)}
                  </span>
                  {claim.status === 'active' && claim.days_remaining !== undefined && (
                    <span className={`font-medium ${
                      claim.days_remaining <= 1 ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      Còn {claim.days_remaining} ngày
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
