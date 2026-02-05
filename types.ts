
export interface Correction {
  questionNumber: string;
  questionText: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface SkillScore {
  skill: string;
  score: number;
}

export interface GradingResult {
  totalScore: number;
  overallFeedback: string;
  skillBreakdown: {
    listening: number;
    reading: number;
    writing: number;
    speaking: number;
  };
  corrections: Correction[];
}

export interface ExamData {
  answerKey: string;
  studentSubmission: string;
  studentImage?: string;
}
