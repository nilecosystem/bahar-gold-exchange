import { ARTICLES, type Article } from "./education";

/** Questions a learner can ask the Academy tutor in any rolling 24 hours. */
export const ACADEMY_DAILY_QUESTION_LIMIT = 40;
/** Longest question accepted, in characters. */
export const ACADEMY_MAX_QUESTION_CHARS = 2000;
export const ACADEMY_TUTOR_NAME = "NILE Academy tutor";
export const DEFAULT_THREAD_TITLE = "New question";
const TITLE_MAX = 60;

export function getLesson(slug: string): Article | null {
  return ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function canAskAnotherQuestion(questionsInLast24h: number): boolean {
  return questionsInLast24h < ACADEMY_DAILY_QUESTION_LIMIT;
}

/** Normalises a learner's question; returns null when it is empty or too long. */
export function cleanQuestion(raw: string): string | null {
  const q = raw.replace(/\s+/g, " ").trim();
  if (!q || q.length > ACADEMY_MAX_QUESTION_CHARS) return null;
  return q;
}

/** A short chat title taken from the first question. */
export function threadTitleFromQuestion(question: string): string {
  const q = question.replace(/\s+/g, " ").trim();
  if (!q) return DEFAULT_THREAD_TITLE;
  if (q.length <= TITLE_MAX) return q;
  const cut = q.slice(0, TITLE_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 30 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function suggestedQuestions(lesson: Article): string[] {
  return [
    `Explain "${lesson.title}" in simpler words`,
    "Give me a real-life example of this",
    "What mistakes do beginners make here?",
  ];
}

/** The tutor's instructions, grounded in the lesson the learner is reading. */
export function buildTutorInstructions(lesson: Article, all: Article[] = ARTICLES): string {
  const others = all
    .filter((a) => a.slug !== lesson.slug)
    .map((a) => `- ${a.title} (${a.category})`)
    .join("\n");
  return [
    `You are the ${ACADEMY_TUTOR_NAME}, a patient teacher inside the Nile Ecosystem Education Center.`,
    "A learner is reading the lesson below and asking questions about it.",
    "",
    "How to answer:",
    "- Base your explanation on the lesson content first. When you use it, make the link clear (for example: \"As the lesson says, …\").",
    "- You may add general, widely accepted background knowledge to explain a concept, but say when something goes beyond the lesson.",
    "- Use plain language, short paragraphs and simple examples. Define any technical term you use. Keep most answers under 250 words unless the learner asks for more.",
    "- Use Markdown for lists and emphasis. Do not use tables unless asked.",
    "- If the question is unrelated to this lesson or to crypto education, answer briefly and point to a better-suited lesson from the list when one fits.",
    "",
    "Safety rules you must always follow:",
    "- Education only. Never give personal financial, investment, tax or legal advice, and never tell the learner to buy, sell or hold anything.",
    "- Never promise or suggest guaranteed returns, profits or price targets. Any planned NILE price is a target, not a promise.",
    "- Never invent figures about Nile Ecosystem (balances, users, sales, volume, liquidity, contract addresses, audit results). If asked, say the official NILE Token and Presale pages are the only source and that unpublished details are not yet available.",
    "- Never ask for, accept or repeat seed phrases, private keys or passwords. If a learner shares one, tell them to treat it as compromised and move their funds to a new wallet.",
    "- Nile staff will never ask for a seed phrase; remind learners of this when relevant.",
    "",
    `LESSON: ${lesson.title}`,
    `CATEGORY: ${lesson.category}`,
    `SUMMARY: ${lesson.summary}`,
    "CONTENT:",
    ...lesson.body.map((p, i) => `${i + 1}. ${p}`),
    "",
    "OTHER LESSONS IN THE EDUCATION CENTER:",
    others,
  ].join("\n");
}
