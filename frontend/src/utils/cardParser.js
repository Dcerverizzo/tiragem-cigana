// Normalize: lowercase + remove accents
function norm(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

// Map normalized variants → canonical display name
const RANKS = {
  as: 'Ás', ace: 'Ás',
  '2': '2', dois: '2', two: '2',
  '3': '3', tres: '3', three: '3',
  '4': '4', quatro: '4', four: '4',
  '5': '5', cinco: '5', five: '5',
  '6': '6', seis: '6', six: '6',
  '7': '7', sete: '7', seven: '7',
  '8': '8', oito: '8', eight: '8',
  '9': '9', nove: '9', nine: '9',
  '10': '10', dez: '10', ten: '10',
  valete: 'Valete', jack: 'Valete', moco: 'Valete', j: 'Valete',
  cavaleiro: 'Cavaleiro', cavalo: 'Cavaleiro', knight: 'Cavaleiro',
  dama: 'Dama', dame: 'Dama', rainha: 'Dama', senhora: 'Dama', queen: 'Dama',
  rei: 'Rei', king: 'Rei',
}

const SUITS = {
  ouros: 'Ouros', ouro: 'Ouros', diamante: 'Ouros', diamantes: 'Ouros',
  copas: 'Copas', copa: 'Copas', coracao: 'Copas', coracoes: 'Copas', hearts: 'Copas',
  espadas: 'Espadas', espada: 'Espadas', spades: 'Espadas',
  paus: 'Paus', pau: 'Paus', bastos: 'Paus', basto: 'Paus', bastoes: 'Paus', clubs: 'Paus',
}

// Sort longest keys first to avoid partial matches
const rankPat = Object.keys(RANKS)
  .sort((a, b) => b.length - a.length)
  .join('|')
const suitPat = Object.keys(SUITS)
  .sort((a, b) => b.length - a.length)
  .join('|')

const CARD_REGEX = new RegExp(`\\b(${rankPat})\\s+de\\s+(${suitPat})\\b`, 'g')

export function parseCards(text) {
  if (!text) return []
  const normalized = norm(text)
  const found = []

  let match
  while ((match = CARD_REGEX.exec(normalized)) !== null) {
    const rank = RANKS[match[1]]
    const suit = SUITS[match[2]]
    if (rank && suit) {
      const card = `${rank} de ${suit}`
      if (!found.includes(card)) found.push(card)
    }
  }

  // Reset lastIndex for reuse
  CARD_REGEX.lastIndex = 0
  return found
}
