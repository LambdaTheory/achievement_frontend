/**
 * JWT 工具函数
 * 用于解析和处理 JWT token
 */

interface JwtPayload {
  userId: string;
  name: string;
  level: number;
  iat: number; // issued at
  exp: number; // expires at
  iss: string; // issuer
  sub: string; // subject
}

/**
 * 解析 JWT token（不验证签名，仅解析payload）
 * @param token JWT token
 * @returns 解析后的payload或null
 */
export function parseJwtToken(token: string): JwtPayload | null {
  try {
    // JWT token 格式: header.payload.signature
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    // 解码 payload (base64url)
    const payload = parts[1];
    // 处理 base64url 编码（替换字符并添加padding）
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64 + '='.repeat((4 - base64.length % 4) % 4);
    
    const decodedPayload = atob(paddedBase64);
    return JSON.parse(decodedPayload) as JwtPayload;
  } catch (error) {
    console.error('Failed to parse JWT token:', error);
    return null;
  }
}

/**
 * 获取token的过期时间
 * @param token JWT token
 * @returns 过期时间的Date对象或null
 */
export function getTokenExpirationDate(token: string): Date | null {
  const payload = parseJwtToken(token);
  if (!payload || !payload.exp) {
    return null;
  }

  // exp 是 Unix 时间戳（秒），需要转换为毫秒
  return new Date(payload.exp * 1000);
}

/**
 * 检查token是否已过期
 * @param token JWT token
 * @returns true表示已过期，false表示未过期
 */
export function isTokenExpired(token: string): boolean {
  const expirationDate = getTokenExpirationDate(token);
  if (!expirationDate) {
    return true; // 无法解析则认为已过期
  }

  return new Date() >= expirationDate;
}

/**
 * 获取token剩余有效时间（毫秒）
 * @param token JWT token
 * @returns 剩余时间（毫秒），如果已过期则返回0
 */
export function getTokenRemainingTime(token: string): number {
  const expirationDate = getTokenExpirationDate(token);
  if (!expirationDate) {
    return 0;
  }

  const remainingTime = expirationDate.getTime() - new Date().getTime();
  return Math.max(0, remainingTime);
}

/**
 * 格式化过期时间为可读字符串
 * @param token JWT token
 * @returns 格式化的过期时间字符串
 */
export function formatTokenExpiration(token: string): string {
  const expirationDate = getTokenExpirationDate(token);
  if (!expirationDate) {
    return '无法解析过期时间';
  }

  const now = new Date();
  const isExpired = now >= expirationDate;

  if (isExpired) {
    return `已过期 (${expirationDate.toLocaleString('zh-CN')})`;
  }

  const remainingMs = expirationDate.getTime() - now.getTime();
  const remainingDays = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const remainingHours = Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

  let timeString = '';
  if (remainingDays > 0) {
    timeString += `${remainingDays}天`;
  }
  if (remainingHours > 0) {
    timeString += `${remainingHours}小时`;
  }
  if (remainingMinutes > 0 && remainingDays === 0) {
    timeString += `${remainingMinutes}分钟`;
  }

  if (!timeString) {
    timeString = '不到1分钟';
  }

  return `${timeString}后过期 (${expirationDate.toLocaleString('zh-CN')})`;
}

/**
 * 获取token的发行时间
 * @param token JWT token
 * @returns 发行时间的Date对象或null
 */
export function getTokenIssuedDate(token: string): Date | null {
  const payload = parseJwtToken(token);
  if (!payload || !payload.iat) {
    return null;
  }

  // iat 是 Unix 时间戳（秒），需要转换为毫秒
  return new Date(payload.iat * 1000);
}