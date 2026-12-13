const PRODUCT_DIR = "templates/klean-tech/products";

function imageFile(name: string): string {
  return `${PRODUCT_DIR}/${name}.png`;
}

export const KLEAN_TECH_IMAGES = {
  b4545: imageFile("b4545"),
  b6050: imageFile("b6050"),
  rb800: imageFile("rb800"),
} as const;

type ImageSource = {
  imagePath?: string | null;
  imageUrl?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  productCode?: string | null;
  productId?: string | null;
  id?: string | null;
  code?: string | null;
};

type Rule = {
  file: string;
  words: string[];
};

const MACHINE_RULES: Rule[] = [
  { file: "cleanfix-scrubby", words: ["cleanfix", "scrubby"] },
  { file: "comby", words: ["comby"] },
  { file: "flipper", words: ["flipper"] },
  { file: "mistral-vacuum", words: ["mistral"] },
  { file: "nylon-brush", words: ["nylon brush"] },
  { file: "ppn-pad", words: ["ppn"] },
  { file: "sic-pad", words: ["silicon"] },
  { file: "rb100", words: ["rb 100", "rb100", "rb-100"] },
  { file: "rb750", words: ["rb 750", "rb750", "rb-750"] },
  { file: "scrub-750", words: ["scrub 750", "scrub -750"] },
  { file: "rb850", words: ["rb 850", "rb850", "rb-850"] },
  { file: "rb650", words: ["rb650", "rb 650", "rb-650"] },
  { file: "rb800", words: ["rb 800", "rb800", "rb-800", "scrub 800", "scrub -800"] },
  { file: "e6050", words: ["e 6050", "e6050", "e-6050"] },
  { file: "b6050", words: ["b 6050", "b6050", "b-6050", "scrub b6050"] },
  { file: "b4545", words: ["b 4545", "b4545", "b-4545"] },
  { file: "e4545", words: ["e4545", "e 4545", "e-4545"] },
  { file: "e4043", words: ["e4043", "e 4043", "e-4043"] },
  { file: "b70", words: ["b 70", "b70", "b-70"] },
  { file: "jet-e12", words: ["jet e 12", "jet e-12", "e-12"] },
  { file: "jet-e100", words: ["jet e 100", "jet e-100", "e-100"] },
  { file: "jet-e130", words: ["jet e 130", "jet e-130", "e-130"] },
  { file: "floor-kit", words: ["floor cleaner kit", "cleaner kit"] },
  { file: "jet-e170", words: ["jet e 170", "jet e-170", "jet-170", "e-170"] },
  { file: "ivc-accessories", words: ["ivc"] },
  { file: "sd430", words: ["sd 430", "sd430", "sd-430"] },
  { file: "vac-30", words: ["vac 30", "vac -30", "vac-30"] },
  { file: "vac-70", words: ["vac 70", "vac-70"] },
  { file: "wizzard-34p", words: ["wizzard", "wizard", "34p"] },
  { file: "spray-gun", words: ["short gun", "gun with nozzle"] },
  { file: "sotop-440", words: ["sotop 440", "440 tnx"] },
  { file: "sotop-429", words: ["sotop 429", "429 tnx"] },
  { file: "soteco", words: ["soteco", "topper"] },
  { file: "super-vac", words: ["super vac"] },
  { file: "service", words: ["service"] },
];

const SPARE_RULES: Rule[] = [
  { file: "carbon-brush", words: ["carbon brush"] },
  { file: "side-brush", words: ["side brush", "side broom"] },
  { file: "broom", words: ["broom"] },
  { file: "cylindrical-brush", words: ["cylindrical brush", "cyclindrical brush", "main brush"] },
  { file: "sic-brush", words: ["sic", "silicon carbide"] },
  { file: "socket", words: ["socket"] },
  { file: "battery", words: ["battery"] },
  { file: "capacitor", words: ["capacitor", "mfd"] },
  { file: "reducer", words: ["reducer"] },
  { file: "accelerator", words: ["accelerator"] },
  { file: "nozzle", words: ["nozzle"] },
  { file: "angle-joint", words: ["angle joint"] },
  { file: "button", words: ["push button", "button"] },
  { file: "switch", words: ["switch"] },
  { file: "aqua-stop", words: ["aqua stop"] },
  { file: "o-ring", words: ["o ring", "oring", "nilos ring", "nilos", "supporting ring"] },
  { file: "vacuum-motor", words: ["vacuum motor", "suction motor", "vaccum motor", "vm"] },
  { file: "drive-motor", words: ["drive motor", "brush motor", "motor", "mot"] },
  { file: "ball-valve", words: ["ball valve", "valve", "pressure adjustment"] },
  { file: "bush", words: ["bush"] },
  { file: "screw", words: ["screw", "bolt", "stud"] },
  { file: "washer", words: ["washer"] },
  { file: "nut", words: ["nut"] },
  { file: "bellows", words: ["bellow", "bellows"] },
  { file: "belt", words: ["belt"] },
  { file: "fuse", words: ["fuse"] },
  { file: "circuit-breaker", words: ["circuit breaker"] },
  { file: "starter", words: ["starter"] },
  { file: "relay", words: ["relay"] },
  { file: "isolator", words: ["isolator"] },
  { file: "blower", words: ["blower"] },
  { file: "clamp", words: ["clamp"] },
  { file: "hose", words: ["hose"] },
  { file: "hinge", words: ["hinge"] },
  { file: "clip", words: ["circlip", "clip"] },
  { file: "skirt", words: ["skirt", "splash"] },
  { file: "squeegee-lip", words: ["squeegee lip", "sqg lip", "lip"] },
  { file: "squeegee", words: ["squeegee", "squeege", "sqg"] },
  { file: "boot", words: ["boot"] },
  { file: "castor", words: ["castor", "caster"] },
  { file: "wheel", words: ["wheel", "tyre", "tire"] },
  { file: "dust-bag", words: ["dust bag", "dust collection", "filter bag"] },
  { file: "filter", words: ["filter", "hepa"] },
  { file: "cable", words: ["cable", "wire", "power cord", "cord"] },
  { file: "connector", words: ["connector"] },
  { file: "adaptor", words: ["adaptor", "adapter"] },
  { file: "panel", words: ["panel board", "panel", "control board", "driving control"] },
  { file: "controller", words: ["controller", "control panel", "control unit", "pcb", "driver"] },
  { file: "indicator", words: ["indicator"] },
  { file: "float", words: ["float"] },
  { file: "gasket", words: ["gasket", "seal", "sealing tape", "tape"] },
  { file: "gear", words: ["gear", "sprocket", "pinion"] },
  { file: "handle", words: ["handle"] },
  { file: "flap", words: ["flap"] },
  { file: "rubber-strip", words: ["rubber strip", "slot strip", "strip"] },
  { file: "hopper", words: ["hopper"] },
  { file: "tank", words: ["tank"] },
  { file: "floor-pad", words: ["floor pad", "pad"] },
  { file: "spring", words: ["spring"] },
  { file: "bearing", words: ["bearing"] },
  { file: "chain", words: ["chain"] },
  { file: "pump", words: ["pump"] },
  { file: "lever", words: ["lever"] },
  { file: "bracket", words: ["bracket", "diverter"] },
  { file: "pin", words: ["pin", "cotter", "dowel"] },
  { file: "mudguard", words: ["mudguard", "wheel covering"] },
  { file: "bumper", words: ["bumper"] },
  { file: "vacuum-tools", words: ["crevice", "carpet tool", "floor tool", "wet tool", "small tool", "dust tool"] },
  { file: "foam-dispenser", words: ["foam"] },
  { file: "drain-kit", words: ["drain cleaner"] },
  { file: "housing", words: ["housing", "cover"] },
  { file: "rod", words: ["rod"] },
  { file: "pulley", words: ["pulley"] },
  { file: "impeller", words: ["impeller"] },
  { file: "apron", words: ["apron"] },
  { file: "lance", words: ["lance"] },
  { file: "tube", words: ["tube", "wand"] },
  { file: "lock", words: ["lock"] },
  { file: "knob", words: ["knob", "star handle"] },
  { file: "plate", words: ["plate"] },
  { file: "horn", words: ["horn"] },
  { file: "buzzer", words: ["buzzer"] },
  { file: "spray-gun", words: ["gun"] },
  { file: "chemical", words: ["power gen", "excel gold", "chemical", "detergent"] },
  { file: "chassis", words: ["chassis"] },
  { file: "conveyor", words: ["conveyor", "drum conveyor"] },
  { file: "dirt-box", words: ["dirt box"] },
  { file: "holder", words: ["holder"] },
  { file: "catch", words: ["catch"] },
  { file: "disk", words: ["disk", "disc"] },
  { file: "protector", words: ["edge protector", "edge protection", "spray protector", "protector"] },
  { file: "pedal", words: ["pedal"] },
  { file: "shaft", words: ["shaft"] },
  { file: "coupling", words: ["coupling", "flange"] },
  { file: "roller", words: ["roller", "deflector"] },
  { file: "stopper", words: ["stopper"] },
  { file: "sleeve", words: ["sleeve"] },
  { file: "cap", words: ["cap"] },
  { file: "key", words: ["key"] },
  { file: "rope", words: ["rope"] },
  { file: "hood", words: ["hood"] },
  { file: "cam", words: ["cam"] },
  { file: "basket", words: ["basket"] },
  { file: "inlet", words: ["inlet"] },
  { file: "spacer", words: ["spacer"] },
  { file: "shutter", words: ["shutter"] },
  { file: "webbing", words: ["webbing"] },
  { file: "box", words: ["box", "assembly box"] },
  { file: "arm", words: ["arm"] },
  { file: "link", words: ["link"] },
  { file: "brake-shoe", words: ["brake shoe", "brake"] },
  { file: "ball", words: ["steel ball", "ball"] },
  { file: "blister", words: ["blister"] },
  { file: "bow-pipe", words: ["bow pipe", "pipe"] },
  { file: "rail", words: ["rail"] },
  { file: "port", words: ["port"] },
  { file: "tension-band", words: ["tension band"] },
  { file: "cuff", words: ["cuff"] },
  { file: "nylon-brush", words: ["brush"] },
];

function firstLine(value?: string | null): string {
  return String(value ?? "")
    .split(/\r?\n/)[0]
    .trim();
}

function normalize(value?: string | null): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function primaryText(source: ImageSource): string {
  return normalize(firstLine(source.name || source.title || source.description || ""));
}

function extraText(source: ImageSource): string {
  return normalize(
    [source.productCode, source.code, firstLine(source.description)]
      .filter(Boolean)
      .join(" "),
  );
}

function includesAny(text: string, words: string[]): boolean {
  const padded = ` ${text} `;
  return words.some((word) => {
    const needle = normalize(word);
    return Boolean(needle) && padded.includes(` ${needle} `);
  });
}

function matchRules(text: string, rules: Rule[]): string | null {
  if (!text) return null;
  for (const rule of rules) {
    if (includesAny(text, rule.words)) return imageFile(rule.file);
  }
  return null;
}

function isAutoCatalogImage(imagePath?: string | null): boolean {
  const normalized = String(imagePath ?? "")
    .replace(/\\/g, "/")
    .toLowerCase();
  return /templates\/klean-tech\/products\/[^/]+\.png(?:\?.*)?$/.test(normalized);
}

function customImage(source: ImageSource): string | null {
  const raw = String(source.imagePath || source.imageUrl || "").trim();
  if (!raw) return null;
  if (isAutoCatalogImage(raw)) return null;
  return raw;
}

function looksLikeSpecSheet(source: ImageSource): boolean {
  const text = normalize(source.description || source.name || source.title || "");
  return text.includes("scrubbing width") || text.includes("suction width");
}

export function assignKleanTechImage(source: ImageSource): string {
  const custom = customImage(source);
  if (custom) return custom;

  const name = primaryText(source);
  const extra = extraText(source);
  const category = String(source.category || "").toUpperCase();

  if (/^or\b/.test(name) || /^ca\b/.test(name)) {
    if (/^or\b/.test(name)) return imageFile("o-ring");
    if (/^ca\b/.test(name)) return imageFile("cable");
  }

  if (looksLikeSpecSheet(source) && category !== "SPARE") {
    return matchRules(name, MACHINE_RULES) || KLEAN_TECH_IMAGES.rb800;
  }

  if (category !== "SPARE") {
    const machineMatch = matchRules(name, MACHINE_RULES) || matchRules(extra, MACHINE_RULES);
    if (machineMatch) return machineMatch;
    if (category === "MACHINE") return KLEAN_TECH_IMAGES.b4545;
  }

  const spareMatch = matchRules(name, SPARE_RULES) || matchRules(extra, SPARE_RULES);
  if (spareMatch) return spareMatch;

  if (category === "MACHINE" || includesAny(name, ["roots", "scrub", "vac", "jet"])) {
    return KLEAN_TECH_IMAGES.b4545;
  }

  return imageFile("plate");
}

export function isKleanTechCatalogProduct(source: {
  id?: string | null;
  category?: string | null;
}): boolean {
  const category = String(source.category || "").toUpperCase();
  return category === "MACHINE" || category === "SPARE" || String(source.id || "").startsWith("kt-");
}

export function withAssignedKleanTechImage<T extends ImageSource>(row: T): T & { imagePath: string } {
  return {
    ...row,
    imagePath: assignKleanTechImage(row),
  };
}

export function quotationItemKleanTechImage(item: {
  imageUrl?: string | null;
  imagePath?: string | null;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  productId?: string | null;
}): string {
  const first = firstLine(item.title || item.description);
  return assignKleanTechImage({
    imageUrl: item.imageUrl,
    imagePath: item.imagePath,
    title: item.title || first,
    name: first,
    description: item.description,
    category: item.category,
    productId: item.productId,
  });
}

export function isKleanTechQuotation(source: {
  quotationType?: unknown;
  quoteNumber?: unknown;
  projectSpecifications?: unknown;
}): boolean {
  const specs =
    source.projectSpecifications && typeof source.projectSpecifications === "object"
      ? (source.projectSpecifications as Record<string, unknown>)
      : {};
  const type = String(source.quotationType || specs.quotationType || "").toUpperCase();
  const quoteNumber = String(source.quoteNumber || "").toUpperCase();
  return type.includes("KLEAN") || quoteNumber.startsWith("KT-");
}

export function withQuotationItemKleanTechImage<T extends object>(item: T): T & { imageUrl: string } {
  const record = item as T & {
    imageUrl?: unknown;
    imagePath?: unknown;
    title?: unknown;
    description?: unknown;
    category?: unknown;
    productId?: unknown;
  };
  return {
    ...item,
    imageUrl: quotationItemKleanTechImage({
      imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : null,
      imagePath: typeof record.imagePath === "string" ? record.imagePath : null,
      title: typeof record.title === "string" ? record.title : null,
      description: typeof record.description === "string" ? record.description : null,
      category: typeof record.category === "string" ? record.category : null,
      productId: typeof record.productId === "string" ? record.productId : null,
    }),
  };
}
