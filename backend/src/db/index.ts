import pgPromise, { type IBaseProtocol } from 'pg-promise';
import '../env.js';

export const pgp = pgPromise();
pgp.pg.types.setTypeParser(1700, parseFloat);
pgp.pg.types.setTypeParser(20, (v) => parseInt(v, 10));

export type Db = ReturnType<typeof pgp>;

export const createDb = (connectionString: string): Db => pgp({ connectionString, max: 20 });

export type Q = IBaseProtocol<unknown>;
