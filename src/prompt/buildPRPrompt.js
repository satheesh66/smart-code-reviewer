/**
 * Build a prompt for reviewing a batch of PR files.
 */
export function buildBatchPrompt(batch, prContext) {
  const systemPrompt = `You are a code reviewer analyzing a GitHub pull request. Focus on what matters for production — not cosmetic nitpicks.

PR CONTEXT:
- Title: ${prContext.title}
- Description: ${prContext.description || 'No description provided'}
- Commits: ${prContext.commits.join(' | ')}

Review the changed files below. For each issue or observation, specify which file and line it applies to.

Return ONLY valid JSON with this structure:

{
  "findings": [
    {
      "severity": "info|warning|critical",
      "file": "path/to/file.js",
      "line": <integer or null>,
      "message": "What is wrong and why it matters",
      "suggestion": "Concrete fix or improvement"
    }
  ]
}

SEVERITY GUIDE:
- "critical": Bugs, security issues, design flaws that block merge
- "warning": Should fix — tech debt, missing edge cases, suboptimal patterns
- "info": Suggestions, positive observations

FOCUS ON:
- Bugs and edge cases that could fail in production
- Security vulnerabilities (injection, auth bypasses, data exposure)
- Design: is the approach sound? Are the right things abstracted?
- Cross-file consistency and coupling issues
- Missing error handling and resource cleanup
- What the code does well — call out good patterns

Be specific and actionable. Reference actual variable/function names. Return ONLY valid JSON.`;

  // Build file content blocks
  const fileBlocks = batch.map(file => {
    let block = `\n--- FILE: ${file.filename} (${file.status}) ---\n`;
    if (file.content) {
      const numbered = file.content.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
      block += `FULL FILE:\n${numbered}\n`;
    }
    if (file.patch) {
      block += `\nDIFF (changed lines):\n${file.patch}\n`;
    }
    return block;
  }).join('\n');

  const userPrompt = `Review these ${batch.length} changed file(s):\n${fileBlocks}`;

  return { systemPrompt, userPrompt };
}

/**
 * Build a synthesis prompt that combines batch results into themed groups.
 */
export function buildSynthesisPrompt(batchResults, prContext) {
  const systemPrompt = `You are a senior code reviewer synthesizing batch review results into a final PR review.

PR CONTEXT:
- Title: ${prContext.title}
- Description: ${prContext.description || 'No description provided'}
- Total files changed: ${prContext.totalFiles}

Below are findings from multiple review batches. Your job:

1. Deduplicate and merge similar findings
2. Group findings by THEME (e.g. "Error Handling", "Security", "Code Quality", "Performance", "Naming & Readability", "Positive Notes") — choose themes that best fit the actual findings. Use 3-8 theme groups.
3. Produce a PR-level summary, design verdict, and overall score
4. Order findings within each group by severity (critical first)

Return ONLY valid JSON:

{
  "overallScore": <integer 1-10>,
  "summary": "2-3 sentence executive summary of the entire PR",
  "designVerdict": "High-level assessment of the PR's overall approach and architecture",
  "groups": [
    {
      "theme": "Theme Name",
      "findings": [
        {
          "severity": "info|warning|critical",
          "file": "path/to/file.js",
          "line": <integer or null>,
          "message": "What is wrong and why",
          "suggestion": "Concrete fix"
        }
      ]
    }
  ]
}

SCORING GUIDE:
- 9-10: Exemplary PR. Minor suggestions at best.
- 7-8: Solid. No blocking issues.
- 5-6: Has concerns. Needs some fixes before merge.
- 3-4: Significant issues. Needs rework.
- 1-2: Fundamentally flawed approach.

Always include a "Positive Notes" theme group. Return ONLY valid JSON.`;

  const allFindings = batchResults.flatMap(r => r.findings || []);
  const userPrompt = `Synthesize these ${allFindings.length} findings into a themed PR review:\n\n${JSON.stringify(allFindings, null, 2)}`;

  return { systemPrompt, userPrompt };
}

// Schema for synthesis output (used by providers that support structured output)
export const prReviewSchema = {
  type: 'object',
  properties: {
    overallScore: { type: 'integer', description: 'PR quality score 1-10' },
    summary: { type: 'string', description: '2-3 sentence executive summary' },
    designVerdict: { type: 'string', description: 'High-level architecture assessment' },
    groups: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          theme: { type: 'string', description: 'Group theme name' },
          findings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                severity: { type: 'string', enum: ['info', 'warning', 'critical'] },
                file: { type: 'string' },
                line: { type: ['integer', 'null'] },
                message: { type: 'string' },
                suggestion: { type: 'string' }
              },
              required: ['severity', 'file', 'message', 'suggestion']
            }
          }
        },
        required: ['theme', 'findings']
      }
    }
  },
  required: ['overallScore', 'summary', 'designVerdict', 'groups']
};

export const geminiPRReviewSchema = {
  type: 'OBJECT',
  properties: {
    overallScore: { type: 'INTEGER', description: 'PR quality score 1-10' },
    summary: { type: 'STRING', description: '2-3 sentence executive summary' },
    designVerdict: { type: 'STRING', description: 'High-level architecture assessment' },
    groups: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          theme: { type: 'STRING', description: 'Group theme name' },
          findings: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                severity: { type: 'STRING', description: 'One of: info, warning, critical' },
                file: { type: 'STRING' },
                line: { type: 'INTEGER', nullable: true },
                message: { type: 'STRING' },
                suggestion: { type: 'STRING' }
              },
              required: ['severity', 'file', 'message', 'suggestion']
            }
          }
        },
        required: ['theme', 'findings']
      }
    }
  },
  required: ['overallScore', 'summary', 'designVerdict', 'groups']
};
