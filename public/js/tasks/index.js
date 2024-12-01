import { createTaskListItem } from './create.js';
import { getTaskData } from '../db/index.js';
import { safeFetch } from '../utils.js';
import { syncTasksWithDB, updateTaskFields, getAllTasks } from '../db/index.js';
import { toast } from '../toastManager.js';

export let selectedTaskId; // selected task ID
let taskModified = false; // flag to track if a task is modified

// Initialize page elements
const taskNameElement = document.getElementById('task-details-name');
const taskList = document.getElementById('taskList');
const taskDetails = document.getElementById('task-details');
const taskDetailsOverlay = document.getElementById('task-details-overlay');
const taskDescriptionTextarea = document.getElementById('task-description');
const dueDateInput = document.getElementById('due-date');
const statusSelect = document.getElementById('status');
const prioritySelect = document.getElementById('priority');

const MAX_TASK_NAME_LENGTH = 30;
const MAX_TASK_DESCRIPTION_LENGTH = 250;

// Function to add character limit listener to input elements
function addCharacterLimitListener(element, maxLength, errorMessage, adjustHeight = false) {
  element.addEventListener('input', () => {
    if (element.value.length > maxLength) {
      element.value = element.value.slice(0, maxLength);
      toast.error(errorMessage, 1000);
    }
    if (adjustHeight) {
      element.style.height = (element.scrollHeight) + 'px';
    }
  });
}

// Add character limit listeners to task name and description elements
addCharacterLimitListener(taskNameElement, MAX_TASK_NAME_LENGTH, `Task name cannot exceed ${MAX_TASK_NAME_LENGTH} characters.`);
addCharacterLimitListener(taskDescriptionTextarea, MAX_TASK_DESCRIPTION_LENGTH, `Task description cannot exceed ${MAX_TASK_DESCRIPTION_LENGTH} characters.`, true);

document.addEventListener('DOMContentLoaded', () => {
  // Initialize with error handling
  initializePage().catch(error => {
    console.error('Failed to initialize:', error);
  });

  // Event listener for button clicks
  document.addEventListener('click', async function (event) {
    if (event.target.id === 'dashBoardBtn') {
      window.location.href = '/dashboard';
    } else if (event.target.id === 'createTask') {
      event.preventDefault();
      try {
        await safeFetch('/api/tasks/', { method: 'POST' });
        await fetchTasks();
      } catch (error) {
        console.error('Error:', error);
        return toast.error(error.isOffline ? 'Changes disabled while offline' : 'Failed to create task. Please try again.');
      }
    }
  });

  // Event listener for task sort change
  document.getElementById('taskSort').addEventListener('change', (e) => {
    currentSortOrder = e.target.value;
    getAllTasks().then(tasks => displayTasks(tasks));
  });
});

// Event listener for task details input
taskDetails.addEventListener('input', handleTaskModification);

// Event listener for document click
document.addEventListener('mousedown', handleDocumentClick);
window.addEventListener('beforeunload', handleBeforeUnload);

let currentSortOrder = 'created_date'; // default sort order

// Add status priority mapping (higher number = higher priority)
const STATUS_PRIORITY = {
  1: 4, // In Progress - highest priority
  0: 3, // Pending
  2: 2, // On Hold
  3: 1, // Completed
  4: 0  // Cancelled - lowest priority
};

// Function to sort tasks based on the selected sort order
function sortTasks(tasks, sortOrder) {
  return [...tasks].sort((a, b) => {
    switch (sortOrder) {
      case 'priority': return b.priority - a.priority;
      case 'due_date':
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
      case 'status': return STATUS_PRIORITY[b.status] - STATUS_PRIORITY[a.status];
      case 'name': return a.name.localeCompare(b.name);
      default: return new Date(b.created_date) - new Date(a.created_date);
    }
  });
}

// Function to display tasks on the page
async function displayTasks(tasks) {
  const sortedTasks = sortTasks(tasks, currentSortOrder);
  const fragment = document.createDocumentFragment();
  taskList.innerHTML = '';
  sortedTasks.forEach(task => {
    const li = createTaskListItem(task);
    fragment.appendChild(li);
  });
  taskList.appendChild(fragment);
}

// Fetch tasks when the page loads
async function fetchTasks() {
  try {
    const response = await safeFetch('/api/tasks');
    const tasks = await response.json();
    requestAnimationFrame(() => {
      displayTasks(tasks.data);
    });
    await syncTasksWithDB(tasks.data);
  } catch (error) {
    if (!error.isOffline) {
      console.error('Error:', error);
    }
    const tasks = await getAllTasks();
    requestAnimationFrame(() => {
      displayTasks(tasks);
    });
  }
}

// Initialize the page
async function initializePage() {
  try {
    // Show loading state
    document.getElementById('dashboard-content')?.classList.add('loading');

    await fetchTasks();
  } catch (error) {
    throw error; // Propagate to main error handler
  } finally {
    // Remove loading state
    document.getElementById('dashboard-content')?.classList.remove('loading');
  }
}

// Populate the Task Details Section with data from the selected task
async function handleTaskClick(event) {
  const widgetItem = event.target.closest('.widget-item');
  if (!widgetItem) return;
  taskDetailsOverlay.style.display = 'none';
  document.querySelectorAll('.widget-item.hover').forEach(item => {
    if (item !== widgetItem) {
      item.classList.remove('hover');
    }
  });
  widgetItem.classList.add('hover');
  selectedTaskId = widgetItem.dataset.taskId;
  if (!event.target.closest('.task-name')) taskDetails.scrollIntoView({ behavior: 'smooth' }); // Force user to scroll to task details
  await loadTaskDetails(selectedTaskId);
}

// Load task details into the task details section
async function loadTaskDetails(taskId) {
  const task = await getTaskData(taskId);
  if (task) {
    taskNameElement.value = task.name;
    taskDescriptionTextarea.value = task.description;
    taskDescriptionTextarea.style.height = 'auto';
    taskDescriptionTextarea.style.height = (taskDescriptionTextarea.scrollHeight) + 'px';
    if (task.due_date) {
      dueDateInput.value = new Date(task.due_date).toISOString().slice(0, 10);
    }
    statusSelect.value = task.status;
    prioritySelect.value = task.priority;
  }
}

// Handle task modification
function handleTaskModification() {
  if (!taskModified) taskModified = true;
}

// Handle document click events
async function handleDocumentClick(event) {
  const deleteButton = event.target.closest('.widget-delete');
  const clickedTask = event.target.closest('.widget-item');

  // Handle delete button click separately
  if (deleteButton) {
    // If deleting currently selected task, clear the details panel
    if (clickedTask?.dataset.taskId === selectedTaskId) {
      taskDetailsOverlay.style.display = 'flex';
      selectedTaskId = null;
      taskModified = false;
    }
    return; // Let the delete button's own event handler handle the deletion
  }

  if (!taskDetails.contains(event.target)) {
    // Save changes if there are modifications
    if (taskModified) {
      await saveTaskDetails();
      taskModified = false;
    }

    // Handle task selection
    await handleTaskClick(event);
  }
}

let saveQueue = Promise.resolve(); // Initialize empty promise chain

// Define the saveTaskDetails function
async function saveTaskDetails() {
  saveQueue = saveQueue.then(async () => {
    try {
      const updates = {};

      if (taskNameElement.value.trim()) updates.name = taskNameElement.value.trim();
      if (taskDescriptionTextarea.value.trim()) updates.description = taskDescriptionTextarea.value.trim();
      // Check input validity state before processing date
      if (!dueDateInput.validity.valid) {
        toast.warning('Due date not updated (Invalid date)');
      }
      else if (dueDateInput.value) {
        updates.due_date = new Date(dueDateInput.value).toISOString();
      }
      if (statusSelect.value) updates.status = parseInt(statusSelect.value, 10);
      if (prioritySelect.value) updates.priority = parseInt(prioritySelect.value, 10);

      // Filter out undefined values
      const filteredUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, v]) => v !== undefined)
      );

      if (Object.keys(filteredUpdates).length > 0) {
        // Then sync with server
        await safeFetch('/api/tasks', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ updates: filteredUpdates, taskId: selectedTaskId })
        });
        // Update local DB
        await updateTaskFields(selectedTaskId, filteredUpdates);
        toast.success('Task updated successfully');
        // Refresh display only after successful save
        await displayTasks(await getAllTasks());
      }
    } catch (error) {
      console.error('Failed to update task:', error);
      if (error.isOffline) {
        toast.warning('Changes disabled while offline');
      } else toast.error('Failed to save changes. Please try again.');
    } finally {
      taskModified = false;
    }
  });
  return saveQueue;
}

// Handle before unload event
function handleBeforeUnload(event) {
  if (taskModified) {
    event.preventDefault();
    return 'You have unsaved changes. Are you sure you want to leave this page?';
  }
}