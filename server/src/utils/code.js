import { randomInt } from 'node:crypto';

const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export const makeCode = (n = 7) =>
  Array.from({ length: n }, () => ABC[randomInt(ABC.length)]).join('');
