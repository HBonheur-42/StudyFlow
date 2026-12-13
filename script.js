function createTask(title, subject, priority, date) {
  return {
    id: crypto.randomUUID(),
    title,
    subject,
    priority,
    date,
    completed: false
  };
}

const TaskManager = (function () {
  let tasks = [];

  function addTask(task) {
    tasks.push(task);
  }

  function getTasks() {
    return tasks;
  }

  function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
  }

  function toggleTask(id) {
    const task = tasks.find(task => task.id === id);

    if (task) {
      task.completed = !task.completed;
    }
  }

  function editTask(id, updatedInformation) {
    const task = tasks.find(task => task.id === id);

    if (task) {
      task.title = updatedInformation.title;
      task.subject = updatedInformation.subject;
      task.priority = updatedInformation.priority;
      task.date = updatedInformation.date;
    }
  }

  function clearCompleted() {
    tasks = tasks.filter(task => !task.completed);
  }

  function loadTasks(savedTasks) {
    tasks = savedTasks;
  }

  return {
    addTask,
    getTasks,
    deleteTask,
    toggleTask,
    editTask,
    clearCompleted,
    loadTasks
  };
})();

const taskForm = document.querySelector("#task-form");
const taskTitle = document.querySelector("#task-title");
const taskSubject = document.querySelector("#task-subject");
const taskPriority = document.querySelector("#task-priority");
const taskDate = document.querySelector("#task-date");
const taskList = document.querySelector("#task-list");

const searchInput = document.querySelector("#search-input");
const filterButtons = document.querySelectorAll(".filter-button");
const submitButton = document.querySelector("#add-task");
const clearCompletedButton = document.querySelector("#clear-completed");

let editingTaskId = null;
let currentFilter = "all";


function updateCounters() {
  const tasks = TaskManager.getTasks();

  const totalCount = document.querySelector("#total-count");
  const completedCount = document.querySelector("#completed-count");
  const pendingCount = document.querySelector("#pending-count");

  const completedTasks = tasks.filter(task => task.completed);
  const pendingTasks = tasks.filter(task => !task.completed);

  totalCount.textContent = tasks.length;
  completedCount.textContent = completedTasks.length;
  pendingCount.textContent = pendingTasks.length;
}

function saveTasks() {
  localStorage.setItem(
    "studyflow-tasks",
    JSON.stringify(TaskManager.getTasks())
  );
}

function loadTasks() {
  const savedTasks = localStorage.getItem("studyflow-tasks");

  if (savedTasks) {
    try {
      const parsedTasks = JSON.parse(savedTasks);

      if (Array.isArray(parsedTasks)) {
        TaskManager.loadTasks(parsedTasks);
      }
    } catch (error) {
      console.error("Could not load saved tasks:", error);
    }
  }
}


const DisplayController = (function () {

  function renderTasks() {
    const tasks = TaskManager.getTasks();

    const searchTerm = searchInput.value.toLowerCase();

    const filteredTasks = tasks.filter(function (task) {
      const matchesFilter =
        currentFilter === "all" ||
        (currentFilter === "pending" && !task.completed) ||
        (currentFilter === "completed" && task.completed);

      const matchesSearch =
        task.title.toLowerCase().includes(searchTerm) ||
        task.subject.toLowerCase().includes(searchTerm);

      return matchesFilter && matchesSearch;
    });

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
      taskList.innerHTML =
        '<p class="empty-message">No tasks found.</p>';
      return;
    }

    filteredTasks.forEach(function (task) {
      const taskCard = document.createElement("div");
      taskCard.classList.add("task-card");

      if (task.completed) {
        taskCard.classList.add("completed");
      }

      taskCard.dataset.id = task.id;

      const title = document.createElement("h3");
      title.classList.add("task-title");
      title.textContent = task.title;

      const details = document.createElement("p");
      details.classList.add("task-details");
      details.textContent =
        `${task.subject} | ${task.priority} Priority | Due: ${task.date}`;

      const actions = document.createElement("div");
      actions.classList.add("task-actions");

      const completeButton = document.createElement("button");
      completeButton.classList.add("complete-button");
      completeButton.textContent =
        task.completed ? "Mark Pending" : "Complete";

      const editButton = document.createElement("button");
      editButton.classList.add("edit-button");
      editButton.textContent = "Edit";

      const deleteButton = document.createElement("button");
      deleteButton.classList.add("delete-button");
      deleteButton.textContent = "Delete";

      actions.append(
        completeButton,
        editButton,
        deleteButton
      );

      taskCard.append(title, details, actions);

      taskList.appendChild(taskCard);
    });
  }

  return {
    renderTasks
  };

})();

taskForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const title = taskTitle.value.trim();
  const subject = taskSubject.value.trim();
  const priority = taskPriority.value;
  const date = taskDate.value;

  if (!title || !subject || !date) {
    return;
  }

  if (editingTaskId === null) {
    const newTask = createTask(
      title,
      subject,
      priority,
      date
    );

    TaskManager.addTask(newTask);

  } else {
    TaskManager.editTask(editingTaskId, {
      title,
      subject,
      priority,
      date
    });

    editingTaskId = null;
    submitButton.textContent = "Add Task";
  }

  taskForm.reset();

  saveTasks();
  DisplayController.renderTasks();
  updateCounters();
});


taskList.addEventListener("click", function (event) {
  const taskCard = event.target.closest(".task-card");

  if (!taskCard) {
    return;
  }

  const taskId = taskCard.dataset.id;

  if (event.target.closest(".complete-button")) {
    TaskManager.toggleTask(taskId);
  }

  else if (event.target.closest(".delete-button")) {
    TaskManager.deleteTask(taskId);

    if (editingTaskId === taskId) {
      editingTaskId = null;
      taskForm.reset();
      submitButton.textContent = "Add Task";
    }
  }

  else if (event.target.closest(".edit-button")) {
    const task = TaskManager.getTasks().find(
      task => task.id === taskId
    );

    if (!task) {
      return;
    }

    taskTitle.value = task.title;
    taskSubject.value = task.subject;
    taskPriority.value = task.priority;
    taskDate.value = task.date;

    editingTaskId = taskId;
    submitButton.textContent = "Update Task";

    taskTitle.focus();
    return;
  }

  saveTasks();
  DisplayController.renderTasks();
  updateCounters();
});

searchInput.addEventListener("input", function () {
  DisplayController.renderTasks();
});

searchInput.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    searchInput.value = "";
    DisplayController.renderTasks();
  }
});


filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;

    filterButtons.forEach(function (filterButton) {
      filterButton.classList.remove("active");
    });

    button.classList.add("active");

    DisplayController.renderTasks();
  });
});

clearCompletedButton.addEventListener("click", function () {
  TaskManager.clearCompleted();

  saveTasks();
  DisplayController.renderTasks();
  updateCounters();
});


DisplayController.renderTasks();
updateCounters();
