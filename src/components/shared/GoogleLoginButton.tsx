import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID, loadGoogleIdentity } from "../../lib/googleIdentity";

const GOOGLE_BUTTON_MAX_WIDTH = 400;

type Props = {
  onCredential: (credential: string) => void;
  disabled?: boolean;
};

export default function GoogleLoginButton({ onCredential, disabled = false }: Props) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let unmounted = false;

    loadGoogleIdentity()
      .then((googleAccountsId) => {
        const buttonContainer = buttonContainerRef.current;
        if (unmounted || !buttonContainer) return;

        googleAccountsId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => onCredentialRef.current(response.credential),
          auto_select: false,
        });
        googleAccountsId.renderButton(buttonContainer, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "signin_with",
          shape: "rectangular",
          width: Math.min(buttonContainer.offsetWidth, GOOGLE_BUTTON_MAX_WIDTH),
          locale: "ja",
        });
      })
      .catch(() => {
        if (!unmounted) setScriptFailed(true);
      });

    return () => {
      unmounted = true;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID || scriptFailed) return null;

  return (
    <>
      <div className="d-flex align-items-center gap-2 text-muted small">
        <hr className="flex-grow-1 my-0" />
        または
        <hr className="flex-grow-1 my-0" />
      </div>
      <div
        ref={buttonContainerRef}
        className="d-flex justify-content-center"
        aria-disabled={disabled}
        style={disabled ? { pointerEvents: "none", opacity: 0.65 } : undefined}
      />
    </>
  );
}
