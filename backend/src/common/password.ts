import * as bcryptjs from 'bcryptjs';

/**
 * Hash de contraseñas. Usa `bcrypt` nativo: calcula en otro hilo y no frena al resto de
 * peticiones mientras alguien inicia sesión. Si el módulo nativo no carga en algún
 * servidor, cae a `bcryptjs`. Ambos leen y escriben el mismo formato de hash.
 */
type Bcrypt = {
  hash(data: string, rounds: number): Promise<string>;
  compare(data: string, hash: string): Promise<boolean>;
};

let impl: Bcrypt;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  impl = require('bcrypt') as Bcrypt;
} catch {
  impl = bcryptjs;
}

export const SALT_ROUNDS = 10;

export const hashPassword = (password: string) => impl.hash(password, SALT_ROUNDS);
export const comparePassword = (password: string, hash: string) => impl.compare(password, hash);

/**
 * Hash válido de una contraseña al azar. Se compara contra él cuando el correo no existe,
 * para que el login tarde lo mismo y no delate qué correos tienen cuenta.
 */
export const DUMMY_HASH = bcryptjs.hashSync(`no-user-${Math.random()}`, SALT_ROUNDS);
