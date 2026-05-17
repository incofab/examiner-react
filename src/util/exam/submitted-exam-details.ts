import { Exam } from "../../types/models";

export interface SubmittedExamDetails {
  examNo: string;
  studentName?: string;
  studentId?: string;
  studentCode?: string;
  eventTitle?: string;
  show_corrections?: boolean;
  courseCodes: string[];
}

const STORAGE_KEY = "examiner.submittedExamDetails";

export function buildSubmittedExamDetails(exam: Exam): SubmittedExamDetails {
  const studentName =
    exam.student?.name ||
    [exam.student?.firstname, exam.student?.lastname].filter(Boolean).join(" ").trim() ||
    undefined;

  const courseCodes = Array.from(
    new Set(
      (exam.exam_courses ?? [])
        .map((examCourse) => examCourse.course_session?.course?.course_code)
        .filter((courseCode): courseCode is string => Boolean(courseCode)),
    ),
  );

  return {
    examNo: exam.exam_no,
    studentName,
    studentId: exam.student_id ? String(exam.student_id) : undefined,
    studentCode: exam.student?.code,
    eventTitle: exam.event?.title,
    show_corrections: exam.event?.show_corrections,
    courseCodes,
  };
}

export function saveSubmittedExamDetails(details: SubmittedExamDetails) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Submission must continue even if browser storage is unavailable.
  }
}

export function readSubmittedExamDetails(): SubmittedExamDetails | null {
  try {
    const value = window.sessionStorage.getItem(STORAGE_KEY);
    if (!value) {
      return null;
    }

    const details = JSON.parse(value) as Partial<SubmittedExamDetails>;
    if (!details.examNo) {
      return null;
    }

    return {
      examNo: details.examNo,
      studentName: details.studentName,
      studentId: details.studentId,
      studentCode: details.studentCode,
      eventTitle: details.eventTitle,
      courseCodes: Array.isArray(details.courseCodes) ? details.courseCodes : [],
    };
  } catch {
    return null;
  }
}
