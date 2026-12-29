export interface GoogleButtonOptions {
  theme?: 'outline' | 'filled_black' | 'filled_blue';
  size?: 'large' | 'medium' | 'small';
  width?: number;
  shape?: 'pill' | 'rectangular' | 'circle' | 'square';
  locale?: string;
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
}

type CredentialHandler = (credential: string) => void;

let initializedClientId: string | null = null;
let activeHandler: CredentialHandler | null = null;

function ensureGsiScript(onReady: () => void): () => void {
  if (window.google?.accounts?.id) {
    onReady();
    return () => {};
  }

  const existing = document.getElementById('google-gsi-script') as HTMLScriptElement | null;
  if (existing) {
    existing.addEventListener('load', onReady);
    return () => existing.removeEventListener('load', onReady);
  }

  const script = document.createElement('script');
  script.id = 'google-gsi-script';
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.defer = true;
  script.addEventListener('load', onReady);
  document.head.appendChild(script);

  return () => script.removeEventListener('load', onReady);
}

/**
 * Initializes Google Identity Services once per clientId (avoiding GSI's
 * "initialize() is called multiple times" warning) and renders the button into `container`.
 */
export function mountGoogleSignInButton(
  container: HTMLElement,
  clientId: string,
  onCredential: CredentialHandler,
  options: GoogleButtonOptions
): () => void {
  let cancelled = false;
  activeHandler = onCredential;

  const render = () => {
    if (cancelled || !window.google?.accounts?.id) return;
    if (initializedClientId !== clientId) {
      const gsiInit = window.google.accounts.id.initialize as (cfg: Record<string, unknown>) => void;
      gsiInit({
        client_id: clientId,
        ux_mode: 'popup',
        use_fedcm_for_prompt: false,
        callback: (response: { credential?: string }) => {
          if (response.credential && activeHandler) {
            activeHandler(response.credential);
          }
        },
      });
      initializedClientId = clientId;
    }
    container.innerHTML = '';
    const renderOpts: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined) {
        renderOpts[k] = k === 'locale' && typeof v === 'string' ? v.replace('-', '_') : v;
      }
    }
    if (!renderOpts.width) {
      const parentWidth = container.parentElement?.clientWidth ?? 340;
      renderOpts.width = Math.min(380, Math.max(280, parentWidth - 8));
    }
    window.google.accounts.id.renderButton(container, renderOpts);
  };

  const cleanupScript = ensureGsiScript(render);
  return () => {
    cancelled = true;
    cleanupScript();
  };
}
