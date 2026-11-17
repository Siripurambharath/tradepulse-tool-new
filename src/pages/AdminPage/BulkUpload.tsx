import React, { useState, useRef } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  AlertCircle,
  Info,
  Users,
  Mail,
  Phone,
  Building2,
  Package,
  AlertTriangle,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  Sparkles,
  TrendingUp,
  Clock,
  BarChart3,
  ArrowUpRight,
  Shield,
  Zap
} from "lucide-react";
import { API_URL } from '@/components/api';

const BASE_URL = API_URL;

interface DuplicateEntry {
  product: string;
  company_name: string;
  contact_numbers: string;
  emails: string;
  message: string;
}

interface SchemaMismatch {
  message: string;
  missingColumns: string[];
  extraColumns: string[];
}

interface UploadStats {
  inserted: number;
  skipped: number;
  duplicates: number;
  totalRows: number;
}

const BuyerBulkUpload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "warning" | "">("");
  const [duplicates, setDuplicates] = useState<DuplicateEntry[]>([]);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [schemaMismatch, setSchemaMismatch] = useState<SchemaMismatch | null>(null);
  const [uploadStats, setUploadStats] = useState<UploadStats | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      if (!validTypes.includes(selectedFile.type) && 
          !selectedFile.name.match(/\.(xlsx|xls)$/)) {
        setMessage("❌ Please select a valid Excel file (.xlsx or .xls)");
        setMessageType("error");
        return;
      }
      setFile(selectedFile);
      setMessage("");
      setMessageType("");
      setDuplicates([]);
      setShowDuplicates(false);
      setSchemaMismatch(null);
      setUploadStats(null);
    } else {
      setFile(null);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
      if (!validTypes.includes(droppedFile.type) && !droppedFile.name.match(/\.(xlsx|xls)$/)) {
        setMessage("❌ Please drop a valid Excel file (.xlsx or .xls)");
        setMessageType("error");
        return;
      }
      setFile(droppedFile);
      setMessage("");
      setMessageType("");
      setDuplicates([]);
      setShowDuplicates(false);
      setSchemaMismatch(null);
      setUploadStats(null);
    }
  };

  const resetForm = () => {
    setFile(null);
    setMessage("");
    setMessageType("");
    setDuplicates([]);
    setShowDuplicates(false);
    setSchemaMismatch(null);
    setUploadStats(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const downloadTemplate = async () => {
    try {
      const res = await axios.get(
        `${BASE_URL}/api/buyers/bulk/download-template`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "buyer_bulk_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      setMessage("✅ Template downloaded successfully!");
      setMessageType("success");
      setTimeout(() => {
        setMessage("");
        setMessageType("");
      }, 3000);
    } catch {
      setMessage("❌ Template download failed. Please try again.");
      setMessageType("error");
    }
  };
const handleUpload = async () => {
  if (!file) {
    setMessage("❌ Please select an Excel file to upload");
    setMessageType("error");
    return;
  }

  try {
    setLoading(true);
    setMessage("");
    setMessageType("");
    setDuplicates([]);
    setShowDuplicates(false);
    setSchemaMismatch(null);
    setUploadStats(null);

    // Read Excel file
    const arrayBuffer = await file.arrayBuffer();

    const workbook = XLSX.read(arrayBuffer, {
      type: "array"
    });

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json(worksheet);

    // Required fields
    const requiredFields = [
      "product",
      "hsn_code",
      "country",
      "company_name",
      "website",
      "buyer_date",
      "address",
      "contact_numbers",
      "emails"
    ];

    // Check missing fields row by row
    const missingRows: string[] = [];

    rows.forEach((row: any, index: number) => {
      const missingFields = requiredFields.filter(
        (field) => !String(row[field] || "").trim()
      );

      if (missingFields.length > 0) {
        missingRows.push(
          `Row ${index + 2}: ${missingFields.join(", ")}`
        );
      }
    });

    // Show alert and stop upload
    if (missingRows.length > 0) {
      alert(
        `Missing required fields in Excel:\n\n${missingRows.join("\n")}`
      );

      setMessage("❌ Please fill all required fields in Excel");
      setMessageType("error");

      return;
    }

    // Upload Excel
    const formData = new FormData();
    formData.append("excelFile", file);

    const res = await axios.post(
      `${BASE_URL}/api/buyers/bulk-upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data"
        },
        timeout: 60000
      }
    );

    if (res.data.schemaMismatch) {
      setSchemaMismatch({
        message: res.data.message || "Schema mismatch detected",
        missingColumns: res.data.missingColumns || [],
        extraColumns: res.data.extraColumns || []
      });

      setMessage(
        `❌ ${res.data.message || "Schema mismatch detected"}`
      );
      setMessageType("error");

      return;
    }

    const insertedCount = res.data.inserted || 0;
    const skippedCount = res.data.skipped || 0;
    const duplicateEntries = res.data.duplicates || [];

    const totalRows =
      res.data.totalRows ||
      insertedCount + skippedCount + duplicateEntries.length;

    setUploadStats({
      inserted: insertedCount,
      skipped: skippedCount,
      duplicates: duplicateEntries.length,
      totalRows: totalRows
    });

    if (duplicateEntries.length > 0) {
      setDuplicates(duplicateEntries);
    }

    let successMessage = "";

    if (insertedCount > 0) {
      successMessage = `✅ Successfully uploaded ${insertedCount} buyer${
        insertedCount > 1 ? "s" : ""
      }!`;
    } else if (
      duplicateEntries.length > 0 &&
      insertedCount === 0
    ) {
      successMessage = `⚠️ All ${
        duplicateEntries.length
      } record${
        duplicateEntries.length > 1 ? "s" : ""
      } were duplicates and skipped.`;
    } else {
      successMessage = "✅ Upload completed!";
    }

    if (
      skippedCount > 0 &&
      duplicateEntries.length === 0
    ) {
      successMessage += ` (${skippedCount} row${
        skippedCount > 1 ? "s" : ""
      } skipped due to errors)`;
    }

    if (duplicateEntries.length > 0) {
      successMessage += ` ${
        duplicateEntries.length
      } duplicate(s) found and skipped.`;

      setMessage(successMessage);
      setMessageType("warning");
    } else {
      setMessage(successMessage);
      setMessageType("success");

      setTimeout(() => {
        if (duplicateEntries.length === 0) {
          resetForm();
        }
      }, 3000);
    }

  } catch (err: any) {
    if (err.response?.data?.schemaMismatch) {
      const errorData = err.response.data;
      const missingColumns = errorData.missingColumns || [];

      setSchemaMismatch({
        message: errorData.message || "Schema mismatch detected",
        missingColumns,
        extraColumns: errorData.extraColumns || []
      });

      if (missingColumns.length > 0) {
        alert(
          `Required columns are missing in Excel:\n\n${missingColumns.join(
            "\n"
          )}`
        );
      } else {
        alert(
          errorData.message || "Excel validation failed"
        );
      }

      setMessage(
        `❌ ${errorData.message || "Schema mismatch detected"}`
      );
      setMessageType("error");
    } else {
      setMessage(
        `❌ ${
          err.response?.data?.message ||
          "Bulk upload failed"
        }`
      );
      setMessageType("error");
    }
  } finally {
    setLoading(false);
  }
};

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen p-3 sm:p-4 md:p-6" style={{ backgroundColor: '#0E223B' }}>
      {/* Decorative gradient header */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8EE147] via-[#6EC035] to-[#5AA82E]" />
      
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
    <div className="relative mb-4 sm:mb-6 md:mb-8 lg:mb-10 w-full">
  <div className="flex items-center gap-3 sm:gap-4">
    <div className="p-2 sm:p-2.5 md:p-3.5 bg-gradient-to-r from-[#8EE147] to-[#6EC035] rounded-lg sm:rounded-xl flex-shrink-0 shadow-lg shadow-[#8EE147]/20">
      <FileSpreadsheet className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 text-[#0E223B]" />
    </div>
    
    <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white truncate">
      Bulk Buyer Upload
    </h1>
  </div>
</div>

        {/* Main Card */}
        <div className="border border-white/10 shadow-xl rounded-xl sm:rounded-2xl overflow-hidden" style={{ backgroundColor: '#0E223B' }}>
          <div className="p-3 sm:p-4 md:p-6 lg:p-8">
            {/* Stats Section */}
            {uploadStats && (
              <div className="mb-4 sm:mb-6 md:mb-8 grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
                <div className="bg-emerald-500/10 rounded-lg sm:rounded-xl p-2.5 sm:p-3 md:p-4 border border-emerald-500/20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <CheckCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-emerald-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-emerald-400">{uploadStats.inserted}</p>
                      <p className="text-[8px] sm:text-[10px] md:text-xs text-emerald-400/70 truncate">Inserted</p>
                    </div>
                  </div>
                </div>
                <div className="bg-amber-500/10 rounded-lg sm:rounded-xl p-2.5 sm:p-3 md:p-4 border border-amber-500/20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <AlertTriangle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-amber-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-amber-400">{uploadStats.duplicates}</p>
                      <p className="text-[8px] sm:text-[10px] md:text-xs text-amber-400/70 truncate">Duplicates</p>
                    </div>
                  </div>
                </div>
                <div className="bg-rose-500/10 rounded-lg sm:rounded-xl p-2.5 sm:p-3 md:p-4 border border-rose-500/20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <XCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-rose-400 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-rose-400">{uploadStats.skipped}</p>
                      <p className="text-[8px] sm:text-[10px] md:text-xs text-rose-400/70 truncate">Skipped</p>
                    </div>
                  </div>
                </div>
                <div className="bg-[#8EE147]/10 rounded-lg sm:rounded-xl p-2.5 sm:p-3 md:p-4 border border-[#8EE147]/20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Users className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-[#8EE147] flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-[#8EE147]">{uploadStats.totalRows}</p>
                      <p className="text-[8px] sm:text-[10px] md:text-xs text-[#8EE147]/70 truncate">Total Rows</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 sm:space-y-5 md:space-y-6">
          

              {/* Download Template */}
              <div className="bg-emerald-500/5 rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-5 lg:p-6 border-2 border-dashed border-emerald-500/30">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="p-2 sm:p-2.5 md:p-3 bg-emerald-500/20 rounded-lg flex-shrink-0">
                      <Download className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
  <h4 className="font-semibold text-white text-sm sm:text-base">Get Started</h4>
  <p className="text-xs sm:text-sm text-white/70 truncate">Download the template to begin</p>
</div>
                  </div>
                  <button
                    onClick={downloadTemplate}
                    className="w-full sm:w-auto px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] rounded-lg font-medium flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm transition-all duration-300 shadow-lg shadow-[#8EE147]/25"
                  >
                    <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    Download Template
                  </button>
                </div>
              </div>

              {/* Upload Section */}
              <div 
                className={`relative rounded-lg sm:rounded-xl border-2 border-dashed transition-all duration-300 p-4 sm:p-6 md:p-8 ${
                  dragActive 
                    ? 'border-[#8EE147] bg-[#8EE147]/10' 
                    : file 
                      ? 'border-emerald-500 bg-emerald-500/10' 
                      : 'border-white/10 hover:border-[#8EE147]'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                {dragActive && (
                  <div className="absolute inset-0 bg-[#8EE147]/10 rounded-lg sm:rounded-xl flex items-center justify-center">
                    <div className="text-[#8EE147] font-medium text-sm sm:text-base">Drop your file here</div>
                  </div>
                )}
                
                <div className="text-center">
                  <div className="flex justify-center mb-2 sm:mb-3 md:mb-4">
                    <div className={`p-2 sm:p-3 md:p-4 rounded-lg sm:rounded-xl ${
                      file 
                        ? 'bg-emerald-500/20' 
                        : 'bg-white/5'
                    }`}>
                      {file ? (
                        <CheckCircle className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 text-emerald-400" />
                      ) : (
                        <Upload className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 text-slate-500" />
                      )}
                    </div>
                  </div>
                  
                  <h3 className="text-sm sm:text-base md:text-lg font-semibold text-white mb-1 sm:mb-2">
                    {file ? 'File Selected' : 'Drop your Excel file here'}
                  </h3>
                  
                  <input
                    ref={fileInputRef}
                    id="fileInput"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  
                  {!file && (
                    <>
                      <p className="text-xs sm:text-sm text-slate-400 mb-2 sm:mb-3 md:mb-4">
                        or click to browse
                      </p>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 sm:px-5 md:px-6 py-1.5 sm:py-2 md:py-2.5 bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] rounded-lg transition-all duration-300 text-xs sm:text-sm shadow-lg shadow-[#8EE147]/25"
                      >
                        Choose File
                      </button>
                    </>
                  )}

                  {file && (
                    <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-3">
                      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                        <FileSpreadsheet className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-emerald-400 flex-shrink-0" />
                        <span className="font-medium text-white truncate max-w-[120px] sm:max-w-[200px] md:max-w-[300px]">{file.name}</span>
                        <span className="text-slate-400 text-[10px] sm:text-xs">({formatFileSize(file.size)})</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                        <button
                          onClick={handleUpload}
                          disabled={loading}
                          className={`px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm ${
                            loading
                              ? "bg-slate-600 cursor-not-allowed text-slate-300"
                              : "bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] shadow-lg shadow-[#8EE147]/25"
                          }`}
                        >
                          {loading ? (
                            <>
                              <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                              <span className="truncate">Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              <span className="truncate">Upload Buyers</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={resetForm}
                          className="px-3 sm:px-4 py-2 sm:py-2.5 md:py-3 bg-white/5 border border-white/10 text-slate-300 rounded-lg hover:bg-white/10 hover:border-white/20 transition-all duration-200"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Display */}
              {message && (
                <div
                  className={`p-3 sm:p-4 rounded-lg sm:rounded-xl flex flex-col sm:flex-row items-start justify-between gap-2 sm:gap-4 ${
                    messageType === "success"
                      ? "bg-emerald-500/10 border border-emerald-500/30"
                      : messageType === "warning"
                      ? "bg-amber-500/10 border border-amber-500/30"
                      : "bg-rose-500/10 border border-rose-500/30"
                  }`}
                >
                  <div className="flex items-start gap-2 sm:gap-3 min-w-0">
                    {messageType === "success" && <CheckCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-emerald-400 mt-0.5 flex-shrink-0" />}
                    {messageType === "warning" && <AlertTriangle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-amber-400 mt-0.5 flex-shrink-0" />}
                    {messageType === "error" && <XCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-rose-400 mt-0.5 flex-shrink-0" />}
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs sm:text-sm font-medium break-words ${
                        messageType === "success" ? "text-emerald-300" :
                        messageType === "warning" ? "text-amber-300" :
                        "text-rose-300"
                      }`}>
                        {message}
                      </p>
                      {messageType === "warning" && duplicates.length > 0 && (
                        <button
                          onClick={() => setShowDuplicates(!showDuplicates)}
                          className="mt-1 text-xs font-medium text-amber-400 hover:text-amber-300 underline flex items-center gap-1"
                        >
                          {showDuplicates ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {showDuplicates ? "Hide Duplicates" : "View Duplicates"}
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMessage("");
                      setMessageType("");
                    }}
                    className="text-slate-400 hover:text-white flex-shrink-0"
                  >
                    <XCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5" />
                  </button>
                </div>
              )}

              {/* Schema Mismatch Details */}
              {schemaMismatch && (
                <div className="bg-rose-500/10 border-2 border-rose-500/30 rounded-lg sm:rounded-xl p-4 sm:p-5 md:p-6">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-rose-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-rose-300 text-sm sm:text-base md:text-lg mb-2 sm:mb-3">
                        ⚠️ Schema Mismatch Detected
                      </h4>
                      <div className="space-y-3 sm:space-y-4">
                        {schemaMismatch.missingColumns.length > 0 && (
                          <div>
                            <p className="font-medium text-rose-300 mb-1.5 sm:mb-2 text-xs sm:text-sm">Missing Columns:</p>
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                              {schemaMismatch.missingColumns.map((col, index) => (
                                <span key={index} className="bg-rose-500/20 text-rose-300 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs md:text-sm font-medium break-words">
                                  {col}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs sm:text-sm text-rose-400 mt-1.5 sm:mt-2">
                              Please add these columns to your Excel file.
                            </p>
                          </div>
                        )}
                        {schemaMismatch.extraColumns.length > 0 && (
                          <div>
                            <p className="font-medium text-rose-300 mb-1.5 sm:mb-2 text-xs sm:text-sm">Extra Columns:</p>
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                              {schemaMismatch.extraColumns.map((col, index) => (
                                <span key={index} className="bg-rose-500/20 text-rose-300 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs md:text-sm font-medium break-words">
                                  {col}
                                </span>
                              ))}
                            </div>
                            <p className="text-xs sm:text-sm text-rose-400 mt-1.5 sm:mt-2">
                              Please remove these columns from your Excel file.
                            </p>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSchemaMismatch(null);
                          setMessage("");
                          setMessageType("");
                        }}
                        className="mt-3 sm:mt-4 text-xs sm:text-sm text-rose-400 hover:text-rose-300 font-medium underline"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Duplicates Display */}
              {showDuplicates && duplicates.length > 0 && (
                <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-lg sm:rounded-xl p-4 sm:p-5 md:p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
                    <h4 className="font-semibold text-amber-300 text-sm sm:text-base md:text-lg flex items-center gap-1.5 sm:gap-2">
                      <AlertTriangle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 flex-shrink-0" />
                      <span className="break-words">Duplicate Entries Skipped ({duplicates.length})</span>
                    </h4>
                    <button
                      onClick={() => setShowDuplicates(false)}
                      className="text-amber-400 hover:text-amber-300 flex-shrink-0"
                    >
                      <XCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5" />
                    </button>
                  </div>
                  <div className="max-h-48 sm:max-h-52 md:max-h-64 overflow-y-auto rounded-lg border border-amber-500/20">
                    <div className="overflow-x-auto">
                      <table className="min-w-[500px] sm:min-w-full text-xs sm:text-sm">
                        <thead className="bg-amber-500/10">
                          <tr>
                            <th className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-left text-amber-300">
                              <div className="flex items-center gap-0.5 sm:gap-1">
                                <Package className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                <span className="text-[8px] sm:text-[10px] md:text-xs">Product</span>
                              </div>
                            </th>
                            <th className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-left text-amber-300">
                              <div className="flex items-center gap-0.5 sm:gap-1">
                                <Building2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                <span className="text-[8px] sm:text-[10px] md:text-xs">Company</span>
                              </div>
                            </th>
                            <th className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-left text-amber-300">
                              <div className="flex items-center gap-0.5 sm:gap-1">
                                <Phone className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                <span className="text-[8px] sm:text-[10px] md:text-xs">Contacts</span>
                              </div>
                            </th>
                            <th className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-left text-amber-300">
                              <div className="flex items-center gap-0.5 sm:gap-1">
                                <Mail className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                <span className="text-[8px] sm:text-[10px] md:text-xs">Emails</span>
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-amber-500/10">
                          {duplicates.map((dup, index) => (
                            <tr key={index} className="hover:bg-amber-500/5 transition-colors">
                              <td className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-amber-300 font-medium text-[10px] sm:text-xs">{dup.product}</td>
                              <td className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-amber-300 text-[10px] sm:text-xs">{dup.company_name}</td>
                              <td className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-amber-300 text-[8px] sm:text-[10px] md:text-xs break-words">{dup.contact_numbers}</td>
                              <td className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 md:py-3 text-amber-300 text-[8px] sm:text-[10px] md:text-xs break-words">{dup.emails}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      {/* Footer */}
<div className="mt-4 sm:mt-5 md:mt-6 text-left text-[11px] sm:text-xs md:text-sm text-slate-400">
  <div className="flex flex-wrap items-center justify-start gap-1.5 sm:gap-2">
    {/* Info icon FIRST + tooltip opening to the RIGHT */}
    <div className="relative group inline-flex items-center">
      <Info className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147] cursor-help" />

      <div
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2 w-max max-w-[260px]
                   opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0
                   transition-all duration-200 z-20
                   rounded-lg border border-[#8EE147]/40 bg-[#0E223B]
                   px-3 py-2 text-[11px] leading-relaxed text-slate-200
                   shadow-lg shadow-[#8EE147]/20"
      >
        <p className="font-semibold text-[#8EE147] mb-0.5">Upload rules</p>
        <p>• Only .xlsx / .xls files</p>
        <p>• Keep the file under 10 MB</p>
        {/* arrow pointing LEFT toward the icon */}
        <span className="absolute right-full top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 border-l border-b border-[#8EE147]/40 bg-[#0E223B]" />
      </div>
    </div>

    <span className="text-slate-400">
      Supported formats: <span className="text-slate-300">.xlsx, .xls</span>
    </span>
    <span className="text-slate-600">•</span>
    <span className="text-slate-400">
      Max file size: <span className="text-slate-300">10 MB</span>
    </span>
  </div>
</div>
      </div>
    </div>
  );
};

export default BuyerBulkUpload;