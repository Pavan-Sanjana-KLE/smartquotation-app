export type KleanTechCatalogProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  defaultRate: number;
  imagePath?: string | null;
  hsnCode?: string | null;
  unit?: string;
  productCode?: string | null;
  code?: string;
};

type CatalogResponse = {
  products: KleanTechCatalogProduct[];
  total: number;
};

let inflight: Promise<CatalogResponse> | null = null;
let cached: CatalogResponse | null = null;
let cachedAt = 0;
const TTL_MS = 60_000;

function toProduct(row: KleanTechCatalogProduct): KleanTechCatalogProduct {
  return {
    ...row,
    defaultRate: Number(row.defaultRate),
    code: row.productCode || row.code,
  };
}

export function invalidateKleanTechCatalog() {
  cached = null;
  cachedAt = 0;
  inflight = null;
}

export function peekKleanTechCatalog(): CatalogResponse | null {
  if (cached && Date.now() - cachedAt < TTL_MS) return cached;
  return null;
}

export async function fetchKleanTechCatalog(options?: { fresh?: boolean }): Promise<CatalogResponse> {
  if (options?.fresh) invalidateKleanTechCatalog();

  const existing = peekKleanTechCatalog();
  if (existing) return existing;
  if (inflight) return inflight;

  inflight = fetch("/api/cleantech/products?all=1")
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load products: ${res.status}`);
      }
      const data = await res.json();
      const products = Array.isArray(data?.products) ? data.products.map(toProduct) : [];
      const payload = { products, total: Number(data?.total ?? products.length) };
      cached = payload;
      cachedAt = Date.now();
      inflight = null;
      return payload;
    })
    .catch((error) => {
      inflight = null;
      throw error;
    });

  return inflight;
}
