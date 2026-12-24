export type UserRole = "admin" | "user" | "seller";
export type SellerStatus = "none" | "pending" | "approved" | "rejected";
export type ListingCondition =
  | "new"
  | "like-new"
  | "good"
  | "fair"
  | "used"
  | "refurbished";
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
export type PaymentRecordStatus =
  | "pending"
  | "paid"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "refund_required"
  | "refunded";

export interface UserProfile {
  _id: string;
  id?: string;
  name: string;
  email: string;
  profileImage?: string;
  image?: string;
  phone?: string;
  address?: string;
  location?: string;
  role: UserRole;
  sellerStatus?: SellerStatus;
  businessName?: string;
  businessDescription?: string;
  isVerified?: boolean;
  isBanned: boolean;
  wishlist?: string[] | ListingItem[];
  createdAt?: string;
  updatedAt?: string;
}

export type User = UserProfile;

export interface AdminUser extends UserProfile {
  orderCount: number;
}

export interface AdminSellerApplicationSummary {
  _id: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  phone?: string;
  address?: string;
  reason?: string;
  adminNote?: string;
  status: SellerStatus;
  reviewedAt?: string;
  createdAt: string;
}

export interface AdminSeller extends UserProfile {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  totalViews: number;
  totalSalesOrders: number;
  paidOrders: number;
  deliveredOrders: number;
  totalSalesAmount: number;
  averageRating: number;
  totalReviews: number;
  latestApplication: AdminSellerApplicationSummary | null;
}

export interface AdminSellersSummary {
  totalSellers: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  bannedCount: number;
}

export interface AdminSellersData {
  sellers: AdminSeller[];
  summary: AdminSellersSummary;
}

export interface AdminSellerDetailsStats {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  rejectedListings: number;
  totalViews: number;
  totalSalesOrders: number;
  paidOrders: number;
  pendingShipments: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrRefundedOrders: number;
  totalSalesAmount: number;
  averageRating: number;
  totalReviews: number;
}

export interface AdminSellerDetailsData {
  seller: UserProfile;
  applications: SellerApplicationItem[];
  latestApplication: SellerApplicationItem | null;
  stats: AdminSellerDetailsStats;
  listings: ListingItem[];
  sales: OrderItem[];
}

export interface CategoryItem {
  _id: string;
  name: string;
  slug?: string;
  icon?: string;
  description?: string;
  image?: string;
  isActive: boolean;
  listingCount?: number;
  createdAt?: string;
}

export type Category = CategoryItem;

export interface SellerStats {
  averageRating: number;
  reviewCount: number;
}

export interface ListingItem {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  currency?: string;
  categoryId:
    | string
    | {
        _id: string;
        name: string;
        slug?: string;
        icon?: string;
        image?: string;
        description?: string;
      };
  categorySlug?: string;
  condition: ListingCondition;
  location: string;
  sellerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        profileImage?: string;
        image?: string;
        businessName?: string;
        businessDescription?: string;
        phone?: string;
        address?: string;
        location?: string;
        isVerified?: boolean;
        sellerStatus?: SellerStatus;
        createdAt?: string;
      };
  status: ListingStatus;
  isFeatured: boolean;
  isNegotiable?: boolean;
  specifications?: Record<string, string>;
  sellerStats?: SellerStats;
  views: number;
  createdAt: string;
  updatedAt?: string;
}

export type Listing = ListingItem;

export interface OrderItem {
  _id: string;
  buyerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        profileImage?: string;
        phone?: string;
        address?: string;
        location?: string;
      };
  sellerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        businessName?: string;
        profileImage?: string;
        phone?: string;
        location?: string;
      };
  listingId:
    | string
    | {
        _id: string;
        title: string;
        images?: string[];
        price?: number;
        condition?: string;
        location?: string;
        status?: string;
      };
  amount: number;
  currency?: string;
  status: OrderStatus;
  orderStatus?: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: string;
  phone?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  payment?: PaymentRecord | null;
}

export type Order = OrderItem;

export interface PaymentRecord {
  _id: string;
  orderId: string | OrderItem;
  buyerId?:
    | string
    | { _id: string; name: string; email?: string };
  sellerId?:
    | string
    | { _id: string; name: string; email?: string; businessName?: string };
  transactionId: string;
  receiptNumber?: string;
  amount: number;
  currency?: string;
  method: string;
  provider?: "sslcommerz" | "stripe";
  status: PaymentRecordStatus;
  refundReason?: string;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  paidAt?: string;
  gatewayResponse?: Record<string, unknown>;
  createdAt: string;
}

export type Payment = PaymentRecord;

export interface AdminTransactionsSummary {
  totalPaidRevenue: number;
  paidCount: number;
  totalTransactions: number;
  pendingCount: number;
  failedCount: number;
  refundRequiredAmount?: number;
  refundRequiredCount?: number;
  refundedAmount: number;
  refundedCount: number;
}

export interface AdminTransactionsData {
  transactions: PaymentRecord[];
  summary: AdminTransactionsSummary;
}

export interface Receipt {
  receiptNumber: string;
  transactionId: string;
  provider: string;
  cardType: string | null;
  bankTranId: string | null;
  amount: number;
  currency: string;
  status: string;
  paidAt: string;
  buyer: {
    _id?: string;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    location?: string;
  } | null;
  seller: {
    _id?: string;
    name?: string;
    email?: string;
    businessName?: string;
    phone?: string;
    location?: string;
  } | null;
  listing: {
    _id?: string;
    title?: string;
    images?: string[];
    price?: number;
    condition?: string;
    location?: string;
  } | null;
  order: {
    _id: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    shippingAddress: string;
    createdAt: string;
  } | null;
}

export interface ReviewItem {
  _id: string;
  orderId: string | { _id: string; amount?: number; status?: string };
  reviewerId:
    | string
    | { _id: string; name: string; email?: string; profileImage?: string };
  sellerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        businessName?: string;
        profileImage?: string;
      };
  listingId:
    | string
    | { _id: string; title: string; images?: string[]; price?: number };
  rating: number;
  comment?: string;
  createdAt: string;
}

export type Review = ReviewItem;

export interface FeaturedReviewItem {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer: {
    name: string;
    avatar?: string;
    location?: string;
  };
  listingTitle?: string;
}

export interface SellerApplicationItem {
  _id: string;
  userId:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        profileImage?: string;
        role?: UserRole;
        sellerStatus?: SellerStatus;
      };
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  phone?: string;
  address?: string;
  reason?: string;
  adminNote?: string;
  status: SellerStatus;
  reviewedBy?: string | { _id: string; name: string; email?: string };
  reviewedAt?: string;
  createdAt: string;
}

export interface ChatMessageItem {
  _id: string;
  conversationId?: string;
  listingId: string;
  senderId:
    | string
    | {
        _id: string;
        name: string;
        profileImage?: string;
        businessName?: string;
        isVerified?: boolean;
      };
  receiverId:
    | string
    | {
        _id: string;
        name: string;
        profileImage?: string;
        businessName?: string;
        isVerified?: boolean;
      };
  text: string;
  readAt?: string | null;
  createdAt: string;
}

export type Message = ChatMessageItem;

export interface Conversation {
  conversationId?: string;
  channelName: string;
  listingId: string;
  otherUserId: string;
  lastMessage: string;
  lastMessageAt: string;
  lastSenderId: string;
  messageCount: number;
  unreadCount?: number;
  listing?: {
    _id: string;
    title: string;
    images?: string[];
    price?: number;
    status?: ListingStatus;
  };
  otherUser?: {
    _id: string;
    name: string;
    profileImage?: string;
    businessName?: string;
    isVerified?: boolean;
  };
}

export interface NotificationItem {
  _id: string;
  userId: string;
  type: string;
  title?: string;
  message: string;
  href?: string;
  isRead: boolean;
  createdAt: string;
}

export type Notification = NotificationItem;

export interface PaginationMeta {
  total: number;
  totalPages: number;
  page?: number;
  currentPage: number;
  limit: number;
  unreadCount?: number;
  averageRating?: number;
  totalReviews?: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  unreadCount?: number;
  stats?: { averageRating: number; totalReviews: number };
  total?: number;
  totalPages?: number;
  currentPage?: number;
  page?: number;
  limit?: number;
  errors?: Array<{ path: string; message: string }>;
}
