/** Writes docs/PROMPTS.md from the prompt constants actually used in code (npm run prompts:doc). */
import fs from 'node:fs';
import path from 'node:path';
import { ANSWERS_SYSTEM_PROMPT } from '../answers/answers.prompts';
import { EXPLANATIONS_SYSTEM_PROMPT } from '../answers/explanations.prompts';
import { buildCorrectionPrompt, buildExtractionUserPrompt, EXTRACTION_SYSTEM_PROMPT } from '../extraction/extraction.prompts';

const fence = (s: string) => '```text\n' + s + '\n```';
const md = `# Model prompts (AI API prompts)

Generated from the source by \`npm run prompts:doc -w apps/api\`. Model: \`claude-haiku-4-5\` (Claude Haiku 4.5) via the Anthropic Messages API, every response validated with
zod schemas (\`apps/api/src/extraction/extraction.schema.ts\`,
\`apps/api/src/answers/answers.service.ts\` and \`apps/api/src/answers/explanations.service.ts\`).

## 1. Level 1 extraction — system prompt (3 independent reads, extended thinking 8000 tokens)
${fence(EXTRACTION_SYSTEM_PROMPT)}

## 2. Level 1 extraction — user message
Images: full bill (max 2000px) + two overlapping half-page crops (max 1568px, small photos enlarged up to 2x), each preceded by a label.
The JSON Schema of the output (from \`extraction.schema.ts\`) is appended to the system prompt under \"# Output format\"; replies are
validated with zod and an invalid reply gets one repair round.
${fence(buildExtractionUserPrompt('KESC_0008'))}

## 3. Self-correction turn (only when arithmetic checks fail)
Example with one flagged problem:
${fence(buildCorrectionPrompt(['Tax lines sum to 548.62 but total_taxes is 569.62.']))}

## 4. Level 2 answers — system prompt (extended thinking 2048 tokens)
${fence(ANSWERS_SYSTEM_PROMPT)}

User message: \`BILL:\` (Level 1 + charge/tax lines, late payment, FPA details, net-metering evidence, usage history, notes) and
\`FACTS:\` (JSON computed by \`apps/api/src/analytics/bill-facts.ts\`), followed by
\`Answer each question. Return one answer per id.\` and the questions as \`[Q1] …\` lines. Output schema: \`{answers: [{id, answer}]}\`.

## 5. Line-item explanations — system prompt (no extended thinking)
${fence(EXPLANATIONS_SYSTEM_PROMPT)}
`;
const out = path.resolve(__dirname, '../../../../docs/PROMPTS.md');
fs.writeFileSync(out, md);
console.log(`wrote ${out}`);
