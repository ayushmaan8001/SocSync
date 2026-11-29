import * as argon2 from 'argon2';

const argonOptions: argon2.HashOptions = {
  type: argon2.argon2id,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
};

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, argonOptions);
}

export function verifyPassword(encodedHash: string, password: string): Promise<boolean> {
  return argon2.verify(encodedHash, password);
}
