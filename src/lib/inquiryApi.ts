import { api } from './api'

export type InquiryStatus = 'unanswered' | 'in_progress' | 'closed'

export type Inquiry = {
  id: string
  subject: string
  content: string
  hidden: boolean
  userId: string
  status: InquiryStatus
  lastMessageAt: string
  unreadCount: number
  createdAt: string
}

export type InquiryStudent = {
  id: string
  name: string
  email: string
}

export type AdminInquiry = Inquiry & {
  user: InquiryStudent
}

export type InquiryMessageSender = {
  type: 'user' | 'admin'
  id: string
  name: string
}

export type InquiryMessage = {
  id: string
  content: string
  createdAt: string
  isMine: boolean
  sender: InquiryMessageSender
}

export type AdminInquiryFilter = {
  name?: string
  from?: string
  to?: string
  status?: InquiryStatus | ''
  includeHidden?: boolean
}

export type AdminInquiryChanges = {
  status?: InquiryStatus
  hidden?: boolean
}

export async function fetchInquiries(): Promise<Inquiry[]> {
  const response = await api.get<{ inquiries: Inquiry[] }>('/inquiries')
  return response.data.inquiries
}

export async function createInquiry(subject: string, content: string): Promise<Inquiry> {
  const response = await api.post<{ inquiry: Inquiry }>('/inquiries', { subject, content })
  return response.data.inquiry
}

export async function fetchInquiry(inquiryId: string): Promise<Inquiry> {
  const response = await api.get<{ inquiry: Inquiry }>(`/inquiries/${inquiryId}`)
  return response.data.inquiry
}

export async function fetchInquiryMessages(inquiryId: string, afterId?: string): Promise<InquiryMessage[]> {
  const params = afterId ? { after_id: afterId } : {}
  const response = await api.get<{ messages: InquiryMessage[] }>(`/inquiries/${inquiryId}/messages`, { params })
  return response.data.messages
}

export async function sendInquiryMessage(inquiryId: string, content: string): Promise<InquiryMessage> {
  const response = await api.post<{ message: InquiryMessage }>(`/inquiries/${inquiryId}/messages`, { content })
  return response.data.message
}

export async function markInquiryRead(inquiryId: string): Promise<void> {
  await api.patch(`/inquiries/${inquiryId}/read`)
}

// 空の条件は送らない（サーバーは未指定を「絞り込まない」と読む）
function adminInquiryFilterParams(filter: AdminInquiryFilter) {
  return {
    name: filter.name || undefined,
    from: filter.from || undefined,
    to: filter.to || undefined,
    status: filter.status || undefined,
    include_hidden: filter.includeHidden ? 'true' : undefined,
  }
}

export async function fetchAdminInquiries(filter: AdminInquiryFilter = {}): Promise<AdminInquiry[]> {
  const params = adminInquiryFilterParams(filter)
  const response = await api.get<{ inquiries: AdminInquiry[] }>('/admin/inquiries', { params })
  return response.data.inquiries
}

export async function fetchAdminInquiry(inquiryId: string): Promise<AdminInquiry> {
  const response = await api.get<{ inquiry: AdminInquiry }>(`/admin/inquiries/${inquiryId}`)
  return response.data.inquiry
}

export async function updateAdminInquiry(inquiryId: string, changes: AdminInquiryChanges): Promise<AdminInquiry> {
  const response = await api.patch<{ inquiry: AdminInquiry }>(`/admin/inquiries/${inquiryId}`, changes)
  return response.data.inquiry
}

export async function fetchAdminInquiryMessages(inquiryId: string, afterId?: string): Promise<InquiryMessage[]> {
  const params = afterId ? { after_id: afterId } : {}
  const response = await api.get<{ messages: InquiryMessage[] }>(`/admin/inquiries/${inquiryId}/messages`, { params })
  return response.data.messages
}

export async function sendAdminInquiryMessage(inquiryId: string, content: string): Promise<InquiryMessage> {
  const response = await api.post<{ message: InquiryMessage }>(`/admin/inquiries/${inquiryId}/messages`, { content })
  return response.data.message
}

export async function markAdminInquiryRead(inquiryId: string): Promise<void> {
  await api.patch(`/admin/inquiries/${inquiryId}/read`)
}