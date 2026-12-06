export const DATABASE_CONNECTION = 'DATABASE_CONNECTION';

/** DI token for the Mongoose model registered under `modelName`. */
export const modelToken = (modelName: string) => `MONGOOSE_MODEL_${modelName}`;
