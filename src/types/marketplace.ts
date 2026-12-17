export type UserRole = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";
export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "sold"
  | "active";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";
export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

export interface UserProfile {
  _id: string;
  id?: string;
  name: string;
  email: string;
  profileImage?: string;
  phone?: string;
  address?: string;
  role: UserRole;
  sellerStatus?: SellerStatus;
  businessName?: string;
  businessDescription?: string;
  isBanned: boolean;
  wishlist?: string[] | ListingItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryItem {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  isActive: boolean;
  listingCount?: number;
  createdAt?: string;
}

export interface ListingItem {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string | { _id: string; name: string; image?: string; description?: string };
  condition: ListingCondition;
  location: string;
  sellerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        profileImage?: string;
        businessName?: string;
        businessDescription?: string;
        phone?: string;
        address?: string;
        sellerStatus?: SellerStatus;
      };
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderItem {
  _id: string;
  buyerId: string | { _id: string; name: string; email?: string; profileImage?: string; phone?: string; address?: string };
  sellerId: string | { _id: string; name: string; email?: string; businessName?: string; profileImage?: string; phone?: string };
  listingId: string | { _id: string; title: string; images?: string[]; price?: number; condition?: string; location?: string; status?: string };
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: string;
  createdAt: string;
  updatedAt?: string;
  payment?: PaymentRecord | null;
}

export interface PaymentRecord {
  _id: string;
  orderId: string | OrderItem;
  transactionId: string;
  amount: number;
  method: string;
  status: "pending" | "paid" | "failed" | "refunded";
  gatewayResponse?: Record<string, unknown>;
  createdAt: string;
}

export interface ReviewItem {
  _id: string;
  orderId: string | { _id: string; amount?: number; status?: string };
  reviewerId: string | { _id: string; name: string; email?: string; profileImage?: string };
  sellerId: string | { _id: string; name: string; email?: string; businessName?: string; profileImage?: string };
  listingId: string | { _id: string; title: string; images?: string[]; price?: number };
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface SellerApplicationItem {
  _id: string;
  userId: string | { _id: string; name: string; email: string; profileImage?: string; role?: UserRole; sellerStatus?: SellerStatus };
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: SellerStatus;
  reviewedBy?: string | { _id: string; name: string; email?: string };
  reviewedAt?: string;
  createdAt: string;
}

export interface ChatMessageItem {
  _id: string;
  listingId: string;
  senderId: string | { _id: string; name: string; profileImage?: string; businessName?: string };
  receiverId: string | { _id: string; name: string; profileImage?: string; businessName?: string };
  text: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  unreadCount?: number;
  averageRating?: number;
  totalReviews?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  total?: number;
  totalPages?: number;
  currentPage?: number;
  limit?: number;
  errors?: Array<{ path: string; message: string }>;
}
