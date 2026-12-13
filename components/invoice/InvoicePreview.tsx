"use client";

import React from "react";
import { formatCurrencyINR } from "@/lib/utils";
import { assignHsnCode } from "@/lib/hsn-codes";
import "@/styles/invoice.css";

interface InvoiceItem {
  description: string;
  unitPrice: number;
  qty: number;
  total: number;
  hsn?: string;
  gstRate?: number;
  unit?: string;
}

interface BankDetails {
  accountHolder: string;
  accountNumber: string;
  bankName: string;
  branch: string;
  ifscCode: string;
}

interface CustomSection {
  title: string;
  content: string;
}

interface Props {
  data: {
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
    cgstRate: number;
    sgstRate: number;
    roundOff: number;
    bankDetails: BankDetails;
    customSections?: CustomSection[];
    pdfMode?: string;
  };
  totals: {
    subTotal: number;
    cgstAmount: number;
    sgstAmount: number;
    grandTotal: number;
    amountInWords: string;
  };
}

export default function InvoicePreview({ data, totals }: Props) {
  return (
    <div className={`invoice-paper ${data.pdfMode === "SINGLE_PAGE" ? "single-page" : ""}`} style={{ padding: "24px 30px 12px 30px", boxSizing: "border-box" }}>
      <div className="header-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", marginBottom: "6px" }}>
        {/* Left: Logo (195px) */}
        <div style={{ width: "195px" }}>
          <img src="/templates/mr-swimming-pools/logo.png" alt="Logo" style={{ width: "195px", height: "auto" }} />
        </div>

        {/* Right: Content Column (Shifted Right) */}
        <div className="header-content-right" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", paddingLeft: "20px" }}>
          <div className="contact-grid" style={{ display: "grid", gridTemplateColumns: "auto auto", columnGap: "48px", rowGap: "6px", color: "#0E5EA8", fontSize: "13px", fontWeight: 700, marginBottom: "10px" }}>
            <div>☎ +91 9538840277</div>
            <div>✉ mracademyhubli@gmail.com</div>
            <div>☎ +91 9845326115</div>
            <div>🌐 www.mrswimmingacademy.com</div>
          </div>

          <div className="address-tier" style={{ textAlign: "center", color: "#0E5EA8", fontSize: "11.5px", fontWeight: 600, marginBottom: "4px", width: "100%", lineHeight: "1.4" }}>
            Regd. Office: #191, Sri Mallikarjuna, Naveen Park, Kusugal Road,<br />
            Keshwapur, Hubballi - 580 023
          </div>

          <div className="branches-tier" style={{ textAlign: "center", color: "#0E5EA8", fontSize: "10.5px", fontWeight: 600, marginBottom: "10px", width: "100%" }}>
            Branches: &bull; Bengaluru &bull; Mysuru &bull; Kalaburagi
          </div>

          <div className="gst-tier" style={{ textAlign: "right", color: "#111111", fontSize: "11.5px", fontWeight: 700, marginTop: "6px", marginBottom: "2px", width: "100%" }}>
            GSTNo:29ABMFM0120E1ZL
          </div>
        </div>
      </div>

      <div className="blue-divider" style={{ height: "2px", backgroundColor: "#0E5EA8", width: "100%", marginTop: "2px", marginBottom: "8px", clear: "both" }}></div>

      <div className="invoice-title" style={{ margin: "2mm 0", fontSize: "18px", textDecoration: "underline", fontWeight: 800, textAlign: "center", textTransform: "uppercase", color: "#1F2937" }}>Tax Invoice No: {data.invoiceNumber || "___"}</div>

      <div className="invoice-meta" style={{ marginBottom: "4mm", fontSize: "11px", display: "flex", justifyContent: "space-between" }}>
        <div className="invoice-to">
          <h4>To</h4>
          <div>M/s. {data.customerName || "____________________"},</div>
          <div>{data.customerAddress1}</div>
          {data.customerAddress2 && <div>{data.customerAddress2}</div>}
          {data.customerAddress3 && <div>{data.customerAddress3}</div>}
          <div>{data.customerCityPin}</div>
          {data.customerGST && <div style={{ marginTop: '10px', fontWeight: 600 }}>GST: {data.customerGST}</div>}
          {data.customerMobile && <div style={{ fontWeight: 600 }}>MOB: {data.customerMobile}</div>}
        </div>
        <div className="invoice-details">
          <div>Date: {new Date(data.invoiceDate).toLocaleDateString("en-GB").replace(/\//g, ".")}</div>
        </div>
      </div>

      <table className="invoice-table">
        <thead>
          <tr>
            <th style={{ width: "50px" }}>SL. No</th>
            <th>Description</th>
            <th style={{ width: "100px" }}>Unit Per</th>
            <th style={{ width: "60px" }}>Qty</th>
            <th style={{ width: "120px" }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, index) => (
            <tr key={index}>
              <td className="text-center">{index + 1}</td>
              <td style={{ textTransform: 'uppercase', whiteSpace: 'pre-wrap' }}>
                {item.description}
                <div style={{ marginTop: 4, fontSize: 11, fontWeight: 600 }}>
                  HSN: {assignHsnCode({ hsnCode: item.hsn, name: item.description, description: item.description })}
                </div>
              </td>
              <td className="text-right">{Number(item.unitPrice || 0).toFixed(2)}{item.unit ? ` / ${item.unit}` : ""}</td>
              <td className="text-center">{item.qty}</td>
              <td className="text-right">{Number(item.total || 0).toFixed(2)}</td>
            </tr>
          ))}
          {/* Fill empty rows to maintain height if needed, or just let it be dynamic */}
        </tbody>
      </table>

      <div className="invoice-totals-section">
        <table className="totals-table">
          <tbody>
            <tr>
              <td>Sub Total</td>
              <td className="text-right">{Number(totals.subTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr>
              <td>CGST@{data.cgstRate}%</td>
              <td className="text-right">{Number(totals.cgstAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr>
              <td>SGST@{data.sgstRate}%</td>
              <td className="text-right">{Number(totals.sgstAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
            {Number(data.roundOff) !== 0 && (
              <tr>
                <td>Round Off</td>
                <td className="text-right">{Number(data.roundOff || 0).toFixed(2)}</td>
              </tr>
            )}
            <tr>
              <td>Grand Total</td>
              <td className="text-right" style={{ fontWeight: 800 }}>{Number(totals.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="amount-words-section">
        RUPEES : {totals.amountInWords}
      </div>

      <div className="bank-details-section">
        <h4>OUR BANK DETAILS-</h4>
        <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
          <div>{data.bankDetails.accountHolder}</div>
          <div>A/C NO - {data.bankDetails.accountNumber}</div>
          <div>{data.bankDetails.bankName}, {data.bankDetails.branch}</div>
          <div>IFSC CODE - {data.bankDetails.ifscCode}</div>
        </div>
      </div>

      {(data.customSections || []).map((section, idx) => (
        <div key={idx} className="custom-section" style={{ marginTop: '20px' }}>
          <h4 style={{ textDecoration: 'underline', marginBottom: '8px' }}>{section.title}</h4>
          <div style={{ whiteSpace: 'pre-wrap', fontSize: '12px' }}>{section.content}</div>
        </div>
      ))}

      <div className="signature-section" style={{ marginTop: "40px", marginBottom: "5mm", textAlign: "right" }}>
        <div className="footer-declaration" style={{ fontSize: "11px", fontWeight: 700, color: "#1E3A5F", marginBottom: "60px", textTransform: "uppercase" }}>For M R SWIMMING POOLS AND SPA CONSTRUCTION CO.,</div>
        <div className="signature-line" style={{ fontWeight: 800, fontSize: "13px", color: "#111111", textTransform: "uppercase", marginBottom: "6px" }}>AUTHORISED SIGNATORY.</div>
        <div className="signature-divider" style={{ height: "1.5px", backgroundColor: "#0E5EA8", width: "100%", marginBottom: "2px", marginTop: "10px", display: "block", clear: "both", overflow: "hidden" }}></div>
      </div>
    </div>
  );
}
