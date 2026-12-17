import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // jsPDF dan ExcelJS dipakai di route handler (server), jangan dibundel.
  serverExternalPackages: ["jspdf", "jspdf-autotable", "exceljs"],
};

export default nextConfig;
