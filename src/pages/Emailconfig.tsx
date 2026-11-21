import React, { useState, useEffect, useRef } from "react";
import { API_URL, ACTIVITY_URL } from "@/components/api";
import {
  Mail, Settings, Save, Send, CheckCircle, AlertCircle,
  User, AtSign, Server, Lock,
  Globe, Database, RefreshCw, Sparkles,
  Building, Clock, Activity,
  Check, X,Shield
} from 'lucide-react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from "react-router-dom";

// Activity Log Helper Functions
const getDeviceInfo = () => {
  const userAgent = navigator.userAgent;
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  return 'Unknown Browser';
};

const getIPAddress = async () => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    console.error('Error fetching IP:', error);
    return '127.0.0.1';
  }
};

const createActivityLog = async (actionId, moduleId, description, additionalData) => {
  try {
    const seller = JSON.parse(localStorage.getItem("seller") || "{}");
    const ipAddress = await getIPAddress();
    const device = getDeviceInfo();

    const logData = {
      userId: seller.id || 1,
      userName: seller.name || seller.email || 'Unknown',
      role: seller.role || 'seller',
      action_id: actionId,
      module_id: moduleId,
      description: description,
      ipAddress,
      device,
      status: 'SUCCESS',
      ...additionalData
    };

    const response = await fetch(`${ACTIVITY_URL}/api/activity-log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    });

    const result = await response.json();
    if (!result.success) {
      console.error('Failed to create activity log:', result.message);
    }
    return result;
  } catch (error) {
    console.error('Error creating activity log:', error);
    return null;
  }
};

export default function EmailConfiguration() {
  const [formData, setFormData] = useState({
    profileName: "",
    provider: "",
    senderName: "",
    senderEmail: "",
    smtpHost: "",
    smtpPort: "",
    imapHost: "",
    imapPort: "",
    username: "",
    password: "",
    apiKey: "",
  });

  const [loading, setLoading] = useState(false);
  const [emailConfig, setEmailConfig] = useState(0);
  const [emailSent, setEmailSent] = useState(0);
  const [sendingTest, setSendingTest] = useState(false);
 const [showPassword, setShowPassword] = useState(false);
const [editingPassword, setEditingPassword] = useState(false);
const [originalPassword, setOriginalPassword] = useState(""); 
const navigate = useNavigate();

  const [discovering, setDiscovering] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);

  // ✅ track last fetched email + request id (prevents duplicate + race issues)
  const lastFetchedEmail = useRef("");
  const requestIdRef = useRef(0);

  useEffect(() => {
    fetchConfig();
    createActivityLog(39, 12, 'Viewed email configuration page', {});
  }, []);

  const handleEmailBlur = async (e) => {
    const email = e.target.value.trim().toLowerCase();
    const domain = email.split("@")[1];

    if (!email || !domain || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return;
    }

    if (email === lastFetchedEmail.current) {
      return;
    }

    const thisRequestId = ++requestIdRef.current;

    setDiscovering(true);
    setAutoFilled(false);

    try {
      let config = null;

      // 1. Try Mozilla Thunderbird Autoconfig directly
      try {
        const url = `https://autoconfig.thunderbird.net/v1.1/${encodeURIComponent(domain)}`;

        console.log("[Thunderbird] Checking:", url);

        const response = await fetch(url);

        if (response.ok) {
          const xmlText = await response.text();
          const xml = new DOMParser().parseFromString(
            xmlText,
            "application/xml"
          );

          if (xml.querySelector("parsererror")) {
            throw new Error("Invalid Autoconfig XML");
          }

        const incoming = xml.querySelector(
  'incomingServer[type="imap"]'
);

const outgoing = xml.querySelector(
  'outgoingServer[type="smtp"]'
);

const emailProvider = xml.querySelector("emailProvider");

if (incoming && outgoing) {
  const providerId = emailProvider?.getAttribute("id")?.trim();
  const displayShortName = emailProvider
    ?.querySelector("displayShortName")?.textContent?.trim();
  const displayName = emailProvider
    ?.querySelector("displayName")?.textContent?.trim();

  config = {
    provider: displayShortName || displayName || providerId || domain,
    smtpHost: outgoing.querySelector("hostname")?.textContent?.trim(),
    smtpPort: outgoing.querySelector("port")?.textContent?.trim(),
    imapHost: incoming.querySelector("hostname")?.textContent?.trim(),
    imapPort: incoming.querySelector("port")?.textContent?.trim(),
  };

  console.log("[Thunderbird] Configuration:", config);
}
        }
      } catch (mozillaError) {
        console.warn(
          "[Thunderbird] Direct request failed (possibly CORS):",
          mozillaError
        );
      }

      // Ignore outdated requests
      if (thisRequestId !== requestIdRef.current) {
        return;
      }

      if (config && (config.smtpHost || config.imapHost)) {
        lastFetchedEmail.current = email;

        setFormData((prev) => ({
          ...prev,
          provider: prev.provider || config.provider || "",
          smtpHost: config.smtpHost || prev.smtpHost,
          smtpPort: config.smtpPort || prev.smtpPort,
          imapHost: config.imapHost || prev.imapHost,
          imapPort: config.imapPort || prev.imapPort,
        }));

        setAutoFilled(true);

        setTimeout(() => setAutoFilled(false), 2500);

        console.log("[Autodiscover] Settings filled successfully");
      } else {
        console.log("[Autodiscover] No configuration found for:", domain);
      }
    } catch (error) {
      console.error("[Autodiscover] Error:", error);
    } finally {
      if (thisRequestId === requestIdRef.current) {
        setDiscovering(false);
      }
    }
  };

const handleChange = (e) => {
  const { name, value } = e.target;
  setFormData((prev) => ({
    ...prev,
    [name]: value,
  }));

  if (emailSent === 1) {
    setEmailSent(0);
  }
};
  const fetchConfig = async () => {
    try {
      const seller = JSON.parse(localStorage.getItem("seller"));
      const response = await fetch(`${API_URL}/api/email-configurations/${seller.id}`);
      const data = await response.json();

      if (data.success) {
        setEmailConfig(data.data.email_config);
        setOriginalPassword(data.data.password || ""); 
        setEmailSent(data.data.email_sent);
        setFormData({
          profileName: data.data.profile_name || "",
          provider: data.data.provider || "",
          senderName: data.data.sender_name || "",
          senderEmail: data.data.sender_email || "",
          smtpHost: data.data.smtp_host || "",
          smtpPort: data.data.smtp_port || "",
          imapHost: data.data.imap_host || "",
          imapPort: data.data.imap_port || "",
          username: data.data.username || "",
          password: data.data.password || "",
          apiKey: data.data.api_key || "",
        });
        if (data.data.sender_email) {
          lastFetchedEmail.current = data.data.sender_email.trim().toLowerCase();
        }
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const seller = JSON.parse(localStorage.getItem("seller"));

      await createActivityLog(38, 12, `Saved email configuration for: ${seller.email || seller.id}`, {
        profile_name: formData.profileName,
        provider: formData.provider,
        sender_email: formData.senderEmail
      });

      const response = await fetch(`${API_URL}/api/email-configurations/${seller.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
    if (data.success) {
  setEmailConfig(1);
  setEditingPassword(false);   
  alert("Configuration updated successfully");
}
    } catch (err) {
      console.log(err);
      alert("Failed to update");
    } finally {
      setLoading(false);
    }
  };

const sendTestMail = async () => {
  try {
    setSendingTest(true);
    const seller = JSON.parse(localStorage.getItem("seller"));
    const response = await fetch(`${API_URL}/api/send-test-email/${seller.id}`, {
      method: "PUT"
    });
    const data = await response.json();
    if (data.success) {
      setEmailSent(1);
      alert("Test Email Sent Successfully.");
    } else {
      alert(data.message);
    }
  } catch (err) {
    console.log(err);
    alert("Unable to send email.");
  } finally {
    setSendingTest(false);
  }
};

  return (
    <div className="min-h-screen p-4 sm:p-6" style={{ backgroundColor: '#0E223B' }}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8EE147] via-[#6EC035] to-[#5AA82E]" />

      <div className="max-w-5xl mx-auto">
        <div className="mb-4 sm:mb-6 md:mb-8">
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <div className="p-2 sm:p-2.5 bg-gradient-to-r from-[#8EE147] to-[#6EC035] rounded-xl shadow-lg">
              <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-[#0E223B]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-[#8EE147] to-[#6EC035] bg-clip-text text-transparent">
                Email Configuration
              </h1>
              <p className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2 mt-0.5 sm:mt-1" style={{ color: '#94A3B8' }}>
                <Mail className="h-3 w-3 sm:h-4 sm:w-4" style={{ color: '#8EE147' }} />
                <span className="hidden xs:inline">Configure your email settings for sending and receiving</span>
                <span className="xs:hidden">Configure email settings</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className={`rounded-2xl border p-3 sm:p-4 transition-all duration-300 ${
            emailConfig === 1 ? 'border-[#8EE147]/30' : 'border-white/10'
          }`} style={{
            background: emailConfig === 1
              ? 'linear-gradient(135deg, rgba(142,225,71,0.15) 0%, rgba(110,192,53,0.10) 100%)'
              : 'linear-gradient(135deg, rgba(14,34,59,0.95) 0%, rgba(26,51,85,0.95) 100%)'
          }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] sm:text-xs font-medium text-slate-400 uppercase tracking-wider">Configuration</p>
                <p className="text-sm sm:text-lg font-bold mt-0.5 sm:mt-1 flex items-center gap-1 sm:gap-2">
                  {emailConfig === 1 ? (
                    <>
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147]" />
                      <span className="text-[#8EE147] text-sm sm:text-base">Configured</span>
                    </>
                  ) : (
                    <>
                      <X className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
                      <span className="text-slate-400 text-sm sm:text-base">Not Configured</span>
                    </>
                  )}
                </p>
              </div>
              <div className={`p-2 sm:p-2.5 rounded-xl ${
                emailConfig === 1 ? 'bg-[#8EE147]/20 border border-[#8EE147]/30' : 'bg-white/5 border border-white/10'
              }`}>
                <Shield className={`h-4 w-4 sm:h-5 sm:w-5 ${emailConfig === 1 ? 'text-[#8EE147]' : 'text-slate-400'}`} />
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-3 sm:p-4 transition-all duration-300 ${
            emailSent === 1 ? 'border-[#8EE147]/30' : 'border-white/10'
          }`} style={{
            background: emailSent === 1
              ? 'linear-gradient(135deg, rgba(142,225,71,0.15) 0%, rgba(110,192,53,0.10) 100%)'
              : 'linear-gradient(135deg, rgba(14,34,59,0.95) 0%, rgba(26,51,85,0.95) 100%)'
          }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] sm:text-xs font-medium text-slate-400 uppercase tracking-wider">Test Email</p>
                <p className="text-sm sm:text-lg font-bold mt-0.5 sm:mt-1 flex items-center gap-1 sm:gap-2">
                  {emailSent === 1 ? (
                    <>
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147]" />
                      <span className="text-[#8EE147] text-sm sm:text-base">Sent</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                      <span className="text-amber-400 text-sm sm:text-base">Pending</span>
                    </>
                  )}
                </p>
              </div>
              <div className={`p-2 sm:p-2.5 rounded-xl ${
                emailSent === 1 ? 'bg-[#8EE147]/20 border border-[#8EE147]/30' : 'bg-amber-500/20 border border-amber-500/30'
              }`}>
                <Send className={`h-4 w-4 sm:h-5 sm:w-5 ${emailSent === 1 ? 'text-[#8EE147]' : 'text-amber-400'}`} />
              </div>
            </div>
          </div>

          <div className="col-span-1 xs:col-span-2 sm:col-span-1 rounded-2xl border border-[#8EE147]/20 p-3 sm:p-4" style={{
            background: 'linear-gradient(135deg, rgba(142,225,71,0.10) 0%, rgba(110,192,53,0.05) 100%)'
          }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] sm:text-xs font-medium text-slate-400 uppercase tracking-wider">Status</p>
                <p className="text-sm sm:text-lg font-bold mt-0.5 sm:mt-1 flex items-center gap-1 sm:gap-2">
                  {emailConfig === 1 && emailSent === 1 ? (
                    <>
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147]" />
                      <span className="text-[#8EE147] text-sm sm:text-base">Ready</span>
                    </>
                  ) : emailConfig === 1 ? (
                    <>
                      <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                      <span className="text-amber-400 text-sm sm:text-base">Test Pending</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-400" />
                      <span className="text-red-400 text-sm sm:text-base">Setup Required</span>
                    </>
                  )}
                </p>
              </div>
              <div className="p-2 sm:p-2.5 bg-[#8EE147]/10 rounded-xl border border-[#8EE147]/20">
                <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147]" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0E223B]/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/10 overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-white/10 bg-gradient-to-r from-[#8EE147]/5 to-[#6EC035]/5">
            <h2 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-[#8EE147] to-[#6EC035] bg-clip-text text-transparent flex items-center gap-2">
              <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147]" />
              Configuration Details
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1">
              Enter your email server details to start sending and receiving emails
            </p>
          </div>

          <div className="p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {/* Profile Name */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  Profile Name
                </label>
                <input
                  type="text"
                  name="profileName"
                  value={formData.profileName}
                  onChange={handleChange}
                  className="w-full border border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none text-sm sm:text-base placeholder:text-slate-500"
                  placeholder="Sales Gmail"
                />
              </div>

              {/* Provider */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Server className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  Provider
                </label>
                <input
                  type="text"
                  name="provider"
                  value={formData.provider}
                  onChange={handleChange}
                  className="w-full border border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none text-sm sm:text-base placeholder:text-slate-500"
                  placeholder="gmail, custom_smtp, etc."
                />
              </div>

              {/* Sender Name */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Building className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  Sender Name
                </label>
                <input
                  type="text"
                  name="senderName"
                  value={formData.senderName}
                  onChange={handleChange}
                  className="w-full border border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none text-sm sm:text-base placeholder:text-slate-500"
                  placeholder="Sales Team"
                />
              </div>

              {/* Sender Email — ✅ fixed */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <AtSign className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  Sender Email
                </label>

                <div className="relative">
                  <input
                    type="email"
                    name="senderEmail"
                    value={formData.senderEmail}
                    onChange={handleChange}
                    onBlur={handleEmailBlur}
                    readOnly={discovering}
                    className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none text-sm sm:text-base placeholder:text-slate-500 pr-10 ${
                      discovering ? 'border-[#8EE147]/50 opacity-70 cursor-wait' : 'border-white/10'
                    }`}
                    placeholder="sales@company.com"
                  />
                  {discovering && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <RefreshCw className="h-4 w-4 text-[#8EE147] animate-spin" />
                    </div>
                  )}
                </div>

                {discovering && (
                  <p className="text-xs text-[#8EE147] flex items-center gap-1 mt-1 font-medium animate-pulse">
                    Fetching server details... (this may take a few seconds)
                  </p>
                )}
              </div>

              {/* SMTP Host */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  SMTP Host
                </label>
                <input
                  type="text"
                  name="smtpHost"
                  value={formData.smtpHost}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-500 outline-none text-sm sm:text-base placeholder:text-slate-500 ${
                    autoFilled ? 'border-[#8EE147] ring-1 ring-[#8EE147]/50 shadow-[0_0_10px_rgba(142,225,71,0.2)]' : 'border-white/10'
                  }`}
                  placeholder="smtp.example.com"
                />
              </div>

              {/* SMTP Port */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Server className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  SMTP Port
                </label>
                <input
                  type="number"
                  name="smtpPort"
                  value={formData.smtpPort}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-500 outline-none text-sm sm:text-base placeholder:text-slate-500 ${
                    autoFilled ? 'border-[#8EE147] ring-1 ring-[#8EE147]/50 shadow-[0_0_10px_rgba(142,225,71,0.2)]' : 'border-white/10'
                  }`}
                  placeholder="587"
                />
              </div>

              {/* IMAP Host */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  IMAP Host
                </label>
                <input
                  type="text"
                  name="imapHost"
                  value={formData.imapHost}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-500 outline-none text-sm sm:text-base placeholder:text-slate-500 ${
                    autoFilled ? 'border-[#8EE147] ring-1 ring-[#8EE147]/50 shadow-[0_0_10px_rgba(142,225,71,0.2)]' : 'border-white/10'
                  }`}
                  placeholder="imap.example.com"
                />
              </div>

              {/* IMAP Port */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  IMAP Port
                </label>
                <input
                  type="number"
                  name="imapPort"
                  value={formData.imapPort}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-500 outline-none text-sm sm:text-base placeholder:text-slate-500 ${
                    autoFilled ? 'border-[#8EE147] ring-1 ring-[#8EE147]/50 shadow-[0_0_10px_rgba(142,225,71,0.2)]' : 'border-white/10'
                  }`}
                  placeholder="993"
                />
              </div>

              {/* Username */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full border border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none text-sm sm:text-base placeholder:text-slate-500"
                  placeholder="sales@gmail.com"
                />
              </div>

 {/* Password */}
<div className="space-y-1.5">
  <div className="flex items-center justify-between">
    <label className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-2">
      <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8EE147]" />
      Password / App Password
    </label>

    <div className="flex items-center gap-3">
      {/* Show Edit button if NOT editing */}
      {formData.password && !editingPassword && (
        <button
          type="button"
          onClick={() => {
            setOriginalPassword(formData.password); // Save current just in case
            setEditingPassword(true);
          }}
          className="text-xs font-medium text-[#8EE147] hover:text-[#6EC035] underline"
        >
          Edit
        </button>
      )}

      {/* Show Cancel button if currently editing */}
      {editingPassword && (
        <button
          type="button"
          onClick={() => {
            // Revert changes
            setFormData((prev) => ({ ...prev, password: originalPassword }));
            setEditingPassword(false);
          }}
          className="text-xs font-medium text-red-400 hover:text-red-300 underline"
        >
          Cancel
        </button>
      )}
    </div>
  </div>

  <div className="relative">
    <input
      type={showPassword ? "text" : "password"}
      name="password"
      value={formData.password}
      onChange={handleChange}
      readOnly={!editingPassword && !!formData.password}
      className={`w-full border rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 bg-white/5 text-white focus:border-[#8EE147] focus:ring-2 focus:ring-[#8EE147]/20 transition-all duration-200 outline-none pr-10 sm:pr-11 text-sm sm:text-base placeholder:text-slate-500 ${
        !editingPassword && formData.password
          ? "opacity-70 cursor-not-allowed border-white/10"
          : "border-white/10"
      }`}
      placeholder="Enter password"
    />
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
    >
      {showPassword ? (
        <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
      ) : (
        <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
      )}
    </button>
  </div>

  {editingPassword && (
    <p className="text-xs text-[#8EE147] mt-1">
      Editing password — click Save Configuration to persist changes.
    </p>
  )}
</div>
            </div>

            <div className="mt-4 sm:mt-6 space-y-2">
              {emailConfig === 0 && (
                <div className="flex items-center gap-2 p-2 sm:p-3 bg-red-500/10 rounded-xl border border-red-500/20">
                  <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-400 flex-shrink-0" />
                  <p className="text-xs sm:text-sm text-red-400">Please save configuration first before sending test email.</p>
                </div>
              )}

              {emailConfig === 1 && emailSent === 1 && (
                <div className="flex items-center gap-2 p-2 sm:p-3 bg-[#8EE147]/10 rounded-xl border border-[#8EE147]/20">
                  <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-[#8EE147] flex-shrink-0" />
                  <p className="text-xs sm:text-sm text-[#8EE147]">Test email already sent successfully. Your configuration is working!</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-white/10">
              <button
                type="button"
                onClick={() =>
                  navigate("/email-port-details", {
                    state: { provider: formData.provider.trim() },
                  })
                }
                className={`rounded-lg border border-lime-400 bg-lime-500/10 px-4 py-2 text-sm font-medium text-lime-400 transition-all duration-500 hover:bg-lime-500/20 ${
                  emailConfig === 1 && emailSent === 1 ? "" : "animate-[pulse_1s_ease-in-out_infinite]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Server className="h-4 w-4" />
                  Password Details
                </span>
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">Save Configuration</span>
                    <span className="xs:hidden">Save</span>
                  </>
                )}
              </button>
              <button
                onClick={sendTestMail}
                disabled={emailConfig !== 1 || emailSent === 1 || sendingTest}
                className={`flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl font-medium transition-all duration-300 text-sm sm:text-base ${
                  emailConfig !== 1 || emailSent === 1
                    ? "bg-white/5 text-slate-400 cursor-not-allowed border border-white/10"
                    : "bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white shadow-lg hover:shadow-xl"
                }`}
              >
                {sendingTest ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : emailSent === 1 ? (
                  <>
                    <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">Test Mail Sent</span>
                    <span className="xs:hidden">Sent</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">Send Test Mail</span>
                    <span className="xs:hidden">Test</span>
                  </>
                )}
              </button>

              {emailConfig === 1 && emailSent === 1 && (
                <span className="flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm text-[#8EE147] w-full sm:w-auto mt-2 sm:mt-0">
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">All set! Ready to send emails.</span>
                  <span className="xs:hidden">Ready!</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}