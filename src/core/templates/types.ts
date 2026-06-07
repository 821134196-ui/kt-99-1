export interface CodeGenOptions {
  testString?: string;
  replacement?: string;
}

export interface CodeGenerator {
  language: string;
  languageLabel: string;
  generate: (pattern: string, flags: string[], options?: CodeGenOptions) => string;
}

export type TemplateCategory = 'validation' | 'extraction' | 'formatting';

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  pattern: string;
  flags?: string[];
  description: string;
  example: string;
}
