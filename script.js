const studentForm = document.getElementById("studentForm");
const resultTable = document.getElementById("resultTable");
const message = document.getElementById("message");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptyDescription = document.getElementById("emptyDescription");
const studentCount = document.getElementById("studentCount");
const studentSearch = document.getElementById("studentSearch");

const totalStudentsElement = document.getElementById("totalStudents");
const classAverageElement = document.getElementById("classAverage");
const passPercentageElement = document.getElementById("passPercentage");
const passedStudentCountElement = document.getElementById("passedStudentCount");
const classTopperElement = document.getElementById("classTopper");
const topperScoreElement = document.getElementById("topperScore");

const storageKey = "studentMarksAnalyzer.students";
let students = [];

function showMessage(text, isSuccess = false) {
    message.textContent = text;
    message.classList.toggle("success", isSuccess);
}

function isStudentRecord(value) {
    return value !== null &&
        typeof value === "object" &&
        Number.isSafeInteger(value.id) &&
        typeof value.name === "string" &&
        value.name.trim() !== "" &&
        Number.isFinite(value.total) &&
        value.total >= 0 &&
        value.total <= 300 &&
        Number.isFinite(value.average) &&
        value.average >= 0 &&
        value.average <= 100 &&
        Number.isFinite(value.percentage) &&
        value.percentage >= 0 &&
        value.percentage <= 100 &&
        typeof value.passed === "boolean";
}

function loadStudents() {
    let savedData;
    try {
        savedData = localStorage.getItem(storageKey);
    } catch {
        showMessage("Browser storage is unavailable. Student records could not be loaded.");
        return [];
    }

    if (savedData === null) return [];

    let records;
    try {
        records = JSON.parse(savedData);
    } catch {
        showMessage("Saved student records could not be read because the stored data is invalid.");
        return [];
    }

    if (!Array.isArray(records) || !records.every(isStudentRecord) ||
        new Set(records.map(record => record.id)).size !== records.length) {
        showMessage("Saved student records have an invalid format and could not be loaded.");
        return [];
    }

    return records;
}

function saveStudents(updatedStudents) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(updatedStudents));
        return true;
    } catch {
        showMessage("Could not save student records. Check that browser storage is available.");
        return false;
    }
}

function updateDashboard() {
    const count = students.length;
    const passed = students.filter(student => student.passed).length;
    const average = count
        ? students.reduce((sum, student) => sum + student.percentage, 0) / count
        : 0;
    const passPercentage = count ? (passed / count) * 100 : 0;
    const topper = count
        ? students.reduce((best, student) => student.total > best.total ? student : best)
        : null;

    totalStudentsElement.textContent = count;
    classAverageElement.textContent = average.toFixed(2) + "%";
    passPercentageElement.textContent = passPercentage.toFixed(2) + "%";
    passedStudentCountElement.textContent = `${passed} of ${count} ${count === 1 ? "student" : "students"} passed`;
    studentCount.textContent = `${count} ${count === 1 ? "student" : "students"}`;

    if (topper) {
        classTopperElement.textContent = topper.name;
        topperScoreElement.textContent = `${topper.total}/300 · ${topper.percentage.toFixed(2)}%`;
    } else {
        classTopperElement.textContent = "-";
        topperScoreElement.textContent = "No results yet";
    }

    const visibleCount = Array.from(resultTable.rows).filter(row => !row.hidden).length;
    if (count === 0) {
        emptyTitle.textContent = "No results yet";
        emptyDescription.textContent = "Add a student to see their marks here.";
        emptyState.classList.remove("hidden");
    } else if (visibleCount === 0) {
        emptyTitle.textContent = "No students found";
        emptyDescription.textContent = "Try another name or clear the search.";
        emptyState.classList.remove("hidden");
    } else {
        emptyState.classList.add("hidden");
    }
}

function filterStudents() {
    const query = studentSearch.value.trim().toLocaleLowerCase();
    Array.from(resultTable.rows).forEach(row => {
        row.hidden = !row.cells[0].textContent.toLocaleLowerCase().includes(query);
    });
    updateDashboard();
}

function renderStudent(student) {
    const row = resultTable.insertRow();
    row.hidden = !student.name.toLocaleLowerCase().includes(studentSearch.value.trim().toLocaleLowerCase());

    const nameCell = row.insertCell();
    nameCell.className = "student-name";
    nameCell.dataset.label = "Name";
    nameCell.textContent = student.name;

    const totalCell = row.insertCell();
    totalCell.dataset.label = "Total";
    totalCell.textContent = student.total;

    const averageCell = row.insertCell();
    averageCell.dataset.label = "Average";
    averageCell.textContent = student.average.toFixed(2);

    const percentageCell = row.insertCell();
    percentageCell.dataset.label = "Percentage";
    percentageCell.textContent = student.percentage.toFixed(2) + "%";

    const statusCell = row.insertCell();
    statusCell.dataset.label = "Result";
    const status = document.createElement("span");
    status.className = "status " + (student.passed ? "pass" : "fail");
    status.textContent = student.passed ? "Pass" : "Fail";
    statusCell.appendChild(status);

    const actionCell = row.insertCell();
    actionCell.dataset.label = "Action";
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.dataset.id = student.id;
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${student.name}`);
    actionCell.appendChild(deleteButton);
}

function addStudent(event) {
    event.preventDefault();

    const nameInput = document.getElementById("studentName");
    const mathsInput = document.getElementById("maths");
    const scienceInput = document.getElementById("science");
    const englishInput = document.getElementById("english");

    const name = nameInput.value.trim();
    const mathsValue = mathsInput.value;
    const scienceValue = scienceInput.value;
    const englishValue = englishInput.value;

    if (!name || mathsValue.trim() === "" || scienceValue.trim() === "" || englishValue.trim() === "") {
        showMessage("Please enter all student details.");
        return;
    }

    const maths = Number(mathsValue);
    const science = Number(scienceValue);
    const english = Number(englishValue);

    if ([maths, science, english].some(mark => mark < 0 || mark > 100)) {
        showMessage("Marks must be between 0 and 100.");
        return;
    }

    const total = maths + science + english;
    const average = total / 3;
    const percentage = (total / 300) * 100;
    const passed = maths >= 40 && science >= 40 && english >= 40;
    const nextId = students.reduce((highestId, student) => Math.max(highestId, student.id), 0) + 1;
    const student = {
        id: nextId,
        name,
        total,
        average,
        percentage,
        passed
    };

    const updatedStudents = [...students, student];
    if (!saveStudents(updatedStudents)) return;

    students = updatedStudents;
    renderStudent(student);
    updateDashboard();
    showMessage(`${name} was added successfully.`, true);

    studentForm.reset();
    nameInput.focus();
}

studentForm.addEventListener("submit", addStudent);
studentSearch.addEventListener("input", filterStudents);

resultTable.addEventListener("click", event => {
    const deleteButton = event.target.closest(".delete-button");
    if (!deleteButton) return;

    const id = Number(deleteButton.dataset.id);
    const deletedStudent = students.find(student => student.id === id);

    if (!deletedStudent) return;

    const updatedStudents = students.filter(student => student.id !== id);
    if (!saveStudents(updatedStudents)) return;

    students = updatedStudents;
    deleteButton.closest("tr").remove();
    updateDashboard();
    showMessage(`${deletedStudent.name} was deleted.`, true);
});

students = loadStudents();
students.forEach(renderStudent);
updateDashboard();