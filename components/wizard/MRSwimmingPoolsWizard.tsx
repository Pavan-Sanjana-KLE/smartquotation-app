"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { QuotationFormValues, QuotationItemForm } from "@/types";
import ProductSelect from "@/components/ProductSelect";
import { renderTemplate, extractTemplateVariables } from "@/lib/utils";
import {
  applyMRPoolMetricsToSpecs,
  getDefaultMRItems,
  isOverflowPool,
} from "@/lib/mr-pool-utils";
import {
  addSpecSection,
  removeSpecSection,
  resolveSpecSectionFlags,
  hiddenSpecSections,
  POOL_SPEC_SECTION_LABELS,
  DEFAULT_SPEC_SECTION_FLAGS,
  type PoolSpecSectionId,
} from "@/lib/mr-pool-spec-sections";
import { MR_MASTER_TEMPLATE } from "@/lib/templates/mr-master-template";
import "@/styles/wizard.css";
import "@/styles/dialog.css";
import { CheckCircle2, AlertTriangle, Loader2, Plus, PenLine, FilePenLine } from "lucide-react";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAppAlert } from "@/components/ui/AppAlert";
import { quotationItemHsn } from "@/lib/hsn-codes";

const DEFAULT_TERMS = MR_MASTER_TEMPLATE.terms ?? `1. Single phase connection up to the plant room is in your scope of work.
2. Back wash line after the plant room and water supply to balance tank is in your scope.
3. All Civil works are at your scope.
4. Rates are valid for 30 days from the date of quotation.`;

const DEFAULT_PAYMENT = MR_MASTER_TEMPLATE.paymentTerms ?? `1. 30% Payment along with the PO.
2. 30% payment after bar bending.
3. 30% During tile fixing work.
4. 10% On successful commissioning and testing.`;

const DEFAULT_SECTIONS = [
  { code: "A", title: "PLANT ROOM EQUIPMENTS", included: true, sortOrder: 1 },
  { code: "B", title: "FILTRATION ROOM ELECTRICAL WORK", included: true, sortOrder: 2 },
  { code: "C", title: "ELECTRICAL CONTROL PANEL WITH TIMER", included: true, sortOrder: 3 },
  { code: "D", title: "SUPPLY OF SWIMMING POOL MAINTENANCE CLEANING KIT", included: true, sortOrder: 4 },
  { code: "Part 2", title: "Part2:POOL FINISHES", included: true, sortOrder: 5 },
];

const TOTAL_STEPS = 6;

interface Props {
  id?: string;
  mode?: "edit" | "duplicate";
  sample?: string;
}

export default function MRSwimmingPoolsWizard({ id, mode = "edit", sample }: Props) {
  const router = useRouter();
  const { showConfirm, dialog: confirmDialog } = useConfirmDialog();
  const { showAlert, alertDialog } = useAppAlert();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quoteId, setQuoteId] = useState<string | null>(id || null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);
  const [isDraftQuotation, setIsDraftQuotation] = useState(true);
  const [finalizeFailed, setFinalizeFailed] = useState(false);

  const [formData, setFormData] = useState<QuotationFormValues>(() => ({
    customerName: "",
    customerAddress: "",
    customerPhone: "",
    customerEmail: "",
    quoteNumber: `MR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
    date: new Date().toISOString().split("T")[0],
    gstPercent: MR_MASTER_TEMPLATE.gstPercent || 18,
    projectSpecifications: {
      ...(MR_MASTER_TEMPLATE.projectSpecifications as object),
      ...DEFAULT_SPEC_SECTION_FLAGS,
      includeBalancingTank: false,
    },
    items: [],
    sections: [...(MR_MASTER_TEMPLATE.sections || [])] as QuotationFormValues["sections"],
    notes: MR_MASTER_TEMPLATE.notes || "",
    terms: MR_MASTER_TEMPLATE.terms || DEFAULT_TERMS,
    paymentTerms: MR_MASTER_TEMPLATE.paymentTerms || DEFAULT_PAYMENT,
    title: "",
  }));

  const STEPS = [
    { id: 1, name: "Client Details" },
    { id: 2, name: "Pool Specifications" },
    { id: 3, name: "Calculated Values" },
    { id: 4, name: "Products" },
    { id: 5, name: "Terms & Payment" },
    { id: 6, name: "Review & Generate" },
  ];

  const [activeSectionCode, setActiveSectionCode] = useState<string>("A");
  const productsScrollRef = useRef<HTMLDivElement>(null);

  const includedSections = useMemo(
    () => (formData.sections || DEFAULT_SECTIONS)
      .filter((s) => s.included)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    [formData.sections],
  );

  const activeSection = includedSections.find((s) => s.code === activeSectionCode)
    ?? includedSections[0];

  const scrollToSection = useCallback((code: string) => {
    const root = productsScrollRef.current;
    const el = document.getElementById(`mr-section-anchor-${code}`);
    if (root && el) {
      const rootTop = root.getBoundingClientRect().top;
      const elTop = el.getBoundingClientRect().top;
      root.scrollBy({ top: elTop - rootTop - 8, behavior: "smooth" });
    }
    setActiveSectionCode(code);
  }, []);

  useEffect(() => {
    if (step !== 4) return;

    let observer: IntersectionObserver | null = null;
    const timer = window.setTimeout(() => {
      const root = productsScrollRef.current;
      if (!root) return;

      const anchors = includedSections
        .map((sec) => document.getElementById(`mr-section-anchor-${sec.code}`))
        .filter(Boolean) as HTMLElement[];

      if (!anchors.length) return;

      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          const top = visible[0]?.target.getAttribute("data-section-code");
          if (top) setActiveSectionCode(top);
        },
        { root, rootMargin: "-72px 0px -55% 0px", threshold: [0, 0.25, 0.5] },
      );

      anchors.forEach((el) => observer?.observe(el));
    }, 80);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [step, includedSections]);

  useEffect(() => {
    if (step === 4 && includedSections.length) {
      setActiveSectionCode(includedSections[0].code);
    }
  }, [step, includedSections]);

  // Helper to generate title
  const autoGenerateTitle = (name: string, address: string) => {
    const n = name?.trim() || "Client";
    const a = address?.split(",")[0].split("\n")[0].trim() || "Site";
    return `Quotation for ${n} - ${a}`;
  };

  // Recovery logic — skip when loading from a sample
  useEffect(() => {
    if (!id && !sample) {
      const saved = localStorage.getItem("mr_quotation_draft");
      if (saved) {
        setShowRecoveryDialog(true);
      }
    }
  }, [id, sample]);

  // Unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Auto-save to localStorage
  useEffect(() => {
    if (hasUnsavedChanges) {
      localStorage.setItem("mr_quotation_draft", JSON.stringify(formData));
    }
  }, [formData, hasUnsavedChanges]);

  // Debounced server auto-save
  useEffect(() => {
    if (!hasUnsavedChanges || isSubmitting) return;

    const timer = setTimeout(() => {
      handleAutoSave();
    }, 2000);

    return () => clearTimeout(timer);
  }, [formData, hasUnsavedChanges, isSubmitting, isDraftQuotation, quoteId]);

  const handleAutoSave = async () => {
    if (!quoteId) return; // Only auto-save to server if we have an ID
    try {
      const payload = { ...formData, subtotal, grandTotal, isDraft: isDraftQuotation };
      await fetch(`/api/quotations/${quoteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
    } catch (e) {
      console.error("Auto-save failed", e);
    }
  };

  const resumeDraft = () => {
    const saved = localStorage.getItem("mr_quotation_draft");
    if (saved) {
      setFormData(JSON.parse(saved));
      setHasUnsavedChanges(true);
      setIsLoading(false);
    }
    setShowRecoveryDialog(false);
  };

  const applySampleFormData = (data: QuotationFormValues) => {
    const enriched = {
      ...data,
      quoteNumber: `MR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
      items: data.items.map((it) => ({
        ...it,
        description: it.templateText
          ? renderTemplate(it.templateText, it.variableValues || {})
          : it.description,
        templateText: it.templateText || it.description,
        hsnCode: quotationItemHsn(it),
        variableValues: { ...(it.variableValues || {}), hsnCode: quotationItemHsn(it) },
      })),
    };
    setFormData(enriched);
    setHasUnsavedChanges(true);
    setIsLoading(false);
  };

  const startNew = () => {
    localStorage.removeItem("mr_quotation_draft");
    const initial = {
      ...JSON.parse(JSON.stringify(MR_MASTER_TEMPLATE)),
      quoteNumber: `MR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().split("T")[0],
      customerName: "",
      customerAddress: "",
      customerPhone: "",
      customerEmail: "",
    };
    initial.items = getDefaultMRItems(initial.items, initial.projectSpecifications?.typeOfPool).map((it: any) => ({
      ...it,
      description: renderTemplate(it.description, it.variableValues || {}),
      templateText: it.description
    }));
    setFormData(initial);
    setIsLoading(false);
    setShowRecoveryDialog(false);
  };

  useEffect(() => {
    if (id) {
      fetch(`/api/quotations/${id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.error) {
            void showAlert({
              title: "Load failed",
              message: data.error,
              variant: "error",
            });
            setIsLoading(false);
            return;
          }
          // Map data to form structure
          const mappedData: QuotationFormValues = {
            customerName: data.customer.name,
            customerAddress: data.customer.address,
            customerPhone: (data.customer.phone || "").replace(/\D/g, "").slice(0, 10),
            customerEmail: data.customer.email || "",
            quoteNumber: mode === "duplicate" ? `MR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}` : data.quoteNumber,
            date: new Date(data.date).toISOString().split("T")[0],
            gstPercent: data.gstPercent,
            projectSpecifications: {
              ...data.projectSpecifications,
              poolLength: String(data.projectSpecifications?.poolLength ?? ""),
              poolWidth: String(data.projectSpecifications?.poolWidth ?? ""),
              poolDepth: String(data.projectSpecifications?.poolDepth ?? ""),
              plantRoomLength: String(data.projectSpecifications?.plantRoomLength ?? "8"),
              plantRoomWidth: String(data.projectSpecifications?.plantRoomWidth ?? "8"),
              plantRoomHeight: String(data.projectSpecifications?.plantRoomHeight ?? "6"),
              kidPoolLength: String(data.projectSpecifications?.kidPoolLength ?? ""),
              kidPoolWidth: String(data.projectSpecifications?.kidPoolWidth ?? ""),
              kidPoolDepth: String(data.projectSpecifications?.kidPoolDepth ?? ""),
              balancingTankLength: String(data.projectSpecifications?.balancingTankLength ?? ""),
              balancingTankWidth: String(data.projectSpecifications?.balancingTankWidth ?? ""),
              balancingTankDepth: String(data.projectSpecifications?.balancingTankDepth ?? ""),
              turnoverPeriod: String(data.projectSpecifications?.turnoverPeriod ?? "4"),
            },
            items: data.items.map((it: any) => ({
              ...it,
              title: it.title || it.category || "",
              hsnCode: quotationItemHsn(it),
              variableValues: { ...(it.variableValues || {}), hsnCode: quotationItemHsn(it) },
            })),
            sections: (data.sections && data.sections.length > 0) ? data.sections : DEFAULT_SECTIONS,
            notes: data.notes || "",
            terms: data.terms || DEFAULT_TERMS,
            paymentTerms: data.paymentTerms || DEFAULT_PAYMENT,
            title: data.title || "",
          };
          setFormData(mappedData);
          if (mode === "duplicate") {
            setQuoteId(null);
            setIsDraftQuotation(true);
          } else {
            setIsDraftQuotation(!!data.isDraft);
          }
          setIsLoading(false);
        });
    } else if (sample) {
      localStorage.removeItem("mr_quotation_draft");
      setShowRecoveryDialog(false);
      setIsLoading(true);
      fetch(`/api/quotations/samples/${encodeURIComponent(sample)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.error) {
            void showAlert({
              title: "Sample load failed",
              message: data.error,
              variant: "error",
            });
            setIsLoading(false);
            return;
          }
          applySampleFormData(data);
        })
        .catch(() => {
          void showAlert({
            title: "Sample load failed",
            message: "Failed to load sample quotation.",
            variant: "error",
          });
          setIsLoading(false);
        });
    } else {
      const saved = localStorage.getItem("mr_quotation_draft");
      if (saved) {
        setShowRecoveryDialog(true);
        setIsLoading(false);
      } else {
        const initial = {
          ...JSON.parse(JSON.stringify(MR_MASTER_TEMPLATE)),
          quoteNumber: `MR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
          date: new Date().toISOString().split("T")[0],
          customerName: "",
          customerAddress: "",
          customerPhone: "",
          customerEmail: "",
        };
        initial.items = getDefaultMRItems(initial.items, initial.projectSpecifications?.typeOfPool).map((it: any) => ({
          ...it,
          description: renderTemplate(it.description, it.variableValues || {}),
          templateText: it.description
        }));
        setFormData(initial);
        setIsLoading(false);
      }
    }
  }, [id, sample, mode]);

  const specSectionFlags = useMemo(
    () => resolveSpecSectionFlags(formData.projectSpecifications),
    [formData.projectSpecifications],
  );

  const handleRemoveSpecSection = (sectionId: PoolSpecSectionId) => {
    setFormData((prev) => ({
      ...prev,
      projectSpecifications: applyMRPoolMetricsToSpecs(
        removeSpecSection(prev.projectSpecifications, sectionId),
      ),
    }));
    setHasUnsavedChanges(true);
  };

  const handleAddSpecSection = (sectionId: PoolSpecSectionId) => {
    setFormData((prev) => ({
      ...prev,
      projectSpecifications: applyMRPoolMetricsToSpecs(
        addSpecSection(prev.projectSpecifications, sectionId),
      ),
    }));
    setHasUnsavedChanges(true);
  };

  const subtotal = formData.items.reduce((sum, item) => {
    const section = formData.sections?.find((s) => s.code === item.section);
    if (section && !section.included) return sum;
    return sum + Number(item.amount || 0);
  }, 0);
  const gstAmount = (subtotal * formData.gstPercent) / 100;
  const grandTotal = subtotal + gstAmount;

  const resetPhase = async () => {
    const confirmed = await showConfirm({
      title: "Reset this step?",
      message: "All changes in this step will be lost and defaults will be restored.",
      confirmLabel: "Reset",
      variant: "danger",
    });
    if (!confirmed) return;

    if (step === 1) {
      setFormData(prev => ({
        ...prev,
        customerName: "",
        customerAddress: "",
        customerPhone: "",
        customerEmail: "",
      }));
    } else if (step === 2) {
      setFormData(prev => {
        const nextSpecs = {
          ...prev.projectSpecifications,
          poolLength: "",
          poolWidth: "",
          poolDepth: "",
          shapeOfPool: "",
          typeOfPool: "",
          plantRoomLength: "",
          plantRoomWidth: "",
          plantRoomHeight: "",
          plantRoomSize: "",
          kidPoolLength: "",
          kidPoolWidth: "",
          kidPoolDepth: "",
          balancingTankLength: "",
          balancingTankWidth: "",
          balancingTankDepth: "",
          turnoverPeriod: "",
          ...DEFAULT_SPEC_SECTION_FLAGS,
          includeBalancingTank: false,
        };
        return {
          ...prev,
          projectSpecifications: applyMRPoolMetricsToSpecs(nextSpecs)
        };
      });
    } else if (step === 3) {
      ["poolVolume", "waterVolumeLiters", "totalPoolVolume", "filtrationVolume", "filtrationFlowRate", "tilingArea", "copingArea", "waterproofingArea", "plantRoomSize"].forEach(m => resetMetric(m));
    } else if (step === 4) {
      setFormData((prev) => {
        const resetItems = getDefaultMRItems(
          JSON.parse(JSON.stringify(MR_MASTER_TEMPLATE.items || [])) as QuotationItemForm[],
          prev.projectSpecifications.typeOfPool,
        ).map((it: any) => ({
          ...it,
          description: renderTemplate(it.description, it.variableValues || {}),
          templateText: it.description,
        }));
        return { ...prev, items: resetItems };
      });
    } else if (step === 5) {
      setFormData((prev) => ({
        ...prev,
        terms: DEFAULT_TERMS,
        paymentTerms: DEFAULT_PAYMENT,
      }));
    }
  };

  const nextStep = async () => {
    if (step === 5) {
      const ok = await handleSubmit(false, true);
      if (ok) setStep(6);
    } else {
      setStep((s) => Math.min(s + 1, TOTAL_STEPS));
    }
  };
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const handleInputChange = (field: keyof QuotationFormValues, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "customerName" || field === "customerAddress") {
        if (!prev.title || prev.title === autoGenerateTitle(prev.customerName, prev.customerAddress)) {
          next.title = autoGenerateTitle(next.customerName, next.customerAddress);
        }
      }
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const handlePhoneChange = (value: string) => {
    handleInputChange("customerPhone", value.replace(/\D/g, "").slice(0, 10));
  };

  const handleSpecChange = (field: string, value: string) => {
    setFormData((prev) => {
      let nextSpecs = { ...prev.projectSpecifications, [field]: value };

      if (field === "typeOfPool") {
        const masterItems = MR_MASTER_TEMPLATE.items ?? [];
        const filteredMaster = getDefaultMRItems(masterItems as any, value);
        const existingTitles = new Set(prev.items.map((it) => (it.title ?? "").toUpperCase()));
        const itemsToAdd = filteredMaster.filter(
          (it) => !existingTitles.has((it.title ?? "").toUpperCase()),
        );
        const nextItems = [
          ...prev.items,
          ...itemsToAdd.map((it: any) => ({
            ...it,
            description: renderTemplate(it.description, it.variableValues || {}),
            templateText: it.description,
          })),
        ].sort((a, b) => {
          const sectionOrder = ["A", "B", "C", "D", "Part 2"];
          const sectionDiff = sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section);
          if (sectionDiff !== 0) return sectionDiff;
          return a.serialNo - b.serialNo;
        });

        nextSpecs = applyMRPoolMetricsToSpecs(nextSpecs);
        return { ...prev, projectSpecifications: nextSpecs, items: nextItems };
      }

      nextSpecs = applyMRPoolMetricsToSpecs(nextSpecs);
      return { ...prev, projectSpecifications: nextSpecs };
    });
    setHasUnsavedChanges(true);
  };

  const setMetricOverride = (field: string, value: string) => {
    setFormData(prev => {
      const nextSpecs = {
        ...prev.projectSpecifications,
        [field]: value,
        [`${field}Override`]: true
      };
      return { ...prev, projectSpecifications: nextSpecs };
    });
    setHasUnsavedChanges(true);
  };

  const resetMetric = (field: string) => {
    setFormData(prev => {
      const nextSpecs = { ...prev.projectSpecifications, [`${field}Override`]: false };
      const recalculated = applyMRPoolMetricsToSpecs(nextSpecs);
      return { ...prev, projectSpecifications: recalculated };
    });
    setHasUnsavedChanges(true);
  };

  const addItem = (section: string) => {
    const newItem: QuotationItemForm = {
      section,
      serialNo: formData.items.filter((i) => i.section === section).length + 1,
      category: "General",
      title: "",
      description: "Enter product description",
      warranty: "0",
      qty: 1,
      unit: "Nos",
      rate: 0,
      amount: 0,
      productId: null,
      hsnCode: quotationItemHsn({ title: "", description: "Enter product description", category: "General" }),
      variableValues: { hsnCode: quotationItemHsn({ title: "", description: "Enter product description", category: "General" }) },
      isCustom: true,
    };
    const newIndex = formData.items.length;
    setFormData((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    setHasUnsavedChanges(true);

    // Scroll and focus
    setTimeout(() => {
      const el = document.getElementById(`item-title-${newIndex}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 150);
  };

  const deleteItem = async (index: number) => {
    const confirmed = await showConfirm({
      title: "Remove this item?",
      message: "This line item will be removed from the quotation.",
      confirmLabel: "Remove",
      variant: "danger",
    });
    if (!confirmed) return;
    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems.splice(index, 1);
      return { ...prev, items: newItems };
    });
    setHasUnsavedChanges(true);
  };

  const updateItem = (index: number, field: keyof QuotationItemForm, value: any) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      const item = { ...newItems[index], [field]: value };

      if (field === "qty" || field === "rate") {
        item.amount = Number(item.qty || 0) * Number(item.rate || 0);
      }
      newItems[index] = item;
      return { ...prev, items: newItems };
    });
    setHasUnsavedChanges(true);
  };

  const updateVariable = (idx: number, v: string, val: string) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      const item = newItems[idx];
      const newVars = { ...(item.variableValues || {}), [v]: val };
      item.variableValues = newVars;

      // Live render if we have the template text
      if (item.templateText && !item.descriptionOverride) {
        item.description = renderTemplate(item.templateText, newVars);
      } else if (item.productId && !item.templateText) {
        // Fallback fetch if templateText is missing
        fetch(`/api/products/${item.productId}`)
          .then(res => res.json())
          .then(prod => {
            if (prod.templateText) {
              updateItem(idx, "templateText", prod.templateText);
              if (!item.descriptionOverride) {
                updateItem(idx, "description", renderTemplate(prod.templateText, newVars));
              }
            }
          });
      }

      return { ...prev, items: newItems };
    });
    setHasUnsavedChanges(true);
  };

  const resetDescription = (idx: number) => {
    setFormData(prev => {
      const newItems = [...prev.items];
      const item = newItems[idx];
      item.descriptionOverride = false;
      if (item.templateText) {
        item.description = renderTemplate(item.templateText, item.variableValues || {});
      }
      return { ...prev, items: newItems };
    });
    setHasUnsavedChanges(true);
  };

  const handleSubmit = async (isDraft = false, silent = false): Promise<boolean> => {
    if (isSubmitting) return false;
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        subtotal,
        grandTotal,
        isDraft,
        projectSpecifications: {
          ...formData.projectSpecifications,
          quotationType: "MR_SWIMMING_POOLS",
        },
      };
      const url = quoteId ? `/api/quotations/${quoteId}` : "/api/quotations";
      const method = quoteId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setQuoteId(data.id);
        setIsDraftQuotation(isDraft);
        setFinalizeFailed(false);
        setLastSaved(new Date());
        setHasUnsavedChanges(false);
        localStorage.removeItem("mr_quotation_draft");
        if (isDraft && !silent) {
          await showAlert({
            title: "Draft saved",
            message: "Your quotation draft has been saved.",
            variant: "success",
          });
        }
        return true;
      }
      if (!isDraft) setFinalizeFailed(true);
      await showAlert({
        title: "Save failed",
        message: data.error || "We couldn't save your quotation. Please try again.",
        variant: "error",
      });
      return false;
    } catch {
      if (!isDraft) setFinalizeFailed(true);
      await showAlert({
        title: "Network error",
        message: "We couldn't reach the server. Check your connection and try again.",
        variant: "error",
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const addProductFromCatalog = (
    sectionCode: string,
    product: {
      id: string;
      name: string;
      category?: string;
      templateText?: string;
      description: string;
      warranty?: string;
      unit?: string;
      defaultRate?: number;
      imagePath?: string | null;
      imageText?: string | null;
      hsnCode?: string | null;
      templateVariables?: string[];
      defaultVariableValues?: Record<string, string>;
      poolTypeFilter?: "skimmer" | "overflow" | null;
    },
  ) => {
    const hsnCode = quotationItemHsn({
      hsnCode: product.hsnCode,
      title: product.name,
      description: product.description,
      category: product.category,
      productId: product.id,
    });
    const initialVars: Record<string, string> = {
      ...(product.defaultVariableValues || {}),
      hsnCode,
    };
    (product.templateVariables || []).forEach((v) => {
      if (initialVars[v] === undefined) initialVars[v] = "";
    });
    const newItem: QuotationItemForm = {
      section: sectionCode,
      serialNo: formData.items.filter((it) => it.section === sectionCode).length + 1,
      category: product.category || "General",
      title: product.name,
      templateText: product.templateText || product.description,
      description: renderTemplate(product.templateText || product.description, initialVars),
      warranty: product.warranty || "",
      qty: 1,
      unit: product.unit || "Nos",
      rate: Number(product.defaultRate) || 0,
      amount: Number(product.defaultRate) || 0,
      productId: product.id,
      hsnCode,
      variableValues: initialVars,
      imageUrl: product.imagePath,
      imageText: product.imageText,
      poolTypeFilter: product.poolTypeFilter ?? undefined,
    };
    setFormData((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    setHasUnsavedChanges(true);
  };

  const renderProductCard = (idx: number, displaySerial: number) => {
    const item = formData.items[idx];
    const isTemplate = !!item.productId;
    const templateVariables = item.variableValues
      ? Object.keys(item.variableValues).filter((key) => key !== "hsnCode")
      : [];

    return (
      <div key={idx} className="product-card">
        <div className="product-card-image">
          {item.imageUrl ? (
            <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src={item.imageUrl} alt="product" />
            </div>
          ) : item.imageText ? (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 12,
                color: "#334155",
                textAlign: "center",
                padding: 8,
              }}
            >
              {item.imageText}
            </div>
          ) : (
            <div className="image-upload-placeholder">
              <span style={{ fontSize: '10px' }}>No Image</span>
            </div>
          )}
        </div>

        <div className="product-card-content">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1 }}>
              <span style={{ fontWeight: 700, fontSize: "16px", color: "#64748b" }}>{displaySerial}.</span>
              <input 
                type="text" 
                id={`item-title-${idx}`}
                className="form-control" 
                style={{ fontWeight: 700, fontSize: "16px", border: isTemplate ? "none" : "1px dashed #cbd5e1", padding: isTemplate ? "0" : "8px", background: isTemplate ? "transparent" : "white" }}
                value={item.title ?? ""} 
                onChange={(e) => updateItem(idx, "title", e.target.value)}
                placeholder="Enter Product Title..."
              />
              {item.descriptionOverride && <span className="badge manual">Manual Paragraph</span>}
              {!isTemplate && <span className="badge custom">Custom</span>}
              <span className="badge" style={{ background: "#e0f2fe", color: "#0369a1" }}>
                HSN {quotationItemHsn(item)}
              </span>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button 
                className="btn btn-outline btn-sm" 
                style={{ padding: "6px 12px", fontSize: "12px" }}
                onClick={() => updateItem(idx, "isExpanded", !item.isExpanded)}
              >
                {item.isExpanded ? "Done Editing" : "Edit Paragraph"}
              </button>
              {item.descriptionOverride && (
                <button 
                  className="btn btn-outline btn-sm" 
                  style={{ padding: "6px 12px", fontSize: "12px", color: "#dc2626" }}
                  onClick={() => resetDescription(idx)}
                >
                  Reset
                </button>
              )}
              <button 
                className="btn-icon" 
                style={{ background: "#fee2e2", color: "#dc2626", border: "none", borderRadius: "4px", width: "28px", height: "28px", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                onClick={() => deleteItem(idx)} 
                title="Delete Item"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="product-card-description-preview" style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", borderLeft: "4px solid #4f46e5", marginTop: "12px" }}>
            {(item.description || "").split("\n").map((line, i) => (
              <div key={i} style={{
                color: line.toUpperCase().includes("MAKE :") ? "#1e40af" : "#475569",
                fontWeight: line.toUpperCase().includes("MAKE :") ? 700 : 400,
                fontSize: "14px",
                lineHeight: "1.6"
              }}>{line}</div>
            ))}
          </div>

          {isTemplate && templateVariables.length > 0 && (
            <div className="product-card-variables" style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "12px", background: "#f8fafc", padding: "12px", borderRadius: "8px" }}>
              {templateVariables.map(v => (
                <div key={v} className="variable-field" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>{v.replace(/([A-Z])/g, ' $1').toLowerCase()}</label>
                  <input 
                    type="text" 
                    className="form-control"
                    style={{ height: "36px", padding: "0 12px", fontSize: "13px", width: "150px" }}
                    value={item.variableValues?.[v] || ""} 
                    onChange={(e) => updateVariable(idx, v, e.target.value)} 
                  />
                </div>
              ))}
            </div>
          )}

          {item.isExpanded && (
            <div style={{ marginTop: "12px", borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
              <label style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px", display: "block" }}>Description Override</label>
              <textarea className="form-control" style={{ fontSize: "13px", minHeight: "120px" }} value={item.description} onChange={(e) => {
                updateItem(idx, "description", e.target.value);
                updateItem(idx, "descriptionOverride", true);
              }} />
            </div>
          )}
        </div>

        <div className="product-card-commercials">
          <div className="form-group">
            <label>Warranty</label>
            <input type="text" className="form-control" value={item.warranty} onChange={(e) => updateItem(idx, "warranty", e.target.value)} />
          </div>
          <div className="form-group">
            <label>Qty</label>
            <input type="number" className="form-control" value={item.qty} onChange={(e) => updateItem(idx, "qty", parseFloat(e.target.value))} />
          </div>
          <div className="form-group">
            <label>Unit</label>
            <input type="text" className="form-control" value={item.unit} onChange={(e) => updateItem(idx, "unit", e.target.value)} />
          </div>
          <div className="form-group">
            <label>Rate (₹)</label>
            <input type="number" className="form-control" value={item.rate} onChange={(e) => updateItem(idx, "rate", parseFloat(e.target.value))} />
          </div>
          <div className="form-group" style={{ gridColumn: "span 2" }}>
            <label>Amount (₹)</label>
            <input 
              type="number" 
              className="form-control" 
              style={{ fontWeight: 700, color: "#0369a1" }}
              value={item.amount} 
              onChange={(e) => updateItem(idx, "amount", parseFloat(e.target.value))} 
            />
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) return <div className="wizard-container">Loading...</div>;

  return (
    <div className="wizard-container">
      {confirmDialog}
      {alertDialog}
      <div className="progress-bar" style={{ height: "6px", background: "#e2e8f0", borderRadius: "3px", overflow: "hidden", marginBottom: "32px" }}>
        <div className="progress-fill" style={{ width: `${(step / TOTAL_STEPS) * 100}%`, height: "100%", background: "linear-gradient(to right, #6366f1, #4f46e5)", transition: "width 0.3s ease" }}></div>
      </div>

      <div className="wizard-header" style={{ marginBottom: "32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ fontSize: "1.875rem", fontWeight: "700", color: "#0f172a", marginBottom: "4px" }}>{STEPS[step - 1].name}</h1>
            <p style={{ color: "#64748b", fontSize: "0.875rem" }}>Step {step} of {TOTAL_STEPS}</p>
          </div>
          {lastSaved && (
            <span style={{ fontSize: "0.75rem", color: "#64748b", background: "#f8fafc", padding: "6px 12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
              Autosaved {lastSaved.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {showRecoveryDialog && typeof document !== "undefined" && createPortal(
        <div className="app-dialog-overlay" role="presentation">
          <div
            className="app-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="recovery-dialog-title"
            aria-describedby="recovery-dialog-message"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="app-dialog-header">
              <div className="app-dialog-icon app-dialog-icon--info">
                <FilePenLine size={22} />
              </div>
              <div className="app-dialog-title-wrap">
                <h3 id="recovery-dialog-title" className="app-dialog-title">Resume draft?</h3>
                <p id="recovery-dialog-message" className="app-dialog-message">
                  We found an unsaved quotation from your last visit. Continue editing it, or start with a blank template.
                </p>
              </div>
            </div>
            <div className="app-dialog-actions">
              <button type="button" className="app-dialog-btn app-dialog-btn--cancel" onClick={startNew}>
                Start new
              </button>
              <button type="button" className="app-dialog-btn app-dialog-btn--confirm" onClick={resumeDraft}>
                Resume draft
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      <div
        className={`wizard-step-content${step === 4 ? " wizard-step-content--products" : ""}`}
        style={{
          padding: step === 4 ? "0" : "32px",
          marginTop: "24px",
        }}
      >
        {step === 1 && (
          <div className="metrics-grid">
            <div className="form-grid">
              <div className="form-group"><label>Client Name</label><input type="text" className="form-control" value={formData.customerName || ""} onChange={(e) => handleInputChange("customerName", e.target.value)} /></div>
              <div className="form-group"><label>Date</label><input type="date" className="form-control" value={formData.date || ""} onChange={(e) => handleInputChange("date", e.target.value)} /></div>
              <div className="form-group" style={{ gridColumn: "span 2" }}><label>Site Address</label><textarea className="form-control" value={formData.customerAddress || ""} onChange={(e) => handleInputChange("customerAddress", e.target.value)} /></div>
              <div className="form-group"><label>Phone Number (Optional)</label><input type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" placeholder="10-digit number" className="form-control" value={formData.customerPhone || ""} onChange={(e) => handlePhoneChange(e.target.value)} /></div>
              <div className="form-group" style={{ gridColumn: "span 2" }}><label>Quotation Title</label><input type="text" className="form-control" value={formData.title || ""} onChange={(e) => handleInputChange("title", e.target.value)} /></div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="metrics-card" style={{ maxWidth: "900px", margin: "0 auto" }}>
            <h3 style={{ marginBottom: "20px", textAlign: "center" }}>Pool Specifications</h3>
            <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <label>Pool Shape</label>
                <select
                  className="form-control"
                  value={formData.projectSpecifications.shapeOfPool ?? ""}
                  onChange={(e) => handleSpecChange("shapeOfPool", e.target.value)}
                >
                  <option value="">Select pool shape</option>
                  <option value="Rectangle Pool">Rectangle Pool</option>
                  <option value="Square Pool">Square Pool</option>
                  <option value="Circular Pool">Circular Pool</option>
                  <option value="Oval Pool">Oval Pool</option>
                  <option value="L Shape Pool">L Shape Pool</option>
                  <option value="Infinity Pool">Infinity Pool</option>
                  <option value="Designer Pool">Designer Pool</option>
                  <option value="Custom">Custom</option>
                </select>
                {formData.projectSpecifications.shapeOfPool === "Custom" && (
                  <input
                    type="text"
                    className="form-control"
                    style={{ marginTop: "8px" }}
                    placeholder="Enter custom shape..."
                    onChange={(e) => handleSpecChange("shapeOfPool", e.target.value)}
                  />
                )}
              </div>
              <div className="form-group">
                <label>Pool Type</label>
                <select
                  className="form-control"
                  value={formData.projectSpecifications.typeOfPool ?? ""}
                  onChange={(e) => handleSpecChange("typeOfPool", e.target.value)}
                >
                  <option value="">Select pool type</option>
                  <option value="Skimmer Pool">Skimmer Pool</option>
                  <option value="Overflow Pool">Overflow Pool</option>
                  <option value="Skimmer Type">Skimmer Type</option>
                  <option value="Overflow Type">Overflow Type</option>
                  <option value="Infinity Type">Infinity Type</option>
                  <option value="Jacuzzi">Jacuzzi</option>
                  <option value="Kids Pool">Kids Pool</option>
                  <option value="Lap Pool">Lap Pool</option>
                  <option value="Custom">Custom</option>
                </select>
                {formData.projectSpecifications.typeOfPool === "Custom" && (
                  <input
                    type="text"
                    className="form-control"
                    style={{ marginTop: "8px" }}
                    placeholder="Enter custom type..."
                    onChange={(e) => handleSpecChange("typeOfPool", e.target.value)}
                  />
                )}
              </div>
            </div>

            {specSectionFlags.includeMainPool && (
              <div className="pool-spec-section-block">
                <div className="pool-spec-section-header">
                  <h4>Main Pool</h4>
                  <button
                    type="button"
                    className="pool-spec-section-remove"
                    onClick={() => handleRemoveSpecSection("mainPool")}
                  >
                    Remove
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <label>{formData.projectSpecifications.shapeOfPool?.toLowerCase().includes("circular") ? "Diameter (ft)" : "Length (ft)"}</label>
                    <input type="text" className="form-control" value={formData.projectSpecifications.poolLength} onChange={(e) => handleSpecChange("poolLength", e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>{formData.projectSpecifications.shapeOfPool?.toLowerCase().includes("circular") ? "N/A" : "Width (ft)"}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.projectSpecifications.poolWidth}
                      disabled={formData.projectSpecifications.shapeOfPool?.toLowerCase().includes("circular")}
                      onChange={(e) => handleSpecChange("poolWidth", e.target.value)}
                    />
                  </div>
                  <div className="form-group"><label>Depth (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.poolDepth} onChange={(e) => handleSpecChange("poolDepth", e.target.value)} /></div>
                </div>
              </div>
            )}

            {specSectionFlags.includeKidPool && (
              <div className="pool-spec-section-block">
                <div className="pool-spec-section-header">
                  <h4>Kid Pool</h4>
                  <button
                    type="button"
                    className="pool-spec-section-remove"
                    onClick={() => handleRemoveSpecSection("kidPool")}
                  >
                    Remove
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group"><label>Length (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.kidPoolLength ?? ""} onChange={(e) => handleSpecChange("kidPoolLength", e.target.value)} /></div>
                  <div className="form-group"><label>Width (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.kidPoolWidth ?? ""} onChange={(e) => handleSpecChange("kidPoolWidth", e.target.value)} /></div>
                  <div className="form-group"><label>Depth (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.kidPoolDepth ?? ""} onChange={(e) => handleSpecChange("kidPoolDepth", e.target.value)} /></div>
                </div>
              </div>
            )}

            {specSectionFlags.includePlantRoom && (
              <div className="pool-spec-section-block">
                <div className="pool-spec-section-header">
                  <h4>Plant Room</h4>
                  <button
                    type="button"
                    className="pool-spec-section-remove"
                    onClick={() => handleRemoveSpecSection("plantRoom")}
                  >
                    Remove
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group"><label>Length (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.plantRoomLength} onChange={(e) => handleSpecChange("plantRoomLength", e.target.value)} /></div>
                  <div className="form-group"><label>Width (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.plantRoomWidth} onChange={(e) => handleSpecChange("plantRoomWidth", e.target.value)} /></div>
                  <div className="form-group"><label>Depth (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.plantRoomHeight} onChange={(e) => handleSpecChange("plantRoomHeight", e.target.value)} /></div>
                </div>
              </div>
            )}

            {specSectionFlags.includeBalancingTank && (
              <div className="pool-spec-section-block">
                <div className="pool-spec-section-header">
                  <h4>Balancing Tank</h4>
                  <button
                    type="button"
                    className="pool-spec-section-remove"
                    onClick={() => handleRemoveSpecSection("balancingTank")}
                  >
                    Remove
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group"><label>Length (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.balancingTankLength ?? ""} onChange={(e) => handleSpecChange("balancingTankLength", e.target.value)} /></div>
                  <div className="form-group"><label>Width (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.balancingTankWidth ?? ""} onChange={(e) => handleSpecChange("balancingTankWidth", e.target.value)} /></div>
                  <div className="form-group"><label>Depth (ft)</label><input type="text" className="form-control" value={formData.projectSpecifications.balancingTankDepth ?? ""} onChange={(e) => handleSpecChange("balancingTankDepth", e.target.value)} /></div>
                </div>
              </div>
            )}

            {specSectionFlags.includeTurnoverPeriod && (
              <div className="pool-spec-section-block">
                <div className="pool-spec-section-header">
                  <h4>Turnover Period</h4>
                  <button
                    type="button"
                    className="pool-spec-section-remove"
                    onClick={() => handleRemoveSpecSection("turnoverPeriod")}
                  >
                    Remove
                  </button>
                </div>
                <div className="form-group">
                  <label>Turnover Period (Hours)</label>
                  <input type="text" className="form-control" value={formData.projectSpecifications.turnoverPeriod} onChange={(e) => handleSpecChange("turnoverPeriod", e.target.value)} />
                </div>
              </div>
            )}

            {hiddenSpecSections(specSectionFlags).length > 0 && (
              <div className="pool-spec-add-sections">
                <span className="pool-spec-add-label">Add section:</span>
                {hiddenSpecSections(specSectionFlags).map((sectionId) => (
                  <button
                    key={sectionId}
                    type="button"
                    className="btn-secondary pool-spec-add-btn"
                    onClick={() => handleAddSpecSection(sectionId)}
                  >
                    + {POOL_SPEC_SECTION_LABELS[sectionId]}
                  </button>
                ))}
              </div>
            )}
            
            <div style={{ marginTop: "40px", textAlign: "center" }}>
              <button className="btn btn-primary" onClick={nextStep}>Calculate Metrics →</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="metrics-card" style={{ maxWidth: "900px", margin: "0 auto" }}>
            <h2 style={{ textAlign: "center", marginBottom: "8px" }}>Calculated Values</h2>
            <p style={{ textAlign: "center", color: "#64748b", marginBottom: "32px" }}>
              Geometric actuals are computed from pool dimensions. Design values are used on the quotation PDF and can be adjusted.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {[
                {
                  actualKey: "actualWaterVolumeLiters",
                  designKey: "waterVolumeLiters",
                  actualLabel: "Actual Water Volume (Main Pool)",
                  designLabel: "Design Water Volume (Main Pool — PDF)",
                },
                {
                  actualKey: "actualTotalPoolVolume",
                  designKey: "totalPoolVolume",
                  actualLabel: "Actual Total Pool Volume",
                  designLabel: "Design Total Pool Volume (PDF)",
                },
              ].map((pair) => {
                const specs = formData.projectSpecifications as Record<string, string | boolean | undefined>;
                const isOverridden = specs[`${pair.designKey}Override`];
                return (
                  <div key={pair.designKey} className="metric-pair-card">
                    <div className="metric-pair-actual">
                      <span className="metric-label">{pair.actualLabel}</span>
                      <span className="metric-actual-value">{specs[pair.actualKey] || "—"}</span>
                      <span className="badge auto">Auto Calculated</span>
                    </div>
                    <div className={`metric-card ${isOverridden ? "manual-override" : ""}`}>
                      <div className="metric-header">
                        <span className="metric-label">{pair.designLabel}</span>
                        {isOverridden ? (
                          <span className="badge manual">Admin Override</span>
                        ) : (
                          <span className="badge auto">Auto Calculated</span>
                        )}
                      </div>
                      <div className="metric-body">
                        <input
                          type="text"
                          className="metric-input"
                          value={String(specs[pair.designKey] ?? "")}
                          onChange={(e) => setMetricOverride(pair.designKey, e.target.value)}
                        />
                        {isOverridden ? (
                          <button className="reset-btn" type="button" onClick={() => resetMetric(pair.designKey)}>
                            Reset
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                {[
                  { label: "Water Volume (Cft)", key: "poolVolume", actualKey: null },
                  { label: "Filtration Volume (Ltrs)", key: "filtrationVolume", actualKey: null },
                  { label: "Filtration Flow Rate", key: "filtrationFlowRate", actualKey: null },
                  {
                    label: "Tiling Area (Sft)",
                    key: "tilingArea",
                    actualKey: "actualTilingArea",
                  },
                  {
                    label: "Coping Area (Rft)",
                    key: "copingArea",
                    actualKey: "actualCopingArea",
                  },
                  {
                    label: "Waterproofing Area (Sft)",
                    key: "waterproofingArea",
                    actualKey: "actualWaterproofingArea",
                  },
                  ...(specSectionFlags.includePlantRoom
                    ? [{ label: "Plant Room Size", key: "plantRoomSize", actualKey: null }]
                    : []),
                  ...(specSectionFlags.includeBalancingTank
                    ? [{ label: "Balancing Tank Size", key: "balancingTankSize", actualKey: null }]
                    : []),
                ].map((m) => {
                  const specs = formData.projectSpecifications as Record<string, string | boolean | undefined>;
                  const isOverridden = specs[`${m.key}Override`];
                  return (
                    <div key={m.key} className={`metric-card ${isOverridden ? "manual-override" : ""}`}>
                      {m.actualKey ? (
                        <div className="metric-actual-hint">
                          Calculated: <strong>{specs[m.actualKey] || "—"}</strong>
                        </div>
                      ) : null}
                      <div className="metric-header">
                        <span className="metric-label">{m.label}</span>
                        {isOverridden ? (
                          <span className="badge manual">Admin Override</span>
                        ) : (
                          <span className="badge auto">Auto Calculated</span>
                        )}
                      </div>
                      <div className="metric-body">
                        <input
                          type="text"
                          className="metric-input"
                          value={String(specs[m.key] ?? "")}
                          onChange={(e) => setMetricOverride(m.key, e.target.value)}
                        />
                        {isOverridden ? (
                          <button className="reset-btn" type="button" onClick={() => resetMetric(m.key)}>
                            Reset
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ marginTop: "40px", textAlign: "center" }}>
              <button className="btn btn-primary" onClick={nextStep}>Looks Correct, Continue →</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="products-step">
            <div className="products-step-sticky-bar">
              <div className="products-active-section">
                <span className="products-active-label">Current section</span>
                <strong>{activeSection?.title ?? "Products"}</strong>
              </div>
              <div className="products-section-nav">
                {includedSections.map((sec) => (
                  <button
                    key={sec.code}
                    type="button"
                    className={`products-section-pill${activeSectionCode === sec.code ? " active" : ""}`}
                    onClick={() => scrollToSection(sec.code)}
                  >
                    {sec.code === "Part 2" ? "Part 2" : sec.code}
                  </button>
                ))}
              </div>
              <button className="btn btn-add-custom" type="button" onClick={() => addItem(activeSectionCode)}>
                <Plus size={16} />
                Add custom item
              </button>
            </div>

            <div ref={productsScrollRef} className="products-scroll-panel">
              {includedSections.map((sec) => {
                const sectionItems = formData.items.filter((it) => it.section === sec.code);

                return (
                  <section
                    key={sec.code}
                    id={`mr-section-anchor-${sec.code}`}
                    data-section-code={sec.code}
                    className="products-section-block"
                  >
                    <div className="products-section-header">
                      <h3>{sec.title}</h3>
                      <span className="products-section-count">{sectionItems.length} items</span>
                    </div>

                    {sectionItems.map((it, i) => {
                      const actualIdx = formData.items.findIndex((orig) => orig === it);
                      return renderProductCard(actualIdx, i + 1);
                    })}

                    <div className="products-add-panel">
                      <div className="products-add-panel-header">
                        <span className="products-add-panel-icon-wrap" aria-hidden>
                          <Plus size={18} />
                        </span>
                        <div>
                          <strong>Add to {sec.title}</strong>
                          <span>Search the catalog or create a blank line item</span>
                        </div>
                      </div>
                      <ProductSelect
                        value=""
                        sectionFilter={sec.code}
                        placeholder={`Search products in ${sec.title}…`}
                        companyType="MR_SWIMMING_POOLS"
                        onChange={(product) => {
                          if (product) addProductFromCatalog(sec.code, product);
                        }}
                      />
                      <div className="products-add-divider">
                        <span>or</span>
                      </div>
                      <button className="btn btn-add-manual" type="button" onClick={() => addItem(sec.code)}>
                        <PenLine size={16} />
                        Add blank manual item
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="metrics-card wizard-terms-step" style={{ maxWidth: "900px", margin: "0 auto" }}>
            <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "24px", textAlign: "center" }}>
              Edit the terms and payment schedule below. These appear on the final quotation PDF.
            </p>
            <div className="form-group">
              <label className="wizard-terms-label">TERMS &amp; CONDITIONS</label>
              <textarea
                className="form-control wizard-terms-textarea"
                rows={8}
                value={formData.terms || ""}
                onChange={(e) => handleInputChange("terms", e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginTop: "24px" }}>
              <label className="wizard-terms-label">PAYMENT TERMS</label>
              <textarea
                className="form-control wizard-terms-textarea"
                rows={8}
                value={formData.paymentTerms || ""}
                onChange={(e) => handleInputChange("paymentTerms", e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 6 && (
          <div style={{ textAlign: "center", padding: "40px" }}>
            {isSubmitting ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
                <Loader2 size={40} className="animate-spin text-blue-600" />
                <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A" }}>Saving Quotation...</h2>
                <p style={{ color: "#64748b", fontSize: "14px" }}>Please wait while we finalize your documents.</p>
              </div>
            ) : !quoteId || isDraftQuotation || finalizeFailed ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
                <AlertTriangle size={40} className="text-red-500" />
                <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A" }}>Save Failed</h2>
                <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>We couldn't save your quotation. Please check your connection and try again.</p>
                <button className="btn-primary" onClick={() => { setFinalizeFailed(false); void handleSubmit(false); }}>Try Saving Again</button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "24px" }}>
                <div style={{ 
                  width: "80px", 
                  height: "80px", 
                  borderRadius: "50%", 
                  background: "rgba(34, 197, 94, 0.1)", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center",
                  color: "#10b981"
                }}>
                  <CheckCircle2 size={40} />
                </div>
                
                <div>
                  <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#0F172A", marginBottom: "8px" }}>Quotation Ready!</h2>
                  <p style={{ color: "#64748b", fontSize: "14px" }}>Your quotation has been successfully generated and is ready for use.</p>
                </div>

                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "1fr 1fr", 
                  gap: "16px", 
                  width: "100%", 
                  maxWidth: "400px",
                  marginTop: "12px"
                }}>
                  <button 
                    className="btn-primary" 
                    style={{ 
                      background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)", 
                      border: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      height: "48px"
                    }} 
                    onClick={() => window.open(`/api/quotations/${quoteId}/pdf?disposition=inline`, "_blank")}
                  >
                    Preview PDF
                  </button>
                  <button 
                    className="btn-primary" 
                    style={{ 
                      background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)", 
                      border: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      height: "48px"
                    }} 
                    onClick={() => window.open(`/api/quotations/${quoteId}/docx`, "_blank")}
                  >
                    Download Word
                  </button>
                </div>

                <div style={{ 
                  borderTop: "1px solid #f1f5f9", 
                  paddingTop: "24px", 
                  width: "100%", 
                  maxWidth: "400px",
                  display: "flex",
                  justifyContent: "center",
                  gap: "12px"
                }}>
                  <button className="btn-secondary" onClick={() => setStep(1)}>Edit Details</button>
                  <button className="btn-secondary" onClick={() => router.push("/history")}>Back to History</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="wizard-footer">
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {step > 1 && <button type="button" className="btn btn-outline" onClick={prevStep}>← Back</button>}
          {step < TOTAL_STEPS && (
            <button
              type="button"
              className="btn btn-outline wizard-btn-reset"
              onClick={resetPhase}
              title="Reset this phase to defaults"
            >
              Reset Phase
            </button>
          )}
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          {step < TOTAL_STEPS && <button type="button" className="btn btn-secondary" disabled={isSubmitting} onClick={() => handleSubmit(true)}>Save Draft</button>}
          {step < TOTAL_STEPS && <button type="button" className="btn btn-primary" disabled={isSubmitting} onClick={nextStep}>{isSubmitting ? "Saving..." : step === 5 ? "Save & Review →" : "Next Step →"}</button>}
        </div>
      </div>
    </div>
  );
}
