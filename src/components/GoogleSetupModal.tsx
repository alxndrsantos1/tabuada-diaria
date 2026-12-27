import { useState } from 'react';
import { Check, Copy, ExternalLink, ShieldCheck, X } from 'lucide-react';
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
      // Fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-setup-title"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl border-2 border-slate-200 max-w-lg w-full p-6 shadow-2xl animate-pop">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 id="google-setup-title" className="text-lg font-black text-slate-800">
                Ativar Login com Google
              </h2>
              <p className="text-xs font-bold text-slate-500">
                Seu banco Supabase já está conectado! Falta apenas colar o Client ID do Google.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-600 font-semibold">
          <div className="p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-1">
              Passo 1 — URL de Callback no Google Cloud Console
            </p>
            <p className="text-xs text-slate-600 mb-2">
              Em <span className="font-extrabold">Google Cloud → Credenciais → ID do cliente OAuth 2.0</span>, adicione esta URI de redirecionamento autorizada:
            </p>
            <div className="flex items-center gap-2 bg-white border-2 border-slate-200 rounded-xl p-2">
              <code className="text-xs font-mono text-slate-700 truncate flex-1">
                {SUPABASE_CALLBACK_URL}
              </code>
              <button
                type="button"
                onClick={copyCallbackUrl}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 shrink-0"
              >
                {copiedCallback ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-1">
              Passo 2 — Ativar Google no Painel do Supabase
            </p>
            <p className="text-xs text-slate-600 mb-2.5">
              Abra a aba <span className="font-extrabold">Authentication → Providers → Google</span> do seu projeto, ative a chave e cole o <span className="font-extrabold">Client ID</span> e o <span className="font-extrabold">Client Secret</span>.
            </p>
            <a
              href={SUPABASE_AUTH_PROVIDERS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1CB0F6] border-b-4 border-[#1899D6] text-white text-xs font-extrabold hover:brightness-105 active:border-b-0 active:translate-y-1 transition-all"
            >
              Abrir Painel do Projeto no Supabase
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 font-bold">
            💡 Enquanto isso, você já pode treinar normalmente! Todo o seu progresso fica salvo neste dispositivo e será sincronizado automaticamente assim que você entrar com sua conta Google.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] text-white font-extrabold text-sm hover:brightness-105 active:border-b-0 active:translate-y-1 transition-all"
          >
            Continuar treinando
          </button>
        </div>
      </div>
    </div>
  );
}
