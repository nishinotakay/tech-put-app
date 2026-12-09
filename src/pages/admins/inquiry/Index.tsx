import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AdminLayout from "../../../components/admin/AdminLayout";
import PageError from "../../../components/admin/PageError";
import PageSpinner from "../../../components/admin/PageSpinner";
import InquiryStatusBadge from "../../../components/shared/InquiryStatusBadge";
import { getApiErrorMessage } from "../../../lib/api";
import { fetchAdminInquiries, type AdminInquiry, type AdminInquiryFilter, type InquiryStatus } from "../../../lib/inquiryApi";
import { formatSlashDateTime } from "../../../lib/formatDate";
import type { LoadStatus } from "../../../lib/loadStatus";
import { useRequireAdmin } from "../../../lib/useRequireAdmin";
import "../../../styles/pages/inquiry.css";

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "unanswered", label: "未対応" },
  { value: "in_progress", label: "対応中" },
  { value: "closed", label: "完了" },
];

function filterFromSearchParams(searchParams: URLSearchParams): AdminInquiryFilter {
  return {
    name: searchParams.get("name") ?? "",
    from: searchParams.get("from") ?? "",
    to: searchParams.get("to") ?? "",
    status: (searchParams.get("status") ?? "") as AdminInquiryFilter["status"],
    includeHidden: searchParams.get("include_hidden") === "true",
  };
}

function searchParamsFromFilter(filter: AdminInquiryFilter): Record<string, string> {
  const entries: [string, string][] = [
    ["name", filter.name?.trim() ?? ""],
    ["from", filter.from ?? ""],
    ["to", filter.to ?? ""],
    ["status", filter.status ?? ""],
    ["include_hidden", filter.includeHidden ? "true" : ""],
  ];
  return Object.fromEntries(entries.filter(([, value]) => value !== ""));
}

export default function AdminInquiryIndexPage() {
  const { admin, loading, error, handleLogout } = useRequireAdmin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterInput, setFilterInput] = useState<AdminInquiryFilter>(() => filterFromSearchParams(searchParams));

  const searchQuery = searchParams.toString();
  const isFiltered = searchQuery !== "";

  useEffect(() => {
    if (loading || error) return;
    let cancelled = false;
    setLoadStatus("loading");
    fetchAdminInquiries(filterFromSearchParams(new URLSearchParams(searchQuery)))
      .then((fetchedInquiries) => {
        if (cancelled) return;
        setInquiries(fetchedInquiries);
        setLoadStatus("loaded");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(getApiErrorMessage(err, "読み込みに失敗しました"));
        setLoadStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [loading, error, searchQuery]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchParams(searchParamsFromFilter(filterInput));
  }

  function handleFilterClear() {
    setFilterInput(filterFromSearchParams(new URLSearchParams()));
    setSearchParams({});
  }

  if (error) return <PageError message={error} />;
  if (loading) return <PageSpinner />;

  return (
    <AdminLayout admin={admin} onLogout={handleLogout} headerTitle="問い合わせ一覧">
      <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
        <h4 className="mb-0">問い合わせ一覧</h4>
        <button
          type="button"
          className="btn btn-success btn-sm"
          aria-expanded={isFilterOpen}
          onClick={() => setIsFilterOpen((previous) => !previous)}
        >
          絞り込み検索
        </button>
      </div>

      {isFilterOpen && (
        <form className="card card-body shadow-sm mb-4" onSubmit={handleFilterSubmit}>
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label htmlFor="inquiry-filter-name" className="form-label small fw-bold">受講生名</label>
              <input
                id="inquiry-filter-name"
                className="form-control form-control-sm"
                value={filterInput.name ?? ""}
                onChange={(event) => setFilterInput({ ...filterInput, name: event.target.value })}
              />
            </div>
            <div className="col-6 col-md-3">
              <label htmlFor="inquiry-filter-from" className="form-label small fw-bold">送信日（から）</label>
              <input
                id="inquiry-filter-from"
                type="date"
                className="form-control form-control-sm"
                value={filterInput.from ?? ""}
                onChange={(event) => setFilterInput({ ...filterInput, from: event.target.value })}
              />
            </div>
            <div className="col-6 col-md-3">
              <label htmlFor="inquiry-filter-to" className="form-label small fw-bold">送信日（まで）</label>
              <input
                id="inquiry-filter-to"
                type="date"
                className="form-control form-control-sm"
                value={filterInput.to ?? ""}
                onChange={(event) => setFilterInput({ ...filterInput, to: event.target.value })}
              />
            </div>
            <div className="col-12 col-md-2">
              <label htmlFor="inquiry-filter-status" className="form-label small fw-bold">ステータス</label>
              <select
                id="inquiry-filter-status"
                className="form-select form-select-sm"
                value={filterInput.status ?? ""}
                onChange={(event) => setFilterInput({ ...filterInput, status: event.target.value as AdminInquiryFilter["status"] })}
              >
                <option value="">すべて</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
            <div className="form-check flex-grow-1">
              <input
                id="inquiry-filter-include-hidden"
                type="checkbox"
                className="form-check-input"
                checked={filterInput.includeHidden ?? false}
                onChange={(event) => setFilterInput({ ...filterInput, includeHidden: event.target.checked })}
              />
              <label htmlFor="inquiry-filter-include-hidden" className="form-check-label small">
                非表示を含める
              </label>
            </div>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleFilterClear}>
              クリア
            </button>
            <button type="submit" className="btn btn-success btn-sm">
              絞り込む
            </button>
          </div>
        </form>
      )}

      {loadStatus === "loading" && <p className="text-muted">読み込み中…</p>}
      {loadStatus === "failed" && (
        <div className="alert alert-danger py-2" role="alert">
          {loadError}
        </div>
      )}
      {loadStatus === "loaded" && inquiries.length === 0 && (
        <div className="card card-body text-muted">
          {isFiltered ? "条件に合う問い合わせはありません" : "問い合わせはありません"}
        </div>
      )}
      {loadStatus === "loaded" && inquiries.length > 0 && (
        <div className="card shadow-sm">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th className="d-none d-md-table-cell text-nowrap">受講生</th>
                <th>件名</th>
                <th className="d-none d-sm-table-cell text-nowrap">ステータス</th>
                <th className="text-nowrap">最終更新</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((inquiry) => {
                const studentName = (
                  <>
                    {inquiry.unreadCount > 0 && (
                      <span className="text-danger me-1" title="未読あり">
                        ●<span className="visually-hidden">未読あり</span>
                      </span>
                    )}
                    {inquiry.user.name}
                  </>
                );
                return (
                  <tr key={inquiry.id}>
                    <td className="d-none d-md-table-cell inquiry-subject">{studentName}</td>
                    <td className="inquiry-subject">
                      <Link to={`/admin/inquiries/${inquiry.id}`} className="text-decoration-none">
                        {inquiry.subject}
                      </Link>
                      {inquiry.hidden && <span className="badge bg-light text-dark border ms-2">非表示</span>}
                      <div className="d-md-none small text-muted mt-1">{studentName}</div>
                    </td>
                    <td className="d-none d-sm-table-cell">
                      <InquiryStatusBadge status={inquiry.status} />
                    </td>
                    <td className="text-nowrap">{formatSlashDateTime(inquiry.lastMessageAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
