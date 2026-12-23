import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { getApiErrorMessage } from "../../lib/api";
import type { TwoFactorChallenge } from "../../lib/twoFactor";

interface TwoFactorFormProps {
  challenge: TwoFactorChallenge;
  onVerify: (passcode: string) => Promise<void>;
  onResend: () => Promise<TwoFactorChallenge>;
  onBack: (message?: string) => void;
}

function secondsUntil(isoTime: string): number {
  return Math.max(0, Math.ceil((new Date(isoTime).getTime() - Date.now()) / 1000));
}

function shouldRestartLogin(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const status = err.response?.status;
  return status === 403 || (status === 401 && err.response?.data?.remainingAttempts === undefined);
}

export default function TwoFactorForm({ challenge: initialChallenge, onVerify, onResend, onBack }: TwoFactorFormProps) {
  const [challenge, setChallenge] = useState(initialChallenge);
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [resendWaitSeconds, setResendWaitSeconds] = useState(() => secondsUntil(initialChallenge.resendAvailableAt));

  useEffect(() => {
    setResendWaitSeconds(secondsUntil(challenge.resendAvailableAt));
    const timerId = window.setInterval(() => {
      setResendWaitSeconds(secondsUntil(challenge.resendAvailableAt));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [challenge.resendAvailableAt]);

  const handleVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      await onVerify(passcode);
    } catch (err) {
      if (shouldRestartLogin(err)) {
        onBack(getApiErrorMessage(err, "もう一度ログインしてください。"));
        return;
      }
      setPasscode("");
      const remainingAttempts = axios.isAxiosError(err) ? err.response?.data?.remainingAttempts : undefined;
      setErrorMsg(
        typeof remainingAttempts === "number"
          ? `パスコードが違います（あと ${remainingAttempts} 回）`
          : getApiErrorMessage(err, "確認に失敗しました。")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      const nextChallenge = await onResend();
      setChallenge(nextChallenge);
      setPasscode("");
      setInfoMsg("パスコードを再送しました。");
    } catch (err) {
      if (shouldRestartLogin(err)) {
        onBack(getApiErrorMessage(err, "もう一度ログインしてください。"));
        return;
      }
      setErrorMsg(getApiErrorMessage(err, "再送に失敗しました。"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleVerify} className="d-grid gap-3">
      <div className="text-center">
        <h2 className="h5 fw-bold mb-2">パスコードを入力してください</h2>
        <p className="text-muted small mb-0 text-break">
          {challenge.maskedEmail} にパスコードを送りました。10 分以内に入力してください。
        </p>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="alert alert-success py-2 mb-0" role="status">
          {infoMsg}
        </div>
      )}

      <div>
        <label htmlFor="two_factor_passcode" className="form-label fw-semibold">
          パスコード（6 桁）
        </label>
        <input
          id="two_factor_passcode"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          className="form-control form-control-lg text-center"
          placeholder="123456"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
          disabled={loading}
        />
      </div>

      <button type="submit" className="btn btn-primary btn-lg w-100" disabled={loading || passcode.length !== 6}>
        {loading ? "確認中..." : "確認してログイン"}
      </button>

      <div className="d-flex flex-wrap justify-content-between gap-2 small">
        <button
          type="button"
          className="btn btn-link btn-sm p-0 text-decoration-none"
          onClick={handleResend}
          disabled={loading || resendWaitSeconds > 0}
        >
          {resendWaitSeconds > 0 ? `あと ${resendWaitSeconds} 秒で再送できます` : "パスコードを再送する"}
        </button>
        <button
          type="button"
          className="btn btn-link btn-sm p-0 text-decoration-none"
          onClick={() => onBack()}
          disabled={loading}
        >
          ログイン画面に戻る
        </button>
      </div>
    </form>
  );
}
