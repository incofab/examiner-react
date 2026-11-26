import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "./header/PageHeader";
import FooterNav from "./footer_nav";
import Calculator from "./calculator/calculator";
import "./App.css";
import { Exam, ExamCourse } from "../types/models";
import ExamUtil from "../util/exam/exam-util";
import { ExamAttempt, ExamUrl } from "../types/types";
import useWebForm from "../hooks/use-web-form";
import DisplayQuestion from "./display_question";
import { useNavigate } from "react-router-dom";
import {
  buildSubmittedExamDetails,
  saveSubmittedExamDetails,
} from "../util/exam/submitted-exam-details";

export default function ExamPage({
  exam,
  existingAttempts,
  timeRemaining,
}: {
  exam: Exam;
  existingAttempts: ExamAttempt;
  timeRemaining: number;
}) {
  const webForm = useWebForm({});
  const [, setRenderVersion] = useState(0);
  const navigate = useNavigate();
  const [showCalculator, setShowCalculator] = useState<boolean>(false);
  const updateExamUtil = useCallback(() => {
    setRenderVersion((version) => version + 1);
  }, []);

  const keyListenerRef = useRef<(e: KeyboardEvent) => void>(() => {});

  useEffect(() => {
    const handleKeyup = (event: KeyboardEvent) => keyListenerRef.current(event);
    document.addEventListener("keyup", handleKeyup, false);
    return () => {
      document.removeEventListener("keyup", handleKeyup, false);
    };
  }, []);

  keyListenerRef.current = keyListener;

  const examUtil = useMemo(() => {
    const examUtil = new ExamUtil(exam, existingAttempts, updateExamUtil);
    return examUtil;
  }, [exam, existingAttempts, updateExamUtil]);

  function previousClicked() {
    examUtil
      .getTabManager()
      .setCurrentQuestionByMode(examUtil.getExamNavManager().getGoPreviousIndex());
  }

  function nextClicked() {
    examUtil
      .getTabManager()
      .setCurrentQuestionByMode(examUtil.getExamNavManager().getGoNextIndex());
  }

  async function submitExam(showConfirmDialog = true) {
    if (showConfirmDialog && !window.confirm("Do you want to submit your exam?")) {
      return;
    }
    await examUtil.getAttemptManager().sendAttempts(webForm);
    await webForm.submit((data, web) => {
      return web.post(ExamUrl.EndExam(exam.exam_no), {
        exam_no: exam.exam_no,
        event_id: exam.event_id,
      });
    });
    const submittedExamDetails = buildSubmittedExamDetails(exam);
    saveSubmittedExamDetails(submittedExamDetails);
    navigate(`/exam/submitted`, {
      replace: true,
      state: { submittedExamDetails },
    });
    // window.location.href = `${ExamUrl.ExamLogin}`;
  }

  function keyListener(e: KeyboardEvent) {
    // console.log('Keylistener', e, e.key);
    const target = e.target as HTMLElement | null;
    if (
      target?.tagName === "TEXTAREA" ||
      target?.tagName === "INPUT" ||
      target?.isContentEditable
    ) {
      return;
    }

    const keyUpperCase = e.key.toUpperCase();
    switch (keyUpperCase) {
      case "A":
      case "B":
      case "C":
      case "D":
      case "E":
        const currentQuestion = examUtil.getTabManager().getCurrentQuestion();
        if (!currentQuestion) {
          return;
        }
        examUtil.getAttemptManager().setAttempt(currentQuestion.id, keyUpperCase);
        break;
      case "P":
        previousClicked();
        break;
      case "N":
        nextClicked();
        break;
      case "S":
        submitExam();
        break;
      case "R":
        // console.log('R clicked');
        break;
      default:
        break;
    }
  }

  return (
    <div>
      <PageHeader
        exam={exam}
        examUtil={examUtil}
        timeRemaining={timeRemaining}
        submitExam={submitExam}
        setShowCalculator={setShowCalculator}
      />
      <div className="container-fluid" style={{ marginTop: "85px" }} id="exam-base-container">
        <ExamContent
          exam={exam}
          examUtil={examUtil}
          nextClicked={nextClicked}
          previousClicked={previousClicked}
          submitExam={submitExam}
        />
        {showCalculator && <Calculator setShowCalculator={setShowCalculator} />}
      </div>
    </div>
  );
}

function ExamContent({
  exam,
  examUtil,
  nextClicked,
  previousClicked,
  submitExam,
}: {
  exam: Exam;
  examUtil: ExamUtil;
  nextClicked: () => void;
  previousClicked: () => void;
  submitExam: (showConfirmDialog: boolean) => void;
}) {
  const currentTabIndex = examUtil.getTabManager().getCurrentTabIndex();
  const examCourses = exam.exam_courses ?? [];
  const activeExamCourse = examCourses[currentTabIndex];
  if (!activeExamCourse) {
    return (
      <div id="exam-layout">
        <div className="empty-state mx-2 mx-md-4">No courses are available for this exam.</div>
      </div>
    );
  }
  return (
    <div id="exam-layout">
      <nav id="exam-tabs" className="clearfix">
        <ul className="nav nav-tabs float-left" id="nav-tab" role="tablist">
          {examCourses.map((examCourse, index) => {
            const tab = examUtil.getTabManager().getTab(index);
            const mode = tab?.mode ?? getDefaultQuestionMode(examCourse);
            examUtil.getTabManager().setTab(index, {
              currentQuestionIndex: tab?.currentQuestionIndex ?? 0,
              currentTheoryQuestionIndex: tab?.currentTheoryQuestionIndex ?? 0,
              mode: mode,
              exam_course_id: examCourse.id,
            });
            return (
              <ExamTab
                examCourse={examCourse}
                index={index}
                examUtil={examUtil}
                key={`${mode}-${examCourse.id}`}
              />
            );
          })}
        </ul>
      </nav>
      <div className="mb-1">
        <ExamCourseComponent
          exam={exam}
          examCourse={activeExamCourse}
          examUtil={examUtil}
          key={activeExamCourse.id}
        />
      </div>
      <br />
      <br />
      <FooterNav
        nextClicked={nextClicked}
        previousClicked={previousClicked}
        submitExam={submitExam}
      />
    </div>
  );
}

function ExamTab({
  examCourse,
  index,
  examUtil,
}: {
  examCourse: ExamCourse;
  index: number;
  examUtil: ExamUtil;
}) {
  const currentTabIndex = examUtil.getTabManager().getCurrentTabIndex();
  return (
    <li className="nav-item" key={"exam-tab-" + index}>
      <div
        className={`nav-link text-primary cursor-pointer ${
          currentTabIndex === index ? "active" : ""
        }`}
        data-tab_index={index}
        data-toggle="tab"
        id={"#nav-" + examCourse.id}
        role="tab"
        onClick={() => examUtil.getTabManager().setCurrentTabIndex(index)}
      >
        {examCourse.course_session!.course!.course_code}
      </div>
    </li>
  );
}

function ExamCourseComponent({
  exam,
  examCourse,
  examUtil,
}: {
  exam: Exam;
  examCourse: ExamCourse;
  examUtil: ExamUtil;
}) {
  const questionIndex = examUtil.getTabManager().getCurrentQuestionIndex();
  const attemptManager = examUtil.getAttemptManager();
  const currentMode = examUtil.getTabManager().getCurrentMode();
  const objQuestions = examCourse.course_session?.questions ?? [];
  const theoryQuestions = examCourse.course_session?.theory_questions ?? [];
  const activeQuestions = currentMode === "theory" ? theoryQuestions : objQuestions;

  const tiles = activeQuestions.map((question, index) => {
    const isAttempted =
      currentMode === "theory"
        ? attemptManager.isTheoryAttempted(question.id)
        : attemptManager.isAttempted(question.id);
    return (
      <div
        data-question_no={question.question_no}
        data-question_id={question.id}
        data-question_index={index}
        className={`${questionIndex === index ? "current" : ""} ${
          isAttempted ? "attempted" : ""
        } question-tile`}
        key={"tile-" + question.id}
        onClick={() => examUtil.getTabManager().setCurrentQuestionByMode(index)}
      >
        {index + 1}
      </div>
    );
  });

  return (
    <div
      // className={`tab-pane fade show ${currentTabIndex === index ? 'active' : ''}`}
      id={"nav-" + examCourse.id}
      role="tabpanel"
      key={`question-${examCourse.id}`}
    >
      {objQuestions.length > 0 || theoryQuestions.length > 0 ? (
        <div className="question-mode-switch px-1 px-md-3 pt-3">
          <div className="btn-group" role="group" aria-label="Question mode">
            <button
              type="button"
              className={`btn btn-sm ${
                currentMode === "obj" ? "btn-primary" : "btn-outline-primary"
              }`}
              disabled={objQuestions.length === 0}
              onClick={() => examUtil.getTabManager().setCurrentMode("obj")}
            >
              OBJ <span className="mode-count">{objQuestions.length}</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                currentMode === "theory" ? "btn-primary" : "btn-outline-primary"
              }`}
              disabled={theoryQuestions.length === 0}
              onClick={() => examUtil.getTabManager().setCurrentMode("theory")}
            >
              Theory <span className="mode-count">{theoryQuestions.length}</span>
            </button>
          </div>
        </div>
      ) : null}
      <div className="question-main px-1 px-md-3">
        <DisplayQuestion
          questionIndex={questionIndex}
          exam={exam}
          examCourse={examCourse}
          examUtil={examUtil}
        />
      </div>
      <br />
      {tiles.length > 0 ? <div className="text-center">{tiles}</div> : null}
    </div>
  );
}

function getDefaultQuestionMode(examCourse: ExamCourse) {
  const objQuestions = examCourse.course_session?.questions ?? [];
  const theoryQuestions = examCourse.course_session?.theory_questions ?? [];
  return objQuestions.length === 0 && theoryQuestions.length > 0 ? "theory" : "obj";
}
