import React, { useEffect, useRef, useState } from "react";
import ExamPage from "./components/exam_page";
import { Exam } from "./types/models";
import { ExamTrack, ExamUrl } from "./types/types";
import useWebForm from "./hooks/use-web-form";
import { useParams } from "react-router-dom";

interface ExamProp {
  exam: Exam;
  exam_track: ExamTrack;
  timeRemaining: number;
}

export default function ExamApp() {
  const { examNo } = useParams();
  const [examProp, setExamProp] = useState<ExamProp>(null);
  const [error, setError] = useState(null);
  const webForm = useWebForm({});
  const submitRef = useRef(webForm.submit);
  submitRef.current = webForm.submit;
  // console.log("ExamApp: examNo:", examNo);
  useEffect(() => {
    const fetchExamData = async () => {
      const res = await submitRef.current((data, web) => {
        return web.request({
          method: process.env.REACT_APP_START_EXAM_METHOD as "get" | "post",
          url: ExamUrl.StartExam(examNo ?? ""),
          data: { exam_no: examNo, student_code: "" },
        });
      });

      if (!res || !res.ok) {
        setError(res.message ?? "Error process request");
        return;
      }
      setExamProp(res.data.data);
    };

    fetchExamData();
  }, [examNo]);

  if (webForm.processing) {
    return (
      <div className="message-body">
        <div>
          <button disabled>Loading...</button>
        </div>
      </div>
    );
  }

  if (error || !examProp) {
    return (
      <div className="message-body">
        <div>{error ?? "Error processing exam"}</div>
      </div>
    );
  }

  return (
    <ExamPage
      exam={examProp.exam}
      timeRemaining={examProp.timeRemaining}
      existingAttempts={examProp.exam_track.attempts}
    />
  );
}
