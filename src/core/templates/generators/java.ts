import type { CodeGenerator } from '../types';

const escapeString = (s: string): string => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const javaFlagsMap: Record<string, number> = {
  i: 2,
  m: 8,
  s: 32,
};

export const javaGenerator: CodeGenerator = {
  language: 'java',
  languageLabel: 'Java',
  generate: (pattern, flags, options) => {
    const testStr = options?.testString ?? 'test string';
    const replacement = options?.replacement ?? 'replacement';

    const javaFlags = flags.reduce((acc, f) => acc + (javaFlagsMap[f] ?? 0), 0);

    const lines: string[] = [];

    lines.push('import java.util.regex.Matcher;');
    lines.push('import java.util.regex.Pattern;');
    lines.push('import java.util.ArrayList;');
    lines.push('import java.util.List;');
    lines.push('');
    lines.push('public class RegexExample {');
    lines.push('    public static void main(String[] args) {');
    lines.push(`        String patternStr = "${escapeString(pattern)}";`);
    if (javaFlags > 0) {
      lines.push(`        Pattern pattern = Pattern.compile(patternStr, ${javaFlags});`);
    } else {
      lines.push('        Pattern pattern = Pattern.compile(patternStr);');
    }
    lines.push('');
    lines.push(`        String testString = "${escapeString(testStr)}";`);
    lines.push('');
    lines.push('        // 匹配测试');
    lines.push('        boolean matches = pattern.matcher(testString).matches();');
    lines.push('        System.out.println("匹配结果: " + matches);');
    lines.push('');
    lines.push('        // 获取所有匹配');
    lines.push('        Matcher matcher = pattern.matcher(testString);');
    lines.push('        List<String> allMatches = new ArrayList<>();');
    lines.push('        while (matcher.find()) {');
    lines.push('            allMatches.add(matcher.group());');
    lines.push('        }');
    lines.push('        System.out.println("所有匹配: " + allMatches);');
    lines.push('');
    lines.push('        // 替换操作');
    lines.push(`        String replaced = pattern.matcher(testString).replaceAll("${escapeString(replacement)}");`);
    lines.push('        System.out.println("替换结果: " + replaced);');
    lines.push('    }');
    lines.push('}');

    return lines.join('\n');
  },
};
