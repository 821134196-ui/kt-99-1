import type { Template } from './types';

export const templates: Template[] = [
  {
    id: 'email',
    name: '邮箱地址',
    category: 'validation',
    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
    flags: ['i'],
    description: '验证标准邮箱地址格式',
    example: 'user@example.com',
  },
  {
    id: 'phone-cn',
    name: '中国手机号',
    category: 'validation',
    pattern: '^1[3-9]\\d{9}$',
    description: '验证中国大陆 11 位手机号码',
    example: '13812345678',
  },
  {
    id: 'url',
    name: 'URL 链接',
    category: 'validation',
    pattern: '^https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:/?#[\\]@!$&\'()*+,;=%]*$',
    flags: ['i'],
    description: '验证 HTTP/HTTPS URL 格式',
    example: 'https://www.example.com/path?q=1',
  },
  {
    id: 'ipv4',
    name: 'IPv4 地址',
    category: 'validation',
    pattern: '^(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)$',
    description: '验证 IPv4 地址格式（0.0.0.0 ~ 255.255.255.255）',
    example: '192.168.1.1',
  },
  {
    id: 'date-ymd',
    name: '日期 (YYYY-MM-DD)',
    category: 'validation',
    pattern: '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$',
    description: '验证日期格式 YYYY-MM-DD',
    example: '2024-01-15',
  },
  {
    id: 'id-card-cn',
    name: '中国身份证号',
    category: 'validation',
    pattern: '^[1-9]\\d{5}(?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]$',
    description: '验证中国 18 位居民身份证号码',
    example: '110101199001011234',
  },
  {
    id: 'username',
    name: '用户名',
    category: 'validation',
    pattern: '^[a-zA-Z][a-zA-Z0-9_]{3,15}$',
    description: '字母开头，4-16 位字母/数字/下划线',
    example: 'user_name123',
  },
  {
    id: 'password-strong',
    name: '强密码',
    category: 'validation',
    pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$',
    description: '至少 8 位，包含大小写字母、数字和特殊字符',
    example: 'Passw0rd@123',
  },
  {
    id: 'html-tag',
    name: 'HTML 标签提取',
    category: 'extraction',
    pattern: '<([a-zA-Z][a-zA-Z0-9]*)\\b[^>]*>([\\s\\S]*?)<\\/\\1>',
    flags: ['g'],
    description: '提取成对的 HTML 标签及其内容',
    example: '<div class="box">Hello</div>',
  },
  {
    id: 'extract-number',
    name: '数字提取',
    category: 'extraction',
    pattern: '-?\\d+(?:\\.\\d+)?',
    flags: ['g'],
    description: '从文本中提取所有整数和小数（含负数）',
    example: '价格是 -12.5 元，共 100 件',
  },
  {
    id: 'kebab-to-camel',
    name: '中划线转驼峰',
    category: 'formatting',
    pattern: '-([a-z])',
    flags: ['g'],
    description: '将中划线命名转换为驼峰命名（配合替换使用）',
    example: 'hello-world-test',
  },
  {
    id: 'trim-whitespace',
    name: '多余空格清理',
    category: 'formatting',
    pattern: '\\s+',
    flags: ['g'],
    description: '将连续多个空白字符替换为单个空格',
    example: 'hello   world    test',
  },
];

export const getTemplatesByCategory = (category: Template['category']): Template[] => {
  return templates.filter((t) => t.category === category);
};

export const getTemplateById = (id: string): Template | undefined => {
  return templates.find((t) => t.id === id);
};
