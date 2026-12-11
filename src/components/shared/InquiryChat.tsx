import { useEffect, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { getApiErrorMessage } from "../../lib/api";
import type { AdminInquiry, Inquiry, InquiryMessage, InquiryMessageSender } from "../../lib/inquiryApi";
import { formatMonthDayTime } from "../../lib/formatDate";
import type { LoadStatus } from "../../lib/loadStatus";
import "../../styles/pages/chat.css";

type ViewerType = InquiryMessageSender["type"];

type InquiryChatProps = {
  inquiryId: string;
  viewerType: ViewerType;
  openingMessage: InquiryMessage;
  fetchMessages: (inquiryId: string, afterId?: string) => Promise<InquiryMessage[]>;
  sendMessage: (inquiryId: string, content: string) => Promise<InquiryMessage>;
  onMessagesChanged: () => void;
};

const POLLING_INTERVAL_MS = 5000;
const MESSAGE_MAX_LENGTH = 800;
const SEND_FAILED_MESSAGE = "メッセージの送信に失敗しました。";

// 問い合わせの内容は inquiry_messages に入っていないため、先頭の発言として組み立てる
export function buildOpeningMessage(inquiry: Inquiry | AdminInquiry, viewerType: ViewerType): InquiryMessage {
  return {
    id: `inquiry-${inquiry.id}`,
    content: inquiry.content,
    createdAt: inquiry.createdAt,
    isMine: viewerType === "user",
    sender: { type: "user", id: inquiry.userId, name: "user" in inquiry ? inquiry.user.name : "" },
  };
}

// 送信の応答と 5 秒ごとの取り直しが同じ発言を返すことがあるため、id で重複を除く
function appendNewMessages(currentMessages: InquiryMessage[], fetchedMessages: InquiryMessage[]): InquiryMessage[] {
  const knownIds = new Set(currentMessages.map((message) => message.id));
  const newMessages = fetchedMessages.filter((message) => !knownIds.has(message.id));
  return newMessages.length === 0 ? currentMessages : [...currentMessages, ...newMessages];
}

export default function InquiryChat({
  inquiryId,
  viewerType,
  openingMessage,
  fetchMessages,
  sendMessage,
  onMessagesChanged,
}: InquiryChatProps) {
  const [messages, setMessages] = useState<InquiryMessage[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const messageListRef = useRef<HTMLDivElement>(null);

  const lastMessageId = messages.length > 0 ? messages[messages.length - 1].id : undefined;
  const canSend = draft.trim().length > 0 && !isSending;

  useEffect(() => {
    let cancelled = false;
    setLoadStatus("loading");
    fetchMessages(inquiryId)
      .then((fetchedMessages) => {
        if (cancelled) return;
        setMessages(fetchedMessages);
        setLoadStatus("loaded");
        onMessagesChanged();
      })
      .catch(() => {
        if (!cancelled) setLoadStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [inquiryId, fetchMessages, onMessagesChanged]);

  useEffect(() => {
    if (loadStatus !== "loaded") return;
    let cancelled = false;
    const timerId = setInterval(() => {
      if (document.hidden) return;
      fetchMessages(inquiryId, lastMessageId)
        .then((fetchedMessages) => {
          if (cancelled || fetchedMessages.length === 0) return;
          setMessages((currentMessages) => appendNewMessages(currentMessages, fetchedMessages));
          onMessagesChanged();
        })
        .catch(() => {
          // 一時的な失敗で毎回通知を出さず、次の回で取り直す
        });
    }, POLLING_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timerId);
    };
  }, [inquiryId, loadStatus, lastMessageId, fetchMessages, onMessagesChanged]);

  useEffect(() => {
    const messageList = messageListRef.current;
    if (messageList) messageList.scrollTop = messageList.scrollHeight;
  }, [messages.length, loadStatus]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) return;
    setIsSending(true);
    setSendError("");
    try {
      const sentMessage = await sendMessage(inquiryId, draft);
      // 送信の直前に相手が送った分も取りこぼさないよう、送信前の最後の id から取り直す
      const newMessages = await fetchMessages(inquiryId, lastMessageId).catch(() => [sentMessage]);
      setMessages((currentMessages) => appendNewMessages(currentMessages, newMessages));
      setDraft("");
      onMessagesChanged();
    } catch (err) {
      const isValidationError = axios.isAxiosError(err) && err.response?.status === 422;
      setSendError(isValidationError ? getApiErrorMessage(err, SEND_FAILED_MESSAGE) : SEND_FAILED_MESSAGE);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <>
      <div ref={messageListRef} className="card-body chat-message-list">
        {[openingMessage, ...messages].map((message) => (
          <div
            key={message.id}
            className={`chat-message ${message.sender.type === viewerType ? "chat-message--mine" : "chat-message--partner"}`}
          >
            {!message.isMine && <div className="text-muted small mb-1">{message.sender.name}</div>}
            <div className="chat-bubble">{message.content}</div>
            <div className="text-muted small mt-1">{formatMonthDayTime(message.createdAt)}</div>
          </div>
        ))}
        {loadStatus === "loading" && <p className="text-muted text-center small">読み込み中…</p>}
        {loadStatus === "failed" && (
          <div className="alert alert-danger py-2" role="alert">
            メッセージを読み込めませんでした。
          </div>
        )}
      </div>
      <form className="card-footer bg-white" onSubmit={handleSubmit}>
        {sendError && (
          <div className="alert alert-danger py-2" role="alert">
            {sendError}
          </div>
        )}
        <textarea
          className="form-control mb-2"
          rows={3}
          maxLength={MESSAGE_MAX_LENGTH}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="メッセージを入力"
          aria-label="メッセージ"
        />
        <div className="d-flex justify-content-end">
          <button type="submit" className="btn btn-success" disabled={!canSend}>
            {isSending ? "送信中…" : "送信する"}
          </button>
        </div>
      </form>
    </>
  );
}
