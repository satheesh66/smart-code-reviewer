export const reviewSchema = {
  type: 'object',
  properties: {
    overallScore: { type: 'integer', description: 'Overall code quality score from 1 to 10' },
    categories: {
      type: 'object',
      properties: {
        readability: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        },
        structure: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        },
        maintainability: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        },
        efficiency: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        },
        bugRisks: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        },
        positiveNotes: {
          type: 'object',
          properties: {
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                  message: { type: 'string' },
                  line: { type: ['integer', 'null'] }
                },
                required: ['severity', 'message', 'line']
              }
            }
          },
          required: ['findings']
        }
      },
      required: ['readability', 'structure', 'maintainability', 'efficiency', 'bugRisks', 'positiveNotes']
    }
  },
  required: ['overallScore', 'categories']
};

// Gemini uses a different schema format with uppercase types
export const geminiSchema = {
  type: 'OBJECT',
  properties: {
    overallScore: { type: 'INTEGER', description: 'Overall code quality score from 1 to 10' },
    categories: {
      type: 'OBJECT',
      properties: Object.fromEntries(
        ['readability', 'structure', 'maintainability', 'efficiency', 'bugRisks', 'positiveNotes'].map(cat => [
          cat,
          {
            type: 'OBJECT',
            properties: {
              findings: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    severity: { type: 'STRING', description: 'One of: info, warning, critical' },
                    message: { type: 'STRING' },
                    line: { type: 'INTEGER', description: 'Line number or 0 if general', nullable: true }
                  },
                  required: ['severity', 'message', 'line']
                }
              }
            },
            required: ['findings']
          }
        ])
      ),
      required: ['readability', 'structure', 'maintainability', 'efficiency', 'bugRisks', 'positiveNotes']
    }
  },
  required: ['overallScore', 'categories']
};

function addLineNumbers(code) {
  return code
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n');
}

export function buildPrompt(code, language) {
  const systemPrompt = `You are a senior code reviewer. Analyze the provided ${language} code and return a JSON code review.

Return ONLY valid JSON matching this exact structure (no markdown, no explanation outside the JSON):

{
  "overallScore": <integer 1-10>,
  "categories": {
    "readability": { "findings": [{ "severity": "info|warning|critical", "message": "...", "line": <integer or null> }] },
    "structure": { "findings": [...] },
    "maintainability": { "findings": [...] },
    "efficiency": { "findings": [...] },
    "bugRisks": { "findings": [...] },
    "positiveNotes": { "findings": [...] }
  }
}

Rules:
- severity must be exactly "info", "warning", or "critical"
- positiveNotes findings should always have severity "info"
- line should reference a specific line number in the code, or null if the finding is general
- Every category must have at least one finding
- overallScore is an integer from 1 to 10
- Be thorough but concise in your messages`;

  const userPrompt = `Review this ${language} code:\n\n${addLineNumbers(code)}`;

  return { systemPrompt, userPrompt };
}
