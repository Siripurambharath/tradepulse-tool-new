import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { API_URL, ACTIVITY_URL } from '@/components/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Mail,
  Eye,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Users,
  Sparkles,
  FileText,
  MessageSquare,
  AtSign,
  Zap,
  Check,
  AlertCircle,
  Copy,
  ChevronDown,
  CheckCheck,
  X
} from 'lucide-react';
import { addHistoryEntry } from '@/data/store';
import { toast } from 'sonner';

// ==========================================
// ACTIVITY LOG HELPER FUNCTIONS
// ==========================================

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

const createActivityLog = async (actionId: number, moduleId: number, description: string, additionalData?: any) => {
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

// ==========================================
// TYPES
// ==========================================

type Recipient = {
  name: string;
  email: string;
  company: string;
  buyer_id?: number;
  country?: string;
  product?: string;
  contacts?: string;
  website?: string;
  hsn_code?: string;
  buyer_date?: string;
  [key: string]: any;
};

interface EmailModalProps {
  open: boolean;
  onClose: () => void;
  recipients: Recipient[];
  multipleProducts?: boolean;
  product?: string;
}

type SendStage = 'compose' | 'processing' | 'done';

interface BatchStatus {
  total: number;
  completed: number;
  failed: number;
  active: number;
  waiting: number;
  allDone: boolean;
  overallProgress: number;
  jobs: Array<{
    jobId: string;
    email: string;
    companyName: string;
    state: string;
    reason?: string;
  }>;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export function EmailModal({
  open,
  onClose,
  recipients,
  product = '',
  multipleProducts = false,
}: EmailModalProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [stage, setStage] = useState<SendStage>('compose');
  const [batchStatus, setBatchStatus] = useState<BatchStatus | null>(null);
  const [isSending, setIsSending] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ccEmails, setCcEmails] = useState<string>('');
  const [showCc, setShowCc] = useState<boolean>(false);
  const seller = JSON.parse(localStorage.getItem("seller") || "{}");
  const selectedTemplate = templates.find((t) => t.id.toString() === selectedTemplateId);

  const replacePlaceholders = (text: string, recipient: Recipient, productName: string = product) => {
    if (!text) return text;
    const map: Record<string, string> = {
      '{{product}}': productName || recipient.product || 'General',
      '{{company_name}}': recipient.company || recipient.name || 'Sir/Madam',
      '{{company}}': recipient.company || recipient.name || 'Sir/Madam',
      '{{contact_name}}': recipient.name || recipient.contacts || recipient.company || 'Sir/Madam',
      '{{name}}': recipient.name || recipient.contacts || recipient.company || 'Sir/Madam',
      '{{email}}': recipient.email || '',
      '{{country}}': recipient.country || '',
      '{{buyer_id}}': recipient.buyer_id?.toString() || '',
      '{{hsn_code}}': recipient.hsn_code || '',
      '{{contacts}}': recipient.contacts || '',
      '{{website}}': recipient.website || '',
      '{{buyer_date}}': recipient.buyer_date ? new Date(recipient.buyer_date).toLocaleDateString() : '',
    };
    Object.keys(recipient).forEach(key => {
      if (typeof recipient[key] === 'string' || typeof recipient[key] === 'number') {
        const placeholder = `{{${key}}}`;
        if (!map[placeholder]) map[placeholder] = String(recipient[key]);
      }
    });
    let result = text;
    Object.entries(map).forEach(([placeholder, value]) => {
      result = result.replace(new RegExp(placeholder, 'g'), value || '');
    });
    return result;
  };

  const fetchTemplates = async () => {
    try {
      const response = await fetch(`${API_URL}/email-templates`);
      if (!response.ok) throw new Error('Failed to fetch templates');
      const data = await response.json();
      setTemplates(data.data || []);
      if (data.data?.length > 0) {
        const first = data.data[0];
        setSelectedTemplateId(first.id.toString());
        const firstRecipient = recipients[0] || { name: 'Sir/Madam', company: 'Sir/Madam', email: '', country: '', product: product || 'General' };
        setSubject(replacePlaceholders(first.subject, firstRecipient, product));
        setBody(replacePlaceholders(first.body, firstRecipient, product));
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Failed to load email templates');
    }
  };

  useEffect(() => {
    if (open) {
      fetchTemplates();
      createActivityLog(6, 12, 'Opened email composition modal', {
        recipient_count: recipients.length,
        product: product,
        multiple_products: multipleProducts
      });
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      if (pollRef.current) clearInterval(pollRef.current);
      setStage('compose');
      setBatchStatus(null);
      setIsSending(false);
    }
  }, [open]);

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const t = templates.find((t) => t.id.toString() === id);
    if (t) {
      const firstRecipient = recipients[0] || { name: 'Sir/Madam', company: 'Sir/Madam', email: '', country: '', product: product || 'General' };
      setSubject(replacePlaceholders(t.subject, firstRecipient, product));
      setBody(replacePlaceholders(t.body, firstRecipient, product));
    }
  };

  const startPolling = (bid: string, jids: string[]) => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/batch-status/${bid}?jobIds=${jids.join(',')}`);
        if (!res.ok) throw new Error('Failed to fetch batch status');
        const data: BatchStatus = await res.json();
        setBatchStatus(data);
        if (data.allDone) {
          if (pollRef.current) clearInterval(pollRef.current);
          setStage('done');
          setIsSending(false);
          createActivityLog(3, 12, `Email batch completed: ${data.completed} sent, ${data.failed} failed`, {
            batch_id: bid,
            total: data.total,
            completed: data.completed,
            failed: data.failed,
            product: product,
            multiple_products: multipleProducts
          });
          if (data.failed === 0) toast.success(`All ${data.completed} emails sent successfully!`);
          else if (data.completed === 0) toast.error(`All ${data.failed} emails failed`);
          else toast.warning(`${data.completed} sent, ${data.failed} failed`);
        }
      } catch (error) {
        console.error('Error polling batch status:', error);
        if (pollRef.current) clearInterval(pollRef.current);
        setStage('done');
        setIsSending(false);
        toast.error('Error checking email status');
      }
    }, 2000);
  };

  const handleSend = async () => {
    if (recipients.length === 0) { toast.error('No recipients selected'); return; }
    if (!subject.trim()) { toast.error('Subject cannot be empty'); return; }
    if (!body.trim()) { toast.error('Message body cannot be empty'); return; }

    setIsSending(true);
    
    const ccEmailList = showCc && ccEmails.trim() 
      ? ccEmails.split(',').map(email => email.trim()).filter(email => email)
      : [];

    await createActivityLog(3, 12, `Attempting to send ${recipients.length} emails`, {
      recipient_count: recipients.length,
      subject: subject,
      product: product,
      template_id: selectedTemplateId,
      template_name: selectedTemplate?.name || 'Custom',
      multiple_products: multipleProducts,
      has_cc: showCc && ccEmailList.length > 0,
      cc_emails: ccEmailList
    });

    const newBatchId = crypto.randomUUID();
    const batchDate = new Date().toISOString();

    const historyPayload = {
      id: newBatchId,
      product: product || 'General',
      date: batchDate,
      companies: recipients.map((r) => ({
        companyName: r.company,
        contactName: r.name || r.contacts || r.company,
        buyer_id: r.buyer_id,
        country: r.country,
        email: r.email,
        product: r.product || product,
        hsn_code: r.hsn_code,
        website: r.website,
        contacts: r.contacts,
        sentAt: batchDate,
        status: 'Pending',
        templateUsed: selectedTemplate?.name || 'Custom',
        templateId: selectedTemplate?.id || null,
        personalizedSubject: replacePlaceholders(subject, r),
        personalizedBody: replacePlaceholders(body, r),
        cc: ccEmailList
      })),
    };

    setStage('processing');
    setBatchStatus({
      total: recipients.length,
      completed: 0,
      failed: 0,
      active: 0,
      waiting: recipients.length,
      allDone: false,
      overallProgress: 0,
      jobs: [],
    });

    try {
      const personalizedEmails = recipients.map((recipient) => ({
        ...recipient,
        personalizedSubject: replacePlaceholders(subject, recipient),
        personalizedBody: replacePlaceholders(body, recipient),
      }));

      const response = await fetch(`${API_URL}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: seller.id,
          product: product || 'General',
          subject,
          message: body,
          recipients: personalizedEmails,
          historyPayload,
          multipleProducts: multipleProducts,
          cc: ccEmailList,
          showCc: showCc && ccEmailList.length > 0
        }),
      });

      if (!response.ok) throw new Error('Failed to enqueue jobs');
      const { batchId: bid, jobIds: jids } = await response.json();
      addHistoryEntry(historyPayload as any);
      startPolling(bid, jids);
    } catch (error) {
      console.error('Error sending emails:', error);
      await createActivityLog(3, 12, `Failed to send emails: ${error}`, {
        recipient_count: recipients.length,
        subject: subject,
        product: product,
        error: String(error),
        status: 'FAILED'
      });
      setStage('compose');
      setBatchStatus(null);
      setIsSending(false);
      toast.error('Failed to connect to server');
    }
  };

  const handleClose = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setStage('compose');
    setBatchStatus(null);
    setSubject('');
    setBody('');
    setSelectedTemplateId('');
    setIsSending(false);
    setCcEmails('');
    setShowCc(false);
    onClose();
  };

  const handleCcToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setShowCc(isChecked);
    
    if (!isChecked) {
      setCcEmails('');
    }
    
    createActivityLog(52, 12, `CC ${isChecked ? 'enabled' : 'disabled'} in email modal`, {
      cc_enabled: isChecked,
      cc_emails: isChecked ? ccEmails : '',
      recipient_count: recipients.length,
      product: product
    });
    
    if (isChecked) {
      toast.info('CC option enabled - enter email addresses');
    }
  };

  const handleCcInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCcEmails(value);
    
    if (value.trim()) {
      const emailList = value.split(',').map(email => email.trim()).filter(email => email);
      if (emailList.length > 0) {
        createActivityLog(52, 12, `CC emails entered: ${emailList.join(', ')}`, {
          cc_emails: emailList,
          cc_count: emailList.length,
          recipient_count: recipients.length,
          product: product
        });
      }
    }
  };

  const allSuccess = batchStatus && batchStatus.failed === 0;
  const allFailed = batchStatus && batchStatus.completed === 0;
  const partial = batchStatus && batchStatus.failed > 0 && batchStatus.completed > 0;
  const progressPercentage = batchStatus?.total && batchStatus.total > 0
    ? Math.round(((batchStatus.completed + batchStatus.failed) / batchStatus.total) * 100)
    : 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent 
        className="sm:max-w-[600px] max-w-[95vw] p-0 rounded-xl sm:rounded-2xl border-0 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden mx-2 sm:mx-0"
        style={{
          backgroundColor: '#0E223B',
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxHeight: '90vh',
          margin: 0,
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#8EE147]/5 via-transparent to-[#6EC035]/5 pointer-events-none" />
        
        {/* Header - Fixed with Close Button */}
        <DialogHeader className="relative flex-shrink-0 px-4 sm:px-6 pt-5 pb-3 border-b border-white/10 bg-gradient-to-r from-[#0E223B] via-[#1A3355] to-[#0E223B] backdrop-blur-sm">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-[#8EE147] to-[#6EC035] rounded-xl shadow-lg shadow-[#8EE147]/20 ring-1 ring-white/10">
                <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-[#0E223B]" />
              </div>
              <div>
                <span className="font-bold text-lg sm:text-xl bg-gradient-to-r from-[#8EE147] to-[#6EC035] bg-clip-text text-transparent">
                  Compose Email
                </span>
                <span className="ml-2 text-xs font-medium bg-white/10 text-[#8EE147] px-2 py-0.5 rounded-full border border-[#8EE147]/20">
                  {recipients.length} {recipients.length === 1 ? 'recipient' : 'recipients'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
       
              {/* Close Button */}
              <button
                onClick={handleClose}
                aria-label="Close"
                className="
                  flex h-8 w-8 sm:h-9 sm:w-9
                  items-center justify-center
                  rounded-full
                  bg-white/5
                  text-slate-400
                  transition-all duration-300
                  hover:bg-[#8EE147]/20
                  hover:text-[#8EE147]
                  hover:rotate-90
                  hover:scale-110
                  border border-white/10
                  hover:border-[#8EE147]/30
                "
              >
                <X className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 min-h-0">
          {stage === 'compose' && (
            <div className="space-y-3 pb-2">
              {/* Template Selection */}
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 mb-2">
                  <div className="p-1 bg-[#8EE147]/20 rounded-lg">
                    <Sparkles className="h-3 w-3 text-[#8EE147]" />
                  </div>
                  <span>Email Template</span>
                </label>
                <Select value={selectedTemplateId} onValueChange={handleTemplateChange}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white rounded-lg h-9 text-sm shadow-sm hover:shadow-md transition-shadow">
                    <SelectValue placeholder="Select template" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0E223B] border-white/10 text-white">
                    {templates.map((t) => (
                      <Tooltip key={t.id}>
                        <TooltipTrigger asChild>
                          <SelectItem value={t.id.toString()} className="hover:bg-[#8EE147]/10 focus:bg-[#8EE147]/10">
                            <span className="flex items-center gap-2">
                              <FileText className="h-3 w-3 text-[#8EE147]" />
                              {t.name}
                            </span>
                          </SelectItem>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-xs p-3 bg-[#0E223B] text-white border border-white/10 text-xs rounded-xl">
                          <p className="font-medium text-[#8EE147]">{t.subject}</p>
                          <p className="text-slate-300 mt-1">{t.body.substring(0, 100)}...</p>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Recipients */}
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 mb-2">
                  <div className="p-1 bg-[#8EE147]/20 rounded-lg">
                    <Users className="h-3 w-3 text-[#8EE147]" />
                  </div>
                  <span>Recipients</span>
                  <span className="text-[10px] text-slate-400 ml-auto">{recipients.length} total</span>
                </label>
                <div className="flex flex-wrap gap-1 p-2 border border-white/10 rounded-lg bg-white/5 max-h-14 overflow-y-auto">
                  {recipients.map((r, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs bg-[#8EE147]/20 text-[#8EE147] px-2.5 py-1 rounded-full border border-[#8EE147]/30 shadow-sm">
                      <AtSign className="h-2.5 w-2.5" />
                      {r.email}
                    </span>
                  ))}
                </div>
              </div>

              {/* CC Section */}
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <div className="flex items-center gap-3 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={showCc}
                      onChange={handleCcToggle}
                      className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8EE147] focus:ring-[#8EE147] focus:ring-2 transition-all"
                    />
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-2 group-hover:text-[#8EE147] transition-colors">
                      <Users className="h-3 w-3 text-[#8EE147]" />
                      CC
                    </span>
                  </label>
                  {showCc && (
                    <span className="text-[10px] text-slate-400 bg-white/10 px-2 py-0.5 rounded-full">
                      comma separated
                    </span>
                  )}
                </div>
                {showCc && (
                  <Input
                    value={ccEmails}
                    onChange={handleCcInputChange}
                    className="bg-white/5 border-white/10 text-white rounded-lg h-9 text-sm focus:ring-2 focus:ring-[#8EE147] transition-all placeholder:text-slate-500"
                    placeholder="Enter CC email addresses (e.g., john@example.com, jane@example.com)"
                  />
                )}
              </div>

              {/* Subject */}
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 mb-2">
                  <div className="p-1 bg-[#8EE147]/20 rounded-lg">
                    <MessageSquare className="h-3 w-3 text-[#8EE147]" />
                  </div>
                  <span>Subject</span>
                </label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="bg-white/5 border-white/10 text-white rounded-lg h-9 text-sm focus:ring-2 focus:ring-[#8EE147] transition-all placeholder:text-slate-500"
                  placeholder="Enter email subject"
                />
              </div>

              {/* Body */}
              <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 mb-2">
                  <div className="p-1 bg-[#8EE147]/20 rounded-lg">
                    <FileText className="h-3 w-3 text-[#8EE147]" />
                  </div>
                  <span>Message</span>
                  <span className="text-[10px] text-slate-400 ml-auto">
                    {body.split(/\s+/).filter(word => word.length > 0).length} words
                  </span>
                </label>
                <Textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={4}
                  className="bg-white/5 border-white/10 text-white rounded-lg font-mono text-sm resize-none focus:ring-2 focus:ring-[#8EE147] transition-all placeholder:text-slate-500"
                  placeholder="Enter email message"
                />
              </div>

              {/* CC Display */}
              {showCc && ccEmails.trim() && (
                <div className="flex flex-wrap items-center gap-1 p-2 bg-[#8EE147]/10 rounded-lg border border-[#8EE147]/20">
                  <span className="text-xs font-medium text-slate-300">CC:</span>
                  <span className="text-xs text-[#8EE147] break-all">{ccEmails}</span>
                </div>
              )}
            </div>
          )}

          {stage === 'processing' && batchStatus && (
            <div className="space-y-4 pb-2">
              <div className="flex items-center gap-3 p-4 bg-[#8EE147]/10 rounded-xl border border-[#8EE147]/20">
                <div className="p-2 bg-[#8EE147] rounded-xl animate-pulse">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0E223B]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#8EE147]">Sending emails...</p>
                  <p className="text-xs text-slate-400">
                    {batchStatus.completed + batchStatus.failed} of {batchStatus.total} processed
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-medium text-[#8EE147]">
                    {Math.round(((batchStatus.completed + batchStatus.failed) / batchStatus.total) * 100)}%
                  </span>
                </div>
              </div>

              {showCc && ccEmails.trim() && (
                <div className="flex flex-wrap items-center gap-1 p-2 bg-[#8EE147]/10 rounded-lg border border-[#8EE147]/20">
                  <span className="text-xs font-medium text-slate-300">CC:</span>
                  <span className="text-xs text-[#8EE147] break-all">{ccEmails}</span>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Progress</span>
                  <span className="font-semibold text-[#8EE147]">{progressPercentage}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-[#8EE147] to-[#6EC035] h-full transition-all duration-500 rounded-full" 
                    style={{ width: `${progressPercentage}%` }} 
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#8EE147]/10 rounded-xl p-3 text-center border border-[#8EE147]/20">
                  <p className="text-xl font-bold text-[#8EE147]">{batchStatus.completed}</p>
                  <p className="text-[10px] font-medium text-[#8EE147]">Sent</p>
                </div>
                <div className="bg-amber-500/10 rounded-xl p-3 text-center border border-amber-500/20">
                  <p className="text-xl font-bold text-amber-400">{batchStatus.active + batchStatus.waiting}</p>
                  <p className="text-[10px] font-medium text-amber-400">Processing</p>
                </div>
                <div className="bg-red-500/10 rounded-xl p-3 text-center border border-red-500/20">
                  <p className="text-xl font-bold text-red-400">{batchStatus.failed}</p>
                  <p className="text-[10px] font-medium text-red-400">Failed</p>
                </div>
              </div>

              {batchStatus.jobs && batchStatus.jobs.length > 0 && (
                <div className="max-h-24 overflow-y-auto border border-white/10 rounded-xl bg-white/5 p-2 space-y-1">
                  {batchStatus.jobs.map((job) => (
                    <div key={job.jobId} className="flex items-center gap-2 text-xs py-1 px-2 rounded-lg hover:bg-white/10 transition-colors">
                      {job.state === 'completed' && <CheckCircle2 className="h-3 w-3 text-[#8EE147]" />}
                      {job.state === 'failed' && <XCircle className="h-3 w-3 text-red-400" />}
                      {!['completed', 'failed'].includes(job.state) && <Loader2 className="h-3 w-3 text-amber-400 animate-spin" />}
                      <span className="truncate flex-1 text-slate-300">{job.email}</span>
                      {job.reason && <span className="text-red-400 text-[10px]">{job.reason}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {stage === 'done' && batchStatus && (
            <div className="space-y-4 pb-2">
              <div className="flex flex-col items-center py-4">
                <div className={`p-3 rounded-full ${
                  allSuccess ? 'bg-[#8EE147]' : 
                  allFailed ? 'bg-red-500' : 
                  'bg-amber-500'
                } shadow-lg shadow-${
                  allSuccess ? '[#8EE147]' : 
                  allFailed ? 'red' : 
                  'amber'
                }-500/30`}>
                  {allSuccess && <CheckCircle2 className="h-8 w-8 text-[#0E223B]" />}
                  {allFailed && <XCircle className="h-8 w-8 text-white" />}
                  {partial && <AlertTriangle className="h-8 w-8 text-white" />}
                </div>
                <h3 className="text-lg font-bold mt-3 text-white">
                  {allSuccess ? 'All Sent Successfully! 🎉' : 
                   allFailed ? 'All Failed 😞' : 
                   'Completed with Errors ⚠️'}
                </h3>
                <p className="text-sm text-slate-400">
                  {batchStatus.completed} sent, {batchStatus.failed} failed
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#8EE147]/10 rounded-xl p-4 text-center border border-[#8EE147]/20">
                  <p className="text-2xl font-bold text-[#8EE147]">{batchStatus.completed}</p>
                  <p className="text-xs font-medium text-[#8EE147]">
                    <Check className="h-3 w-3 inline mr-1" />
                    Sent
                  </p>
                </div>
                <div className="bg-red-500/10 rounded-xl p-4 text-center border border-red-500/20">
                  <p className="text-2xl font-bold text-red-400">{batchStatus.failed}</p>
                  <p className="text-xs font-medium text-red-400">
                    <XCircle className="h-3 w-3 inline mr-1" />
                    Failed
                  </p>
                </div>
              </div>

              {batchStatus.failed > 0 && (
                <div className="bg-red-500/10 rounded-xl p-3 border border-red-500/20">
                  <p className="text-xs font-semibold text-red-400 flex items-center gap-2 mb-2">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Failed Emails:
                  </p>
                  <div className="space-y-1 max-h-20 overflow-y-auto">
                    {batchStatus.jobs.filter((j) => j.state === 'failed').map((job) => (
                      <div key={job.jobId} className="text-xs">
                        <p className="font-mono text-red-400 break-all">{job.email}</p>
                        {job.reason && <p className="text-red-500 text-[10px] ml-2">{job.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Buttons - Fixed at bottom */}
        <div className="flex-shrink-0 px-4 sm:px-6 py-3 border-t border-white/10 bg-white/5 backdrop-blur-sm">
          {stage === 'compose' && (
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={handleClose} 
                size="sm" 
                className="rounded-lg h-9 text-sm order-2 sm:order-1 w-full sm:w-auto border-white/20 text-black  transition-all"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={recipients.length === 0 || isSending}
                className="gap-2 bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] shadow-lg hover:shadow-xl transition-all duration-300 rounded-lg h-9 text-sm order-1 sm:order-2 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                size="sm"
              >
                {isSending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Send Email
                  </>
                )}
              </Button>
            </div>
          )}

   {stage === 'processing' && batchStatus && (
  <div className="flex justify-end gap-2">
    <Button 
      variant="outline" 
      onClick={handleClose} 
      size="sm" 
      className="rounded-lg h-9 text-sm w-full sm:w-auto bg-transparent border-white/20 text-white hover:bg-white/10 hover:text-white transition-all"
    >
     {batchStatus.allDone ? 'Close' : 'Cancel'}
    </Button>
  </div>
)}

          {stage === 'done' && batchStatus && (
            <div className="flex justify-end gap-2">
              <Button 
                onClick={handleClose} 
                size="sm" 
                className="rounded-lg h-9 text-sm w-full sm:w-auto bg-gradient-to-r from-[#8EE147] to-[#6EC035] hover:from-[#7DD13A] hover:to-[#5AA82E] text-[#0E223B] font-medium"
              >
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default EmailModal;