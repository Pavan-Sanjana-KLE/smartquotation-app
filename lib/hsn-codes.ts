const MR_HSN_BY_ID: Record<string, string> = {
  "seed-temp-prod-1": "84212190",
  "seed-temp-prod-2": "25051019",
  "seed-temp-prod-3": "84818030",
  "seed-temp-prod-4": "84137010",
  "seed-temp-prod-5": "39259090",
  "seed-temp-prod-6": "39259090",
  "seed-temp-prod-7": "73269099",
  "seed-temp-prod-8": "39259090",
  "seed-temp-prod-9": "995419",
  "seed-temp-prod-10": "39172390",
  "seed-temp-prod-11": "84818090",
  "seed-temp-prod-12": "995429",
  "seed-temp-prod-13": "94054090",
  "seed-temp-prod-14": "85444999",
  "seed-temp-prod-15": "995431",
  "seed-temp-prod-16": "85371000",
  "seed-temp-prod-17": "85043100",
  "seed-temp-prod-18": "998719",
  "seed-temp-prod-19": "39269099",
  "seed-temp-prod-20": "39173990",
  "seed-temp-prod-21": "76169990",
  "seed-temp-prod-22": "39269099",
  "seed-temp-prod-23": "90278090",
  "seed-temp-prod-24": "96039000",
  "seed-temp-prod-25": "38089490",
  "seed-temp-prod-26": "32149090",
  "seed-temp-prod-27": "995419",
  "seed-temp-prod-28": "69072100",
  "seed-temp-prod-29": "995419",
  "seed-temp-prod-30": "39259090",
  "seed-temp-prod-31": "39259090",
  "seed-temp-prod-32": "39259090",
};

type HsnSource = {
  hsnCode?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  type?: string | null;
  productId?: string | null;
  id?: string | null;
};

function normalize(value?: string | null): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function includesAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word));
}

function isLabour(text: string): boolean {
  return includesAny(text, [
    "labour",
    "labor",
    "installation",
    "commissioning",
    "testing",
    "fixing",
    "grouting",
  ]);
}

function assignByKeywords(text: string, category: string): string {
  if (isLabour(text)) {
    if (includesAny(text, ["electric", "cabling", "cable"])) return "995431";
    if (includesAny(text, ["plumb", "pipe"])) return "995429";
    if (includesAny(text, ["commission", "testing"])) return "998719";
    return "995419";
  }

  if (includesAny(text, ["chemical", "chlorin", "algaecide", "tcca", "ph balanc"])) return "38089490";
  if (includesAny(text, ["waterproof", "water proof", "cementitious"])) return "32149090";
  if (includesAny(text, ["tile"])) return "69072100";
  if (includesAny(text, ["filter media", "silica", "sand media", "gravel"])) return "25051019";
  if (includesAny(text, ["test kit", "ph and"])) return "90278090";
  if (includesAny(text, ["underwater light", "under water light", "led light", "pool light"])) return "94054090";
  if (includesAny(text, ["transformer"])) return "85043100";
  if (includesAny(text, ["starter", "control panel"])) return "85371000";
  if (includesAny(text, ["electrical", "cabling", "cable", "conduit wire"])) return "85444999";
  if (includesAny(text, ["plumbing", "upvc", "pvc pipe", "pipe fitting"])) return "39172390";
  if (includesAny(text, ["pump"])) return "84137010";
  if (includesAny(text, ["multiport", "ball valve", "nrv", "valve"])) return "84818090";
  if (includesAny(text, ["sand filter", "pool filter", "filter"])) {
    return category === "SPARE" ? "84219900" : "84212190";
  }
  if (includesAny(text, ["ladder"])) return "73269099";
  if (includesAny(text, ["skimmer", "main drain", "inlet", "grating", "vacuum point", "wall conduit"])) {
    return "39259090";
  }
  if (includesAny(text, ["vacuum hose", "hose"])) return category === "SPARE" ? "40094200" : "39173990";
  if (includesAny(text, ["telescopic", "rod"])) return "76169990";
  if (includesAny(text, ["leaf rake", "vacuum head"])) return "39269099";
  if (includesAny(text, ["brush"])) return category === "SPARE" ? "96035000" : "96039000";

  if (includesAny(text, ["vacuum cleaner", "wet dry", "wet and dry", "wet dry"])) return "85081100";
  if (includesAny(text, ["high pressure", "pressure washer", "jet wash", "steam"])) return "84243000";
  if (includesAny(text, ["scrub", "sweep", "polisher", "floor machine", "ride on", "rideon"])) return "84798999";

  if (includesAny(text, ["battery"])) return "85072000";
  if (includesAny(text, ["charger"])) return "85044030";
  if (includesAny(text, ["motor"])) return "85015210";
  if (includesAny(text, ["capacitor"])) return "85322990";
  if (includesAny(text, ["squeegee"])) return "96039000";
  if (includesAny(text, ["wheel", "caster", "tyre", "tire"])) return "87169090";
  if (includesAny(text, ["switch", "socket"])) return "85365090";
  if (includesAny(text, ["nozzle", "reducer", "joint", "fitting"])) return "39269099";

  if (category === "SPARE") return "84799090";
  if (category === "MACHINE") return "84798999";
  return "39269099";
}

function isUsableHsn(value: string): boolean {
  return /^\d{4,8}$/.test(value);
}

export function assignHsnCode(source: HsnSource): string {
  const existing = String(source.hsnCode ?? "").trim();
  if (isUsableHsn(existing)) return existing;

  const productId = String(source.productId || source.id || "").trim();
  if (productId && MR_HSN_BY_ID[productId]) return MR_HSN_BY_ID[productId];

  const text = normalize(
    [source.name, source.title, source.description, source.category, source.type]
      .filter(Boolean)
      .join(" "),
  );
  const category = String(source.category || source.type || "")
    .trim()
    .toUpperCase();
  return assignByKeywords(text, category);
}

export function withAssignedHsn<T extends HsnSource>(row: T): T & { hsnCode: string } {
  return {
    ...row,
    hsnCode: assignHsnCode(row),
  };
}

function asVarMap(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function quotationItemHsn(item: {
  hsnCode?: string | null;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  productId?: string | null;
  variableValues?: unknown;
}): string {
  const vars = asVarMap(item.variableValues);
  return assignHsnCode({
    hsnCode: item.hsnCode || (typeof vars.hsnCode === "string" ? vars.hsnCode : ""),
    title: item.title,
    name: item.title,
    description: item.description,
    category: item.category,
    productId: item.productId,
  });
}

export function withQuotationItemHsn<T extends object>(
  item: T,
): T & { hsnCode: string; variableValues: Record<string, unknown> } {
  const record = item as T & {
    hsnCode?: unknown;
    title?: unknown;
    description?: unknown;
    category?: unknown;
    productId?: unknown;
    variableValues?: unknown;
  };
  const hsnCode = quotationItemHsn({
    hsnCode: typeof record.hsnCode === "string" ? record.hsnCode : null,
    title: typeof record.title === "string" ? record.title : null,
    description: typeof record.description === "string" ? record.description : null,
    category: typeof record.category === "string" ? record.category : null,
    productId: typeof record.productId === "string" ? record.productId : null,
    variableValues: record.variableValues,
  });
  const variableValues = {
    ...asVarMap(record.variableValues),
    hsnCode,
  };
  return { ...item, hsnCode, variableValues };
}
