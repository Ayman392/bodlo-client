import {
  API_BASE_URL,
  fetchBetterAuthJwt,
  getStoredJwtToken,
  setStoredJwtToken,
} from "./auth-client";
import type {
  AdminSellerDetailsData,
  AdminSellersData,
  AdminTransactionsData,
  AdminUser,
  ApiResponse,
  Category,
  Conversation,
  FeaturedReviewItem,
  Listing,
  Message,
  Notification,
  Order,
  Payment,
  Receipt,
  Review,
  SellerApplicationItem,
  User,
} from "@/types/marketplace";

export class ApiError extends Error {
  status: number;
  errors?: Array<{ path: string; message: string }>;
  data?: unknown;

  constructor(
    status: number,
    message: string,
    errors?: Array<{ path: string; message: string }>,
    data?: unknown
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullPath = normalizedPath.startsWith("/api/")
    ? normalizedPath
    : normalizedPath === "/api"
      ? normalizedPath
      : `/api${normalizedPath}`;

  const url = new URL(`${API_BASE_URL}${fullPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse<T>> {
  const { body, auth = false, query, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const cached = getStoredJwtToken();
    const jwt = cached || (await fetchBetterAuthJwt());
    if (jwt) {
      headers.set("Authorization", `Bearer ${jwt}`);
    }
  }

  const url = buildUrl(path, query);

  const executeRequest = async (reqHeaders: Headers) =>
    fetch(url, {
      ...rest,
      headers: reqHeaders,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response = await executeRequest(headers);

  // If JWT expired or was rejected, refresh once from BetterAuth session cookie and retry
  if (response.status === 401 && auth) {
    const refreshedJwt = await fetchBetterAuthJwt(true);
    if (refreshedJwt) {
      headers.set("Authorization", `Bearer ${refreshedJwt}`);
      response = await executeRequest(headers);
      if (response.status === 401) {
        setStoredJwtToken(null);
      }
    } else {
      setStoredJwtToken(null);
    }
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage =
      payload?.message || `Request failed with status ${response.status}`;
    throw new ApiError(
      response.status,
      errorMessage,
      payload?.errors,
      payload?.data
    );
  }

  if (!payload) {
    return {
      success: true,
      message: "OK",
      data: undefined as T,
    };
  }

  return payload;
}

/* ---------------- Typed API Namespaces ---------------- */

export const usersApi = {
  getProfile: () => apiFetch<User>("/api/users/me", { auth: true }),
  updateProfile: (
    payload: Partial<
      Pick<
        User,
        | "name"
        | "phone"
        | "location"
        | "address"
        | "image"
        | "profileImage"
        | "businessName"
        | "businessDescription"
      >
    >
  ) =>
    apiFetch<User>("/api/users/profile", {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
  getWishlist: () => apiFetch<Listing[]>("/api/users/wishlist", { auth: true }),
  toggleWishlist: (listingId: string) =>
    apiFetch<{ wishlisted: boolean; wishlist: string[] }>(
      `/api/users/wishlist/${listingId}`,
      { method: "POST", auth: true }
    ),
  listUsers: (query?: { role?: string; search?: string; page?: number; limit?: number }) =>
    apiFetch<User[]>("/api/users", { auth: true, query }),
  updateRole: (id: string, payload: { role?: User["role"]; isVerified?: boolean }) =>
    apiFetch<User>(`/api/users/${id}/role`, {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
};

export const sellerApplicationsApi = {
  submit: (payload: {
    businessName: string;
    businessDescription?: string;
    reason?: string;
    nidNumber?: string;
    nidOrDocument?: string;
    phone?: string;
    address?: string;
  }) =>
    apiFetch<SellerApplicationItem>("/api/seller-applications", {
      method: "POST",
      auth: true,
      body: payload,
    }),
  getMine: () =>
    apiFetch<SellerApplicationItem[]>("/api/seller-applications/me", {
      auth: true,
    }),
  listAll: (query?: { status?: string; page?: number; limit?: number }) =>
    apiFetch<SellerApplicationItem[]>("/api/seller-applications", {
      auth: true,
      query,
    }),
  review: (id: string, payload: { status: "approved" | "rejected"; adminNote?: string }) =>
    apiFetch<SellerApplicationItem>(`/api/seller-applications/${id}/review`, {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
};

export const categoriesApi = {
  getAll: () => apiFetch<Category[]>("/api/categories"),
  create: (payload: { name: string; slug?: string; icon?: string; description?: string; image?: string }) =>
    apiFetch<Category>("/api/categories", {
      method: "POST",
      auth: true,
      body: payload,
    }),
  update: (id: string, payload: Partial<Category>) =>
    apiFetch<Category>(`/api/categories/${id}`, {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
  remove: (id: string) =>
    apiFetch<{ id: string }>(`/api/categories/${id}`, {
      method: "DELETE",
      auth: true,
    }),
};

export const listingsApi = {
  list: (query?: Record<string, string | number | boolean | undefined>) =>
    apiFetch<Listing[]>("/api/listings", { query }),
  getFeatured: () => apiFetch<Listing[]>("/api/listings/featured"),
  getById: (id: string) => apiFetch<Listing>(`/api/listings/${id}`),
  getMine: (query?: { status?: string; page?: number; limit?: number }) =>
    apiFetch<Listing[]>("/api/listings/mine", { auth: true, query }),
  create: (payload: Record<string, unknown>) =>
    apiFetch<Listing>("/api/listings", {
      method: "POST",
      auth: true,
      body: payload,
    }),
  update: (id: string, payload: Record<string, unknown>) =>
    apiFetch<Listing>(`/api/listings/${id}`, {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
  remove: (id: string) =>
    apiFetch<{ id: string }>(`/api/listings/${id}`, {
      method: "DELETE",
      auth: true,
    }),
  removeAdmin: (id: string, reason?: string) =>
    apiFetch<{ id: string }>(`/api/listings/${id}/admin`, {
      method: "DELETE",
      auth: true,
      body: reason ? { reason } : {},
    }),
  listAdmin: (query?: {
    status?: string;
    search?: string;
    category?: string;
    sort?: "newest" | "oldest" | "price_asc" | "price_desc" | "views_desc" | "status";
    page?: number;
    limit?: number;
  }) =>
    apiFetch<Listing[]>("/api/listings/admin/all", { auth: true, query }),
  moderate: (id: string, payload: { status?: "approved" | "rejected" | "pending"; isFeatured?: boolean; adminNote?: string }) =>
    apiFetch<Listing>(`/api/listings/${id}/moderate`, {
      method: "PATCH",
      auth: true,
      body: payload,
    }),
};

export const ordersApi = {
  create: (payload: {
    listingId: string;
    deliveryAddress: string;
    phone?: string;
    notes?: string;
  }) =>
    apiFetch<Order>("/api/orders", {
      method: "POST",
      auth: true,
      body: payload,
    }),
  getBuyerOrders: (query?: { orderStatus?: string; paymentStatus?: string; page?: number; limit?: number }) =>
    apiFetch<Order[]>("/api/orders/buyer", { auth: true, query }),
  getSellerOrders: (query?: { orderStatus?: string; paymentStatus?: string; page?: number; limit?: number }) =>
    apiFetch<Order[]>("/api/orders/seller", { auth: true, query }),
  getSellerPurchases: (query?: { orderStatus?: string; paymentStatus?: string; page?: number; limit?: number }) =>
    apiFetch<Order[]>("/api/orders/seller/purchases", { auth: true, query }),
  getAdminOrders: (query?: {
    orderStatus?: string;
    paymentStatus?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) =>
    apiFetch<Order[]>("/api/orders/admin/all", { auth: true, query }),
  getById: (id: string) => apiFetch<Order>(`/api/orders/${id}`, { auth: true }),
  updateStatus: (id: string, orderStatus: Order["status"], reason?: string) =>
    apiFetch<Order>(`/api/orders/${id}/status`, {
      method: "PATCH",
      auth: true,
      body: { orderStatus, reason },
    }),
};

export const paymentsApi = {
  init: (orderId: string) =>
    apiFetch<{ gatewayUrl: string; transactionId: string; paymentId: string; receiptNumber: string }>(
      "/api/payments/init",
      { method: "POST", auth: true, body: { orderId } }
    ),
  getMyPayments: (query?: { status?: string; page?: number; limit?: number }) =>
    apiFetch<Payment[]>("/api/payments/my", { auth: true, query }),
  getReceipt: (idOrTranId: string) =>
    apiFetch<Receipt>(`/api/payments/${encodeURIComponent(idOrTranId)}/receipt`, {
      auth: true,
    }),
  getAdminPayments: (query?: { status?: string; page?: number; limit?: number }) =>
    apiFetch<Payment[]>("/api/payments/admin", { auth: true, query }),
};

export const reviewsApi = {
  create: (payload: { orderId: string; rating: number; comment: string }) =>
    apiFetch<Review>("/api/reviews", {
      method: "POST",
      auth: true,
      body: payload,
    }),
  getFeatured: (limit = 6) =>
    apiFetch<FeaturedReviewItem[]>("/api/reviews/featured", {
      query: { limit },
    }),
  getSellerReviews: (sellerId: string, query?: { page?: number; limit?: number }) =>
    apiFetch<Review[]>(`/api/reviews/seller/${sellerId}`, { query }),
  getListingReviews: (listingId: string, query?: { page?: number; limit?: number }) =>
    apiFetch<Review[]>(`/api/reviews/listing/${listingId}`, { query }),
  getMyReviews: (query?: { scope?: "written" | "received"; page?: number; limit?: number }) =>
    apiFetch<Review[]>("/api/reviews/my", { auth: true, query }),
};

export const notificationsApi = {
  list: (query?: { unreadOnly?: boolean; page?: number; limit?: number }) =>
    apiFetch<Notification[]>("/api/notifications", { auth: true, query }),
  markRead: (id: string) =>
    apiFetch<Notification>(`/api/notifications/${id}/read`, {
      method: "PATCH",
      auth: true,
    }),
  markAllRead: () =>
    apiFetch<{ modifiedCount: number }>("/api/notifications/read-all", {
      method: "PATCH",
      auth: true,
    }),
};

export const messagesApi = {
  getConversations: () =>
    apiFetch<Conversation[]>("/api/messages/conversations", { auth: true }),
  getByConversationId: (conversationId: string) =>
    apiFetch<Message[]>(`/api/messages/${encodeURIComponent(conversationId)}`, {
      auth: true,
    }),
  getHistory: (listingId: string, otherUserId: string) =>
    apiFetch<{ listing: Listing; channelName: string; conversationId?: string; messages: Message[] }>(
      `/api/messages/${listingId}/${otherUserId}`,
      { auth: true }
    ),
  send: (payload: { listingId: string; receiverId: string; text: string }) =>
    apiFetch<Message>("/api/messages", {
      method: "POST",
      auth: true,
      body: payload,
    }),
};

export const aiApi = {
  chat: (
    payload: {
      message: string;
      history?: Array<{
        role: "user" | "model" | "assistant";
        text?: string;
        content?: string;
      }>;
    },
    options?: { signal?: AbortSignal }
  ) =>
    apiFetch<{
      reply: string;
      listings?: Array<{
        _id: string;
        id: string;
        title: string;
        price: number;
        condition: string;
        location: string;
        categorySlug: string;
        image: string;
      }>;
      recommendedListings?: Array<{
        _id: string;
        id: string;
        title: string;
        price: number;
        condition: string;
        location: string;
        categorySlug: string;
        image: string;
      }>;
      followUps?: string[];
      suggestedPrompts?: string[];
      degraded?: boolean;
    }>("/api/ai/chat", {
      method: "POST",
      body: payload,
      signal: options?.signal,
    }),
};

export const analyticsApi = {
  getUserAnalytics: () =>
    apiFetch<Record<string, unknown>>("/api/analytics/user", { auth: true }),
  getSellerAnalytics: () =>
    apiFetch<Record<string, unknown>>("/api/analytics/seller", { auth: true }),
  getAdminAnalytics: () =>
    apiFetch<Record<string, unknown>>("/api/analytics/admin", { auth: true }),
};

export const adminApi = {
  getUsers: (query?: {
    search?: string;
    status?: "all" | "active" | "banned";
    role?: string;
    page?: number;
    limit?: number;
  }) => apiFetch<AdminUser[]>("/api/admin/users", { auth: true, query }),
  getUserOrders: (id: string) =>
    apiFetch<Order[]>(`/api/admin/users/${id}/orders`, { auth: true }),
  toggleBanUser: (id: string, isBanned?: boolean) =>
    apiFetch<User>(`/api/admin/users/${id}/ban`, {
      method: "PATCH",
      auth: true,
      body: isBanned === undefined ? {} : { isBanned },
    }),
  promoteUser: (id: string) =>
    apiFetch<User>(`/api/admin/users/${id}/promote`, {
      method: "PATCH",
      auth: true,
      body: {},
    }),
  getSellers: (query?: {
    search?: string;
    sellerStatus?: "all" | "pending" | "approved" | "rejected";
    status?: "all" | "active" | "banned";
    page?: number;
    limit?: number;
  }) => apiFetch<AdminSellersData>("/api/admin/sellers", { auth: true, query }),
  getSellerDetails: (
    id: string,
    query?: { listingsLimit?: number; salesLimit?: number }
  ) =>
    apiFetch<AdminSellerDetailsData>(`/api/admin/sellers/${id}`, {
      auth: true,
      query,
    }),
  getTransactions: (query?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) =>
    apiFetch<AdminTransactionsData>("/api/admin/transactions", {
      auth: true,
      query,
    }),
  getReviews: (query?: {
    rating?: number;
    search?: string;
    page?: number;
    limit?: number;
  }) => apiFetch<Review[]>("/api/admin/reviews", { auth: true, query }),
  deleteReview: (id: string) =>
    apiFetch<{ id: string }>(`/api/admin/reviews/${id}`, {
      method: "DELETE",
      auth: true,
    }),
};
