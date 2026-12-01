'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, string>) => void;
        };
      };
    };
  }
}

interface GoogleButtonProps {
  onCredential: (credential: string) => void;
  disabled?: boolean;
}

export default function GoogleButton({ onCredential, disabled }: GoogleButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const [scriptReady, setScriptReady] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const initializeGoogle = useCallback(() => {
    const parent = buttonRef.current;
    if (!scriptReady || !clientId || !parent || !window.google || initialized.current) return;
    initialized.current = true;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => {
        if (credential) onCredential(credential);
      },
    });
    window.google.accounts.id.renderButton(parent, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      width: '320',
    });
  }, [clientId, onCredential, scriptReady]);

  useEffect(() => initializeGoogle(), [initializeGoogle]);

  if (!clientId) {
    return <p className="mt-3 text-center text-xs text-gray-500">Google sign-in is not configured for this site.</p>;
  }

  return (
    <div className={`mt-3 flex justify-center ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div ref={buttonRef} />
    </div>
  );
}
