declare module "pg" {
  export type QueryResult<T> = {
    rows: T[];
  };

  export type PoolConfig = {
    connectionString?: string;
  };

  export class Pool {
    constructor(config?: PoolConfig);
    query<T>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  }
}
