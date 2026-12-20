import { students as startingStudents } from "@paier/core";
import type { Student, StudentFee } from "@paier/core";

const storageKey = "elora-school-pay.students.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStudentFee(value: unknown): value is StudentFee {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.label === "string" &&
    value.label.length > 0 &&
    typeof value.amountKobo === "number" &&
    Number.isSafeInteger(value.amountKobo) &&
    value.amountKobo > 0 &&
    (value.status === "pending" || value.status === "paid")
  );
}

function isStudent(value: unknown): value is Student {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.name === "string" &&
    value.name.length > 0 &&
    typeof value.className === "string" &&
    value.className.length > 0 &&
    Array.isArray(value.fees) &&
    value.fees.every(isStudentFee) &&
    new Set(value.fees.map((fee) => fee.id)).size === value.fees.length
  );
}

function demoStudents(): Student[] {
  return startingStudents.map((student) => ({
    ...student,
    fees: student.fees.map((fee) => ({ ...fee })),
  }));
}

export function readStudentData(): {
  students: Student[];
  error: string | null;
  writable: boolean;
} {
  if (typeof window === "undefined") {
    return { students: demoStudents(), error: null, writable: false };
  }

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === null) {
      return { students: demoStudents(), error: null, writable: true };
    }

    const parsed: unknown = JSON.parse(saved);
    if (
      !Array.isArray(parsed) ||
      !parsed.every(isStudent) ||
      new Set(parsed.map((student) => student.id)).size !== parsed.length
    ) {
      return {
        students: demoStudents(),
        error: "Saved demo records are invalid. Review them before saving new changes.",
        writable: false,
      };
    }

    return { students: parsed, error: null, writable: true };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "The browser storage is unavailable.";
    return {
      students: demoStudents(),
      error: `Could not read saved demo records: ${reason}`,
      writable: false,
    };
  }
}

export function writeStudentData(students: Student[]): void {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is only available in a web browser.");
  }
  window.localStorage.setItem(storageKey, JSON.stringify(students));
}
