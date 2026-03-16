export interface ReviewRequest {
  code: string;
  language: string;
  filename?: string;
}

export type IssueSeverity = 'error' | 'warning' | 'suggestion';
export type IssueCategory = 'readability' | 'structure' | 'maintainability';

export interface ReviewIssue {
  line?: number;
  severity: IssueSeverity;
  category: IssueCategory;
  message: string;
  suggestion?: string;
}

export interface CategoryReview {
  score: number;
  summary: string;
  issues: ReviewIssue[];
}

export interface ReviewResult {
  overallScore: number;
  summary: string;
  readability: CategoryReview;
  structure: CategoryReview;
  maintainability: CategoryReview;
  positives: string[];
  reviewedAt: string;
}

export interface ApiError {
  error: string;
  details?: string;
}
