import type { QuizQuestion } from "@/lib/mock-data/quizzes";
import { PASS_MARK } from "./gamification";

/** Unanswered (-1) counts as wrong. */
export function gradeQuiz(questions: QuizQuestion[], answers: number[]) {
  const score = questions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const total = questions.length;
  return { score, total, passed: score / total >= PASS_MARK, perfect: score === total };
}
