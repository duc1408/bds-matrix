'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { formatPrice, formatArea, formatCommission, formatDateTime, formatTimeAgo, STATUS_CONFIG, getCountdown } from '@/lib/utils';
import {
  ArrowLeft, MapPin, Ruler, Layers, BedDouble, Compass,
  FileText, Clock, Lock, Phone, Shield, ChevronLeft, ChevronRight,
  Loader2, AlertTriangle, CheckCircle2
} from 'lucide-react';
import type { Listing, ListingImage, AuditLog, Lock as LockType } from '@/types';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [activeLock, setActiveLock] = useState<LockType | null>(null);
  const [currentImage, setCurrentImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('sale');

  // Claim dialog state
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [claimDigits, setClaimDigits] = useState(['', '', '', '']);
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimResult, setClaimResult] = useState<{ success: boolean; message: string } | null>(null);

  // Lock state
  const [lockLoading, setLockLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();

      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data: u } = await supabase.from('users').select('role').eq('id', user.id).single();
        if (u) setUserRole(u.role);
      }

      // Get listing
      const { data: listingData } = await supabase
        .from('listings')
        .select('*')
        .eq('id', id)
        .single();

      if (listingData) setListing(listingData);

      // Get images
      const { data: imagesData } = await supabase
        .from('listing_images')
        .select('*')
        .eq('listing_id', id)
        .order('display_order');

      if (imagesData) setImages(imagesData);

      // Get active lock
      const { data: lockData } = await supabase
        .from('locks')
        .select('*, user:users!user_id(id, name)')
        .eq('listing_id', id)
        .eq('status', 'active')
        .maybeSingle();

      if (lockData) setActiveLock(lockData);

      // Get audit logs
      const { data: auditData } = await supabase
        .from('audit_logs')
        .select('*, user:users!user_id(id, name)')
        .eq('entity_type', 'listing')
        .eq('entity_id', id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (auditData) setAuditLogs(auditData);

      setLoading(false);
    };

    fetchData();
  }, [id]);

  // Handle claim
  const handleClaim = async () => {
    const phone_last4 = claimDigits.join('');
    if (phone_last4.length !== 4) return;

    setClaimLoading(true);
    setClaimResult(null);

    const supabase = createClient();

    // Check for existing active claim
    const { data: existing } = await supabase
      .from('claims')
      .select('*, user:users!user_id(id, name)')
      .eq('listing_id', id)
      .eq('phone_last4', phone_last4)
      .eq('status', 'active')
      .maybeSingle();

    if (existing) {
      setClaimResult({
        success: false,
        message: `⚠️ Trùng! Số ${phone_last4} đã được ${existing.user?.name || 'Sale khác'} báo ngày ${formatDateTime(existing.claimed_at)}`,
      });
      setClaimLoading(false);
      return;
    }

    // Create claim
    const { error } = await supabase
      .from('claims')
      .insert({
        listing_id: id,
        user_id: userId,
        phone_last4,
      });

    if (error) {
      setClaimResult({ success: false, message: 'Lỗi khi báo khách. Vui lòng thử lại.' });
    } else {
      setClaimResult({ success: true, message: `✅ Đã báo khách thành công! Quyền ưu tiên 7 ngày cho số đuôi ${phone_last4}.` });
      // Insert audit log
      await supabase.from('audit_logs').insert({
        entity_type: 'listing',
        entity_id: id,
        user_id: userId,
        action: 'claim',
        field_changed: 'phone_last4',
        new_value: phone_last4,
      });
    }

    setClaimLoading(false);
  };

  // Handle lock
  const handleLock = async () => {
    if (!listing || listing.status !== 'available') return;
    setLockLoading(true);

    const supabase = createClient();

    // Create lock
    const { data: lockData, error: lockError } = await supabase
      .from('locks')
      .insert({
        listing_id: id,
        user_id: userId,
      })
      .select()
      .single();

    if (lockError) {
      alert('Không thể lock căn này. Vui lòng thử lại.');
      setLockLoading(false);
      return;
    }

    // Update listing status
    await supabase
      .from('listings')
      .update({ status: 'locked' })
      .eq('id', id);

    setListing(prev => prev ? { ...prev, status: 'locked' } : prev);
    setActiveLock(lockData);
    setLockLoading(false);
  };

  // Digit input handling for claim
  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...claimDigits];
    newDigits[index] = value.slice(-1);
    setClaimDigits(newDigits);

    // Auto focus next
    if (value && index < 3) {
      const next = document.getElementById(`digit-${index + 1}`);
      next?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !claimDigits[index] && index > 0) {
      const prev = document.getElementById(`digit-${index - 1}`);
      prev?.focus();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Listing không tồn tại</p>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[listing.status];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Back button + Status */}
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Quay lại
        </button>
        <span className={`status-${listing.status} text-xs font-semibold px-3 py-1 rounded-full`}>
          {statusConfig.icon} {statusConfig.label}
        </span>
      </div>

      {/* Image Gallery */}
      {images.length > 0 && (
        <div className="relative rounded-xl overflow-hidden aspect-video bg-muted">
          <img
            src={images[currentImage]?.url || images[currentImage]?.storage_path}
            alt={listing.title}
            className="w-full h-full object-cover"
          />
          {images.length > 1 && (
            <>
              <button
                onClick={() => setCurrentImage(prev => (prev - 1 + images.length) % images.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentImage(prev => (prev + 1) % images.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full">
                {currentImage + 1} / {images.length}
              </div>
            </>
          )}
        </div>
      )}

      {/* Title + Price */}
      <div className="glass-card p-4">
        <h1 className="text-lg font-bold mb-2">{listing.title}</h1>
        <div className="flex items-center gap-1 text-muted-foreground text-sm mb-3">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{listing.address}</span>
        </div>
        <div className="text-2xl font-bold text-primary mb-3">
          💰 {formatPrice(listing.price)}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Ruler className="w-4 h-4" /> {formatArea(listing.area_sqm)}
          </div>
          {listing.floors && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Layers className="w-4 h-4" /> {listing.floors} tầng
            </div>
          )}
          {listing.bedrooms && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <BedDouble className="w-4 h-4" /> {listing.bedrooms} PN
            </div>
          )}
          {listing.direction && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Compass className="w-4 h-4" /> {listing.direction}
            </div>
          )}
        </div>
      </div>

      {/* Commission + Legal */}
      <div className="glass-card p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">💎 Hoa hồng</span>
          <span className="font-bold text-emerald-400">{formatCommission(listing.commission_rate)}</span>
        </div>
        {listing.legal_status && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">📋 Pháp lý</span>
            <span className="text-sm">{listing.legal_status}</span>
          </div>
        )}
      </div>

      {/* Description */}
      {listing.description && (
        <div className="glass-card p-4">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-1">
            <FileText className="w-4 h-4" /> Mô tả
          </h3>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{listing.description}</p>
        </div>
      )}

      {/* Lock Info */}
      {activeLock && (
        <div className="glass-card p-4 border-amber-500/30 animate-pulse-glow">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-semibold text-amber-400">Đang Lock</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Bởi: {activeLock.user?.name || 'Sale'} • Hết hạn: {formatDateTime(activeLock.expires_at)}
          </p>
          {(() => {
            const countdown = getCountdown(activeLock.expires_at);
            return !countdown.expired && (
              <p className="text-sm font-mono text-amber-400 mt-1">
                ⏱️ Còn {countdown.hours}h {countdown.minutes}m
              </p>
            );
          })()}
        </div>
      )}

      {/* Action Buttons */}
      {listing.status !== 'sold' && (
        <div className="flex gap-2">
          <button
            onClick={() => { setShowClaimDialog(true); setClaimResult(null); setClaimDigits(['', '', '', '']); }}
            className="btn-primary flex-1"
          >
            <Phone className="w-4 h-4" /> Báo khách
          </button>
          {listing.status === 'available' && (
            <button
              onClick={handleLock}
              disabled={lockLoading}
              className="btn-secondary flex-1"
            >
              {lockLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              Yêu cầu Lock
            </button>
          )}
        </div>
      )}

      {/* Audit Trail */}
      <div className="glass-card p-4">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
          <Shield className="w-4 h-4" /> Lịch sử thay đổi
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground">Chưa có thay đổi nào</p>
        ) : (
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-2 text-xs border-l-2 border-border pl-3 py-1">
                <Clock className="w-3 h-3 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <span className="text-muted-foreground">{formatTimeAgo(log.created_at)}</span>
                  <span className="mx-1">•</span>
                  <span className="font-medium">{log.user?.name || 'System'}</span>
                  <span className="mx-1">
                    {log.action === 'update' && log.field_changed
                      ? `sửa ${log.field_changed}`
                      : log.action === 'claim'
                      ? 'báo khách'
                      : log.action === 'lock'
                      ? 'lock căn'
                      : log.action === 'create'
                      ? 'đăng mới'
                      : log.action}
                  </span>
                  {log.old_value && log.new_value && (
                    <span className="text-muted-foreground">
                      {log.field_changed === 'price'
                        ? `${formatPrice(Number(log.old_value))} → ${formatPrice(Number(log.new_value))}`
                        : `${log.old_value} → ${log.new_value}`}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Claim Dialog */}
      {showClaimDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-card p-6 w-full max-w-sm animate-slide-up">
            <h2 className="text-lg font-bold text-center mb-1">📱 BÁO KHÁCH</h2>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Nhập 4 số cuối SĐT khách
            </p>

            <div className="flex justify-center gap-3 mb-4">
              {claimDigits.map((digit, i) => (
                <input
                  key={i}
                  id={`digit-${i}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(i, e)}
                  className="w-14 h-14 text-center text-2xl font-bold input-field rounded-xl"
                  autoFocus={i === 0}
                />
              ))}
            </div>

            <p className="text-xs text-muted-foreground text-center mb-4">
              Cho listing: <span className="font-medium text-foreground">{listing.title}</span>
            </p>

            {claimResult && (
              <div className={`text-sm p-3 rounded-lg mb-4 flex items-start gap-2 ${
                claimResult.success
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/10 border border-red-500/20 text-red-400'
              }`}>
                {claimResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                {claimResult.message}
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setShowClaimDialog(false)}
                className="btn-secondary flex-1"
              >
                {claimResult?.success ? 'Đóng' : 'Hủy'}
              </button>
              {!claimResult?.success && (
                <button
                  onClick={handleClaim}
                  disabled={claimLoading || claimDigits.some(d => !d)}
                  className="btn-primary flex-1"
                >
                  {claimLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xác nhận'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
