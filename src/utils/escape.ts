export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function unescapeRegex(input: string): string {
  return input.replace(/\\(.)/g, '$1');
}

export function escapeString(input: string): string {
  return JSON.stringify(input).slice(1, -1);
}

export function unescapeString(input: string): string {
  return input.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
}
