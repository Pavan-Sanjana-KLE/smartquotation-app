import type { Customer, Quotation, QuotationItem, Product, CompanySettings, Invoice } from "@prisma/client";

export type PoolTypeFilter = "skimmer" | "overflow";

export type ProjectSpecifications = {
  poolLength: string;
  poolWidth: string;
  poolDepth: string;
  poolVolume: string;
  plantRoomSize: string;
  shapeOfPool: string;
  typeOfPool: string;
  totalPoolVolume?: string;
  filtrationVolume?: string;
  filtrationFlowRate?: string;
  turnoverPeriod?: string;
  tilingArea?: string;
  copingArea?: string;
  waterproofingArea?: string;
  waterVolumeLiters?: string;
  actualWaterVolumeLiters?: string;
  actualTotalPoolVolume?: string;
  actualTilingArea?: string;
  actualWaterproofingArea?: string;
  actualCopingArea?: string;
  // Kid pool
  kidPoolLength?: string;
  kidPoolWidth?: string;
  kidPoolDepth?: string;
  kidPoolSize?: string;
  // Balancing tank (overflow pools)
  balancingTankLength?: string;
  balancingTankWidth?: string;
  balancingTankDepth?: string;
  balancingTankSize?: string;
  // Overrides
  poolVolumeOverride?: boolean;
  waterVolumeLitersOverride?: boolean;
  totalPoolVolumeOverride?: boolean;
  filtrationVolumeOverride?: boolean;
  filtrationFlowRateOverride?: boolean;
  tilingAreaOverride?: boolean;
  copingAreaOverride?: boolean;
  waterproofingAreaOverride?: boolean;
  // Sizes
  plantRoomLength?: string;
  plantRoomWidth?: string;
  plantRoomHeight?: string;
  // Optional spec sections (wizard can remove / restore)
  includeMainPool?: boolean;
  includeKidPool?: boolean;
  includePlantRoom?: boolean;
  includeBalancingTank?: boolean;
  includeTurnoverPeriod?: boolean;
};

export const SECTIONS = ["A", "B", "C", "D"] as const;
export type BillSection = (typeof SECTIONS)[number];

export type QuotationItemForm = {
  id?: string;
  section: string;
  serialNo: number;
  category: string;
  description: string;
  warranty: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
  imageUrl?: string | null;
  imageText?: string | null;
  productId?: string | null;
  hsnCode?: string | null;
  variableValues?: Record<string, string>;
  isExpanded?: boolean;
  descriptionOverride?: boolean;
  templateText?: string;
  isCustom?: boolean;
  title?: string;
  poolTypeFilter?: PoolTypeFilter;
};

export type QuotationSection = {
  code: string;
  title: string;
  included: boolean;
  sortOrder: number;
};

export type QuotationFormValues = {
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  customerEmail: string;
  quoteNumber: string;
  title?: string;
  date: string;
  gstPercent: number;
  projectSpecifications: ProjectSpecifications;
  items: QuotationItemForm[];
  sections?: QuotationSection[];
  notes: string;
  terms: string;
  paymentTerms: string;
  isDraft?: boolean;
  subtotal?: number;
  grandTotal?: number;
};

export type QuotationWithRelations = Quotation & {
  customer: Customer;
  items: QuotationItem[];
};

export type { Customer, Quotation, QuotationItem, Product, CompanySettings, Invoice };

export type InvoiceItem = {
  description: string;
  unitPrice: number;
  qty: number;
  total: number;
};

export type InvoiceFormValues = {
  id?: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  customerAddress1: string;
  customerAddress2: string;
  customerAddress3: string;
  customerCityPin: string;
  customerGST: string;
  customerMobile: string;
  items: InvoiceItem[];
  subTotal: number;
  cgstPercent: number;
  sgstPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
  bankDetails: string;
  isDraft: boolean;
};
