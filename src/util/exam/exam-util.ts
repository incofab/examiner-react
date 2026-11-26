import { Exam } from '../../types/models';
import { WebForm } from '../../hooks/use-web-form';
import { ExamAttempt, ExamUrl } from '../../types/types';

export type QuestionMode = 'obj' | 'theory';

export interface ExamTab {
  currentQuestionIndex: number;
  currentTheoryQuestionIndex: number;
  mode: QuestionMode;
  exam_course_id: number;
}

class ExamUtil {
  private attemptManager: AttemptManager;
  private tabManager: TabManager;
  private examNavManager: ExamNavManager;
  constructor(
    private exam: Exam,
    private existingAttempts: ExamAttempt,
    private reRender: () => void
  ) {
    this.attemptManager = new AttemptManager(
      exam,
      existingAttempts,
      this.reRender
    );
    this.tabManager = new TabManager(this.exam, this.reRender);
    this.examNavManager = new ExamNavManager(
      this.exam,
      this.tabManager,
      this.reRender
    );
  }
  getAttemptManager() {
    return this.attemptManager;
  }
  getTabManager() {
    return this.tabManager;
  }
  getExamNavManager() {
    return this.examNavManager;
  }
}

export class TabManager {
  constructor(
    private exam: Exam,
    private reRender: () => void
  ) {}
  public tabs: {
    [tabIndex: number]: ExamTab;
  } = {};
  public currentTabIndex = 0;

  setCurrentTabIndex(tabIndex: number) {
    this.currentTabIndex = tabIndex;
    this.reRender();
  }
  getCurrentTabIndex() {
    return this.currentTabIndex;
  }
  getCurrentTab() {
    return this.tabs[this.currentTabIndex];
  }
  getTab(tabIndex: number): ExamTab {
    return this.tabs[tabIndex] ?? ({} as ExamTab);
  }
  setTab(tabIndex: number, examTab: ExamTab) {
    this.tabs[tabIndex] = examTab;
  }
  setCurrentQuestion(currentQuestionIndex: number) {
    const tab = this.tabs[this.currentTabIndex];
    if (!tab) {
      // console.log(`Tab of ${this.currentTabIndex} index, has not been set`);
      return;
    }
    this.tabs[this.currentTabIndex] = {
      ...tab,
      currentQuestionIndex: currentQuestionIndex,
      exam_course_id: tab.exam_course_id
    };
    this.reRender();
  }
  setCurrentTheoryQuestion(currentQuestionIndex: number) {
    const tab = this.tabs[this.currentTabIndex];
    if (!tab) {
      return;
    }
    this.tabs[this.currentTabIndex] = {
      ...tab,
      currentTheoryQuestionIndex: currentQuestionIndex,
      exam_course_id: tab.exam_course_id
    };
    this.reRender();
  }
  setCurrentQuestionByMode(currentQuestionIndex: number) {
    if (this.getCurrentMode() === 'theory') {
      this.setCurrentTheoryQuestion(currentQuestionIndex);
      return;
    }
    this.setCurrentQuestion(currentQuestionIndex);
  }
  setCurrentMode(mode: QuestionMode) {
    const tab = this.tabs[this.currentTabIndex];
    if (!tab) {
      return;
    }
    this.tabs[this.currentTabIndex] = {
      ...tab,
      mode
    };
    this.reRender();
  }
  getCurrentMode(): QuestionMode {
    return this.getCurrentTab()?.mode ?? 'obj';
  }
  getCurrentQuestion() {
    if (this.getCurrentMode() === 'theory') {
      return undefined;
    }
    return this.getCurrentCourseQuestions()?.[this.getCurrentQuestionIndex()];
  }
  getCurrentQuestionIndex() {
    return this.getCurrentMode() === 'theory'
      ? this.getCurrentTab().currentTheoryQuestionIndex
      : this.getCurrentTab().currentQuestionIndex;
  }
  getCurrentCourseQuestions() {
    const examCourse = this.exam.exam_courses![this.currentTabIndex];
    const questions = examCourse.course_session!.questions ?? [];
    return questions;
  }
  getCurrentCourseTheoryQuestions() {
    const examCourse = this.exam.exam_courses![this.currentTabIndex];
    const questions = examCourse.course_session!.theory_questions ?? [];
    return questions;
  }
  getCurrentCourseModeQuestions() {
    return this.getCurrentMode() === 'theory'
      ? this.getCurrentCourseTheoryQuestions()
      : this.getCurrentCourseQuestions();
  }
}

export class AttemptManager {
  private attempts: ExamAttempt = {};
  private theoryAttempts: ExamAttempt = {};
  private attemptsToSend: ExamAttempt = {};
  private theoryAttemptsToSend: ExamAttempt = {};
  constructor(
    private exam: Exam,
    existingAttempts: ExamAttempt,
    private reRender: () => void
  ) {
    const splitAttempts = splitExamAttempts(existingAttempts, exam);
    this.attempts = splitAttempts.attempts;
    this.theoryAttempts = splitAttempts.theoryAttempts;
    // console.log('existing attempts', existingAttempts);
  }
  setAttempt(questionId: number, attempt: string) {
    this.attempts[questionId] = attempt;
    this.attemptsToSend[questionId] = attempt;
    this.reRender();
  }
  setTheoryAttempt(questionId: number, attempt: string) {
    const attemptKey = getTheoryAttemptKey(questionId);
    this.theoryAttempts[attemptKey] = attempt;
    this.theoryAttemptsToSend[attemptKey] = attempt;
    this.reRender();
  }
  getAttempt(questionId: number) {
    return this.attempts[questionId];
  }
  getTheoryAttempt(questionId: number) {
    return this.theoryAttempts[getTheoryAttemptKey(questionId)] ?? '';
  }
  isAttempted(questionId: number) {
    return Boolean(this.attempts[questionId]);
  }
  isTheoryAttempted(questionId: number) {
    return Boolean(this.theoryAttempts[getTheoryAttemptKey(questionId)]);
  }

  resetAttempts() {
    this.attempts = {};
    this.theoryAttempts = {};
    this.attemptsToSend = {};
    this.theoryAttemptsToSend = {};
  }

  async sendAttempts(webForm: WebForm<{}, Record<never, string>>) {
    // console.log('Sending attempts', this.attemptsToSend);
    if (
      Object.entries(this.attemptsToSend).length < 1 &&
      Object.entries(this.theoryAttemptsToSend).length < 1
    ) {
      return;
    }
    const submittingAttempts = this.attemptsToSend;
    const submittingTheoryAttempts = this.theoryAttemptsToSend;
    this.attemptsToSend = {};
    this.theoryAttemptsToSend = {};

    const res = await webForm.submit((data, web) => {
      return web.post(ExamUrl.AttemptQuestion(this.exam.exam_no), {
        attempts: this.attempts,
        theory_attempts: this.theoryAttempts,
        exam_no: this.exam.exam_no,
        event_id: this.exam.event_id
      });
    });
    if (res.ok) {
      return;
    }
    this.attemptsToSend = {
      ...submittingAttempts,
      ...this.attemptsToSend
    };
    this.theoryAttemptsToSend = {
      ...submittingTheoryAttempts,
      ...this.theoryAttemptsToSend
    };
  }
}

export class ExamNavManager {
  constructor(
    private exam: Exam,
    private tabManager: TabManager,
    private reRender: () => void
  ) {}
  private canGoNext(currentQuestionIndex: number) {
    return (
      currentQuestionIndex <
      this.tabManager.getCurrentCourseModeQuestions().length - 1
    );
  }
  private canGoPrevious(currentQuestionIndex: number) {
    return currentQuestionIndex > 0;
  }
  getGoNextIndex() {
    const currentQuestionIndex = this.tabManager.getCurrentQuestionIndex();
    if (!this.canGoNext(currentQuestionIndex)) {
      return currentQuestionIndex;
    }
    return currentQuestionIndex + 1;
  }
  getGoPreviousIndex() {
    const currentQuestionIndex = this.tabManager.getCurrentQuestionIndex();
    if (!this.canGoPrevious(currentQuestionIndex)) {
      return currentQuestionIndex;
    }
    return currentQuestionIndex - 1;
  }
}

export function getTheoryAttemptKey(questionId: string | number) {
  return `theory-${questionId}`;
}

export function splitExamAttempts(existingAttempts: ExamAttempt = {}, exam?: Exam) {
  const attempts: ExamAttempt = {};
  const theoryAttempts: ExamAttempt = {};
  const questionIdsByPosition = getQuestionIdsByPosition(exam);

  Object.entries(existingAttempts ?? {}).forEach(([key, value]) => {
    if (key.startsWith('theory-')) {
      theoryAttempts[key] = value;
      return;
    }
    const questionId = questionIdsByPosition[key] ?? key;
    attempts[questionId] = value;
  });

  return { attempts, theoryAttempts };
}

function getQuestionIdsByPosition(exam?: Exam) {
  const questionIdsByPosition: Record<string, number> = {};
  let questionPosition = 0;

  exam?.exam_courses?.forEach((examCourse) => {
    examCourse.course_session?.questions?.forEach((question) => {
      questionIdsByPosition[questionPosition] = question.id;
      questionPosition += 1;
    });
  });

  return questionIdsByPosition;
}

export default ExamUtil;
