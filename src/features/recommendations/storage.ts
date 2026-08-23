import type { QuizAnswers } from "./types";

export const QUIZ_STORAGE_KEY = "wcil:quiz-answers";

export function readQuizAnswers(): QuizAnswers | null {
  try {
    const value = window.sessionStorage.getItem(QUIZ_STORAGE_KEY);
    return value ? (JSON.parse(value) as QuizAnswers) : null;
  } catch {
    return null;
  }
}

export function writeQuizAnswers(answers: Partial<QuizAnswers>): void {
  window.sessionStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(answers));
}

export function clearQuizAnswers(): void {
  window.sessionStorage.removeItem(QUIZ_STORAGE_KEY);
}
