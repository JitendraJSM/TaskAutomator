const EventEmitter = require("events");
const TaskQueue = require("./TaskQueue.js");
const TaskExecutor = require("./TaskExecutor.js");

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

    this.taskQueue = new TaskQueue();
    this.taskExecutor = new TaskExecutor();
    this.isRunning = false;
    this.isPaused = false;
    this.currentTaskExecutionResult = null;
  }

  /**
   * Initialize the flow controller with tasks
   * @param {Array} tasks - Array of task objects
   */
  initialize(tasks = []) {
    this.taskQueue.reset();
    this.taskQueue.tasks = tasks;
    this.isRunning = false;
    this.isPaused = false;
    this.currentTaskExecutionResult = null;

    // Initialize execution attempt counters for all tasks
    this.taskQueue.initializeExecutionCounts();

    console.log(`[FlowController] Initialized with ${tasks.length} tasks`);
    this.emit("initialized", { taskCount: tasks.length });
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
      console.log("[FlowController] Queue is empty, nothing to execute");
      this.emit("queueEmpty");
      return;
    }

    this.isRunning = true;
    this.isPaused = false;

    console.log("[FlowController] Starting execution...");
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

        console.log(`[FlowController] Executing task ${this.taskQueue.currentIndex + 1} out of ${this.taskQueue.length} : ${currentTask.functionName || "unnamed"}`);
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
      console.log("[FlowController] Execution completed");
      console.log("[FlowController] Final stats:", this.taskQueue.getStats());
      this.emit("completed", { stats: this.taskQueue.getStats() });
    } catch (error) {
      this.isRunning = false;
      console.error("[FlowController] Fatal error during execution:", error);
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

    // Log the result
    console.log(`[FlowController] Result: success = ${success}, flow = ${flow}, message = ${message || "none"}`);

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
        console.log("[FlowController] Task skipped");
        break;

      case "retry":
        // Don't move index - will retry same task
        this.taskQueue.stats.retried++;
        this.emit("taskRetried", { message, data });
        console.log("[FlowController] Task will be retried");
        break;

      case "restart":
        // Reset to beginning
        this.taskQueue.reset();
        this.emit("queueRestarted", { message });
        console.log("[FlowController] Queue restarted from beginning");
        break;

      case "abort":
        // Stop execution
        this.isRunning = false;
        this.emit("queueAborted", { message, data });
        console.log("[FlowController] Execution aborted");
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
        console.log(`[FlowController] Execution limit reached for task. Paused execution.`);
        break;

      case "waitForUserInteraction":
        // Pause execution and wait for user interaction
        this.isPaused = true;
        this.emit("userInteractionRequired", { message, data });
        console.log("[FlowController] Waiting for user interaction. Paused execution.");
        break;


      case "change":
        // Jump to specific task
        if (typeof index !== "number") {
          throw new Error("Index is required for flow = change");
        }
        this.taskQueue.jumpTo(index);
        this.emit("flowChanged", { index });
        console.log(`[FlowController] Jumped to task index ${index}`);
        break;

      case "payload":
        // Insert new task(s) using TaskQueue methods
        if (!taskPayload) {
          throw new Error("taskPayload is required for flow=payload");
        }

        let insertIndex;
        if (index === "insertBefore") {
          insertIndex = this.taskQueue.insertBefore(taskPayload);
          console.log(`[FlowController] Inserted task(s) before current task at index ${insertIndex}`);
        } else if (index === "insertAfter") {
          insertIndex = this.taskQueue.insertAfter(taskPayload);
          console.log(`[FlowController] Inserted task(s) after current task at index ${insertIndex}`);
        } else if (typeof index === "number") {
          insertIndex = this.taskQueue.insertAt(index, taskPayload);
          console.log(`[FlowController] Inserted task(s) at specific index ${insertIndex}`);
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
    console.log("[FlowController] Execution paused");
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
    console.log("[FlowController] Execution resumed");
    this.emit("resumed");
  }

  /**
   * Stop execution completely
   */
  stop() {
    this.isRunning = false;
    this.isPaused = false;
    console.log("[FlowController] Execution stopped");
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
   * Wait for resume (helper method for pause functionality)
   * @private
   */
  async _waitForResume() {
    return new Promise((resolve) => {
      const checkPause = setInterval(() => {
        if (!this.isPaused || !this.isRunning) {
          clearInterval(checkPause);
          resolve();
        }
      }, 1000);
    });
  }
}

module.exports = FlowController;
