import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { OrderItem } from "@/types/marketplace";

export function downloadBodloOrderReceipt(order: OrderItem): void {
  const doc = new jsPDF();

  const listingTitle =
    typeof order.listingId === "object" && order.listingId
      ? order.listingId.title
      : "Marketplace Item";
  const listingCondition =
    typeof order.listingId === "object" && order.listingId?.condition
      ? order.listingId.condition
      : "Pre-owned";
  const buyerName =
    typeof order.buyerId === "object" && order.buyerId
      ? order.buyerId.name
      : "Bodlo Buyer";
  const buyerEmail =
    typeof order.buyerId === "object" && order.buyerId?.email
      ? order.buyerId.email
      : "";
  const sellerName =
    typeof order.sellerId === "object" && order.sellerId
      ? order.sellerId.businessName || order.sellerId.name
      : "Bodlo Seller";

  const transactionId = order.payment?.transactionId || "Pending / Recorded via SSLCommerz";
  const orderDate = new Date(order.createdAt).toLocaleString();

  // Header Banner
  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, 210, 36, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("BODLO", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Community Marketplace for Pre-Owned Goods", 14, 26);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("OFFICIAL ORDER RECEIPT", 196, 18, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Issued: ${new Date().toLocaleDateString()}`, 196, 26, {
    align: "right",
  });

  // Order Metadata
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Order Details", 14, 48);
  doc.text("Shipping & Parties", 110, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Order ID: ${order._id}`, 14, 55);
  doc.text(`Order Date: ${orderDate}`, 14, 61);
  doc.text(`Order Status: ${order.status.toUpperCase()}`, 14, 67);
  doc.text(`Payment Status: ${order.paymentStatus.toUpperCase()}`, 14, 73);
  doc.text(`Transaction ID: ${transactionId}`, 14, 79);

  doc.text(`Buyer: ${buyerName}${buyerEmail ? ` (${buyerEmail})` : ""}`, 110, 55);
  doc.text(`Seller: ${sellerName}`, 110, 61);
  const addressLines = doc.splitTextToSize(
    `Ship To: ${order.shippingAddress}`,
    86
  ) as string[];
  doc.text(addressLines, 110, 67);

  const safeAmount = Number.isFinite(order.amount) ? order.amount : 0;
  const hasFraction = Math.abs(safeAmount % 1) > Number.EPSILON;
  const formattedAmount = safeAmount.toLocaleString("en-BD", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  });

  // Item Table
  autoTable(doc, {
    startY: 92,
    head: [["Item", "Condition", "Qty", "Unit Price", "Total"]],
    body: [
      [
        listingTitle,
        listingCondition,
        "1",
        `BDT ${formattedAmount}`,
        `BDT ${formattedAmount}`,
      ],
    ],
    theme: "striped",
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    styles: {
      fontSize: 10,
      cellPadding: 4,
    },
    columnStyles: {
      2: { halign: "center" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
  });

  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 130;

  // Summary Total
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Total Paid: BDT ${formattedAmount}`, 196, finalY + 14, {
    align: "right",
  });

  // Footer
  doc.setDrawColor(229, 231, 235);
  doc.line(14, 272, 196, 272);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    "Thank you for buying pre-owned with Bodlo. Keep this PDF receipt for your records.",
    105,
    280,
    { align: "center" }
  );

  doc.save(`bodlo-receipt-${order._id.slice(-8)}.pdf`);
}
