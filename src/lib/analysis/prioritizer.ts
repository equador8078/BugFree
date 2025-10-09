import type { AnalysisIssue, PrioritizedIssue } from "./types";

export function prioritizeIssues(issues: AnalysisIssue[]): PrioritizedIssue[] {
  return issues.map(issue => ({
    ...issue,
    score: calculatePriorityScore(issue)
  })).sort((a, b) => b.score - a.score);
}

function calculatePriorityScore(issue: AnalysisIssue): number {
  let score = 0;
  
  // Base score by severity
  switch (issue.severity) {
    case "critical": score += 100; break;
    case "high": score += 75; break;
    case "medium": score += 50; break;
    case "low": score += 25; break;
  }
  
  // Bonus for security-related issues
  if (isSecurityIssue(issue)) {
    score += 50;
  }
  
  // Bonus for performance issues
  if (isPerformanceIssue(issue)) {
    score += 30;
  }
  
  // Bonus for authentication issues
  if (isAuthIssue(issue)) {
    score += 40;
  }
  
  return Math.min(score, 200); // Cap at 200
}

function isSecurityIssue(issue: AnalysisIssue): boolean {
  const securityKeywords = [
    'injection', 'xss', 'csrf', 'authentication', 'authorization',
    'token', 'password', 'secret', 'key', 'credential'
  ];
  
  const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
  return securityKeywords.some(keyword => text.includes(keyword));
}

function isPerformanceIssue(issue: AnalysisIssue): boolean {
  const performanceKeywords = [
    'performance', 'slow', 'timeout', 'response time', 'latency'
  ];
  
  const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
  return performanceKeywords.some(keyword => text.includes(keyword));
}

function isAuthIssue(issue: AnalysisIssue): boolean {
  const authKeywords = [
    'authentication', 'authorization', 'unauthorized', 'forbidden',
    'login', 'session', 'token'
  ];
  
  const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
  return authKeywords.some(keyword => text.includes(keyword));
}

// Legacy class wrapper for backward compatibility
export class IssuePrioritizer {
  prioritizeIssues(issues: AnalysisIssue[]): PrioritizedIssue[] {
    return prioritizeIssues(issues);
  }
}

export default IssuePrioritizer;
