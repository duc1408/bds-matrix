'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatPrice, formatArea, formatCommission, STATUS_CONFIG, getCountdown } from '@/lib/utils';
import { Search, SlidersHorizontal, Plus, MapPin, X } from 'lucide-react';
import Link from 'next/link';
import type { Listing, ListingFilters } from '@/types';

function StatusBadge({ status, expiresAt }: { status: string; expiresAt?: string }) {
  const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  if (!config) return null;

  const countdown = status === 'locked' && expiresAt ? getCountdown(expiresAt) : null;

  return (
    <span className={`status-${status} text-xs font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1`}>
      {config.icon} {config.label}
      {countdown && !countdown.expired && (
        <span className="text-[10px] opacity-80">
          ({countdown.hours}h{countdown.minutes}m)
        </span>
      )}
    </span>
  );
}

function ListingCard({ listing }: { listing: Listing & { lock_expires?: string } }) {
  return (
    <Link href={`/listings/${listing.id}`}>
      <div className="glass-card p-4 hover:border-[oklch(0.5_0.15_250_/_0.4)] transition-all animate-slide-up group cursor-pointer">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-sm group-hover:text-primary transition-colors line-clamp-1 flex-1">
            {listing.title}
          </h3>
          <StatusBadge status={listing.status} expiresAt={listing.lock_expires} />
        </div>

        <div className="flex items-center gap-1 text-muted-foreground text-xs mb-3">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="line-clamp-1">{listing.address}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-primary font-bold text-sm">
              💰 {formatPrice(listing.price)}
            </span>
            <span className="text-muted-foreground text-xs">
              📐 {formatArea(listing.area_sqm)}
            </span>
          </div>
          <span className="text-xs font-medium text-emerald-400">
            💎 {formatCommission(listing.commission_rate)}
          </span>
        </div>
      </div>
    </Link>
  );
}

const DISTRICTS = [
  'Tất cả', 'Quận 1', 'Quận 2', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7',
  'Quận 8', 'Quận 9', 'Quận 10', 'Quận 11', 'Quận 12', 'Bình Thạnh', 'Gò Vấp',
  'Phú Nhuận', 'Tân Bình', 'Tân Phú', 'Thủ Đức', 'Bình Tân', 'Nhà Bè', 'Hóc Môn',
];

export default function ListingsPage() {
  const [listings, setListings] = useState<(Listing & { lock_expires?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [userRole, setUserRole] = useState<string>('sale');
  const [filters, setFilters] = useState<ListingFilters>({
    status: 'all',
    district: '',
    search: '',
  });

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    let query = supabase
      .from('listings')
      .select(`
        *,
        creator:users!created_by(id, name),
        locks!inner(expires_at, status)
      `)
      .order('created_at', { ascending: false });

    // We need a different approach - left join for locks
    query = supabase
      .from('listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    if (filters.district) {
      query = query.eq('area_district', filters.district);
    }
    if (filters.price_min) {
      query = query.gte('price', filters.price_min);
    }
    if (filters.price_max) {
      query = query.lte('price', filters.price_max);
    }
    if (filters.area_min) {
      query = query.gte('area_sqm', filters.area_min);
    }
    if (filters.area_max) {
      query = query.lte('area_sqm', filters.area_max);
    }
    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,address.ilike.%${filters.search}%`);
    }

    const { data, error } = await query;
    if (!error && data) {
      // Fetch active locks for locked listings
      const lockedIds = data.filter(l => l.status === 'locked').map(l => l.id);
      let lockMap: Record<string, string> = {};

      if (lockedIds.length > 0) {
        const { data: locks } = await supabase
          .from('locks')
          .select('listing_id, expires_at')
          .in('listing_id', lockedIds)
          .eq('status', 'active');

        if (locks) {
          lockMap = Object.fromEntries(locks.map(l => [l.listing_id, l.expires_at]));
        }
      }

      setListings(data.map(l => ({ ...l, lock_expires: lockMap[l.id] })));
    }
    setLoading(false);
  }, [filters]);

  useEffect(() => {
    fetchListings();

    // Check user role
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('users').select('role').eq('id', data.user.id).single()
          .then(({ data: u }) => u && setUserRole(u.role));
      }
    });
  }, [fetchListings]);

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('listings-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => {
        fetchListings();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchListings]);

  const statusFilters = [
    { value: 'all', label: 'Tất cả' },
    { value: 'available', label: '🟢 Đang bán' },
    { value: 'locked', label: '🟡 Lock' },
    { value: 'sold', label: '🔴 Đã bán' },
  ];

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            placeholder="Tìm theo tên đường, mã căn..."
            className="input-field pl-10 text-sm"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary px-3 ${showFilters ? 'border-primary text-primary' : ''}`}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
        {userRole === 'admin' && (
          <Link href="/listings/new" className="btn-primary px-3">
            <Plus className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {statusFilters.map((sf) => (
          <button
            key={sf.value}
            onClick={() => setFilters(prev => ({ ...prev, status: sf.value as ListingFilters['status'] }))}
            className={`text-xs font-medium px-3 py-1.5 rounded-full whitespace-nowrap transition-all ${
              filters.status === sf.value
                ? 'gradient-primary text-white shadow-md'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {sf.label}
          </button>
        ))}
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="glass-card p-4 space-y-3 animate-slide-up">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Bộ lọc nâng cao</h3>
            <button onClick={() => setShowFilters(false)} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">Khu vực</label>
            <select
              value={filters.district || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, district: e.target.value === 'Tất cả' ? '' : e.target.value }))}
              className="input-field text-sm"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Giá từ (tỷ)</label>
              <input
                type="number"
                step="0.1"
                placeholder="0"
                className="input-field text-sm"
                onChange={(e) => setFilters(prev => ({ ...prev, price_min: e.target.value ? Number(e.target.value) * 1_000_000_000 : undefined }))}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Giá đến (tỷ)</label>
              <input
                type="number"
                step="0.1"
                placeholder="∞"
                className="input-field text-sm"
                onChange={(e) => setFilters(prev => ({ ...prev, price_max: e.target.value ? Number(e.target.value) * 1_000_000_000 : undefined }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">DT từ (m²)</label>
              <input
                type="number"
                placeholder="0"
                className="input-field text-sm"
                onChange={(e) => setFilters(prev => ({ ...prev, area_min: e.target.value ? Number(e.target.value) : undefined }))}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">DT đến (m²)</label>
              <input
                type="number"
                placeholder="∞"
                className="input-field text-sm"
                onChange={(e) => setFilters(prev => ({ ...prev, area_max: e.target.value ? Number(e.target.value) : undefined }))}
              />
            </div>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="text-xs text-muted-foreground">
        {loading ? 'Đang tải...' : `${listings.length} kết quả`}
      </div>

      {/* Listings */}
      <div className="space-y-3">
        {loading ? (
          // Skeleton loading
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card p-4 animate-pulse">
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-3 bg-muted rounded w-1/2 mb-3" />
              <div className="h-4 bg-muted rounded w-2/3" />
            </div>
          ))
        ) : listings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-sm">Không tìm thấy listing nào</p>
          </div>
        ) : (
          listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))
        )}
      </div>
    </div>
  );
}
