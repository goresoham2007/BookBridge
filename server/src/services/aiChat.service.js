import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const STOP_WORDS = new Set([
  'hi',
  'hello',
  'hey',
  'yo',
  'sup',
  'namaste',
  'thanks',
  'thank',
  'you',
  'please',
  'can',
  'could',
  'find',
  'search',
  'show',
  'give',
  'need',
  'want',
  'looking',
  'for',
  'book',
  'books',
  'any',
  'available',
  'near',
  'in',
  'on',
  'the',
  'a',
  'an',
  'me',
  'my',
  'to',
  'of',
  'and',
  'or',
  'is',
  'are',
  'do',
  'how',
  'i',
  'surprise',
  'recommend',
  'suggest',
  'random',
  'something',
  'good',
  'read',
]);

const BOOK_JOKES = [
  'Why did the math textbook look so sad? Because it had way too many problems! 😄 What subject are you tackling today?',
  'I told my friend I was reading a book about anti-gravity... I literally couldn’t put it down! 🚀 Want me to find you a real page-turner?',
  'Why are libraries always the tallest buildings? Because they have so many stories! 📖 Need help finding a book nearby?',
];

function extractSearchTerms(message) {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .slice(0, 5);
}

async function findMatchingBooks(terms) {
  if (!terms.length) return [];

  const orConditions = terms.flatMap((term) => [
    { title: { contains: term, mode: 'insensitive' } },
    { author: { contains: term, mode: 'insensitive' } },
    { city: { contains: term, mode: 'insensitive' } },
    { classOrSemester: { contains: term, mode: 'insensitive' } },
    { boardOrUniversity: { contains: term, mode: 'insensitive' } },
    { category: { name: { contains: term, mode: 'insensitive' } } },
    { subject: { name: { contains: term, mode: 'insensitive' } } },
  ]);

  return prisma.book.findMany({
    where: {
      deletedAt: null,
      status: { in: ['AVAILABLE', 'REQUESTED'] },
      OR: orConditions,
    },
    take: 3,
    orderBy: [{ createdAt: 'desc' }],
    select: {
      id: true,
      slug: true,
      title: true,
      author: true,
      city: true,
      condition: true,
      images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
    },
  });
}

async function findFeaturedBooks() {
  return prisma.book.findMany({
    where: {
      deletedAt: null,
      status: { in: ['AVAILABLE', 'REQUESTED'] },
    },
    take: 3,
    orderBy: [{ requestCount: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      slug: true,
      title: true,
      author: true,
      city: true,
      condition: true,
      images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
    },
  });
}

async function tryGeminiReply({ userName, message, history = [], matchedBooks }) {
  if (!env.GEMINI_API_KEY) return null;

  const bookSummary = matchedBooks.length
    ? matchedBooks
        .map((b) => `- "${b.title}" by ${b.author} (${b.condition}, in ${b.city})`)
        .join('\n')
    : 'No exact matching books found in the current database query.';

  const systemText = [
    'You are BookBridge AI, a warm, playful, encouraging book-loving friend on BookBridge (Tagline: Donate. Share. Educate.).',
    `You are chatting with ${userName}.`,
    'Chat like a friendly buddy — upbeat, conversational, and helpful (use 1-2 tasteful emojis, keep replies 2-4 sentences).',
    'Never invent fake book titles, ratings, or reviews. Only recommend books from the provided database list.',
    'Relevant available books in BookBridge DB right now:',
    bookSummary,
  ].join('\n');

  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: { temperature: 0.75, maxOutputTokens: 250 },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}

function buildFallbackReply({ userName, message, matchedBooks, isSurprise }) {
  const lower = message.toLowerCase();

  if (isSurprise && matchedBooks.length > 0) {
    return {
      text: `Ooh, love a surprise pick! 🎁 Here are ${matchedBooks.length} awesome donated books waiting for a new home right now — tap any cover to peek inside!`,
      quickReplies: ['Tell me a book joke 😄', 'How do I donate?', 'Show engineering books'],
    };
  }

  if (matchedBooks.length > 0) {
    return {
      text: `Look what I spotted for you, ${userName}! 📚✨ Here are ${matchedBooks.length} matching book${
        matchedBooks.length > 1 ? 's' : ''
      } ready to request — click any card below!`,
      quickReplies: ['How do I request one?', 'Surprise me! ✨', 'Post on Wanted Board'],
    };
  }

  if (/\b(joke|funny|laugh|bored)\b/.test(lower)) {
    const pick = BOOK_JOKES[Math.floor(Math.random() * BOOK_JOKES.length)];
    return {
      text: pick,
      quickReplies: ['Surprise me! ✨', 'Another joke!', 'How do I donate?'],
    };
  }

  if (/\b(how are you|how r u|whats up|what's up|sup|who are you|what can you do)\b/.test(lower)) {
    return {
      text: `I'm doing great, ${userName} — always hyped to talk books! ☕📖 I can help you hunt down free textbooks by subject or city, walk you through donating, or crack a nerdy book joke. What are we doing first?`,
      quickReplies: ['Surprise me! ✨', 'Tell me a book joke 😄', 'How do I donate?'],
    };
  }

  if (/\b(exam|stressed|study|tired|hard|nervous)\b/.test(lower)) {
    return {
      text: `You’ve totally got this, ${userName}! 💪 Take a deep breath, grab some water, and tell me what exam or subject you're prepping for — maybe we can snag you a great study guide for free!`,
      quickReplies: ['Competitive exam prep', 'Engineering books', 'Surprise me! ✨'],
    };
  }

  if (/\b(thanks|thank you|thx|awesome|cool|nice|love)\b/.test(lower)) {
    return {
      text: `Aww, anytime ${userName}! 🌟 Sharing knowledge is what makes BookBridge awesome. Hit me up whenever you need another book or a study buddy boost!`,
      quickReplies: ['Surprise me! ✨', 'How do I donate?'],
    };
  }

  if (/\b(donate|upload|give|share|list)\b/.test(lower)) {
    return {
      text: `High five for sharing your books! 🙌 Just tap that purple "Donate a Book" button at the bottom-left, type an ISBN to autofill the details like magic ✨, add up to 5 photos, and you're live!`,
      quickReplies: ['Surprise me! ✨', 'Safety tips'],
    };
  }

  if (/\b(request|track|status|handover|approve|contact|phone)\b/.test(lower)) {
    return {
      text: `Super easy! Tap "Request" on any book you like. Your contact info stays safely tucked away until the donor approves — then both of you confirm handover on the Requests page. 🤝`,
      quickReplies: ['Safety tips', 'Surprise me! ✨'],
    };
  }

  if (/\b(wanted|missing|not found)\b/.test(lower)) {
    return {
      text: `No worries if it's not on the shelf yet! Drop a post on the Wanted Board (/wanted) with your city and subject so nearby donors can come to your rescue. 🦸‍♂️📚`,
      quickReplies: ['Surprise me! ✨', 'How do I donate?'],
    };
  }

  if (/\b(ngo|verify|verification|safe|safety|report|scam)\b/.test(lower)) {
    return {
      text: `Safety first! 🛡️ Always meet in bright public spots like campus libraries or cafes, and never pay anyone upfront (every book here is 100% free). Verified NGOs get a green shield badge too!`,
      quickReplies: ['Surprise me! ✨', 'How do I donate?'],
    };
  }

  if (/^(hi|hello|hey|namaste|hola|good\s+(morning|afternoon|evening))\b/.test(lower)) {
    return {
      text: `Hey ${userName}! 👋 So glad you stopped by! Tell me a subject, author, or city (like "physics" or "Pune"), or ask me to surprise you with a cool book!`,
      quickReplies: ['Surprise me! ✨', 'Tell me a book joke 😄', 'How do I donate?'],
    };
  }

  return {
    text: `Hmm, I didn't spot an exact shelf match for "${message}" right now 🤔 — want me to pull up some popular picks instead, or you can post a wish on the Wanted Board!`,
    quickReplies: ['Surprise me! ✨', 'Post on Wanted Board', 'Tell me a book joke 😄'],
  };
}

export async function generateAiChatReply(user, { message, history = [] }) {
  const userName = user.profile?.fullName?.split(' ')[0] || 'friend';
  const lower = message.toLowerCase();
  const isSurprise = /\b(surprise|recommend|suggest|random|pick)\b/.test(lower);

  const terms = extractSearchTerms(message);
  let matchedBooks = await findMatchingBooks(terms).catch(() => []);
  if (isSurprise && matchedBooks.length === 0) {
    matchedBooks = await findFeaturedBooks().catch(() => []);
  }

  const geminiText = await tryGeminiReply({
    userName,
    message,
    history,
    matchedBooks,
  });

  const fallback = buildFallbackReply({ userName, message, matchedBooks, isSurprise });
  const replyText = geminiText || fallback.text;

  return {
    id: `ai-${Date.now()}`,
    role: 'assistant',
    content: replyText,
    quickReplies: fallback.quickReplies,
    suggestions: matchedBooks.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      author: b.author,
      city: b.city,
      coverUrl: b.images?.[0]?.url || '',
    })),
    createdAt: new Date().toISOString(),
  };
}
