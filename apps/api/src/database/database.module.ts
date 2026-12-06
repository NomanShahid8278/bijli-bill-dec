import { Global, Inject, Logger, Module, OnApplicationShutdown, type Provider } from '@nestjs/common';
import mongoose, { type Connection, type Schema } from 'mongoose';
import { appConfig } from '../config/app.config';
import { DATABASE_CONNECTION, modelToken } from './database.constants';

const connectionProvider: Provider = {
  provide: DATABASE_CONNECTION,
  useFactory: async (): Promise<Connection> => {
    const logger = new Logger('MongoDB');
    const connection = mongoose.createConnection(appConfig.mongoUri, { serverSelectionTimeoutMS: 5000 });
    try {
      await connection.asPromise();
    } catch {
      throw new Error(
        `Could not connect to MongoDB at ${appConfig.mongoUri}. Start MongoDB (e.g. "docker compose up -d mongo") and retry.`,
      );
    }
    logger.log(`connected to ${connection.name}`);
    return connection;
  },
};

/**
 * MongoDB connection shared by every feature module.
 * (A small replacement for @nestjs/mongoose, whose v12 release is incompatible with Mongoose 9.)
 */
@Global()
@Module({ providers: [connectionProvider], exports: [DATABASE_CONNECTION] })
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_CONNECTION) private readonly connection: Connection) {}

  async onApplicationShutdown() {
    await this.connection.close();
  }
}

/** Registers a Mongoose model for a feature module; inject it with `@Inject(modelToken(name))`. */
export function provideModel<T>(modelName: string, schema: Schema<T>): Provider {
  return {
    provide: modelToken(modelName),
    useFactory: (connection: Connection) => connection.model<T>(modelName, schema),
    inject: [DATABASE_CONNECTION],
  };
}
