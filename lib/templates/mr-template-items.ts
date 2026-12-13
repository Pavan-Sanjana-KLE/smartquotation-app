import type { QuotationItemForm } from "@/types";
import { assignHsnCode } from "@/lib/hsn-codes";
import { renderTemplate } from "@/lib/utils";
import { MR_PRODUCT_DEFINITIONS } from "@/lib/templates/mr-product-definitions";

export function buildMRTemplateItems(): QuotationItemForm[] {
  return MR_PRODUCT_DEFINITIONS.map((def) => {
    const hsnCode = assignHsnCode({
      productId: def.id,
      name: def.name,
      description: def.description,
      category: def.category,
    });
    const variableValues = { ...(def.defaultVariableValues ?? {}), hsnCode };
    const description = renderTemplate(def.description, variableValues);
    const qty = def.defaultQty;
    const rate = def.defaultRate;

    return {
      section: def.section,
      serialNo: def.serialNo,
      category: def.category,
      title: def.title,
      description,
      warranty: def.warranty,
      qty,
      unit: def.unit,
      rate,
      amount: qty * rate,
      productId: def.id,
      hsnCode,
      variableValues,
      templateText: def.description,
      imageUrl: def.imagePath,
      imageText: def.imageText ?? null,
      poolTypeFilter: def.poolTypeFilter,
    };
  });
}
