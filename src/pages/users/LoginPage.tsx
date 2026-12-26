import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AuthLayout from "../../components/AuthLayout";
import { MailIcon, LockIcon } from "../../components/Icons";
import GoogleLoginButton from "../../components/shared/GoogleLoginButton";
import { getCurrentUser, login, loginWithGoogle, logout, resendTwoFactor, verifyTwoFactor } from "../../lib/userApi";
import TwoFactorForm from "../../components/shared/TwoFactorForm";
import { isTwoFactorChallenge, type TwoFactorChallenge } from "../../lib/twoFactor";
import { getApiErrorMessage } from "../../lib/api";
import { useTenantPath } from "../../lib/useTenantPath";

export default function LoginPage() {
  const navigate = useNavigate();
  const path = useTenantPath();
  const { tenantId } = useParams<{ tenantId: string }>();


  // 入力値
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI状態
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);

  useEffect(() => {
    (async () => {
      const saved = localStorage.getItem("remember_email");
      if (saved) setEmail(saved);

      const user = await getCurrentUser();
      if (!user) return;
      // 別テナントでログイン中ならログアウトし、このテナントのログイン画面を表示する
      if (user.tenantId === tenantId) navigate("/articles", { replace: true });
      else await logout();
    })();
  }, [navigate, tenantId]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (!email || !password) {
        throw new Error("メールアドレスとパスワードを入力してください。");
      }
      if (!tenantId) {
        throw new Error("テナントIDが不正です。");
      }

      if (remember) localStorage.setItem("remember_email", email);
      else localStorage.removeItem("remember_email");

      const result = await login(email, password, tenantId);
      if (isTwoFactorChallenge(result)) {
        setChallenge(result);
        return;
      }

      navigate("/articles", { replace: true });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "ログインに失敗しました。"));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setErrorMsg(null);
    if (!tenantId) {
      setErrorMsg("テナントIDが不正です。");
      return;
    }
    setLoading(true);

    try {
      await loginWithGoogle(credential, tenantId);
      navigate("/articles", { replace: true });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, "ログインに失敗しました。"));
    } finally {
      setLoading(false);
    }
  };

  if (challenge) {
    const handleVerify = async (passcode: string) => {
      if (!tenantId) throw new Error("テナントIDが不正です。");
      await verifyTwoFactor(challenge.challengeToken, passcode, tenantId);
      navigate("/articles", { replace: true });
    };

    const handleResend = async () => {
      const nextChallenge = await resendTwoFactor(challenge.challengeToken);
      setChallenge(nextChallenge);
      return nextChallenge;
    };

    const handleBackToLogin = (message?: string) => {
      setChallenge(null);
      setPassword("");
      setErrorMsg(message ?? null);
    };

    return (
      <AuthLayout subtitle="tech out put!" brandHref={path("/login")}>
        <TwoFactorForm
          challenge={challenge}
          onVerify={handleVerify}
          onResend={handleResend}
          onBack={handleBackToLogin}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      subtitle="tech out put!"
      brandHref={path("/login")}
      footer={
        <ul className="list-unstyled mb-0 d-grid gap-1">
          <li>
            <Link className="link-primary text-decoration-none" to={path("/signup")}>
              アカウント登録
            </Link>
          </li>
          <li>
            <Link className="link-primary text-decoration-none" to={path("/reset")}>
              パスワードを忘れましたか？
            </Link>
          </li>
          <li>
            <Link
              className="link-primary text-decoration-none"
              to={path("/message/resend")}
            >
              認証メールの再送信
            </Link>
          </li>
          <li>
            <Link className="link-primary text-decoration-none" to={path("/message/line")}>
              LINEでのログイン
            </Link>
          </li>
          <li>
            <Link className="link-primary text-decoration-none" to={path("/message/facebook")}>
              Facebookでのログイン
            </Link>
          </li>
        </ul>
      }
    >
      <form onSubmit={handleSubmit} className="d-grid gap-3">
        {errorMsg && (
          <div className="alert alert-danger py-2 mb-0" role="alert">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="form-label fw-semibold">メールアドレス</label>
          <div className="input-group">
            <input
              type="email"
              required
              className="form-control"
              placeholder="example@mail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
            <span className="input-group-text text-muted">
              <MailIcon />
            </span>
          </div>
        </div>

        <div>
          <label className="form-label fw-semibold">パスワード</label>
          <div className="input-group">
            <input
              type="password"
              required
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
            <span className="input-group-text text-muted">
              <LockIcon />
            </span>
          </div>
        </div>

        <div className="form-check d-flex justify-content-center">
          <input
            id="remember_me"
            type="checkbox"
            className="form-check-input"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={loading}
          />
          <label htmlFor="remember_me" className="form-check-label fw-semibold ms-2">
            ログインを記録する
          </label>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg w-100"
          disabled={loading}
        >
          {loading ? "ログイン中..." : "ログイン"}
        </button>

        <GoogleLoginButton onCredential={handleGoogleCredential} disabled={loading} />
      </form>
    </AuthLayout>
  );
}
