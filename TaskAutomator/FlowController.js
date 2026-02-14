// const tasks = db.getTasks();
const tasks = require("../tasksExamples.js"); // Temporary using hardcoded tasks for testing only

const EventEmitter = require("events");
const TaskQueue = require("./TaskQueue.js");
const TaskExecutor = require("./TaskExecutor.js");
const readline = require("readline");

/**
 * FlowController - Orchestrates task queue execution
 *
 * Responsibilities:
 * - Coordinate TaskQueue and TaskExecutor
 * - Process execution results and handle flow control
 * - Manage execution lifecycle (start, pause, stop)
 * - Emit events for monitoring
 *
 * Flow types supported:
 * - next: Move to next task
 * - skip: Skip current task and move to next
 * - retry: Retry current task
 * - restart: Restart from beginning
 * - abort: Stop execution
 * - waitForUserInteraction: Wait for user interaction
 * - change: Jump to specific task
 * - payload: Insert new task(s)
 */
class FlowController extends EventEmitter {
  constructor() {
    super();

    this.taskQueue = new TaskQueue(tasks);
    this.taskExecutor = new TaskExecutor();
    this.isRunning = false;
    this.isPaused = false;
    this.currentTaskExecutionResult = null;
  }

  /**
   * Initialize the flow controller with tasks
   * @param {Array} tasks - Array of task objects
   */
  initialize() {
    this.taskQueue.reset();
    this.isRunning = false;
    this.isPaused = false;
    this.currentTaskExecutionResult = null;
    this.emit("initialized", { taskCount: this.taskQueue.tasks.length });
  }

  /**
   * Start executing the task queue
   */
  async start() {
    if (this.isRunning) {
      console.log("[FlowController] Already running");
      return;
    }

    if (this.taskQueue.isEmpty()) {
      this.emit("queueEmpty");
      return;
    }

    this.isRunning = true;
    this.isPaused = false;

    this.emit("started");

    try {
      // Main execution loop
      while (this.taskQueue.hasNext() && this.isRunning) {
        // Check if paused
        if (this.isPaused) {
          await this._waitForResume();
        }

        const currentTask = this.taskQueue.getCurrentTask();

        if (!currentTask) {
          break; // No more tasks
        }

        this.emit("taskStarting", {
          task: currentTask,
          index: this.taskQueue.currentIndex,
        });

        // Execute the task
        this.currentTaskExecutionResult = await this.taskExecutor.execute(currentTask);

        // Process the result (handles flow control)
        await this.processResult(this.currentTaskExecutionResult);
      }

      // Execution completed
      this.isRunning = false;
      this.emit("completed", { stats: this.taskQueue.getStats() });
    } catch (error) {
      this.isRunning = false;
      this.emit("error", { error: error.message, stack: error.stack });
      throw error;
    }
  }

  /**
   * Process task execution result and handle flow control
   * @param {Object} result - Result object from task execution
   */
  // async processResultToDecideFlow(result) {
  async processResult(result) {
    const { success, flow, message, data, index, taskPayload } = result;

    // Update statistics
    if (success) {
      this.taskQueue.stats.executed++;
    } else {
      this.taskQueue.stats.failed++;
    }

    // Handle flow control
    switch (flow) {
      case "next":
        // Move to next task
        this.taskQueue.next();
        break;

      case "skip":
        // Skip this task and move to next
        this.taskQueue.stats.skipped++;
        this.taskQueue.next();
        this.emit("taskSkipped", { message, data });
        break;

      case "retry":
        // Don't move index - will retry same task
        this.taskQueue.stats.retried++;
        this.emit("taskRetried", { message, data });
        break;

      case "restart":
        // Reset to beginning
        this.taskQueue.reset();
        this.emit("queueRestarted", { message });
        break;

      case "abort":
        // Stop execution
        this.isRunning = false;
        this.emit("queueAborted", { message, data });
        break;

      case "limit_reached":
        // Execution attempt limit reached - pause and emit event
        this.isPaused = true;
        this.emit("executionLimitReached", {
          message,
          taskId: result.taskId,
          attemptCount: result.attemptCount,
          maxAttempts: result.maxAttempts,
          data,
        });
        break;

      case "waitForUserInteraction":
        // Pause execution and wait for user interaction
        this.isPaused = true;
        this.emit("userInteractionRequired", { message, data });
        await this._waitForResume();
        break;

      case "change":
        // Jump to specific task
        if (typeof index !== "number") {
          throw new Error("Index is required for flow = change");
        }
        this.taskQueue.jumpTo(index);
        this.emit("flowChanged", { index });
        break;

      case "payload":
        // Insert new task(s) using TaskQueue methods
        if (!taskPayload) {
          throw new Error("taskPayload is required for flow=payload");
        }

        let insertIndex;
        if (index === "insertBefore") {
          insertIndex = this.taskQueue.insertBefore(taskPayload);
        } else if (index === "insertAfter") {
          insertIndex = this.taskQueue.insertAfter(taskPayload);
        } else if (typeof index === "number") {
          insertIndex = this.taskQueue.insertAt(index, taskPayload);
        } else {
          throw new Error(`index must be "insertBefore", "insertAfter", or a "number" but currently the index is ${index}.`);
        }

        this.emit("taskInserted", { index: insertIndex, taskPayload });
        break;

      default:
        throw new Error(`Unknown flow type: ${flow}`);
    }
  }

  /**
   * Pause execution (will pause after current task completes)
   */
  pause() {
    if (!this.isRunning) {
      console.log("[FlowController] Cannot pause - not running, Already paused or stopped");
      return;
    }

    this.isPaused = true;
    this.emit("paused");
  }

  /**
   * Resume execution
   */
  resume() {
    if (!this.isPaused) {
      console.log("[FlowController] Cannot resume - not paused");
      return;
    }

    this.isPaused = false;
    this.emit("resumed");
  }

  /**
   * Stop execution completely
   */
  stop() {
    this.isRunning = false;
    this.isPaused = false;
    this.emit("stopped");
  }

  /**
   * Get current execution status
   * @returns {Object} Status object
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      isPaused: this.isPaused,
      currentIndex: this.taskQueue.currentIndex,
      stats: this.taskQueue.getStats(),
    };
  }

  /**
   * Wait for resume - prompts the user in the terminal.
   * Keeps asking until user presses 'r' to resume.
   * @private
   */
  async _waitForResume() {
    while (this.isPaused && this.isRunning) {
      const answer = await this._askUser("\n⏸  Execution paused. Press 'r' to resume: ");

      if (answer.toLowerCase() === "r") {
        this.isPaused = false;
        console.log("[FlowController] Execution resumed by user.");
        this.emit("resumed");
      } else {
        console.log(`[FlowController] Unknown input '${answer}'. Press 'r' to resume.`);
      }
    }
  }

  /**
   * Prompts the user for input via the terminal.
   * @private
   * @param {string} question - The prompt text to display to the user
   * @returns {Promise<string>} - The user's answer (trimmed)
   */
  async _askUser(question) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    });
  }
}

module.exports = FlowController;
