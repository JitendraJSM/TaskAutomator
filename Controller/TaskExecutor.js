const EventEmitter = require("events");
const ServiceFactory = require("../utils/ServiceFactory");

/**
 * TaskExecutor - Executes tasks using ServiceFactory
 *
 * Responsibilities:
 * - Load services via ServiceFactory
 * - Execute task methods
 * - Handle execution lifecycle/events
 */
class TaskExecutor extends EventEmitter {
  constructor() {
    super();
    this.serviceFactory = new ServiceFactory();
  }

  /**
   * Load task definition from taskDefinitions files
   * @private
   */
  _loadTaskDefinition(task) {
    try {
      const definitionsPath = `../taskDefinitions/${task.platform}Tasks.js`;
      const definitions = require(definitionsPath);
      const definition = definitions[task.functionName];

      if (!definition) {
        throw new Error(`Task definition not found: ${task.platform}.${task.functionName}`);
      }

      return { ...definition, ...task };
    } catch (error) {
      if (error.code === "MODULE_NOT_FOUND") {
        throw new Error(`Task definitions file not found: ${task.platform}Tasks.js`);
      }
      throw error;
    }
  }

  /**
   * Validate a task object structure
   * @param {Object} task - Task to validate
   * @throws {Error} If task is invalid
   */
  validateTask(task) {
    if (!task || typeof task !== "object") {
      throw new Error(`Task must be an object, task is ${task}`);
    }

    if (!task.serviceName || typeof task.serviceName !== "string") {
      throw new Error(`Task must have a valid serviceName (string), task is ${JSON.stringify(task)}`);
    }

    if (!task.functionName || typeof task.functionName !== "string") {
      throw new Error(`Task must have a valid functionName (string), task is ${JSON.stringify(task)}`);
    }

    // Check if execution attempt limit is reached
    if (task.maxExecutionAttempts > 0 && task.countExecutionAttempted >= task.maxExecutionAttempts) {
      const error = `Execution limit reached: task '${task.serviceName}.${task.functionName}' has been attempted ${task.countExecutionAttempted} times (max: ${task.maxExecutionAttempts})`;
      throw new Error(error);
    }
  }

  /**
   * Execute a task
   * @param {Object} task - Task object with serviceName, functionName, params
   * @returns {Promise<Object>} Result object with success, flow, message, data
   */
  async execute(task) {
    // Resolve platform from serviceName
    // Convert "instagramService" -> "instagram"
    task.platform = task.serviceName.toLowerCase();
    if (task.platform.endsWith("service")) task.platform = task.platform.slice(0, -7);

    // Load task definition
    let detailedTask = this._loadTaskDefinition(task);
    // NOTE: Until now detailedTask is only used for validation purpose. In future detailedTask's other properties (defaultValues, rateLimitAction, etc.) will be used as new features are implemented.

    // Validate task structure
    try {
      this.validateTask(detailedTask);
    } catch (error) {
      return {
        success: false,
        flow: "waitForUserInteraction",
        message: `Error => ${error.message}`,
        error: error,
      };
    }

    const { serviceName, functionName, params = {} } = detailedTask;

    // Increment execution attempt counter BEFORE execution
    task.countExecutionAttempted = (task.countExecutionAttempted || 0) + 1;

    console.log(
      `[TaskExecutor] Task '${task.serviceName}.${task.functionName}' attempt ${task.countExecutionAttempted} of ${task.maxExecutionAttempts === 0 ? "unlimited" : task.maxExecutionAttempts}`,
    );

    // Emit task started event
    this.emit("taskStarted", { serviceName, functionName, attemptNumber: task.countExecutionAttempted });

    let service;
    try {
      service = await this.serviceFactory.getService(task.platform);
    } catch (error) {
      const errorMsg = `Failed to load service '${serviceName}': ${error.message}`;
      this.emit("taskFailed", { taskId: id, error: errorMsg });
      return {
        success: false,
        flow: "abort",
        message: errorMsg,
        error: errorMsg,
      };
    }

    // Check if action exists on service
    if (typeof service[functionName] !== "function") {
      const error = `Function / Method '${functionName}' not found on service '${serviceName}'`;
      this.emit("taskFailed", { taskId: id, error });
      return {
        success: false,
        flow: "abort",
        message: error,
        error,
      };
    }

    // Execute the action
    try {
      const startTime = Date.now();
      const result = await service[functionName](params);
      const duration = Date.now() - startTime;

      // Emit task completed event
      this.emit("taskCompleted", {
        serviceName,
        functionName,
        duration,
        result,
      });

      // Handle no return (undefined) from service
      if (result === undefined) {
        const errorMsg = `Service '${serviceName}.${functionName}' returned nothing (undefined).`;
        console.error(`[TaskExecutor] ${errorMsg}`);
        return {
          success: false,
          flow: "waitForUserInteraction",
          message: errorMsg,
          data: undefined,
        };
      }

      // NOTE: Case 1 - If result have success = false then it must have flow defined as well and in that case we return as it is.
      // In all other cases by default we assume success and return flow as 'next'.
      if (result && typeof result === "object" && result.flow) {
        return {
          success: result.success !== false,
          ...result,
        };
      }

      // Default success response
      return {
        success: true,
        flow: "next",
        message: `Successfully executed ${serviceName}.${functionName}`,
        data: result,
      };
    } catch (error) {
      this.emit("taskFailed", {
        taskId: id,
        serviceName,
        functionName,
        error: error.message,
      });

      return {
        success: false,
        flow: "abort",
        message: `Error executing ${serviceName}.${functionName}: ${error.message}`,
        error: error.message,
        stack: error.stack,
      };
    }
  }
}

module.exports = TaskExecutor;
