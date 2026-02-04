/**
 * TaskQueue - Manages a queue of tasks with navigation and statistics
 *
 * Responsibilities:
 * - Store and manage task queue
 * - Navigate through tasks (next, jump to index)
 * - Track execution statistics
 * - Provide queue state information
 */
class TaskQueue {
  constructor(tasks = []) {
    this.tasks = tasks;
    this.currentIndex = 0;
    this.stats = {
      executed: 0,
      skipped: 0,
      failed: 0,
      retried: 0,
    };
  }

  /**
   * Add a task to the end of the queue
   * @param {Object} task - Task object to add
   */
  addTask(task) {
    if (!task) {
      throw new Error("Task cannot be null or undefined");
    }
    this.tasks.push(task);
  }

  /**
   * Insert a task at a specific position
   * @param {number} index - Position to insert at
   * @param {Object} task - Task object to insert
   */
  insertTask(index, task) {
    if (!task) {
      throw new Error("Task cannot be null or undefined");
    }
    if (index < 0 || index > this.tasks.length) {
      throw new Error(`Invalid index: ${index}. Must be between 0 and ${this.tasks.length}`);
    }
    this.tasks.splice(index, 0, task);
  }

  /**
   * Insert task(s) before current task and set execution to start from the newly inserted task(s)
   * @param {Object|Array} taskPayload - Single task or array of tasks to insert
   * @returns {number} Index of the first inserted task
   */
  insertBefore(taskPayload) {
    const insertIndex = this.currentIndex;

    // Support inserting single task or array of tasks
    if (Array.isArray(taskPayload)) {
      taskPayload.forEach((task, i) => {
        this.insertTask(insertIndex + i, task);
      });
    } else {
      this.insertTask(insertIndex, taskPayload);
    }

    // currentIndex stays the same - points to first newly inserted task
    return insertIndex;
  }

  /**
   * Insert task(s) after current task and set execution to start from the newly inserted task(s)
   * @param {Object|Array} taskPayload - Single task or array of tasks to insert
   * @returns {number} Index of the first inserted task
   */
  insertAfter(taskPayload) {
    const insertIndex = this.currentIndex + 1;

    // Support inserting single task or array of tasks
    if (Array.isArray(taskPayload)) {
      taskPayload.forEach((task, i) => {
        this.insertTask(insertIndex + i, task);
      });
    } else {
      this.insertTask(insertIndex, taskPayload);
    }

    // Move currentIndex to first newly inserted task
    this.currentIndex = insertIndex;
    return insertIndex;
  }

  /**
   * Insert task(s) at specific index without modifying currentIndex
   * @param {number} index - Index to insert at
   * @param {Object|Array} taskPayload - Single task or array of tasks to insert
   * @returns {number} Index where tasks were inserted
   */
  insertAt(index, taskPayload) {
    if (index < 0 || index > this.tasks.length) {
      throw new Error(`Invalid index: ${index}. Must be between 0 and ${this.tasks.length}`);
    }

    // Support inserting single task or array of tasks
    if (Array.isArray(taskPayload)) {
      taskPayload.forEach((task, i) => {
        this.insertTask(index + i, task);
      });
    } else {
      this.insertTask(index, taskPayload);
    }

    // currentIndex is NOT modified - caller controls flow
    return index;
  }

  /**
   * Initialize execution attempt counters for all tasks
   * Sets countExecutionAttempted to 0 and initializes maxExecutionAttempts if not already set
   */
  // initializeExecutionCountsOfEachTasks() {
  initializeExecutionCounts() {
    this.tasks.forEach((task) => {
      // Initialize attempt counter to 0 if not already set
      if (!("countExecutionAttempted" in task)) {
        task.countExecutionAttempted = 0;
      }
      // Set default maxExecutionAttempts to 3 if not already set (0 means unlimited)
      if (!("maxExecutionAttempts" in task)) {
        task.maxExecutionAttempts = 3; // Default: allow up to 3 attempts
      }
    });
    console.log("[TaskQueue] Initialized execution attempt counters for all tasks");
  }

  /**
   * Reset execution attempt counters for all tasks (used when queue restarts)
   */
  resetExecutionCounts() {
    this.tasks.forEach((task) => {
      task.countExecutionAttempted = 0;
    });
    console.log("[TaskQueue] Reset execution attempt counters for all tasks");
  }

  /**
   * Get execution attempt count for a specific task
   * @param {number} index - Task index
   * @returns {number} Current execution attempt count
   */
  getExecutionAttemptCount(index) {
    const task = this.getTaskAt(index);
    return task ? task.countExecutionAttempted || 0 : 0;
  }

  /**
   * Remove a task at a specific position
   * @param {number} index - Position to remove
   * @returns {Object} The removed task
   */
  removeTask(index) {
    if (index < 0 || index >= this.tasks.length) {
      throw new Error(`Invalid index: ${index}. Must be between 0 and ${this.tasks.length - 1}`);
    }
    return this.tasks.splice(index, 1)[0];
  }

  /**
   * Get the current task
   * @returns {Object|null} Current task or null if queue is empty
   */
  getCurrentTask() {
    if (this.currentIndex >= this.tasks.length) {
      return null;
    }
    return this.tasks[this.currentIndex];
  }

  /**
   * Get a task at a specific position
   * @param {number} index - Position of task to get
   * @returns {Object|null} Task at index or null if invalid
   */
  getTaskAt(index) {
    if (index < 0 || index >= this.tasks.length) {
      return null;
    }
    return this.tasks[index];
  }

  /**
   * Move to the next task
   * @returns {boolean} True if there will be a task at new position, false if moving past end
   */
  next() {
    this.currentIndex++;
    return this.currentIndex < this.tasks.length;
  }

  /**
   * Check if there are more tasks to process
   * @returns {boolean} True if more tasks exist
   */
  hasNext() {
    return this.currentIndex < this.tasks.length;
  }

  /**
   * Reset to the beginning of the queue
   */
  reset() {
    this.currentIndex = 0;
    this.stats = {
      executed: 0,
      skipped: 0,
      failed: 0,
      retried: 0,
    };
    // Reset execution attempt counters when queue restarts
    this.resetExecutionCounts();
  }

  /**
   * Jump to a specific task index
   * @param {number} index - Index to jump to
   */
  jumpTo(index) {
    if (index < 0 || index >= this.tasks.length) {
      throw new Error(`Invalid index: ${index}. Must be between 0 and ${this.tasks.length - 1}`);
    }
    this.currentIndex = index;
  }

  /**
   * Get queue statistics
   * @returns {Object} Statistics object
   */
  getStats() {
    return {
      ...this.stats,
      totalTasks: this.tasks.length,
      currentIndex: this.currentIndex,
      remainingTasks: Math.max(0, this.tasks.length - this.currentIndex),
    };
  }

  /**
   * Get total number of tasks
   * @returns {number} Total task count
   */
  get length() {
    return this.tasks.length;
  }

  /**
   * Check if queue is empty
   * @returns {boolean} True if empty
   */
  isEmpty() {
    return this.tasks.length === 0;
  }
}

module.exports = TaskQueue;
