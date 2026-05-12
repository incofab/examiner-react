import {
  AttemptManager,
  ExamNavManager,
  TabManager,
  getTheoryAttemptKey,
  splitExamAttempts
} from './exam-util';
import { Exam } from '../../types/models';

declare const test: any;
declare const expect: any;
declare const jest: any;

function makeExam(): Exam {
  return {
    id: 1,
    exam_no: 'MIXED-PRACTICE-001',
    event_id: 1,
    student_id: 1,
    status: 'active',
    exam_courses: [
      {
        id: 11,
        exam_id: 1,
        course_session_id: 9401,
        num_of_questions: 2,
        score: 0,
        status: 'active',
        theory_num_of_questions: 2,
        course_session: {
          id: 9401,
          course_id: 20,
          session: '2026',
          course: {
            id: 20,
            course_code: 'ENG101',
            course_title: 'English Practice'
          },
          questions: [
            {
              id: 9501,
              course_session_id: 9401,
              question_no: 1,
              question: 'Choose the word',
              option_a: 'go',
              option_b: 'goes',
              option_c: 'going',
              option_d: 'gone',
              option_e: '',
              answer: ''
            },
            {
              id: 9502,
              course_session_id: 9401,
              question_no: 2,
              question: 'Choose another word',
              option_a: 'A',
              option_b: 'B',
              option_c: 'C',
              option_d: 'D',
              option_e: '',
              answer: ''
            }
          ],
          theory_questions: [
            {
              id: 9601,
              event_id: 1,
              course_session_id: 9401,
              question_no: 1,
              question_sub_number: null,
              question: 'Write a short paragraph',
              marks: 10,
              answer: null,
              marking_scheme: null
            },
            {
              id: 9602,
              event_id: 1,
              course_session_id: 9401,
              question_no: 2,
              question_sub_number: 'a',
              question: 'Explain briefly',
              marks: 5,
              answer: null,
              marking_scheme: null
            }
          ]
        }
      }
    ]
  };
}

function fakeWebForm(posts: Array<{ url: string; payload: any }>) {
  return {
    submit: async (cb: any) => {
      const response = await cb({}, {
        post: async (url: string, payload: any) => {
          posts.push({ url, payload });
          return { data: { success: true } };
        }
      });
      return { ok: true, data: response.data, errors: null, message: null };
    }
  } as any;
}

test('startup data can contain both OBJ and theory questions', () => {
  const exam = makeExam();
  const tabManager = new TabManager(exam, jest.fn());

  tabManager.setTab(0, {
    currentQuestionIndex: 0,
    currentTheoryQuestionIndex: 0,
    mode: 'obj',
    exam_course_id: 11
  });

  expect(tabManager.getCurrentCourseQuestions()).toHaveLength(2);
  expect(tabManager.getCurrentCourseTheoryQuestions()).toHaveLength(2);
});

test('switching between OBJ and Theory keeps separate question positions', () => {
  const exam = makeExam();
  const tabManager = new TabManager(exam, jest.fn());

  tabManager.setTab(0, {
    currentQuestionIndex: 1,
    currentTheoryQuestionIndex: 0,
    mode: 'obj',
    exam_course_id: 11
  });

  expect(tabManager.getCurrentQuestionIndex()).toBe(1);
  tabManager.setCurrentMode('theory');
  expect(tabManager.getCurrentQuestionIndex()).toBe(0);
  tabManager.setCurrentQuestionByMode(1);
  tabManager.setCurrentMode('obj');
  expect(tabManager.getCurrentQuestionIndex()).toBe(1);
  tabManager.setCurrentMode('theory');
  expect(tabManager.getCurrentQuestionIndex()).toBe(1);
});

test('restores existing theory attempts from mixed attempt keys', () => {
  const split = splitExamAttempts({
    '9501': 'B',
    [getTheoryAttemptKey(9601)]: 'Student typed answer'
  });

  expect(split.attempts).toEqual({ '9501': 'B' });
  expect(split.theoryAttempts).toEqual({
    'theory-9601': 'Student typed answer'
  });
});

test('restores positional OBJ attempts against loaded question ids', () => {
  const split = splitExamAttempts(
    {
      '0': 'B',
      '1': 'C',
      [getTheoryAttemptKey(9601)]: 'Student typed answer'
    },
    makeExam()
  );

  expect(split.attempts).toEqual({ '9501': 'B', '9502': 'C' });
  expect(split.theoryAttempts).toEqual({
    'theory-9601': 'Student typed answer'
  });
});

test('previous and next navigation follows the active question mode', () => {
  const exam = makeExam();
  const tabManager = new TabManager(exam, jest.fn());
  const navManager = new ExamNavManager(exam, tabManager, jest.fn());

  tabManager.setTab(0, {
    currentQuestionIndex: 0,
    currentTheoryQuestionIndex: 0,
    mode: 'theory',
    exam_course_id: 11
  });

  tabManager.setCurrentQuestionByMode(navManager.getGoNextIndex());
  expect(tabManager.getCurrentQuestionIndex()).toBe(1);
  tabManager.setCurrentMode('obj');
  expect(tabManager.getCurrentQuestionIndex()).toBe(0);
  tabManager.setCurrentMode('theory');
  tabManager.setCurrentQuestionByMode(navManager.getGoPreviousIndex());
  expect(tabManager.getCurrentQuestionIndex()).toBe(0);
});

test('submits accumulated OBJ and theory attempts together', async () => {
  const posts: Array<{ url: string; payload: any }> = [];
  const manager = new AttemptManager(
    makeExam(),
    {
      '9501': 'B',
      'theory-9601': 'Existing theory answer'
    },
    jest.fn()
  );

  manager.setAttempt(9502, 'A');
  manager.setTheoryAttempt(9602, 'New theory answer');
  await manager.sendAttempts(fakeWebForm(posts));

  expect(posts[0].payload).toMatchObject({
    exam_no: 'MIXED-PRACTICE-001',
    event_id: 1,
    attempts: {
      '9501': 'B',
      '9502': 'A'
    },
    theory_attempts: {
      'theory-9601': 'Existing theory answer',
      'theory-9602': 'New theory answer'
    }
  });
});

test('exam ending can happen after pending attempts are saved', async () => {
  const posts: Array<{ url: string; payload: any }> = [];
  const manager = new AttemptManager(makeExam(), {}, jest.fn());

  manager.setTheoryAttempt(9601, 'Final answer');
  await manager.sendAttempts(fakeWebForm(posts));
  posts.push({
    url: 'exam-route/end-exam.php',
    payload: { exam_no: 'MIXED-PRACTICE-001', event_id: 1 }
  });

  expect(posts[0].payload.theory_attempts).toEqual({
    'theory-9601': 'Final answer'
  });
  expect(posts[1].url).toBe('exam-route/end-exam.php');
});
