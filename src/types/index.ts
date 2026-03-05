// TypeScript types for BDS MATRIX

export type UserRole = 'sale' | 'admin';

export interface User {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ListingStatus = 'available' | 'locked' | 'sold';

export interface Listing {
  id: string;
  title: string;
  address: string;
  area_district: string;
  price: number;
  area_sqm: number;
  commission_rate: number;
  status: ListingStatus;
  legal_status?: string;
  description?: string;
  floors?: number;
  bedrooms?: number;
  direction?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  creator?: Pick<User, 'id' | 'name'>;
  images?: ListingImage[];
  active_lock?: Lock | null;
  my_claim?: Claim | null;
  image_count?: number;
  thumbnail_url?: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  storage_path: string;
  original_name?: string;
  display_order: number;
  url?: string;
  created_at: string;
}

export type ClaimStatus = 'active' | 'expired' | 'converted';

export interface Claim {
  id: string;
  listing_id: string;
  user_id: string;
  phone_last4: string;
  status: ClaimStatus;
  claimed_at: string;
  expired_at: string;
  created_at: string;
  // Joined fields
  listing?: Pick<Listing, 'id' | 'title' | 'status' | 'address'>;
  user?: Pick<User, 'id' | 'name'>;
  days_remaining?: number;
}

export type LockStatus = 'active' | 'released' | 'expired' | 'force_unlocked';

export interface Lock {
  id: string;
  listing_id: string;
  user_id: string;
  status: LockStatus;
  locked_at: string;
  expires_at: string;
  unlocked_at?: string;
  unlock_reason?: string;
  created_at: string;
  // Joined fields
  user?: Pick<User, 'id' | 'name'>;
}

export type AuditAction = 'create' | 'update' | 'delete' | 'claim' | 'lock' | 'unlock';

export interface AuditLog {
  id: string;
  entity_type: 'listing' | 'claim' | 'lock';
  entity_id: string;
  user_id: string;
  action: AuditAction;
  field_changed?: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
  // Joined
  user?: Pick<User, 'id' | 'name'>;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface ListingsResponse {
  listings: Listing[];
  pagination: PaginationMeta;
}

// Filter types
export interface ListingFilters {
  status?: ListingStatus | 'all';
  district?: string;
  price_min?: number;
  price_max?: number;
  area_min?: number;
  area_max?: number;
  search?: string;
  page?: number;
  limit?: number;
  sort?: 'created_at' | 'price' | 'area_sqm';
  order?: 'asc' | 'desc';
}
