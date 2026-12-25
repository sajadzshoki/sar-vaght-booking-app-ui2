import type { AdminData, BookingTerms, Entitlements, HistoryEntry } from "./admin";

export type Role = "customer" | "business" | "staff" | "admin";

export type CategoryIcon = "grid" | "barbell" | "scissors" | "heart" | "car";
export type AmenityKey = "online_booking" | "card_payment" | "refreshments" | "wifi" | "parking";

export type BusinessStatus = "active" | "inactive";
export type PaymentPolicy = "none" | "deposit" | "full";
export type BillingModel = "commission" | "package";
export type PackageStatus = "active" | "expired" | "none";
export type AppointmentStatus = "confirmed" | "in_progress" | "completed" | "cancelled";
export type AppointmentSource = "online" | "manual";
export type PaymentStatus = "unpaid" | "deposit_paid" | "paid";

export interface Category {
  id: string;
  name: string;
  icon: CategoryIcon;
  /** Soft 3D object used by the customer category tiles. */
  imageUrl?: string;
  active?: boolean;
  order?: number;
}

export interface Province {
  id: string;
  name: string;
  active: boolean;
}

export interface City {
  id: string;
  provinceId: string;
  name: string;
  active: boolean;
}

export interface Neighborhood {
  id: string;
  cityId: string;
  name: string;
  active: boolean;
}

export interface DaySchedule {
  /** 0 = Saturday (شنبه) .. 6 = Friday (جمعه) */
  dayIndex: number;
  open: boolean;
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
}

export interface Business {
  id: string;
  createdAt?: string;
  commissionOverride?: number | null;
  packageStartsAt?: string;
  entitlements?: Entitlements;
  ownerId: string;
  name: string;
  categoryId: string;
  category: string;
  about: string;
  isVerified: boolean;
  status: BusinessStatus;
  coverUrl: string;
  thumbnailUrl?: string;
  galleryCount: number;
  /** Baseline rating + count so existing approved stats integrate seamlessly with new reviews. */
  baseRating: number;
  baseReviewCount: number;
  provinceId: string;
  cityId: string;
  neighborhoodId: string;
  address: string;
  distanceKm: number;
  lat: number;
  lng: number;
  amenities: AmenityKey[];
  paymentPolicy: PaymentPolicy;
  depositPercent: number;
  slotIntervalMinutes: number;
  weeklySchedule: DaySchedule[];
  billingModel: BillingModel;
  commissionRate: number;
  activePackageId?: string;
  packageExpiresAt?: string;
  packageStatus: PackageStatus;
  monthlySeries: number[];
  baseMonthlyIncome: number;
}

export interface Service {
  id: string;
  businessId: string;
  name: string;
  durationMinutes: number;
  price: number;
  imageUrl: string;
  active: boolean;
}

export interface StaffMember {
  id: string;
  businessId: string;
  userId?: string;
  name: string;
  roleTitle: string;
  phone: string;
  avatarUrl: string;
  serviceIds: string[];
  /** Owner can allow staff to manually register and manage their own appointments. */
  canManageAppointments: boolean;
  active: boolean;
}

export interface User {
  id: string;
  blocked?: boolean;
  adminRoleId?: string;
  muteMessages?: boolean;
  createdAt?: string;
  name: string;
  phone: string;
  role: Role;
  avatarUrl: string;
  password?: string;
  cityId: string;
  neighborhoodId?: string;
  address?: string;
  lat?: number;
  lng?: number;
  businessId?: string;
  staffId?: string;
}

export interface Appointment {
  id: string;
  terms?: BookingTerms;
  timeline?: HistoryEntry[];
  refundedAmount?: number;
  businessId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAvatarUrl: string;
  serviceId: string;
  serviceName: string;
  serviceDurationMinutes: number;
  staffId?: string;
  staffName?: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  notes?: string;
  servicePrice: number;
  discountAmount: number;
  campaignId?: string;
  finalPrice: number;
  paymentPolicy: PaymentPolicy;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  billingModel: BillingModel;
  platformCommissionRate: number;
  platformFeeAmount: number;
  createdAt: string;
}

export interface Review {
  id: string;
  moderation?: "pending" | "published" | "hidden";
  hideReason?: string;
  baseline?: boolean;
  businessId: string;
  customerId: string;
  customerName: string;
  customerAvatarUrl: string;
  serviceName?: string;
  appointmentId?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  usedBy?: string[];
  title: string;
  subtitle: string;
  code: string;
  discountPercent: number;
  maxRedemptions: number;
  usedCount: number;
  categoryId: string;
  active: boolean;
  imageUrl: string;
}

export interface PackagePlan extends Entitlements {
  id: string;
  name: string;
  description: string;
  durationDays: number;
  price: number;
  features: string[];
  active: boolean;
}

export type TransactionType = "booking_payment" | "package_purchase" | "refund";

export interface Transaction {
  id: string;
  /** Signed portion collected directly at the venue, excluded from payouts. */
  venueAmount?: number;
  depositBase?: number;
  rate?: number;
  type: TransactionType;
  businessId: string;
  businessName: string;
  appointmentId?: string;
  packageId?: string;
  description: string;
  amount: number;
  platformFee: number;
  businessNet: number;
  billingModel: BillingModel;
  createdAt: string;
}

export type NotificationEventType =
  | "manual.sent"
  | "booking.created"
  | "booking.status_changed"
  | "booking.cancelled"
  | "review.created"
  | "package.activated"
  | "campaign.used";

export interface AppNotification {
  id: string;
  templateId?: string;
  status?: "sent" | "failed";
  eventType: NotificationEventType;
  recipientRole: Role;
  recipientUserId?: string;
  businessId?: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface SarVaghtDb extends AdminData {
  serverTime: string;
  currentUserId: string | null;
  selectedCityId: string;
  selectedNeighborhoodId: string | null;
  favoriteBusinessIds: string[];
  provinces: Province[];
  cities: City[];
  neighborhoods: Neighborhood[];
  categories: Category[];
  users: User[];
  businesses: Business[];
  services: Service[];
  staff: StaffMember[];
  appointments: Appointment[];
  reviews: Review[];
  campaigns: Campaign[];
  packages: PackagePlan[];
  transactions: Transaction[];
  notifications: AppNotification[];
}
