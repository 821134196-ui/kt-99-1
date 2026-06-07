import type { CodeGenerator } from '../types';
import { javascriptGenerator } from './javascript';
import { typescriptGenerator } from './typescript';
import { pythonGenerator } from './python';
import { javaGenerator } from './java';
import { goGenerator } from './go';

export const codeGenerators: CodeGenerator[] = [
  javascriptGenerator,
  typescriptGenerator,
  pythonGenerator,
  javaGenerator,
  goGenerator,
];

export { javascriptGenerator } from './javascript';
export { typescriptGenerator } from './typescript';
export { pythonGenerator } from './python';
export { javaGenerator } from './java';
export { goGenerator } from './go';
