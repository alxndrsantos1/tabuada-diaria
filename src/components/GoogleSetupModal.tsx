import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  SUPABASE_AUTH_PROVIDERS_URL,
  SUPABASE_CALLBACK_URL,
} from '../lib/supabase';

interface GoogleSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function GoogleSetupModal({ open, onClose }: GoogleSetupModalProps) {
  const [copiedCallback, setCopiedCallback] = useState(false);

  if (!open) return null;

  const copyCallbackUrl = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_CALLBACK_URL);
      setCopiedCallback(true);
      setTimeout(() => setCopiedCallback(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-setup-title"
      className="fixed inset-0 z-50 bg-[#181715]/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="surface-card rounded-2xl max-w-lg w-full p-6 animate-pop">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2
              id="google-setup-title"
              className="text-lg font-bold text-[#181715] tracking-tight"
            >
              Configurar login com Google
            </h2>
            <p className="text-xs text-[#6B665C] mt-0.5">
              Adicione as credenciais OAuth do Google no painel do projeto.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C867B] hover:bg-[#F4F1EA] hover:text-[#181715]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-[#6B665C]">
          <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E2DDD2]">
            <p className="font-semibold text-[#181715] mb-1">
              1. URI de redirecionamento no Google Cloud Console
            </p>
            <div className="flex items-center gap-2 bg-white border border-[#E2DDD2] rounded-lg p-2 mt-2">
              <code className="font-math text-[11px] text-[#181715] truncate flex-1">
                {SUPABASE_CALLBACK_URL}
              </code>
              <button
                type="button"
                onClick={copyCallbackUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F4F1EA] hover:bg-[#EAE5DC] text-[11px] font-semibold text-[#181715] shrink-0"
              >
                {copiedCallback ? (
                  <>
                    <Check className="w-3 h-3 text-[#1B8A5A]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E2DDD2]">
            <p className="font-semibold text-[#181715] mb-1">
              2. Ativar provedor Google no Supabase
            </p>
            <p className="mb-2.5">
              Em Authentication → Providers → Google, cole o Client ID e o Client Secret.
            </p>
            <a
              href={SUPABASE_AUTH_PROVIDERS_URL}
              target="_blank"
              rel="noreferrer"
              className="keycap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#181715]"
            >
              Abrir configurações de Auth
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-ink px-5 py-2.5 rounded-xl font-semibold text-xs"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
