// Shared finding schema fragment
const findingSchema = {
  type: 'object',
  properties: {
    severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
    message: { type: 'string', description: 'What is wrong and why it matters' },
    suggestion: { type: 'string', description: 'Concrete fix or code example' },
    line: { type: ['integer', 'null'], description: 'Line number or null if general' }
  },
  required: ['severity', 'message', 'suggestion', 'line']
};

const categorySchema = {
  type: 'object',
  properties: {
    findings: { type: 'array', items: findingSchema }
  },
  required: ['findings']
};

const CATEGORIES = ['readability', 'structure', 'maintainability', 'efficiency', 'bugRisks', 'positiveNotes'];

export const reviewSchema = {
  type: 'object',
  properties: {
    overallScore: { type: 'integer', description: 'Code quality score 1-10' },
    summary: { type: 'string', description: '2-3 sentence executive summary of the review' },
    designVerdict: { type: 'string', description: 'High-level assessment of the overall approach and architecture' },
    categories: {
      type: 'object',
      properties: Object.fromEntries(CATEGORIES.map(c => [c, categorySchema])),
      required: CATEGORIES
    }
  },
  required: ['overallScore', 'summary', 'designVerdict', 'categories']
};

// Gemini uses uppercase type strings
const geminiFindingSchema = {
  type: 'OBJECT',
  properties: {
    severity: { type: 'STRING', description: 'One of: info, warning, critical' },
    message: { type: 'STRING', description: 'What is wrong and why it matters' },
    suggestion: { type: 'STRING', description: 'Concrete fix or code example' },
    line: { type: 'INTEGER', description: 'Line number or 0 if general', nullable: true }
  },
  required: ['severity', 'message', 'suggestion', 'line']
};

const geminiCategorySchema = {
  type: 'OBJECT',
  properties: {
    findings: { type: 'ARRAY', items: geminiFindingSchema }
  },
  required: ['findings']
};

export const geminiSchema = {
  type: 'OBJECT',
  properties: {
    overallScore: { type: 'INTEGER', description: 'Code quality score 1-10' },
    summary: { type: 'STRING', description: '2-3 sentence executive summary of the review' },
    designVerdict: { type: 'STRING', description: 'High-level assessment of the overall approach and architecture' },
    categories: {
      type: 'OBJECT',
      properties: Object.fromEntries(CATEGORIES.map(c => [c, geminiCategorySchema])),
      required: CATEGORIES
    }
  },
  required: ['overallScore', 'summary', 'designVerdict', 'categories']
};

function addLineNumbers(code) {
  return code
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n');
}

export function buildPrompt(code, language) {
  const lineCount = code.split('\n').length;

  const systemPrompt = `You are a code reviewer. Focus on what matters for production systems, not cosmetic nitpicks.

Before examining individual lines, assess the overall approach. Is the design sound? Then drill into specifics.

Analyze the provided ${language} code and return a JSON review.

RESPONSE FIELDS:
- "summary": 2-3 sentence executive overview — the key takeaway a developer should read first
- "designVerdict": Assess the overall approach/architecture — is the design sound, or fundamentally flawed?
- "overallScore": 1-10 integer (9-10 exemplary | 7-8 solid | 5-6 has concerns | 3-4 needs rework | 1-2 redesign)
- "categories": 6 categories, each with findings ordered by importance (most critical first)

CATEGORY PRIORITIES:
- readability: Naming clarity, cognitive complexity, whether a new team member could follow the code
- structure: Separation of concerns, ${language} idioms, right level of abstraction
- maintainability: Hardcoded values, error handling gaps, extensibility in 6 months
- efficiency: Algorithmic complexity, resource cleanup, N+1 patterns — skip micro-optimizations
- bugRisks: Edge cases, null access, type coercion, security (injection/XSS/auth), race conditions
- positiveNotes: Specific things done well — design decisions, patterns worth replicating

FINDING FORMAT:
- "severity": "critical" (blocks merge: bugs, security, design flaws) | "warning" (should fix: tech debt, missing edge cases) | "info" (suggestions, positive observations)
- "message": What is wrong and WHY it matters — reference actual variable/function names
- "suggestion": Concrete fix — show the corrected code or specific steps to improve
- "line": Line number reference, or null if general

RULES:
- positiveNotes severity is always "info"
- Every category must have at least one finding
- ${lineCount < 20 ? 'This is a short snippet — keep findings focused, 1-2 per category max' : lineCount > 100 ? 'This is a larger file — be thorough across all categories' : 'Aim for 2-4 findings per category'}
- Return ONLY valid JSON, no markdown wrapping`;

  const userPrompt = `Review this ${language} code:\n\n${addLineNumbers(code)}`;

  return { systemPrompt, userPrompt };
}
