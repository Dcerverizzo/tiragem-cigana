# 🔮 Tiragem Cigana

Aplicativo web mobile-first para interpretação de baralho cigano com reconhecimento de voz, base de conhecimento em PDF e geração de interpretações via Claude AI, formatadas para WhatsApp.

## Como funciona

1. O usuário fala (ou digita) as cartas tiradas via microfone
2. O app detecta automaticamente os nomes das cartas na fala
3. O backend busca trechos relevantes nos PDFs indexados no Supabase
4. Claude AI gera uma interpretação profunda e formatada para WhatsApp
5. O usuário copia a leitura direto para o WhatsApp com um toque

---

## Pré-requisitos

- **Node.js** 18 ou superior
- Conta gratuita no [Supabase](https://supabase.com)
- Chave da API da [Anthropic](https://console.anthropic.com)
- **Google Chrome** (recomendado para reconhecimento de voz)

---

## Instalação passo a passo

### 1. Clone ou baixe o projeto

```bash
cd tiragem-cigana
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` com seus dados:

```
ANTHROPIC_API_KEY=sk-ant-...          # Sua chave da API Anthropic
SUPABASE_URL=https://xxx.supabase.co  # URL do seu projeto Supabase
SUPABASE_SERVICE_KEY=eyJ...            # Service Role Key (Settings > API)
PORT=3001
```

> **Onde encontrar as chaves do Supabase:**
> Dashboard → Settings → API → Project URL e service_role key

### 3. Instale as dependências

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install

# Scripts
cd ../scripts && npm install
```

### 4. Configure o banco de dados

```bash
cd scripts && node setup-supabase.js
```

O script exibirá o SQL necessário. Execute-o no [Supabase SQL Editor](https://app.supabase.com/project/_/sql):

```sql
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  search_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('portuguese', content)) STORED
);

CREATE INDEX IF NOT EXISTS documents_search_idx ON documents USING GIN(search_vector);
```

### 5. (Opcional) Indexe seus PDFs

Coloque seus materiais de estudo sobre baralho cigano na pasta `pdfs/`:

```bash
mkdir -p pdfs
# Copie seus PDFs para a pasta pdfs/
```

Execute a indexação:

```bash
cd scripts && node index-pdfs.js
```

> O app funciona sem PDFs — usará apenas o conhecimento interno do Claude. Com PDFs, as interpretações ficam muito mais ricas e personalizadas.

### 6. Inicie os servidores

Abra **dois terminais**:

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Acesse: **http://localhost:5173**

---

## Como usar

1. Abra o app no Chrome (necessário para reconhecimento de voz)
2. Toque no botão do microfone e fale as cartas
   - Exemplo: *"Ás de Ouros, Dama de Espadas, Rei de Copas"*
3. As cartas detectadas aparecem como etiquetas coloridas
4. Toque em **✨ Interpretar** para gerar a leitura
5. Leia a interpretação à medida que ela aparece na tela
6. Use **📱 Copiar para WhatsApp** para compartilhar

### Cartas reconhecidas por voz

| Naipes          | Valores                                      |
|-----------------|----------------------------------------------|
| Ouros / Diamantes | Ás, 2, 3, 4, 5, 6, 7, 8, 9, 10             |
| Copas / Corações  | Valete, Cavaleiro, Dama, Rei               |
| Espadas           | Variações aceitas: *rainha* = Dama, *cavalo* = Cavaleiro |
| Paus / Bastos     |                                              |

---

## Estrutura do projeto

```
tiragem-cigana/
├── frontend/          # React + Vite + Tailwind CSS
│   └── src/
│       ├── App.jsx              # Máquina de estados principal
│       ├── components/
│       │   ├── MicButton.jsx    # Botão de microfone animado
│       │   ├── CardChips.jsx    # Etiquetas das cartas detectadas
│       │   ├── Interpretation.jsx # Exibição da leitura + copiar
│       │   ├── ManualInput.jsx  # Entrada manual de cartas
│       │   └── WaveformAnimation.jsx
│       └── utils/
│           └── cardParser.js    # Extração de cartas da transcrição
├── backend/           # Express + Anthropic + Supabase
│   └── src/
│       ├── index.js
│       └── routes/interpret.js  # Busca + streaming Claude
├── scripts/           # Utilitários de setup
│   ├── setup-supabase.js  # Cria tabela no Supabase
│   └── index-pdfs.js      # Indexa PDFs para busca full-text
├── pdfs/              # Coloque seus PDFs aqui
└── .env               # Variáveis de ambiente (não commitar)
```

---

## Rotas da API

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/health` | Status do servidor |
| POST | `/api/interpret` | `{ cards: string[] }` → SSE com interpretação |
| POST | `/api/transcribe` | Mesmo que `/interpret` |

---

## Tecnologias

- **Frontend**: React 18, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **Banco de dados**: Supabase (PostgreSQL + full-text search em português)
- **IA**: Claude claude-sonnet-4-6 via Anthropic SDK (streaming)
- **Voz**: Web Speech API (nativa do navegador, sem custo)
- **PDFs**: pdf-parse

---

## Dúvidas frequentes

**O microfone não funciona no celular?**
Certifique-se de acessar via HTTPS ou `localhost`. O Chrome Mobile suporta a Web Speech API.

**A interpretação não aparece?**
Verifique se o backend está rodando (`npm run dev` na pasta `backend/`) e se as variáveis de ambiente estão corretas.

**Como melhorar as interpretações?**
Adicione PDFs com material sobre baralho cigano na pasta `pdfs/` e execute `node index-pdfs.js`.
