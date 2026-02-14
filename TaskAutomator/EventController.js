/**
 * EventController - Centralized event listener for FlowController, TaskExecutor & TaskQueue
 *
 * Attaches to FlowController and its internal TaskExecutor and TaskQueue,
 * handling all logging in one place to keep the core controllers clean.
 *
 * Usage:
 *   const eventController = new EventController(flowController);
 *   // That's it — all events are now logged automatically.
 */
class EventController {
  /**
   * @param {FlowController} flowController - The FlowController instance to listen to
   */
  constructor(flowController) {
    this.flowController = flowController;
    this.taskExecutor = flowController.taskExecutor;
    this.taskQueue = flowController.taskQueue;

    this._attachFlowControllerListeners();
    this._attachTaskExecutorListeners();
    this._attachTaskQueueListeners();
  }

  // ─── FlowController Events ──────────────────────────────────

  _attachFlowControllerListeners() {
    const fc = this.flowController;

    fc.on("initialized", ({ taskCount }) => {
      console.log(`[FlowController] Initialized with ${taskCount} tasks`);
    });

    fc.on("queueEmpty", () => {
      console.log("[FlowController] Queue is empty, nothing to execute");
    });

    fc.on("started", () => {
      console.log("[FlowController] Starting execution...");
    });

    fc.on("taskStarting", ({ task, index }) => {
      const totalTasks = fc.taskQueue.length;
      console.log(`[FlowController] Executing task ${index + 1} out of ${totalTasks} : ${task.functionName || "unnamed"}`);
    });

    fc.on("completed", ({ stats }) => {
      console.log("[FlowController] Execution completed");
      console.log("[FlowController] Final stats:", stats);
    });

    fc.on("error", ({ error, stack }) => {
      console.error("[FlowController] Fatal error during execution:", error);
    });

    fc.on("taskSkipped", ({ message }) => {
      console.log("[FlowController] Task skipped");
    });

    fc.on("taskRetried", ({ message }) => {
      console.log("[FlowController] Task will be retried");
    });

    fc.on("queueRestarted", ({ message }) => {
      console.log("[FlowController] Queue restarted from beginning");
    });

    fc.on("queueAborted", ({ message }) => {
      console.log("[FlowController] Execution aborted");
    });

    fc.on("executionLimitReached", ({ message, taskId, attemptCount, maxAttempts }) => {
      console.log(`[FlowController] Execution limit reached for task. Paused execution.`);
    });

    fc.on("userInteractionRequired", ({ message }) => {
      console.log(`[FlowController] Waiting for user interaction. Reason: ${message || "none"}`);
      console.log(`[FlowController] Press 'r' to resume execution.`);
    });

    fc.on("flowChanged", ({ index }) => {
      console.log(`[FlowController] Jumped to task index ${index}`);
    });

    fc.on("taskInserted", ({ index, taskPayload }) => {
      const count = Array.isArray(taskPayload) ? taskPayload.length : 1;
      console.log(`[FlowController] Inserted ${count} task(s) at index ${index}`);
    });

    fc.on("paused", () => {
      console.log("[FlowController] Execution paused");
    });

    fc.on("resumed", () => {
      console.log("[FlowController] Execution resumed");
    });

    fc.on("stopped", () => {
      console.log("[FlowController] Execution stopped");
    });
  }

  // ─── TaskExecutor Events ────────────────────────────────────

  _attachTaskExecutorListeners() {
    const te = this.taskExecutor;

    te.on("taskStarted", ({ serviceName, functionName, attemptNumber, maxAttempts }) => {
      console.log(`[TaskExecutor] Task '${serviceName}.${functionName}' attempt ${attemptNumber} of ${maxAttempts === 0 ? "unlimited" : maxAttempts}`);
    });

    te.on("taskCompleted", ({ serviceName, functionName, duration }) => {
      console.log(`[TaskExecutor] Task '${serviceName}.${functionName}' completed in ${duration}ms`);
    });

    te.on("taskFailed", ({ serviceName, functionName, error }) => {
      console.error(`[TaskExecutor] Task failed${serviceName ? ` '${serviceName}.${functionName}'` : ""}: ${error}`);
    });
  }

  // ─── TaskQueue Events ───────────────────────────────────────

  _attachTaskQueueListeners() {
    const tq = this.taskQueue;

    tq.on("taskAdded", ({ task, index }) => {
      console.log(`[TaskQueue] Task added at index ${index}: ${task.functionName || "unnamed"}`);
    });

    tq.on("taskInserted", ({ task, index }) => {
      console.log(`[TaskQueue] Task inserted at index ${index}: ${task.functionName || "unnamed"}`);
    });

    tq.on("taskRemoved", ({ task, index }) => {
      console.log(`[TaskQueue] Task removed from index ${index}: ${task.functionName || "unnamed"}`);
    });

    tq.on("executionCountsInitialized", ({ taskCount }) => {
      console.log(`[TaskQueue] Initialized execution attempt counters for ${taskCount} tasks`);
    });

    tq.on("queueReset", () => {
      console.log("[TaskQueue] Queue reset to beginning");
    });

    tq.on("jumpedTo", ({ index }) => {
      console.log(`[TaskQueue] Jumped to index ${index}`);
    });
  }
}

module.exports = EventController;
