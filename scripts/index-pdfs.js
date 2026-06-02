// WebSocket polyfill for Node.js < 22
global.WebSocket = require('ws')
const { createClient } = require('@supabase/supabase-js')
const pdfParse = require('pdf-parse')
const { readdir, readFile } = require('fs/promises')
const { join } = require('path')
require('dotenv').config({ path: join(__dirname, '../.env') })

const PDFS_DIR = join(__dirname, '../pdfs')
const CHUNK_SIZE = 1500  // ~500 tokens @ ~3 chars/token
const CHUNK_OVERLAP = 150

function chunkText(text) {
  // Normalize whitespace and line breaks
  const clean = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  const chunks = []
  let start = 0

  while (start < clean.length) {
    let end = Math.min(start + CHUNK_SIZE, clean.length)

    // Try to break at paragraph boundary
    if (end < clean.length) {
      const paraBreak = clean.lastIndexOf('\n\n', end)
      if (paraBreak > start + CHUNK_SIZE * 0.5) end = paraBreak

      // Otherwise break at sentence
      if (paraBreak <= start + CHUNK_SIZE * 0.5) {
        const sentBreak = clean.lastIndexOf('. ', end)
        if (sentBreak > start + CHUNK_SIZE * 0.5) end = sentBreak + 1
      }
    }

    const chunk = clean.slice(start, end).trim()
    if (chunk.length > 100) chunks.push(chunk)

    start = Math.max(start + 1, end - CHUNK_OVERLAP)
  }

  return chunks
}

async function indexPdf(filepath, filename, supabase) {
  const buffer = await readFile(filepath)
  const { text, numpages } = await pdfParse(buffer)

  console.log(`  Páginas: ${numpages} | Caracteres: ${text.length}`)

  const chunks = chunkText(text)
  console.log(`  Chunks gerados: ${chunks.length}`)

  let inserted = 0
  let errors = 0

  for (let i = 0; i < chunks.length; i++) {
    const { error } = await supabase.from('documents').insert({
      content: chunks[i],
      metadata: {
        filename,
        chunk_index: i,
        total_chunks: chunks.length,
        numpages,
      },
    })

    if (error) {
      errors++
      if (errors <= 3) console.error(`  Erro no chunk ${i}: ${error.message}`)
    } else {
      inserted++
    }

    // Progress indicator
    process.stdout.write(`\r  Progresso: ${inserted + errors}/${chunks.length} (✓${inserted} ✗${errors})`)
  }

  console.log(`\n  ✅ Concluído: ${inserted} chunks inseridos, ${errors} erros`)
  return inserted
}

async function main() {
  console.log('=== Indexador de PDFs — Tiragem Cigana ===\n')

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error('❌ Configure SUPABASE_URL e SUPABASE_SERVICE_KEY no .env')
    process.exit(1)
  }

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)

  // Check if table exists
  const { error: tableErr } = await supabase.from('documents').select('id').limit(1)
  if (tableErr && tableErr.code === '42P01') {
    console.error('❌ Tabela "documents" não encontrada.')
    console.error('   Execute primeiro: npm run setup')
    process.exit(1)
  }

  let files
  try {
    files = await readdir(PDFS_DIR)
  } catch {
    console.error(`❌ Pasta /pdfs não encontrada em: ${PDFS_DIR}`)
    console.error('   Crie a pasta e adicione seus PDFs antes de rodar este script.')
    process.exit(1)
  }

  const pdfs = files.filter(f => f.toLowerCase().endsWith('.pdf'))

  if (pdfs.length === 0) {
    console.log('⚠️  Nenhum PDF encontrado na pasta /pdfs')
    console.log(`   Pasta: ${PDFS_DIR}`)
    process.exit(0)
  }

  console.log(`📚 Encontrados ${pdfs.length} PDF(s)\n`)

  let total = 0
  for (const pdf of pdfs) {
    console.log(`📄 Indexando: ${pdf}`)
    try {
      const count = await indexPdf(join(PDFS_DIR, pdf), pdf, supabase)
      total += count
    } catch (err) {
      console.error(`  ❌ Erro ao processar ${pdf}: ${err.message}`)
    }
    console.log()
  }

  console.log(`✨ Indexação finalizada! Total de chunks: ${total}`)
}

main().catch(err => {
  console.error('Erro fatal:', err.message)
  process.exit(1)
})
