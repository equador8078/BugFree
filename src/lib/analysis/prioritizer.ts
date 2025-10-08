import type { AnalysisIssue, PrioritizedIssue } from "./types";

export class IssuePrioritizer {
  prioritizeIssues(issues: AnalysisIssue[]): PrioritizedIssue[] {
    return issues.map(issue => ({
      ...issue,
      score: this.calculatePriorityScore(issue)
    })).sort((a, b) => b.score - a.score);
  }

  private calculatePriorityScore(issue: AnalysisIssue): number {
    let score = 0;
    
    // Base score by severity
    switch (issue.severity) {
      case "critical": score += 100; break;
      case "high": score += 75; break;
      case "medium": score += 50; break;
      case "low": score += 25; break;
    }
    
    // Bonus for security-related issues
    if (this.isSecurityIssue(issue)) {
      score += 50;
    }
    
    // Bonus for performance issues
    if (this.isPerformanceIssue(issue)) {
      score += 30;
    }
    
    // Bonus for authentication issues
    if (this.isAuthIssue(issue)) {
      score += 40;
    }
    
    return Math.min(score, 200); // Cap at 200
  }

  private isSecurityIssue(issue: AnalysisIssue): boolean {
    const securityKeywords = [
      'injection', 'xss', 'csrf', 'authentication', 'authorization',
      'token', 'password', 'secret', 'key', 'credential'
    ];
    
    const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
    return securityKeywords.some(keyword => text.includes(keyword));
  }

  private isPerformanceIssue(issue: AnalysisIssue): boolean {
    const performanceKeywords = [
      'performance', 'slow', 'timeout', 'response time', 'latency'
    ];
    
    const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
    return performanceKeywords.some(keyword => text.includes(keyword));
  }

  private isAuthIssue(issue: AnalysisIssue): boolean {
    const authKeywords = [
      'authentication', 'authorization', 'unauthorized', 'forbidden',
      'login', 'session', 'token'
    ];
    
    const text = `${issue.title} ${issue.details || ''}`.toLowerCase();
    return authKeywords.some(keyword => text.includes(keyword));
  }
}

export default IssuePrioritizer;
