import React from "react";
import { Link, useLocation } from "react-router-dom";
import { readSubmittedExamDetails, SubmittedExamDetails } from "./util/exam/submitted-exam-details";
import { baseUrl } from "./types/types";

interface SubmittedExamLocationState {
  submittedExamDetails?: SubmittedExamDetails;
}

export default function MessageDisplayPage() {
  const location = useLocation();
  const routeDetails = (location.state as SubmittedExamLocationState | null)?.submittedExamDetails;
  const submittedExamDetails = routeDetails ?? readSubmittedExamDetails();

  return (
    <div style={{ backgroundColor: "green", minHeight: "100vh" }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 items-center justify-center min-h-screen bg-gray-100">
            <br />
            <br />
            <br />
            <div className="card message-card text-center p-4">
              <div className="card-body">
                <h2 className="message-title text-success mb-3">Congratulations!</h2>
                <p className="fs-5 mt-4">
                  You have successfully completed the exam. Hope you had a smooth experience
                </p>
                {submittedExamDetails && (
                  <SubmittedExamDetailsView details={submittedExamDetails} />
                )}
                <p className="text-muted mt-5 fs-6">Thank you for taking the exam with us!</p>
                <div className="d-grid gap-2 mt-4">
                  <Link to={"/"} className="btn btn-primary">
                    Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SubmittedExamDetailsView({ details }: { details: SubmittedExamDetails }) {
  const rows = [
    { label: "Name", value: details.studentName },
    { label: "Student ID", value: details.studentId },
    { label: "Student Code", value: details.studentCode },
    { label: "Exam No", value: details.examNo },
    { label: "Exam", value: details.eventTitle },
    {
      label: "Courses",
      value: details.courseCodes.length > 0 ? details.courseCodes.join(", ") : undefined,
    },
  ].filter((row) => row.value);

  const url = baseUrl + "corrections?exam_no=" + details.examNo;
  return (
    <div className="text-start mt-4">
      <h5 className="text-success text-center mb-3">Submitted Exam Details</h5>
      <div className="table-responsive">
        <table className="table table-sm table-bordered mb-0">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th className="text-nowrap bg-light" scope="row">
                  {row.label}
                </th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {details.show_corrections && (
        <div className="mt-4" role="alert">
          <a href={url} rel="noopener noreferrer">
            View Result and corrections
          </a>
        </div>
      )}
    </div>
  );
}
