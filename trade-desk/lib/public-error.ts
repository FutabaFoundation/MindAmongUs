export function publicError(error: unknown, fallback: string): string {
  const text = error instanceof Error ? error.message : fallback;
  if (/API key|OIDC|CURSOR_API_KEY|auth\.login/i.test(text)) {
    return "分析服务这次没有完成回答。请稍后再试。";
  }
  if (/not connected|AGENT_ALIAS|not set/i.test(text)) {
    return "分析台还没有连上已部署的分析服务。";
  }
  if (/invalid session/i.test(text)) {
    return "这次会话无效，请刷新页面后再试。";
  }
  if (text.length > 180 || /https?:\/\//i.test(text)) {
    return fallback;
  }
  return text;
}
