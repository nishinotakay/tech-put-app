import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import UserLayout, { dashboardMenu } from "../../../components/user/UserLayout";
import InquiryChat, { buildOpeningMessage } from "../../../components/shared/InquiryChat";
import InquiryStatusBadge from "../../../components/shared/InquiryStatusBadge";
import {
  fetchInquiry,
  fetchInquiryMessages,
  markInquiryRead,
  sendInquiryMessage,
  type Inquiry,
} from "../../../lib/inquiryApi";
import type { LoadStatus } from "../../../lib/loadStatus";
import "../../../styles/pages/chat.css";
import "../../../styles/pages/inquiry.css";

type InquiryLoadStatus = LoadStatus | "notFound";

export default function InquiryShowPage() {
  const { id: inquiryId } = useParams<{ id: string }>();
  const [inquiry, setInquiry] = useState<Inquiry | null>(null);
  const [loadStatus, setLoadStatus] = useState<InquiryLoadStatus>("loading");

  useEffect(() => {
    if (!inquiryId) return;
    let cancelled = false;
    setLoadStatus("loading");
    fetchInquiry(inquiryId)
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
  }, [inquiryId]);

  // 既読にしてから取り直し、ステータスの表示を送信や返信に合わせる
  const handleMessagesChanged = useCallback(() => {
    if (!inquiryId) return;
    markInquiryRead(inquiryId)
      .then(() => fetchInquiry(inquiryId))
      .then(setInquiry)
      .catch(() => {
        // 既読とステータスの更新は次の発言のときに取り直せるため、画面には出さない
      });
  }, [inquiryId]);

  return (
    <UserLayout menu={dashboardMenu} headerTitle="問い合わせ">
      {() => (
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
                <Link to="/inquiries" className="btn btn-sm btn-outline-secondary">
                  一覧へ戻る
                </Link>
              </div>
            </div>
          )}
          {loadStatus === "loaded" && inquiry && inquiryId && (
            <div className="card">
              <div className="card-header bg-white d-flex align-items-center gap-2">
                <h1 className="h6 fw-bold mb-0 flex-grow-1 inquiry-subject">{inquiry.subject}</h1>
                <InquiryStatusBadge status={inquiry.status} />
                <Link to="/inquiries" className="btn btn-sm btn-outline-secondary text-nowrap">
                  一覧へ戻る
                </Link>
              </div>
              <InquiryChat
                inquiryId={inquiryId}
                viewerType="user"
                openingMessage={buildOpeningMessage(inquiry, "user")}
                fetchMessages={fetchInquiryMessages}
                sendMessage={sendInquiryMessage}
                onMessagesChanged={handleMessagesChanged}
              />
            </div>
          )}
        </div>
      )}
    </UserLayout>
  );
}
