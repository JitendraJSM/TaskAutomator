/**
 * Facebook Task Definitions
 * Based on DevelopmentPhases.md Phase 6 requirements
 *
 * Task definition format follows finalFlow.md specifications:
 * - serviceMethod: Maps to FacebookService method names
 * - requiredParameters: Required arguments for the task
 * - optionalParameters: Optional arguments with defaults
 * - preconditions: Array of conditions that must be met
 * - postconditions: Array of conditions to verify after execution
 * - rateLimitAction: Rate limiting category (for Phase 4B)
 */

module.exports = {
  /**
   * Send friend request to a Facebook user
   * Network building task
   */
  sendFriendRequest: {
    description: "Send friend request to a Facebook user",
    serviceMethod: "sendFriendRequest",
    requiredParameters: ["username"],
    optionalParameters: ["checkIfAlreadyFriends"],
    defaultValues: {
      checkIfAlreadyFriends: true,
    },
    preconditions: [
      {
        type: "url",
        contains: "facebook.com",
        description: "Must be on Facebook domain",
      },
    ],
    postconditions: [],
    rateLimitAction: "friendRequests",
    estimatedDuration: 5000,
    priority: 3,
  },

  /**
   * Like a random post from a user's timeline
   * Network building task
   */
  likeRandomPost: {
    description: "Like a random post from a user's Facebook timeline",
    serviceMethod: "likeRandomPost",
    requiredParameters: ["username"],
    optionalParameters: ["maxPostsToCheck", "skipIfAlreadyLiked"],
    defaultValues: {
      maxPostsToCheck: 5,
      skipIfAlreadyLiked: true,
    },
    preconditions: [
      {
        type: "url",
        contains: "facebook.com",
      },
    ],
    postconditions: [],
    rateLimitAction: "likes",
    estimatedDuration: 4000,
    priority: 4,
  },

  /**
   * Like a specific Facebook post
   */
  likePost: {
    description: "Like a specific Facebook post",
    serviceMethod: "likePost",
    requiredParameters: ["postUrl"],
    optionalParameters: ["waitTimeSec"],
    defaultValues: { waitTimeSec: 2 },
    preconditions: [
      { type: "url", contains: "facebook.com" },
    ],
    postconditions: [],
    rateLimitAction: "likes",
    priority: 3,
  },

  /**
   * Navigate to Facebook login page
   */
  navigateToLogin: {
    description: "Navigate to Facebook login page",
    serviceMethod: "navigateToLogin",
    requiredParameters: [],
    optionalParameters: ["waitTimeout"],
    defaultValues: {
      waitTimeout: 30000,
    },
    preconditions: [],
    postconditions: [
      {
        type: "function",
        name: "verifyLoginPageLoaded",
        description: "Verify that login page is loaded and ready",
      },
    ],
    rateLimitAction: null,
    estimatedDuration: 5000,
    priority: 1,
  },

  /**
   * Perform Facebook login with credentials
   */
  performLogin: {
    description: "Navigate to Home / Base URL, Check for Login status, Fill and submit Facebook login form",
    serviceMethod: "performLogin",
    requiredParameters: ["username", "password"],
    optionalParameters: ["waitAfterLogin", "skipIfAlreadyLoggedIn"],
    defaultValues: {
      waitAfterLogin: 3000,
      skipIfAlreadyLoggedIn: true,
    },
    preconditions: [],
    postconditions: [
      {
        type: "function",
        name: "verifyLoginSuccess",
        description: "Verify successful login (redirect to feed or profile)",
      },
    ],
    rateLimitAction: "login",
    estimatedDuration: 8000,
    priority: 1,
    retryCount: 2,
    preconditionFailureAction: "skip",
    postconditionFailureAction: "retry",
  },

  /**
   * Verify current login status
   */
  verifyLogin: {
    description: "Check if user is currently logged into Facebook",
    serviceMethod: "verifyLogin",
    requiredParameters: [],
    optionalParameters: ["redirectToFeed"],
    defaultValues: {
      redirectToFeed: false,
    },
    preconditions: [
      {
        type: "url",
        contains: "facebook.com",
        description: "Must be on Facebook domain",
      },
    ],
    postconditions: [],
    rateLimitAction: null,
    estimatedDuration: 2000,
    priority: 2,
  },
};

/**
 * Task validation helper
 * Validates that a task definition has all required fields
 */
function validateTaskDefinition(taskName, definition) {
  const required = ["description", "serviceMethod"];
  const missing = required.filter((field) => !definition[field]);

  if (missing.length > 0) {
    throw new Error(`Task definition '${taskName}' missing required fields: ${missing.join(", ")}`);
  }

  return true;
}

/**
 * Get all task names
 * Utility function for task discovery
 */
function getAvailableTasks() {
  return Object.keys(module.exports).filter(key => typeof module.exports[key] === 'object');
}

/**
 * Get task definition with validation
 * Safe way to get task definitions with error checking
 */
function getTaskDefinition(taskName) {
  const definition = module.exports[taskName];
  if (!definition) {
    throw new Error(`Task definition not found: ${taskName}`);
  }

  validateTaskDefinition(taskName, definition);
  return definition;
}

// Export utility functions
module.exports.validateTaskDefinition = validateTaskDefinition;
module.exports.getAvailableTasks = getAvailableTasks;
module.exports.getTaskDefinition = getTaskDefinition;
