import { Router } from 'express'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

const router = Router()

let anthropic
let supabase

function getClients() {
  if (!anthropic) anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  if (!supabase) supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
  return { anthropic, supabase }
}

const SYSTEM_PROMPT = `Você é uma especialista em baralho cigano com profundo conhecimento esotérico.
Com base nos trechos dos materiais de estudo fornecidos, interprete a tiragem de cartas.
Gere uma resposta no seguinte formato:

*Sua Tiragem 🃏*
[lista das cartas]

*Interpretação Geral*
[2-3 parágrafos de interpretação holística]

*Carta a Carta*
[para cada carta: nome em negrito + interpretação de 2-3 linhas]

*Mensagem Final ✨*
[frase de encerramento personalizada e acolhedora]

Use formatação WhatsApp: *negrito* e _itálico_. Seja acolhedora, direta e profunda.
Responda sempre em português brasileiro.`

async function searchContext(cards, supabaseClient) {
  const allChunks = []
  const seen = new Set()

  for (const card of cards) {
    const searchTerms = [
      card,
      ...card.split(' ').filter(w => w.length > 2 && w.toLowerCase() !== 'de'),
    ]

    for (const term of searchTerms) {
      try {
        const { data } = await supabaseClient
          .from('documents')
          .select('content, metadata')
          .textSearch('search_vector', term, { type: 'plain', config: 'portuguese' })
          .limit(2)

        if (data) {
          for (const row of data) {
            if (!seen.has(row.content)) {
              seen.add(row.content)
              allChunks.push(row)
            }
          }
        }
      } catch {
        // Supabase table may not exist yet — proceed without context
      }
    }
  }

  return allChunks.slice(0, 5).map(c => c.content).join('\n\n---\n\n')
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

async function handleInterpret(req, res) {
  const { cards } = req.body

  if (!cards || !Array.isArray(cards) || cards.length === 0) {
    return res.status(400).json({ error: 'Informe ao menos uma carta' })
  }

  const validCards = cards
    .map(c => String(c).trim())
    .filter(c => c.length > 0)
    .slice(0, 20)

  if (validCards.length === 0) {
    return res.status(400).json({ error: 'Nenhuma carta válida fornecida' })
  }

  const { anthropic: ai, supabase: sb } = getClients()

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  try {
    const context = await searchContext(validCards, sb)

    const userMessage = context
      ? `Cartas tiradas: ${validCards.join(', ')}\n\nTrechos relevantes dos materiais de estudo:\n${context}`
      : `Cartas tiradas: ${validCards.join(', ')}\n\nUse seu profundo conhecimento sobre baralho cigano para interpretar estas cartas.`

    const stream = ai.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    })

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`)
      }
    }

    res.write('data: [DONE]\n\n')
  } catch (err) {
    console.error('Interpret error:', err.message)
    res.write(`data: ${JSON.stringify({ error: 'Não foi possível gerar a interpretação. Tente novamente.' })}\n\n`)
  } finally {
    res.end()
  }
}

router.post('/interpret', handleInterpret)
router.post('/transcribe', handleInterpret)

export default router
