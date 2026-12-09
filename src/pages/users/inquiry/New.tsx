import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import UserLayout, { dashboardMenu } from "../../../components/user/UserLayout";
import { getApiErrorMessage } from "../../../lib/api";
import { createInquiry } from "../../../lib/inquiryApi";
import "../../../styles/pages/inquiry.css";

const SUBJECT_MAX_LENGTH = 80;
const CONTENT_MAX_LENGTH = 800;

export default function InquiryNewPage() {
  const navigate = useNavigate();
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [isSubmitAttempted, setIsSubmitAttempted] = useState(false);

  const subjectError = isSubmitAttempted && subject.trim().length === 0 ? "件名を入力してください" : "";
  const contentError = isSubmitAttempted && content.trim().length === 0 ? "内容を入力してください" : "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    setIsSubmitAttempted(true);
    if (subject.trim().length === 0 || content.trim().length === 0) return;
    setIsSending(true);
    setSendError("");
    try {
      const inquiry = await createInquiry(subject, content);
      navigate(`/inquiries/${inquiry.id}`);
    } catch (err) {
      setSendError(getApiErrorMessage(err, "送信に失敗しました。"));
      setIsSending(false);
    }
  }

  return (
    <UserLayout menu={dashboardMenu} headerTitle="問い合わせ">
      {() => (
        <form className="card shadow-sm inquiry-form" onSubmit={handleSubmit}>
          <div className="card-header bg-white">
            <h1 className="h6 fw-bold mb-0">新規問い合わせ</h1>
          </div>
          <div className="card-body">
            <div className="mb-3">
              <label htmlFor="inquiry-subject" className="form-label fw-bold">
                件名 <span className="badge bg-danger">必須</span>
              </label>
              <input
                id="inquiry-subject"
                className={`form-control ${subjectError ? "is-invalid" : ""}`}
                placeholder="例）動画が再生できない"
                maxLength={SUBJECT_MAX_LENGTH}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
              {subjectError && <div className="invalid-feedback d-block">{subjectError}</div>}
              <div className="text-end text-muted small mt-1">
                {subject.length} / {SUBJECT_MAX_LENGTH}
              </div>
            </div>
            <div className="mb-3">
              <label htmlFor="inquiry-content" className="form-label fw-bold">
                内容 <span className="badge bg-danger">必須</span>
              </label>
              <textarea
                id="inquiry-content"
                className={`form-control ${contentError ? "is-invalid" : ""}`}
                rows={7}
                maxLength={CONTENT_MAX_LENGTH}
                value={content}
                onChange={(event) => setContent(event.target.value)}
              />
              {contentError && <div className="invalid-feedback d-block">{contentError}</div>}
              <div className="text-end text-muted small mt-1">
                {content.length} / {CONTENT_MAX_LENGTH}
              </div>
            </div>
            {sendError && <p className="text-danger small">{sendError}</p>}
            <div className="d-flex justify-content-end gap-2">
              <Link to="/inquiries" className="btn btn-outline-secondary">
                キャンセル
              </Link>
              <button type="submit" className="btn btn-success" disabled={isSending}>
                {isSending ? "送信中…" : "送信する"}
              </button>
            </div>
          </div>
        </form>
      )}
    </UserLayout>
  );
}
