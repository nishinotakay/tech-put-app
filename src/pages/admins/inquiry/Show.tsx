import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import AdminLayout from "../../../components/admin/AdminLayout";
import PageError from "../../../components/admin/PageError";
import PageSpinner from "../../../components/admin/PageSpinner";
import InquiryChat, { buildOpeningMessage } from "../../../components/shared/InquiryChat";
import { getApiErrorMessage } from "../../../lib/api";
import {
  fetchAdminInquiry,
  fetchAdminInquiryMessages,
  markAdminInquiryRead,
  sendAdminInquiryMessage,
  updateAdminInquiry,
  type AdminInquiry,
  type AdminInquiryChanges,
  type InquiryStatus,
} from "../../../lib/inquiryApi";
import type { LoadStatus } from "../../../lib/loadStatus";
import { useRequireAdmin } from "../../../lib/useRequireAdmin";
import "../../../styles/pages/chat.css";
import "../../../styles/pages/inquiry.css";

type InquiryLoadStatus = LoadStatus | "notFound";

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "unanswered", label: "未対応" },
  { value: "in_progress", label: "対応中" },
  { value: "closed", label: "完了" },
];

export default function AdminInquiryShowPage() {
  const { admin, loading, error, handleLogout } = useRequireAdmin();
  const { id: inquiryId } = useParams<{ id: string }>();
  const [inquiry, setInquiry] = useState<AdminInquiry | null>(null);
  const [loadStatus, setLoadStatus] = useState<InquiryLoadStatus>("loading");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState("");

  useEffect(() => {
    if (loading || error || !inquiryId) return;
    let cancelled = false;
    setLoadStatus("loading");
    fetchAdminInquiry(inquiryId)
      .then((fetchedInquiry) => {
        if (cancelled) return;
        setInquiry(fetchedInquiry);
        setLoadStatus("loaded");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadStatus(axios.isAxiosError(err) && err.response?.status === 404 ? "notFound" : "failed");
      });
    return () => {
      cancelled = true;
    };
  }, [loading, error, inquiryId]);

  // 既読にしてから取り直し、返信で変わったステータスを画面に合わせる
  const handleMessagesChanged = useCallback(() => {
    if (!inquiryId) return;
    markAdminInquiryRead(inquiryId)
      .then(() => fetchAdminInquiry(inquiryId))
      .then(setInquiry)
      .catch(() => {
        // 既読とステータスの更新は次の発言のときに取り直せるため、画面には出さない
      });
  }, [inquiryId]);

  async function applyChanges(changes: AdminInquiryChanges) {
    if (!inquiryId || isUpdating) return;
    setIsUpdating(true);
    setUpdateError("");
    try {
      setInquiry(await updateAdminInquiry(inquiryId, changes));
    } catch (err) {
      setUpdateError(getApiErrorMessage(err, "更新に失敗しました。"));
    } finally {
      setIsUpdating(false);
    }
  }

  function handleHiddenToggle() {
    if (!inquiry) return;
    const confirmMessage = inquiry.hidden ? "一覧に再表示しますか？" : "一覧から非表示にしますか？";
    if (!window.confirm(confirmMessage)) return;
    applyChanges({ hidden: !inquiry.hidden });
  }

  if (error) return <PageError message={error} />;
  if (loading) return <PageSpinner />;

  return (
    <AdminLayout admin={admin} onLogout={handleLogout} headerTitle="問い合わせ一覧">
      <div className="chat-page">
        {loadStatus === "loading" && <p className="text-muted">読み込み中…</p>}
        {loadStatus === "failed" && (
          <div className="alert alert-danger py-2" role="alert">
            問い合わせを読み込めませんでした。
          </div>
        )}
        {loadStatus === "notFound" && (
          <div className="card card-body">
            <p className="mb-3">問い合わせが見つかりません</p>
            <div>
              <Link to="/admin/inquiries" className="btn btn-sm btn-outline-secondary">
                一覧へ戻る
              </Link>
            </div>
          </div>
        )}
        {loadStatus === "loaded" && inquiry && inquiryId && (
          <div className="card">
            <div className="card-header bg-white">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h1 className="h6 fw-bold mb-0 flex-grow-1 inquiry-subject">{inquiry.subject}</h1>
                <select
                  className="form-select form-select-sm w-auto"
                  aria-label="ステータス"
                  value={inquiry.status}
                  disabled={isUpdating}
                  onChange={(event) => applyChanges({ status: event.target.value as InquiryStatus })}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`btn btn-sm text-nowrap ${inquiry.hidden ? "btn-outline-primary" : "btn-outline-danger"}`}
                  disabled={isUpdating}
                  onClick={handleHiddenToggle}
                >
                  {inquiry.hidden ? "再表示する" : "非表示にする"}
                </button>
                <Link to="/admin/inquiries" className="btn btn-sm btn-outline-secondary text-nowrap">
                  一覧へ戻る
                </Link>
              </div>
              <p className="text-muted small mb-0 mt-1 inquiry-subject">
                {inquiry.user.name}（{inquiry.user.email}）
                {inquiry.hidden && <span className="badge bg-light text-dark border ms-2">非表示中</span>}
              </p>
              {updateError && <p className="text-danger small mb-0 mt-1">{updateError}</p>}
            </div>
            <InquiryChat
              inquiryId={inquiryId}
              viewerType="admin"
              openingMessage={buildOpeningMessage(inquiry, "admin")}
              fetchMessages={fetchAdminInquiryMessages}
              sendMessage={sendAdminInquiryMessage}
              onMessagesChanged={handleMessagesChanged}
            />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
