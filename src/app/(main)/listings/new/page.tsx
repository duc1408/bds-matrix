'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ArrowLeft, Plus, Loader2, ImagePlus, X } from 'lucide-react';
import { listingSchema } from '@/lib/validations';

const DISTRICTS = [
  'Quận 1', 'Quận 2', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7',
  'Quận 8', 'Quận 9', 'Quận 10', 'Quận 11', 'Quận 12', 'Bình Thạnh', 'Gò Vấp',
  'Phú Nhuận', 'Tân Bình', 'Tân Phú', 'Thủ Đức', 'Bình Tân', 'Nhà Bè', 'Hóc Môn',
];

const DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];

export default function NewListingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [form, setForm] = useState({
    title: '',
    address: '',
    area_district: '',
    price: '',
    area_sqm: '',
    commission_rate: '',
    legal_status: '',
    description: '',
    floors: '',
    bedrooms: '',
    direction: '',
  });

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (imageFiles.length + files.length > 10) {
      alert('Tối đa 10 ảnh');
      return;
    }
    setImageFiles(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => setImagePreviews(prev => [...prev, e.target?.result as string]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsedData = {
      ...form,
      price: Number(form.price) * 1_000_000, // Input in millions, store in VNĐ
      area_sqm: Number(form.area_sqm),
      commission_rate: Number(form.commission_rate),
      floors: form.floors ? Number(form.floors) : undefined,
      bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
    };

    const result = listingSchema.safeParse(parsedData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(err => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Create listing
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .insert({
        ...result.data,
        created_by: user.id,
      })
      .select()
      .single();

    if (listingError || !listing) {
      alert('Lỗi khi đăng listing: ' + listingError?.message);
      setLoading(false);
      return;
    }

    // Upload images
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const ext = file.name.split('.').pop();
      const path = `listings/${listing.id}/${i}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('listing-images')
        .upload(path, file);

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from('listing-images')
          .getPublicUrl(path);

        await supabase.from('listing_images').insert({
          listing_id: listing.id,
          storage_path: publicUrl,
          original_name: file.name,
          display_order: i,
        });
      }
    }

    // Audit log
    await supabase.from('audit_logs').insert({
      entity_type: 'listing',
      entity_id: listing.id,
      user_id: user.id,
      action: 'create',
      new_value: listing.title,
    });

    router.push('/listings');
    router.refresh();
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <button onClick={() => router.back()} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold">Đăng Listing Mới</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Images */}
        <div className="glass-card p-4">
          <label className="text-sm font-medium block mb-2">Hình ảnh (tối đa 10)</label>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {imagePreviews.map((preview, i) => (
              <div key={i} className="relative shrink-0 w-20 h-20 rounded-lg overflow-hidden group">
                <img src={preview} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ))}
            {imageFiles.length < 10 && (
              <label className="shrink-0 w-20 h-20 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors">
                <ImagePlus className="w-5 h-5 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">Thêm</span>
                <input type="file" accept="image/*" multiple hidden onChange={handleImageAdd} />
              </label>
            )}
          </div>
        </div>

        {/* Basic Info */}
        <div className="glass-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">Thông tin cơ bản</h3>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">Tiêu đề *</label>
            <input value={form.title} onChange={(e) => updateField('title', e.target.value)} className="input-field text-sm" placeholder="VD: Nhà 3 tầng Quận 7" />
            {errors.title && <span className="text-xs text-red-400">{errors.title}</span>}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">Địa chỉ *</label>
            <input value={form.address} onChange={(e) => updateField('address', e.target.value)} className="input-field text-sm" placeholder="VD: 123 Nguyễn Thị Thập" />
            {errors.address && <span className="text-xs text-red-400">{errors.address}</span>}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">Khu vực *</label>
            <select value={form.area_district} onChange={(e) => updateField('area_district', e.target.value)} className="input-field text-sm">
              <option value="">Chọn khu vực</option>
              {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {errors.area_district && <span className="text-xs text-red-400">{errors.area_district}</span>}
          </div>
        </div>

        {/* Price & Specs */}
        <div className="glass-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">Giá & Thông số</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Giá (triệu VNĐ) *</label>
              <input type="number" value={form.price} onChange={(e) => updateField('price', e.target.value)} className="input-field text-sm" placeholder="4500" />
              {errors.price && <span className="text-xs text-red-400">{errors.price}</span>}
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Diện tích (m²) *</label>
              <input type="number" value={form.area_sqm} onChange={(e) => updateField('area_sqm', e.target.value)} className="input-field text-sm" placeholder="80" />
              {errors.area_sqm && <span className="text-xs text-red-400">{errors.area_sqm}</span>}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">Hoa hồng (%) *</label>
            <input type="number" step="0.1" value={form.commission_rate} onChange={(e) => updateField('commission_rate', e.target.value)} className="input-field text-sm" placeholder="2.0" />
            {errors.commission_rate && <span className="text-xs text-red-400">{errors.commission_rate}</span>}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Tầng</label>
              <input type="number" value={form.floors} onChange={(e) => updateField('floors', e.target.value)} className="input-field text-sm" placeholder="3" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Phòng ngủ</label>
              <input type="number" value={form.bedrooms} onChange={(e) => updateField('bedrooms', e.target.value)} className="input-field text-sm" placeholder="4" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Hướng</label>
              <select value={form.direction} onChange={(e) => updateField('direction', e.target.value)} className="input-field text-sm">
                <option value="">—</option>
                {DIRECTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Legal & Description */}
        <div className="glass-card p-4 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Pháp lý</label>
            <input value={form.legal_status} onChange={(e) => updateField('legal_status', e.target.value)} className="input-field text-sm" placeholder="VD: Sổ hồng riêng" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Mô tả chi tiết</label>
            <textarea
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="input-field text-sm min-h-[100px] resize-none"
              placeholder="Nhập mô tả chi tiết..."
            />
          </div>
        </div>

        {/* Submit */}
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Đang đăng...</>
          ) : (
            <><Plus className="w-4 h-4" /> Đăng Listing</>
          )}
        </button>
      </form>
    </div>
  );
}
