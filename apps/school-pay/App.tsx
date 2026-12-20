import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  checkoutMock,
  formatNaira,
  parseNairaToKobo,
  students as startingStudents,
} from "@paier/core";
import type {
  Receipt,
  Student,
  StudentFee,
  TransactionStatus,
} from "@paier/core";
import {
  Card,
  FieldLabel,
  PrimaryButton,
  ReceiptCard,
  ScreenFrame,
  StatusPill,
} from "@paier/ui";
import { readStudentData, writeStudentData } from "./studentStorage";

type Page = "lookup" | "checkout" | "receipt" | "admin";
type StatusFilter = "all" | "paid" | "pending";

const convenienceFeeKobo = 40_000;
const classOptions = ["All", "JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"];

function isStudentPaid(student: Student) {
  return (
    student.fees.length > 0 &&
    student.fees.every((fee) => fee.status === "paid")
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("lookup");
  const [students, setStudents] = useState(startingStudents);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [storageWritable, setStorageWritable] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [studentIdInput, setStudentIdInput] = useState("");
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [selectedFeeIds, setSelectedFeeIds] = useState<string[]>([]);
  const [lookupError, setLookupError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<TransactionStatus | null>(
    null,
  );
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [paying, setPaying] = useState(false);
  const [shouldFail, setShouldFail] = useState(false);
  const [classFilter, setClassFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [newStudentId, setNewStudentId] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentClass, setNewStudentClass] = useState("");
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editStudentName, setEditStudentName] = useState("");
  const [editStudentClass, setEditStudentClass] = useState("");
  const [addingFeeFor, setAddingFeeFor] = useState<string | null>(null);
  const [newFeeLabel, setNewFeeLabel] = useState("");
  const [newFeeAmount, setNewFeeAmount] = useState("");
  const [adminError, setAdminError] = useState("");

  useEffect(() => {
    if (Platform.OS !== "web") {
      setStorageLoaded(true);
      return;
    }

    const saved = readStudentData();
    setStudents(saved.students);
    setStorageError(saved.error);
    setStorageWritable(saved.writable);
    setStorageLoaded(true);
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || !storageLoaded || !storageWritable) return;

    try {
      writeStudentData(students);
      setStorageError(null);
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : "The browser storage is unavailable.";
      setStorageError(`Could not save demo records: ${reason}`);
    }
  }, [storageLoaded, storageWritable, students]);

  function updateStudents(updater: (current: Student[]) => Student[]) {
    setStorageWritable(true);
    setStorageError(null);
    setStudents(updater);
  }

  const activeStudent =
    students.find((student) => student.id === activeStudentId) ?? null;
  const pendingFees = activeStudent?.fees.filter(
    (fee) => fee.status === "pending",
  ) ?? [];
  const selectedFees =
    activeStudent?.fees.filter((fee) => selectedFeeIds.includes(fee.id)) ?? [];
  const feeSubtotal = selectedFees.reduce((sum, fee) => sum + fee.amountKobo, 0);
  const totalKobo = selectedFees.length
    ? feeSubtotal + convenienceFeeKobo
    : 0;
  const allPendingSelected =
    pendingFees.length > 0 &&
    pendingFees.every((fee) => selectedFeeIds.includes(fee.id));

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const matchesClass =
          classFilter === "All" || student.className === classFilter;
        const status = isStudentPaid(student) ? "paid" : "pending";
        const matchesStatus =
          statusFilter === "all" || statusFilter === status;
        return matchesClass && matchesStatus;
      }),
    [classFilter, statusFilter, students],
  );

  function createStudent() {
    const id = newStudentId.trim().toUpperCase();
    const name = newStudentName.trim();
    const className = newStudentClass.trim().toUpperCase();
    if (!id || !name || !className) {
      setAdminError("Enter a student ID, name, and class.");
      return;
    }
    if (students.some((student) => student.id.toUpperCase() === id)) {
      setAdminError("That Student ID is already in use.");
      return;
    }

    updateStudents((current) => [
      { id, name, className, fees: [] },
      ...current,
    ]);
    setNewStudentId("");
    setNewStudentName("");
    setNewStudentClass("");
    setAdminError("");
  }

  function beginStudentEdit(student: Student) {
    setEditingStudentId(student.id);
    setEditStudentName(student.name);
    setEditStudentClass(student.className);
    setAdminError("");
  }

  function saveStudentEdit(studentId: string) {
    const name = editStudentName.trim();
    const className = editStudentClass.trim().toUpperCase();
    if (!name || !className) {
      setAdminError("Enter a student name and class.");
      return;
    }
    updateStudents((current) =>
      current.map((student) =>
        student.id === studentId ? { ...student, name, className } : student,
      ),
    );
    setEditingStudentId(null);
    setAdminError("");
  }

  function removeStudent(studentId: string) {
    updateStudents((current) =>
      current.filter((student) => student.id !== studentId),
    );
    if (activeStudentId === studentId) {
      setActiveStudentId(null);
      setSelectedFeeIds([]);
    }
  }

  function addFee(studentId: string) {
    const label = newFeeLabel.trim();
    const amountKobo = parseNairaToKobo(newFeeAmount);
    if (!label || amountKobo === null || amountKobo <= 0) {
      setAdminError("Enter a fee name and a valid amount greater than ₦0.");
      return;
    }

    updateStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? {
              ...student,
              fees: [
                ...student.fees,
                {
                  id: `fee-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  label,
                  amountKobo,
                  status: "pending",
                },
              ],
            }
          : student,
      ),
    );
    setAddingFeeFor(null);
    setNewFeeLabel("");
    setNewFeeAmount("");
    setAdminError("");
  }

  function removeFee(studentId: string, feeId: string) {
    updateStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? { ...student, fees: student.fees.filter((fee) => fee.id !== feeId) }
          : student,
      ),
    );
  }

  function toggleFeeStatus(studentId: string, feeId: string) {
    updateStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? {
              ...student,
              fees: student.fees.map((fee) =>
                fee.id === feeId
                  ? { ...fee, status: fee.status === "paid" ? "pending" : "paid" }
                  : fee,
              ),
            }
          : student,
      ),
    );
  }

  function resetDemoData() {
    updateStudents(() =>
      startingStudents.map((student) => ({
        ...student,
        fees: student.fees.map((fee) => ({ ...fee })),
      })),
    );
    setAdminError("");
  }

  function lookupStudent() {
    const normalizedId = studentIdInput.trim().toUpperCase();
    const student = students.find((item) => item.id === normalizedId);
    if (!student) {
      setActiveStudentId(null);
      setLookupError("We couldn't find that Student ID. Check it and try again.");
      return;
    }

    setActiveStudentId(student.id);
    setSelectedFeeIds(
      student.fees
        .filter((fee) => fee.status === "pending")
        .map((fee) => fee.id),
    );
    setLookupError("");
    setCheckoutError("");
    setReceipt(null);
    setPage("lookup");
  }

  function toggleFee(fee: StudentFee) {
    if (fee.status === "paid") return;
    setSelectedFeeIds((current) =>
      current.includes(fee.id)
        ? current.filter((id) => id !== fee.id)
        : [...current, fee.id],
    );
  }

  async function payFees() {
    if (!activeStudent || !selectedFees.length || paying) return;
    setPaying(true);
    setCheckoutError("");
    try {
      const description = `School fees · ${activeStudent.id}`;
      const transaction = await checkoutMock({
        amountKobo: totalKobo,
        description,
        studentId: activeStudent.id,
        referencePrefix: "ELR",
        shouldFail,
        onStatus: setPaymentStatus,
      });
      setReceipt({
        reference: transaction.reference,
        transactionId: transaction.id,
        amountKobo: transaction.amountKobo,
        description,
        status: transaction.status,
        escrowStatus: transaction.escrowStatus,
        paidAt: transaction.createdAt,
        payerName: "Parent / Guardian",
        studentId: activeStudent.id,
        studentName: activeStudent.name,
        className: activeStudent.className,
        feeItems: [
          ...selectedFees.map((fee) => ({ ...fee })),
          {
            id: "convenience-fee",
            label: "Convenience fee",
            amountKobo: convenienceFeeKobo,
            status: "paid",
          },
        ],
      });
      if (transaction.status === "confirmed") {
        const paidIds = new Set(selectedFeeIds);
        updateStudents((current) =>
          current.map((student) =>
            student.id === activeStudent.id
              ? {
                  ...student,
                  fees: student.fees.map((fee) =>
                    paidIds.has(fee.id) ? { ...fee, status: "paid" } : fee,
                  ),
                }
              : student,
          ),
        );
      }
      setPage("receipt");
    } catch (error) {
      setCheckoutError(
        error instanceof Error ? error.message : "Checkout could not be completed.",
      );
    } finally {
      setPaying(false);
    }
  }

  const tabBar = (
    <View style={styles.tabs}>
      <Pressable
        onPress={() => setPage("lookup")}
        style={[styles.tab, page !== "admin" ? styles.selectedTab : null]}
      >
        <Text
          style={[styles.tabText, page !== "admin" ? styles.selectedTabText : null]}
        >
          Pay fees
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setPage("admin")}
        style={[styles.tab, page === "admin" ? styles.selectedTab : null]}
      >
        <Text
          style={[styles.tabText, page === "admin" ? styles.selectedTabText : null]}
        >
          Bursar
        </Text>
      </Pressable>
    </View>
  );

  if (page === "admin") {
    return (
      <ScreenFrame
        eyebrow="Elora College · Admin"
        title="Bursar dashboard"
        subtitle="A quick view of fee payment status by class."
      >
        {tabBar}
        <Card style={styles.noticeCard}>
          <Text style={styles.studentName}>Demo admin · no secure sign-in</Text>
          <Text style={styles.muted}>
            Changes are saved only in this browser. Payments are simulated and
            records are not shared with other devices.
          </Text>
        </Card>
        {storageError ? (
          <Card>
            <Text style={styles.error}>{storageError}</Text>
            <PrimaryButton
              label="Reset to starting demo data"
              variant="secondary"
              onPress={resetDemoData}
            />
          </Card>
        ) : null}
        <Card>
          <Text style={styles.sectionTitle}>Add a student</Text>
          <FieldLabel>Student ID</FieldLabel>
          <TextInput
            accessibilityLabel="New student ID"
            autoCapitalize="characters"
            onChangeText={setNewStudentId}
            placeholder="e.g. ELR-2026-005"
            placeholderTextColor="#8b958d"
            style={styles.input}
            value={newStudentId}
          />
          <FieldLabel>Student name</FieldLabel>
          <TextInput
            accessibilityLabel="New student name"
            onChangeText={setNewStudentName}
            placeholder="Full name"
            placeholderTextColor="#8b958d"
            style={styles.input}
            value={newStudentName}
          />
          <FieldLabel>Class</FieldLabel>
          <TextInput
            accessibilityLabel="New student class"
            autoCapitalize="characters"
            onChangeText={setNewStudentClass}
            placeholder="e.g. SS1"
            placeholderTextColor="#8b958d"
            style={styles.input}
            value={newStudentClass}
          />
          <PrimaryButton label="Add student" onPress={createStudent} />
        </Card>
        {adminError ? <Text style={styles.error}>{adminError}</Text> : null}
        <View style={styles.metrics}>
          <Card style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {students.filter(isStudentPaid).length}
            </Text>
            <Text style={styles.muted}>Fully paid</Text>
          </Card>
          <Card style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {students.filter((student) => !isStudentPaid(student)).length}
            </Text>
            <Text style={styles.muted}>With balance</Text>
          </Card>
        </View>
        <Text style={styles.filterHeading}>Class</Text>
        <View style={styles.chipRow}>
          {classOptions.map((className) => (
            <FilterChip
              key={className}
              label={className}
              selected={classFilter === className}
              onPress={() => setClassFilter(className)}
            />
          ))}
        </View>
        <Text style={styles.filterHeading}>Payment status</Text>
        <View style={styles.chipRow}>
          {(["all", "paid", "pending"] as StatusFilter[]).map((status) => (
            <FilterChip
              key={status}
              label={status === "all" ? "All" : status === "paid" ? "Paid" : "Pending"}
              selected={statusFilter === status}
              onPress={() => setStatusFilter(status)}
            />
          ))}
        </View>
        <View style={styles.listHeading}>
          <Text style={styles.sectionTitle}>Students</Text>
          <Text style={styles.muted}>{filteredStudents.length} shown</Text>
        </View>
        {filteredStudents.map((student) => (
          <Card key={student.id} style={styles.adminStudentCard}>
            <View style={styles.studentRow}>
              <View style={styles.studentCopy}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.muted}>
                  {student.id} · {student.className}
                </Text>
              </View>
              <StatusPill
                status={isStudentPaid(student) ? "confirmed" : "pending"}
              />
            </View>
            <View style={styles.adminActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => beginStudentEdit(student)}
              >
                <Text style={styles.linkAction}>
                  {editingStudentId === student.id ? "Cancel edit" : "Edit student"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setAddingFeeFor(
                    addingFeeFor === student.id ? null : student.id,
                  );
                  setAdminError("");
                }}
              >
                <Text style={styles.linkAction}>
                  {addingFeeFor === student.id ? "Cancel fee" : "Add fee"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => removeStudent(student.id)}
              >
                <Text style={styles.dangerAction}>Remove student</Text>
              </Pressable>
            </View>
            {editingStudentId === student.id ? (
              <View style={styles.adminForm}>
                <FieldLabel>Name</FieldLabel>
                <TextInput
                  accessibilityLabel={`Edit ${student.id} name`}
                  onChangeText={setEditStudentName}
                  style={styles.input}
                  value={editStudentName}
                />
                <FieldLabel>Class</FieldLabel>
                <TextInput
                  accessibilityLabel={`Edit ${student.id} class`}
                  autoCapitalize="characters"
                  onChangeText={setEditStudentClass}
                  style={styles.input}
                  value={editStudentClass}
                />
                <PrimaryButton
                  label="Save student"
                  onPress={() => saveStudentEdit(student.id)}
                />
              </View>
            ) : null}
            <View style={styles.adminFees}>
              {student.fees.length ? (
                student.fees.map((fee) => (
                  <View key={fee.id} style={styles.adminFeeRow}>
                    <View style={styles.studentCopy}>
                      <Text style={styles.feeName}>{fee.label}</Text>
                      <Text style={styles.muted}>
                        {formatNaira(fee.amountKobo)} · {fee.status}
                      </Text>
                    </View>
                    <View style={styles.adminActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => toggleFeeStatus(student.id, fee.id)}
                      >
                        <Text style={styles.linkAction}>
                          Mark {fee.status === "paid" ? "pending" : "paid"}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => removeFee(student.id, fee.id)}
                      >
                        <Text style={styles.dangerAction}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.muted}>No fees have been added.</Text>
              )}
            </View>
            {addingFeeFor === student.id ? (
              <View style={styles.adminForm}>
                <FieldLabel>Fee name</FieldLabel>
                <TextInput
                  accessibilityLabel={`New fee for ${student.id}`}
                  onChangeText={setNewFeeLabel}
                  placeholder="e.g. Sports levy"
                  placeholderTextColor="#8b958d"
                  style={styles.input}
                  value={newFeeLabel}
                />
                <FieldLabel>Amount (NGN)</FieldLabel>
                <TextInput
                  accessibilityLabel={`New fee amount for ${student.id}`}
                  keyboardType="decimal-pad"
                  onChangeText={setNewFeeAmount}
                  placeholder="25000.00"
                  placeholderTextColor="#8b958d"
                  style={styles.input}
                  value={newFeeAmount}
                />
                <PrimaryButton
                  label="Save fee"
                  onPress={() => addFee(student.id)}
                />
              </View>
            ) : null}
          </Card>
        ))}
        {!filteredStudents.length ? (
          <Card>
            <Text style={styles.muted}>No students match these filters.</Text>
          </Card>
        ) : null}
      </ScreenFrame>
    );
  }

  if (page === "checkout" && activeStudent) {
    return (
      <ScreenFrame
        eyebrow="Elora College · Secure checkout"
        title="Review your fees"
        subtitle={`${activeStudent.name} · ${activeStudent.id} · ${activeStudent.className}`}
      >
        {tabBar}
        <Card>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Fee items</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setSelectedFeeIds(
                  allPendingSelected ? [] : pendingFees.map((fee) => fee.id),
                )
              }
            >
              <Text style={styles.linkAction}>
                {allPendingSelected ? "Clear selection" : "Select all pending"}
              </Text>
            </Pressable>
          </View>
          {activeStudent.fees.map((fee) => {
            const checked = selectedFeeIds.includes(fee.id);
            return (
              <Pressable
                key={fee.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked, disabled: fee.status === "paid" }}
                onPress={() => toggleFee(fee)}
                style={styles.feeRow}
              >
                <View
                  style={[
                    styles.checkbox,
                    checked ? styles.checkboxSelected : null,
                    fee.status === "paid" ? styles.checkboxPaid : null,
                  ]}
                >
                  {checked ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <View style={styles.feeCopy}>
                  <Text style={styles.feeName}>{fee.label}</Text>
                  {fee.status === "paid" ? (
                    <Text style={styles.paidLabel}>Already paid</Text>
                  ) : null}
                </View>
                <Text style={styles.feeAmount}>{formatNaira(fee.amountKobo)}</Text>
              </Pressable>
            );
          })}
          <View style={styles.dashedRule} />
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Selected fees</Text>
            <Text style={styles.totalText}>{formatNaira(feeSubtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Convenience fee</Text>
            <Text style={styles.feeAmount}>
              {formatNaira(selectedFees.length ? convenienceFeeKobo : 0)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalText}>{formatNaira(totalKobo)}</Text>
          </View>
        </Card>
        <Card style={styles.switchCard}>
          <View style={styles.sectionRow}>
            <View style={styles.feeCopy}>
              <Text style={styles.feeName}>Test failed payment</Text>
              <Text style={styles.muted}>Preview the failed checkout state.</Text>
            </View>
            <Switch value={shouldFail} onValueChange={setShouldFail} />
          </View>
        </Card>
        {paymentStatus ? (
          <View style={styles.checkoutStatus}>
            <Text style={styles.muted}>Checkout status</Text>
            <StatusPill status={paymentStatus} />
          </View>
        ) : null}
        {checkoutError ? <Text style={styles.error}>{checkoutError}</Text> : null}
        <PrimaryButton
          label={paying ? "Processing mock payment…" : "Pay fees (Mock)"}
          onPress={payFees}
          disabled={!selectedFees.length || paying}
        />
        <PrimaryButton
          label="Back to student"
          variant="secondary"
          onPress={() => setPage("lookup")}
          disabled={paying}
        />
      </ScreenFrame>
    );
  }

  if (page === "receipt" && receipt) {
    return (
      <ScreenFrame
        eyebrow="Elora College · Student accounts"
        title={receipt.status === "confirmed" ? "Payment received" : "Payment not completed"}
        subtitle={
          receipt.status === "confirmed"
            ? "Your digital receipt is ready. Save the reference for your records."
            : "No fee items were marked as paid. You can try checkout again."
        }
      >
        {tabBar}
        <ReceiptCard
          receipt={receipt}
          brand="Elora College"
          heading="OFFICIAL FEE RECEIPT"
          extra={
            <PrimaryButton
              label="Save receipt"
              variant="secondary"
              onPress={() => {
                if (Platform.OS === "web" && typeof window !== "undefined") {
                  window.print();
                } else {
                  Alert.alert(
                    "Receipt ready",
                    "This demo receipt is displayed above and ready to save or print from your device.",
                  );
                }
              }}
            />
          }
        />
        {receipt.status === "failed" ? (
          <PrimaryButton
            label="Try payment again"
            onPress={() => {
              setPaymentStatus(null);
              setPage("checkout");
            }}
          />
        ) : null}
        <PrimaryButton
          label="Look up another student"
          onPress={() => {
            setReceipt(null);
            setActiveStudentId(null);
            setStudentIdInput("");
            setPage("lookup");
          }}
        />
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame
      eyebrow="Elora College · School Pay"
      title="School fees, made simple."
      subtitle="Look up a student to view and pay outstanding fees."
    >
      {tabBar}
      <Card>
        <View style={styles.schoolBrand}>
          <View style={styles.schoolMark}>
            <Text style={styles.schoolMarkText}>E</Text>
          </View>
          <View>
            <Text style={styles.schoolName}>Elora College</Text>
            <Text style={styles.muted}>Student fee portal</Text>
          </View>
        </View>
        <FieldLabel>Student ID</FieldLabel>
        <TextInput
          accessibilityLabel="Student ID"
          value={studentIdInput}
          onChangeText={(text) => {
            setStudentIdInput(text);
            setLookupError("");
          }}
          placeholder="e.g. ELR-2026-001"
          placeholderTextColor="#8b958d"
          autoCapitalize="characters"
          style={styles.input}
          returnKeyType="search"
          onSubmitEditing={lookupStudent}
        />
        {lookupError ? <Text style={styles.error}>{lookupError}</Text> : null}
        <PrimaryButton label="Find student" onPress={lookupStudent} />
      </Card>

      {activeStudent ? (
        <>
          <Card>
            <View style={styles.studentHeader}>
              <View style={styles.schoolMark}>
                <Text style={styles.schoolMarkText}>
                  {activeStudent.name.charAt(0)}
                </Text>
              </View>
              <View style={styles.studentCopy}>
                <Text style={styles.studentName}>{activeStudent.name}</Text>
                <Text style={styles.muted}>
                  {activeStudent.id} · {activeStudent.className}
                </Text>
              </View>
              <StatusPill
                status={isStudentPaid(activeStudent) ? "confirmed" : "pending"}
              />
            </View>
          </Card>
          <Card>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Fee breakdown</Text>
              <Text style={styles.muted}>2026 / 2027</Text>
            </View>
            {activeStudent.fees.map((fee) => (
              <View key={fee.id} style={styles.feeRow}>
                <View style={styles.feeCopy}>
                  <Text style={styles.feeName}>{fee.label}</Text>
                  {fee.status === "paid" ? (
                    <Text style={styles.paidLabel}>Paid</Text>
                  ) : (
                    <Text style={styles.pendingLabel}>Outstanding</Text>
                  )}
                </View>
                <Text style={styles.feeAmount}>{formatNaira(fee.amountKobo)}</Text>
              </View>
            ))}
            {!activeStudent.fees.length ? (
              <Text style={styles.muted}>No fee items have been assigned yet.</Text>
            ) : null}
            <PrimaryButton
              label={
                pendingFees.length
                  ? `Continue · ${pendingFees.length} outstanding`
                  : activeStudent.fees.length
                    ? "All fees paid"
                    : "No fees assigned"
              }
              onPress={() => {
                setSelectedFeeIds(pendingFees.map((fee) => fee.id));
                setPaymentStatus(null);
                setPage("checkout");
              }}
              disabled={!pendingFees.length}
            />
          </Card>
        </>
      ) : (
        <Card style={styles.hintCard}>
          <Text style={styles.hintTitle}>Try a demo student</Text>
          <Text style={styles.muted}>ELR-2026-001 · SS2</Text>
          <Text style={styles.muted}>ELR-2026-002 · SS1 · Paid</Text>
        </Card>
      )}
    </ScreenFrame>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selectedChip : null]}
    >
      <Text style={[styles.chipText, selected ? styles.selectedChipText : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: {
    backgroundColor: "#e9ede6",
    borderRadius: 16,
    flexDirection: "row",
    gap: 5,
    marginBottom: 2,
    padding: 5,
  },
  tab: {
    alignItems: "center",
    borderRadius: 12,
    flex: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 10,
  },
  selectedTab: {
    backgroundColor: "#ffffff",
  },
  tabText: {
    color: "#77827b",
    fontSize: 13,
    fontWeight: "700",
  },
  selectedTabText: {
    color: "#17231e",
  },
  schoolBrand: {
    alignItems: "center",
    flexDirection: "row",
    gap: 11,
    marginBottom: 24,
  },
  schoolMark: {
    alignItems: "center",
    backgroundColor: "#d8f56a",
    borderRadius: 15,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  schoolMarkText: {
    color: "#17231e",
    fontSize: 19,
    fontWeight: "900",
  },
  schoolName: {
    color: "#17231e",
    fontSize: 15,
    fontWeight: "800",
  },
  input: {
    backgroundColor: "#f6f7f2",
    borderColor: "#e5e9e1",
    borderRadius: 14,
    borderWidth: 1,
    color: "#17231e",
    fontSize: 15,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  error: {
    color: "#a23b32",
    fontSize: 13,
    marginTop: 10,
  },
  hintCard: {
    gap: 5,
  },
  hintTitle: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 3,
  },
  studentHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  studentCopy: {
    flex: 1,
    gap: 3,
  },
  studentName: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
  },
  sectionRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: {
    color: "#17231e",
    fontSize: 16,
    fontWeight: "800",
  },
  feeRow: {
    alignItems: "center",
    borderBottomColor: "#edf0eb",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 58,
    paddingVertical: 9,
  },
  feeCopy: {
    flex: 1,
    gap: 3,
  },
  feeName: {
    color: "#17231e",
    fontSize: 13,
    fontWeight: "700",
  },
  feeAmount: {
    color: "#17231e",
    fontSize: 13,
    fontWeight: "800",
  },
  paidLabel: {
    color: "#1d654d",
    fontSize: 11,
    fontWeight: "700",
  },
  pendingLabel: {
    color: "#a56613",
    fontSize: 11,
    fontWeight: "700",
  },
  checkbox: {
    alignItems: "center",
    borderColor: "#cbd2c8",
    borderRadius: 8,
    borderWidth: 1.5,
    height: 23,
    justifyContent: "center",
    width: 23,
  },
  checkboxSelected: {
    backgroundColor: "#1d654d",
    borderColor: "#1d654d",
  },
  checkboxPaid: {
    backgroundColor: "#edf0eb",
    borderColor: "#d8ded7",
  },
  checkmark: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
  },
  dashedRule: {
    borderTopColor: "#dce2d9",
    borderTopWidth: 1,
    borderStyle: "dashed",
    marginVertical: 12,
  },
  totalRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  totalLabel: {
    color: "#17231e",
    fontSize: 14,
    fontWeight: "800",
  },
  totalText: {
    color: "#17231e",
    fontSize: 15,
    fontWeight: "900",
  },
  linkAction: {
    color: "#1d654d",
    fontSize: 12,
    fontWeight: "800",
  },
  switchCard: {
    padding: 15,
  },
  checkoutStatus: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  metrics: {
    flexDirection: "row",
    gap: 10,
  },
  noticeCard: {
    backgroundColor: "#fff8e6",
    borderColor: "#f0e2bd",
  },
  metricCard: {
    flex: 1,
    padding: 15,
  },
  metricValue: {
    color: "#17231e",
    fontSize: 27,
    fontWeight: "900",
  },
  muted: {
    color: "#77827b",
    fontSize: 12,
    lineHeight: 18,
  },
  filterHeading: {
    color: "#17231e",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 18,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  chip: {
    backgroundColor: "#ffffff",
    borderColor: "#e5e9e1",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedChip: {
    backgroundColor: "#17231e",
    borderColor: "#17231e",
  },
  chipText: {
    color: "#5e6962",
    fontSize: 12,
    fontWeight: "700",
  },
  selectedChipText: {
    color: "#ffffff",
  },
  listHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
  },
  studentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    padding: 15,
  },
  adminStudentCard: {
    padding: 15,
  },
  adminActions: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 12,
  },
  dangerAction: {
    color: "#a23b32",
    fontSize: 12,
    fontWeight: "800",
  },
  adminFees: {
    borderTopColor: "#edf0eb",
    borderTopWidth: 1,
    gap: 4,
    marginTop: 14,
    paddingTop: 6,
  },
  adminFeeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
  },
  adminForm: {
    borderTopColor: "#edf0eb",
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
});
