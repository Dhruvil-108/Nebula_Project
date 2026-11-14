import ThemedSelect from '../../components/ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LifeBuoy,
  Plus,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Paperclip,
  Send,
  Lock,
  MessageSquare,
  FileText,
  User,
  Building2,
  Calendar,
  ExternalLink,
  Download,
  X,
  RefreshCw,
  Tag,
  ShieldAlert,
  ChevronRight,
} from 'lucide-react';
import {
  useTickets,
  useTicket,
  useCreateTicket,
  useUpdateTicket,
  useAddTicketMessage,
  useAddTicketAttachment,
  useScanEscalations,
} from '../../hooks/useCrm';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketCategory,
  TicketMessage,
  TicketAttachment,
} from '../../types/crm';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';

const PRIORITY_BADGES: Record<TicketPriority, { label: string; style: string }> = {
  urgent: { label: 'Urgent (4h SLA)', style: 'bg-red-50 text-red-700 border-red-200 font-bold' },
  high: { label: 'High (24h SLA)', style: 'bg-orange-50 text-orange-700 border-orange-200 font-semibold' },
  medium: { label: 'Medium (48h SLA)', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  low: { label: 'Low (72h SLA)', style: 'bg-slate-50 text-slate-700 border-slate-200' },
};

const STATUS_BADGES: Record<TicketStatus, { label: string; style: string }> = {
  new: { label: 'New', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  open: { label: 'Open', style: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  in_progress: { label: 'In Progress', style: 'bg-purple-50 text-purple-700 border-purple-200' },
  waiting_on_client: { label: 'Waiting on Client', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  resolved: { label: 'Resolved', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  closed: { label: 'Closed', style: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const TicketsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Queries & Mutations
  const { data: ticketsData, isLoading: ticketsLoading, refetch } = useTickets({
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    priority: priorityFilter === 'all' ? undefined : priorityFilter,
  });

  const { data: selectedTicket, isLoading: selectedLoading } = useTicket(selectedTicketId);

  const createTicketMutation = useCreateTicket();
  const updateTicketMutation = useUpdateTicket();
  const addMessageMutation = useAddTicketMessage();
  const addAttachmentMutation = useAddTicketAttachment();
  const scanEscalationsMutation = useScanEscalations();

  const tickets = ticketsData?.tickets || [];

  // Create Ticket Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState<TicketPriority>('medium');
  const [newCategory, setNewCategory] = useState<TicketCategory>('technical');
  const [newCompanyId, setNewCompanyId] = useState('');
  const [initialMessage, setInitialMessage] = useState('');

  // Conversation Composer
  const [replyContent, setReplyContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Attachment Modal
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [attFileName, setAttFileName] = useState('');
  const [attFileUrl, setAttFileUrl] = useState('');

  const handleCreateTicket = async () => {
    if (!newTitle.trim() || !newDescription.trim()) return;
    await createTicketMutation.mutateAsync({
      title: newTitle.trim(),
      description: newDescription.trim(),
      priority: newPriority,
      category: newCategory,
      companyId: newCompanyId.trim() || undefined,
      initialMessage: initialMessage.trim() || undefined,
    });
    setCreateModalOpen(false);
    setNewTitle('');
    setNewDescription('');
    setInitialMessage('');
  };

  const handleSendMessage = async () => {
    if (!selectedTicketId || !replyContent.trim()) return;
    await addMessageMutation.mutateAsync({
      id: selectedTicketId,
      content: replyContent.trim(),
      isInternalNote,
    });
    setReplyContent('');
  };

  const handleAddAttachment = async () => {
    if (!selectedTicketId || !attFileName.trim() || !attFileUrl.trim()) return;
    await addAttachmentMutation.mutateAsync({
      id: selectedTicketId,
      data: {
        fileName: attFileName.trim(),
        fileUrl: attFileUrl.trim(),
        fileSize: 1024 * 145, // 145 KB demo default
        fileType: 'application/pdf',
      },
    });
    setAttachmentModalOpen(false);
    setAttFileName('');
    setAttFileUrl('');
  };

  // Helper for SLA timer calculation
  const getSlaBadge = (ticket: Ticket) => {
    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Resolved
        </span>
      );
    }

    const now = Date.now();
    const slaTarget = new Date(ticket.slaDueAt).getTime();
    const diffMs = slaTarget - now;

    if (ticket.slaBreached || diffMs <= 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 border border-red-300 px-2.5 py-0.5 text-xs font-bold text-red-700 animate-pulse">
          <AlertTriangle className="h-3.5 w-3.5" />
          SLA BREACHED
        </span>
      );
    }

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    const isWarning = diffHours < 2;

    return (
      <span
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-medium ${
          isWarning
            ? 'bg-amber-50 border-amber-300 text-amber-800 font-bold'
            : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}
      >
        <Clock className={`h-3 w-3 ${isWarning ? 'text-amber-600' : 'text-[#7C756D]'}`} />
        <span>{diffHours > 0 ? `${diffHours}h ${diffMins}m left` : `${diffMins}m left`}</span>
      </span>
    );
  };

  return (
    <div className="crm-page space-y-6 p-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200/60 text-[#f97316] shadow-xs">
              <LifeBuoy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1A1A1A]">Customer Support & SLA Escalation</h1>
              <p className="text-xs text-[#7C756D]">
                Priority-driven SLA countdown timers, internal notes, document attachments, and customer communication threads
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => scanEscalationsMutation.mutate()}
            disabled={scanEscalationsMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECE0D6] bg-white px-3 py-2 text-xs font-semibold text-[#7C756D] hover:text-[#1A1A1A] hover:bg-[#FAF6F0] transition-colors shadow-xs"
            title="Scan SLA deadlines and escalate overdue tickets"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scanEscalationsMutation.isPending ? 'animate-spin text-[#f97316]' : ''}`} />
            <span>Scan Escalations</span>
          </button>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Create Support Ticket</span>
          </button>
        </div>
      </div>

      {/* ── KPI Tiles ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Active Support Tickets</span>
            <LifeBuoy className="h-4 w-4 text-[#f97316]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">
              {tickets.filter((t) => t.status !== 'closed' && t.status !== 'resolved').length}
            </span>
            <span className="text-xs text-[#7C756D]">open</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Breached SLA Tickets</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-red-600">
              {tickets.filter((t) => t.slaBreached && t.status !== 'resolved').length}
            </span>
            <span className="text-xs text-red-600 font-semibold">requires attention</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Urgent Priority (4h SLA)</span>
            <Clock className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">
              {tickets.filter((t) => t.priority === 'urgent' && t.status !== 'resolved').length}
            </span>
            <span className="text-xs text-[#7C756D]">tickets</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Resolved Tickets</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">
              {tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length}
            </span>
            <span className="text-xs text-[#7C756D]">completed</span>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#ECE0D6] bg-white p-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A8A199]" />
          <input
            type="text"
            placeholder="Search tickets by ticket # or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] py-2 pl-9 pr-3 text-xs text-[#1A1A1A] placeholder-[#A8A199] focus:border-[#f97316] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <FloatingDropdown
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'new', label: 'New' },
              { value: 'open', label: 'Open' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'waiting_on_client', label: 'Waiting on Client' },
              { value: 'resolved', label: 'Resolved' },
              { value: 'closed', label: 'Closed' },
            ]}
            size="sm"
            fullWidth={false}
          />

          <FloatingDropdown
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
            size="sm"
            fullWidth={false}
          />
        </div>
      </div>

      {/* ── Tickets Table & Details View ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tickets List */}
        <div className={selectedTicketId ? 'lg:col-span-6' : 'lg:col-span-12'}>
          <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-xs">
            {ticketsLoading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-12 text-center">
                <LifeBuoy className="h-10 w-10 text-[#A8A199] mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-[#1A1A1A]">No Support Tickets</h3>
                <p className="text-xs text-[#7C756D] mt-1">Create customer tickets with automatic priority SLA targets</p>
              </div>
            ) : (
              <div className="divide-y divide-[#ECE0D6]">
                {tickets.map((t: Ticket) => (
                  <div
                    key={t._id}
                    onClick={() => setSelectedTicketId(t._id)}
                    className={`p-4 transition-colors cursor-pointer ${
                      selectedTicketId === t._id ? 'bg-[#FFF8F2] border-l-4 border-l-[#f97316]' : 'hover:bg-[#FAF6F0]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#f97316]">
                            {t.ticketNumber}
                          </span>
                          <span className={`rounded-md border px-1.5 py-0.5 text-[10px] uppercase ${(STATUS_BADGES[t.status as TicketStatus] || STATUS_BADGES.open).style}`}>
                            {(STATUS_BADGES[t.status as TicketStatus] || STATUS_BADGES.open).label}
                          </span>
                          <span className={`rounded-md border px-1.5 py-0.5 text-[10px] uppercase ${(PRIORITY_BADGES[t.priority as TicketPriority] || PRIORITY_BADGES.medium).style}`}>
                            {t.priority}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#1A1A1A] mt-1 truncate">{t.title}</h4>
                        <p className="text-xs text-[#7C756D] line-clamp-1 mt-0.5">{t.description}</p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        {getSlaBadge(t)}
                        <span className="block text-[10px] text-[#A8A199] mt-1">
                          {new Date(t.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#7C756D] border-t border-[#ECE0D6]/60 pt-2">
                      <div className="flex items-center gap-3">
                        {t.companyId && typeof t.companyId === 'object' && 'name' in t.companyId && (
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3 text-[#A8A199]" />
                            <span>{(t.companyId as any).name}</span>
                          </span>
                        )}
                        <span className="capitalize">{t.category}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {t.attachments?.length > 0 && (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-[#7C756D]">
                            <Paperclip className="h-3 w-3" />
                            {t.attachments.length}
                          </span>
                        )}
                        {t.messages?.length > 0 && (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-[#7C756D]">
                            <MessageSquare className="h-3 w-3" />
                            {t.messages.length}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Ticket Details & Conversation Panel */}
        {selectedTicketId && (
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#ECE0D6] bg-white shadow-xs overflow-hidden flex flex-col h-[750px]">
              {selectedLoading || !selectedTicket ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
                </div>
              ) : (
                <>
                  {/* Detail Header */}
                  <div className="border-b border-[#ECE0D6] p-4 bg-[#FAF6F0] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#f97316]">
                          {selectedTicket.ticketNumber}
                        </span>
                        {getSlaBadge(selectedTicket)}
                      </div>
                      <button
                        onClick={() => setSelectedTicketId(null)}
                        className="rounded-lg p-1 text-[#7C756D] hover:bg-white hover:text-[#1A1A1A]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#1A1A1A]">{selectedTicket.title}</h3>
                      <p className="text-xs text-[#7C756D] mt-1">{selectedTicket.description}</p>
                    </div>

                    {/* Status & Priority Quick Selectors */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#ECE0D6]">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[#7C756D]">Status:</span>
                        <ThemedSelect
                          value={selectedTicket.status}
                          onChange={(e) =>
                            updateTicketMutation.mutate({
                              id: selectedTicket._id,
                              patch: { status: e.target.value as TicketStatus },
                            })
                          }
                          className="rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 font-semibold text-xs text-[#1A1A1A]"
                        >
                          <option value="new">New</option>
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="waiting_on_client">Waiting on Client</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
                        </ThemedSelect>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[#7C756D]">Priority:</span>
                        <ThemedSelect
                          value={selectedTicket.priority}
                          onChange={(e) =>
                            updateTicketMutation.mutate({
                              id: selectedTicket._id,
                              patch: { priority: e.target.value as TicketPriority },
                            })
                          }
                          className="rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 font-semibold text-xs text-[#1A1A1A]"
                        >
                          <option value="low">Low (72h SLA)</option>
                          <option value="medium">Medium (48h SLA)</option>
                          <option value="high">High (24h SLA)</option>
                          <option value="urgent">Urgent (4h SLA)</option>
                        </ThemedSelect>
                      </div>
                    </div>
                  </div>

                  {/* Document Attachments Bar */}
                  <div className="border-b border-[#ECE0D6] px-4 py-2.5 bg-white flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1A]">
                      <Paperclip className="h-4 w-4 text-[#f97316]" />
                      <span>Attachments ({selectedTicket.attachments?.length || 0})</span>
                    </div>
                    <button
                      onClick={() => setAttachmentModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#ECE0D6] bg-[#FAF6F0] px-2 py-1 text-xs font-semibold text-[#1A1A1A] hover:bg-white"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add File</span>
                    </button>
                  </div>

                  {selectedTicket.attachments?.length > 0 && (
                    <div className="border-b border-[#ECE0D6] px-4 py-2 bg-[#FAF6F0]/50 flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                      {selectedTicket.attachments.map((att: TicketAttachment, idx: number) => (
                        <a
                          key={idx}
                          href={att.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 text-xs text-[#1A1A1A] hover:border-[#f97316] transition-colors"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#f97316]" />
                          <span className="truncate max-w-[140px]">{att.fileName}</span>
                          <Download className="h-3 w-3 text-[#A8A199]" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Message Thread */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF6F0]/20">
                    {selectedTicket.messages?.length === 0 ? (
                      <p className="text-center text-xs text-[#7C756D] py-6 italic">
                        No replies yet. Post a public response or internal team note below.
                      </p>
                    ) : (
                      selectedTicket.messages.map((msg: TicketMessage, i: number) => (
                        <div
                          key={i}
                          className={`rounded-2xl p-3.5 text-xs shadow-xs space-y-1.5 ${
                            msg.isInternalNote
                              ? 'bg-amber-50/80 border border-amber-200'
                              : msg.senderType === 'agent'
                              ? 'bg-[#FFF7ED] border border-orange-200 ml-6'
                              : 'bg-white border border-[#ECE0D6] mr-6'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              {msg.isInternalNote ? (
                                <span className="flex items-center gap-1 rounded bg-amber-200/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                  <Lock className="h-3 w-3" />
                                  Internal Note
                                </span>
                              ) : (
                                <span className="font-bold text-[#1A1A1A]">{msg.senderName}</span>
                              )}
                              <span className="text-[10px] text-[#A8A199] capitalize">
                                ({msg.senderType})
                              </span>
                            </div>
                            <span className="text-[10px] text-[#A8A199]">
                              {new Date(msg.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-xs text-[#1A1A1A] whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Reply Composer */}
                  <div className="border-t border-[#ECE0D6] p-3 bg-white space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex rounded-lg bg-[#FAF6F0] p-0.5 border border-[#ECE0D6]">
                        <button
                          type="button"
                          onClick={() => setIsInternalNote(false)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                            !isInternalNote ? 'bg-white text-[#1A1A1A] shadow-xs' : 'text-[#7C756D]'
                          }`}
                        >
                          Public Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsInternalNote(true)}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                            isInternalNote ? 'bg-amber-100 text-amber-900 shadow-xs' : 'text-[#7C756D]'
                          }`}
                        >
                          <Lock className="h-3 w-3" />
                          <span>Internal Note</span>
                        </button>
                      </div>

                      {isInternalNote && (
                        <span className="text-[11px] text-amber-700 font-medium">
                          Visible only to internal team
                        </span>
                      )}
                    </div>

                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder={
                          isInternalNote
                            ? 'Add internal note for sales / support team...'
                            : 'Compose response to client...'
                        }
                        className="flex-1 rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-2.5 text-xs text-[#1A1A1A] focus:border-[#f97316] focus:bg-white focus:outline-none"
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!replyContent.trim() || addMessageMutation.isPending}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f97316] text-white hover:bg-[#ea580c] disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Create Ticket Modal ── */}
      <AnimatePresence>
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl border border-[#ECE0D6] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <LifeBuoy className="h-5 w-5 text-[#f97316]" />
                  <h3 className="text-base font-bold text-[#1A1A1A]">Create Support Ticket</h3>
                </div>
                <button onClick={() => setCreateModalOpen(false)}>
                  <X className="h-4 w-4 text-[#7C756D]" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Ticket Subject *</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Invoicing calculation discrepancy"
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Priority (Sets SLA) *</label>
                    <ThemedSelect
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    >
                      <option value="urgent">Urgent (4h SLA)</option>
                      <option value="high">High (24h SLA)</option>
                      <option value="medium">Medium (48h SLA)</option>
                      <option value="low">Low (72h SLA)</option>
                    </ThemedSelect>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Category</label>
                    <ThemedSelect
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    >
                      <option value="technical">Technical</option>
                      <option value="billing">Billing</option>
                      <option value="feature_request">Feature Request</option>
                      <option value="onboarding">Onboarding</option>
                      <option value="general">General</option>
                    </ThemedSelect>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Company Record ID (Optional)</label>
                  <input
                    type="text"
                    value={newCompanyId}
                    onChange={(e) => setNewCompanyId(e.target.value)}
                    placeholder="Link to Company ID"
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Issue Description *</label>
                  <textarea
                    rows={4}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Describe the issue reported by the client..."
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] px-4 py-2 text-xs font-medium text-[#7C756D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateTicket}
                    disabled={!newTitle.trim() || !newDescription.trim() || createTicketMutation.isPending}
                    className="rounded-xl bg-[#f97316] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#ea580c]"
                  >
                    {createTicketMutation.isPending ? 'Creating...' : 'Create Ticket'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Document Attachment Modal ── */}
      <AnimatePresence>
        {attachmentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-[#ECE0D6] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] pb-3 mb-4">
                <h3 className="text-base font-bold text-[#1A1A1A]">Add Document Attachment</h3>
                <button onClick={() => setAttachmentModalOpen(false)}>
                  <X className="h-4 w-4 text-[#7C756D]" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">File Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Error_Screenshot.png or Contract_Amendment.pdf"
                    value={attFileName}
                    onChange={(e) => setAttFileName(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">File URL / Storage Link *</label>
                  <input
                    type="url"
                    placeholder="https://example.com/docs/file.pdf"
                    value={attFileUrl}
                    onChange={(e) => setAttFileUrl(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setAttachmentModalOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] px-4 py-2 text-xs font-medium text-[#7C756D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddAttachment}
                    disabled={!attFileName.trim() || !attFileUrl.trim() || addAttachmentMutation.isPending}
                    className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#ea580c]"
                  >
                    {addAttachmentMutation.isPending ? 'Uploading...' : 'Attach Document'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
