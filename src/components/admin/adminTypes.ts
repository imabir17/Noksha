import { DbCategory, DbCollection, DbProduct, DbPromoCode } from "@/lib/db";

export type StaffRole = "owner" | "manager" | "support";

export type AdminTab =
  | "overview"
  | "analytics"
  | "orders"
  | "cancellations"
  | "collections"
  | "products"
  | "customers"
  | "promos"
  | "abandoned"
  | "leads"
  | "popups"
  | "content"
  | "staff"
  | "audit";

export const ALL_ADMIN_TABS: AdminTab[] = [
  "overview",
  "analytics",
  "orders",
  "cancellations",
  "collections",
  "products",
  "customers",
  "promos",
  "abandoned",
  "leads",
  "popups",
  "content",
  "staff",
  "audit",
];

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export interface AdminMetrics {
  grossRevenue: number;
  estProfit: number;
  validOrdersCount: number;
  pendingOrdersCount: number;
  aov: number;
  lowStockProducts: DbProduct[];
  unrecoveredCarts: AdminAbandoned[];
  abandonedValue: number;
  convRate: string;
}

export function computeAdminMetrics(data: AdminPayload | null): AdminMetrics | null {
  if (!data) return null;
  const validOrders = data.orders.filter((o) => o.status !== "cancelled");
  const grossRevenue = validOrders.reduce((s, o) => s + o.totalBDT, 0);
  const aov = validOrders.length > 0 ? Math.round(grossRevenue / validOrders.length) : 0;

  const costMap = new Map(data.products.map((p) => [p.id, p.costBDT]));
  let totalCost = 0;
  for (const o of validOrders) {
    for (const item of o.items) {
      const unitCost =
        (item.productId && costMap.get(item.productId)) || Math.round(item.priceBDT * 0.48);
      totalCost += unitCost * item.quantity;
    }
  }
  const estProfit = Math.max(0, grossRevenue - totalCost);

  const lowStockProducts = data.products.filter(
    (p) =>
      p.status !== "waitlist" &&
      (p.status === "sold" || p.stockQty <= p.lowStockThreshold)
  );

  const unrecoveredCarts = data.abandonedCheckouts.filter((a) => !a.recovered);
  const abandonedValue = unrecoveredCarts.reduce((s, a) => s + a.subtotalBDT, 0);

  const convRate =
    data.analytics.totalSessions > 0
      ? ((validOrders.length / data.analytics.totalSessions) * 100).toFixed(1)
      : "0.0";

  return {
    grossRevenue,
    estProfit,
    validOrdersCount: validOrders.length,
    pendingOrdersCount: data.orders.filter(
      (o) => o.status === "new" || o.status === "confirmed"
    ).length,
    aov,
    lowStockProducts,
    unrecoveredCarts,
    abandonedValue,
    convRate,
  };
}

export type NoteTag = "general" | "packaging" | "payment" | "delivery" | "customer";

export const NOTE_TAGS: { id: NoteTag; label: string }[] = [
  { id: "general", label: "General" },
  { id: "packaging", label: "Packaging" },
  { id: "payment", label: "Payment" },
  { id: "delivery", label: "Delivery" },
  { id: "customer", label: "Customer" },
];

export interface OrderNote {
  id: string;
  text: string;
  by: string;
  at: string;
  tag: NoteTag;
  pinned: boolean;
  editedAt?: string;
}

/** Parse the `internal_notes` column. Legacy plain text becomes one "earlier" note. */
export function parseOrderNotes(raw: string | null | undefined): OrderNote[] {
  const value = (raw || "").trim();
  if (!value) return [];
  if (value.startsWith("{")) {
    try {
      const parsed = JSON.parse(value) as { notes?: Partial<OrderNote>[] };
      if (Array.isArray(parsed.notes)) {
        return parsed.notes
          .filter((n) => n && typeof n.text === "string" && n.text.trim())
          .map((n, i) => ({
            id: n.id || `n_${i}`,
            text: String(n.text),
            by: n.by || "Studio staff",
            at: n.at || "",
            tag: (NOTE_TAGS.some((t) => t.id === n.tag) ? n.tag : "general") as NoteTag,
            pinned: Boolean(n.pinned),
            editedAt: n.editedAt,
          }));
      }
    } catch {
      // fall through to legacy handling
    }
  }
  return [
    {
      id: "legacy",
      text: value,
      by: "Studio staff",
      at: "",
      tag: "general",
      pinned: false,
    },
  ];
}

export function serializeOrderNotes(notes: OrderNote[]): string {
  return notes.length ? JSON.stringify({ v: 1, notes }) : "";
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
}

export function canAccessSection(role: StaffRole, section: string): boolean {
  if (role === "owner") return true;
  if (role === "manager") {
    return section !== "staff";
  }
  return ["overview", "orders", "cancellations", "customers", "leads", "abandoned"].includes(section);
}

export interface AdminOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  district: string;
  address: string;
  notes: string;
  paymentMethod: string;
  paymentStatus: string;
  trxId: string;
  giftNote: string;
  promoCode: string;
  subtotalBDT: number;
  discountBDT: number;
  deliveryBDT: number;
  totalBDT: number;
  status: string;
  courierName: string;
  trackingCode: string;
  internalNotes: string;
  items: {
    productId?: string;
    name: string;
    category?: string;
    priceBDT: number;
    quantity: number;
    selectedColor: string;
    image?: string;
  }[];
  timeline: { status: string; at: string; by: string; note: string }[];
  cancellationRequested?: boolean;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomer {
  phone: string;
  name: string;
  email: string;
  district: string;
  address: string;
  ordersCount: number;
  totalSpentBDT: number;
  lastOrderAt: string;
  firstOrderAt: string;
  orderIds: string[];
  tags: string;
  notes: string;
  vip: boolean;
}

export interface AdminLead {
  id: number;
  type: string;
  name: string;
  phone: string;
  email: string;
  product_id: string;
  product_name: string;
  courtesy_code: string;
  status: string;
  notes: string;
  created_at: string;
}

export interface AdminAbandoned {
  sessionId: string;
  visitorId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  district: string;
  address: string;
  lastStep: string;
  items: { name: string; priceBDT: number; quantity: number; selectedColor: string }[];
  subtotalBDT: number;
  recovered: boolean;
  updatedAt: string;
}

export interface AdminAnalytics {
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  avgDurationSec: number;
  topPages: {
    path: string;
    views: number;
    uniqueVisitors: number;
    avgDurationSec: number;
    exits: number;
    exitRate: number;
  }[];
  funnel: {
    key: string;
    label: string;
    sessions: number;
    pctOfTotal: number;
    stepConversionPct: number;
    exitsHere: number;
    dropOffPct: number;
  }[];
  referrers: { referrer: string; sessions: number }[];
  devices: { device: string; sessions: number }[];
  daily: { day: string; visitors: number; sessions: number; page_views: number }[];
}

export interface AdminPayload {
  user: SessionUser;
  supabaseEnabled?: boolean;
  serverlessEphemeral?: boolean;
  categories: DbCategory[];
  collections: DbCollection[];
  products: DbProduct[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  promoCodes: DbPromoCode[];
  leads: AdminLead[];
  abandonedCheckouts: AdminAbandoned[];
  siteContent: Record<string, string>;
  staff: {
    id: number;
    name: string;
    email: string;
    role: string;
    active: number;
    last_login_at: string | null;
    created_at: string;
  }[];
  auditLogs: {
    id: number;
    user_email: string;
    user_role: string;
    action: string;
    entity_type: string;
    entity_id: string;
    details: string;
    created_at: string;
  }[];
  analytics: AdminAnalytics;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function toBdWhatsApp(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("880")
    ? digits
    : digits.startsWith("0")
    ? `88${digits}`
    : `880${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
