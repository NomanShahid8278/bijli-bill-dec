import path from 'node:path';
import * as z from 'zod/v4';

/**
 * Runtime configuration, read once from the environment and validated at startup.
 * Every variable is documented in source/.env.example.
 * Note: Nest DI in this project uses explicit @Inject tokens (no decorator metadata),
 * so the app runs directly under tsx/esbuild without a separate compile step.
 */
const CHALLENGE_ROOT = path.resolve(__dirname, '../../../../..'); // folder containing source/, train/, test/, output/
/**
 * Models the challenge allows the solution to call (submission rules: any other model scores 0 for AI engineering).
 * This app talks to the Anthropic API, so the Anthropic entry is the one it can use.
 */
export const ALLOWED_MODELS = ['claude-haiku-4-5'] as const;
export type AllowedModel = (typeof ALLOWED_MODELS)[number];

/** Extended-thinking budget in tokens: 0 disables thinking; otherwise at least 1024 (API minimum). */
const thinkingBudget = (fallback: number) =>
  z.coerce
    .number()
    .int()
    .default(fallback)
    .refine((tokens) => tokens === 0 || (tokens >= 1024 && tokens <= 32000), 'must be 0 (off) or between 1024 and 32000');

/** The .env.example placeholder counts as "no key", so the app reports MISSING_API_KEY instead of an auth error. */
const apiKey = z
  .string()
  .optional()
  .transform((value) => {
    const key = (value ?? '').trim();
    return !key || /^your[-_ ]?api[-_ ]?key/i.test(key) ? '' : key;
  });

const envSchema = z.object({
  API_PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/bill-decoder'),
  MODEL_PROVIDER: z.enum(['anthropic']).default('anthropic'),
  MODEL_NAME: z.enum(ALLOWED_MODELS, { error: `must be one of the allowed models: ${ALLOWED_MODELS.join(', ')}` }).default('claude-haiku-4-5'),
  EXTRACTION_THINKING_BUDGET: thinkingBudget(8000),
  ANSWER_THINKING_BUDGET: thinkingBudget(2048),
  EXTRACTION_READS: z.coerce.number().int().min(1).max(5).default(3),
  ANTHROPIC_API_KEY: apiKey,
  API_KEY: apiKey,
  LLM_CACHE: z.enum(['on', 'off']).default('on'),
  DATA_DIR: z.string().optional(),
  OUTPUT_DIR: z.string().optional(),
  UPLOAD_DIR: z.string().optional(),
  BATCH_CONCURRENCY: z.coerce.number().int().min(1).max(10).default(3),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(50).default(15),
});

function loadConfig() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(`Invalid environment configuration (check source/.env):\n${issues}`);
  }
  const env = parsed.data;
  const dataDir = path.resolve(env.DATA_DIR ?? CHALLENGE_ROOT);
  return {
    port: env.API_PORT,
    mongoUri: env.MONGODB_URI,
    modelProvider: env.MODEL_PROVIDER,
    modelName: env.MODEL_NAME,
    extractionThinkingBudget: env.EXTRACTION_THINKING_BUDGET,
    answerThinkingBudget: env.ANSWER_THINKING_BUDGET,
    extractionReads: env.EXTRACTION_READS,
    apiKey: env.ANTHROPIC_API_KEY || env.API_KEY,
    llmCacheEnabled: env.LLM_CACHE === 'on',
    dataDir,
    outputDir: path.resolve(env.OUTPUT_DIR ?? path.join(dataDir, 'output')),
    trainOutputDir: path.resolve(__dirname, '../../train-output'),
    uploadDir: path.resolve(env.UPLOAD_DIR ?? path.resolve(__dirname, '../../uploads')),
    webDistDir: path.resolve(__dirname, '../../../web/dist'),
    batchConcurrency: env.BATCH_CONCURRENCY,
    maxUploadBytes: env.MAX_UPLOAD_MB * 1024 * 1024,
  } as const;
}

export const appConfig = loadConfig();
export type AppConfig = typeof appConfig;

/** Bump when extraction prompts/schemas change so cached model reads are not reused. */
export const EXTRACTION_PIPELINE_VERSION = 'v6';
/** Bump when the answering step changes, to re-answer without re-reading bills. */
export const ANSWER_PIPELINE_VERSION = 'a2';
