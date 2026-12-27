# Tabuada Diária — PWA Gamificado com Login Google & Supabase

Aplicativo web progressivo (PWA) estilo Duolingo para treinar a tabuada diariamente com repetição inteligente, ofensiva de dias seguidos (streak), desafio contra o relógio de 60 segundos, mapa de domínio 10×10 / 12×12 e histórico sincronizado na nuvem via **Supabase + Google Auth**.

## Como executar localmente

```bash
npm install
npm run dev
```

## Ativando o Login com Google (OAuth)

O banco de dados Postgres e as políticas de segurança (RLS) já estão criados e conectados no projeto Supabase `tabuada-diaria` (`wgybqviznfqgaclptvgh`). Para ativar o botão **Entrar com Google**:

1. Acesse o [Google Cloud Console → Credenciais](https://console.cloud.google.com/apis/credentials) e crie um **ID do cliente OAuth 2.0** (Aplicativo da Web).
2. Adicione em **URIs de redirecionamento autorizados**:
   ```
   https://wgybqviznfqgaclptvgh.supabase.co/auth/v1/callback
   ```
3. Acesse o painel do seu projeto em [Supabase → Authentication → Providers → Google](https://supabase.com/dashboard/project/wgybqviznfqgaclptvgh/auth/providers), ative o provedor **Google** e cole o **Client ID** e o **Client Secret**.
