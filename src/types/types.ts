import { Exam } from "./models";

export interface ExamAttempt {
  [questionId: string | number]: string;
}

export interface SplitExamAttempts {
  attempts: ExamAttempt;
  theoryAttempts: ExamAttempt;
}

export interface ExamTrack extends Exam {
  attempts: ExamAttempt;
}

export const usesInternet: boolean =
  process.env.REACT_APP_USES_INTERNET === "true";

function withUrlParameter(template: string, key: string, value: string) {
  return template.replace(`{${key}}`, encodeURIComponent(value));
}

export const ExamUrl = {
  EndExam: (examNo: string) =>
    withUrlParameter(
      process.env.REACT_APP_END_EXAM_URL!,
      "exam_no",
      examNo
    ),
  AttemptQuestion: (examNo: string) =>
    withUrlParameter(
      process.env.REACT_APP_ATTEMPT_QUESTION_URL!,
      "exam_no",
      examNo
    ),
  ExamLogin: process.env.REACT_APP_EXAM_LOGIN_URL!,
  StartExam: (examNo: string) =>
    withUrlParameter(
      process.env.REACT_APP_START_EXAM_URL!,
      "exam_no",
      examNo
    ),
  CreateExamByCode: process.env.REACT_APP_CREATE_EXAM_BY_CODE_URL!,
  ExamImage: process.env.REACT_APP_EXAM_IMAGE_URL!,
  Corrections: (examNo: string) =>
    withUrlParameter(
      process.env.REACT_APP_CORRECTIONS_URL!,
      "exam_no",
      examNo
    ),
};
