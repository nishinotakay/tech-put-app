import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import UserLayout, { dashboardMenu } from "../../../components/user/UserLayout";
import InquiryStatusBadge from "../../../components/shared/InquiryStatusBadge";
import { fetchInquiries, type Inquiry } from "../../../lib/inquiryApi";
import { formatSlashDateTime } from "../../../lib/formatDate";
import type { LoadStatus } from "../../../lib/loadStatus";
import "../../../styles/pages/inquiry.css";

export default function InquiryIndexPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadStatus("loading");
    fetchInquiries()
      .then((fetchedInquiries) => {
        if (cancelled) return;
        setInquiries(fetchedInquiries);
        setLoadStatus("loaded");
      })
      .catch(() => {
        if (!cancelled) setLoadStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  return (
    <UserLayout menu={dashboardMenu} headerTitle="問い合わせ">
      {() => (
        <div>
          <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
            <h1 className="h4 mb-0 flex-grow-1">問い合わせ</h1>
            <Link to="/inquiries/new" className="btn btn-success btn-sm text-nowrap">
              ＋ 新規問い合わせ
            </Link>
          </div>

          {loadStatus === "loading" && <p className="text-muted">読み込み中…</p>}
          {loadStatus === "failed" && (
            <div className="alert alert-danger d-flex flex-wrap align-items-center gap-2" role="alert">
              <span className="flex-grow-1">読み込みに失敗しました</span>
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setReloadCount((count) => count + 1)}>
                再読み込み
              </button>
            </div>
          )}
          {loadStatus === "loaded" && inquiries.length === 0 && (
            <div className="card card-body text-muted">問い合わせはまだありません</div>
          )}
          {loadStatus === "loaded" && inquiries.length > 0 && (
            <div className="card shadow-sm">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th>件名</th>
                    <th className="d-none d-sm-table-cell text-nowrap">ステータス</th>
                    <th className="text-nowrap">最終更新</th>
                    <th className="text-center text-nowrap">未読</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inquiry) => (
                    <tr key={inquiry.id}>
                      <td className="inquiry-subject">
                        <Link to={`/inquiries/${inquiry.id}`} className="text-decoration-none">
                          {inquiry.subject}
                        </Link>
                      </td>
                      <td className="d-none d-sm-table-cell">
                        <InquiryStatusBadge status={inquiry.status} />
                      </td>
                      <td className="text-nowrap">{formatSlashDateTime(inquiry.lastMessageAt)}</td>
                      <td className="text-center">
                        {inquiry.unreadCount > 0 && <span className="badge rounded-pill bg-danger">{inquiry.unreadCount}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </UserLayout>
  );
}
