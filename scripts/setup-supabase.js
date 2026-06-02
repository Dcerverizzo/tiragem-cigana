// WebSocket polyfill for Node.js < 22
global.WebSocket = require('ws')
const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const SQL_SETUP = `
-- Tabela de documentos com busca full-text em português
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  search_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('portuguese', content)) STORED
);

-- Índice GIN para busca eficiente
CREATE INDEX IF NOT EXISTS documents_search_idx ON documents USING GIN(search_vector);
`

async function setup() {
  console.log('=== Configuração do Supabase — Tiragem Cigana ===\n')

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error('❌ Variáveis SUPABASE_URL e SUPABASE_SERVICE_KEY não encontradas no .env')
    process.exit(1)
  }

  console.log('Execute o SQL abaixo no editor SQL do Supabase:')
  console.log('👉 https://app.supabase.com/project/_/sql\n')
  console.log('─'.repeat(60))
  console.log(SQL_SETUP)
  console.log('─'.repeat(60))

  // Verify if table already exists
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
  const { error } = await supabase.from('documents').select('id').limit(1)

  if (!error) {
    console.log('\n✅ Tabela "documents" já existe e está acessível!')
    console.log('   Você pode pular para o próximo passo.')
  } else if (error.code === '42P01') {
    console.log('\n⚠️  Tabela "documents" não encontrada.')
    console.log('   Execute o SQL acima no Supabase SQL Editor e tente novamente.')
  } else {
    console.log('\nℹ️  Status:', error.message)
    console.log('   Se a tabela ainda não existe, execute o SQL acima.')
  }
}

setup().catch(err => {
  console.error('Erro:', err.message)
  process.exit(1)
})
