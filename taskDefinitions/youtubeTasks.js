/**
 * YouTube Task Definitions
 * Based on DevelopmentPhases.md Phase 6 requirements
 *
 * Task definition format follows finalFlow.md specifications:
 * - serviceMethod: Maps to YouTubeService method names
 * - requiredParameters: Required arguments for the task
 * - optionalParameters: Optional arguments with defaults
 * - preconditions: Array of conditions that must be met
 * - postconditions: Array of conditions to verify after execution
 * - rateLimitAction: Rate limiting category (for Phase 4B)
 */

module.exports = {
  /**
   * Subscribe to a YouTube channel
   * Network building task
   */
  subscribeChannel: {
    description: "Subscribe to a YouTube channel",
    serviceMethod: "subscribeChannel",
    requiredParameters: ["channelName"],
    optionalParameters: ["checkIfAlreadySubscribed"],
    defaultValues: {
      checkIfAlreadySubscribed: true,
    },
    preconditions: [
      {
        type: "url",
        contains: "youtube.com",
        description: "Must be on YouTube domain",
      },
    ],
    postconditions: [],
    rateLimitAction: "subscriptions",
    estimatedDuration: 5000,
    priority: 3,
  },

  /**
   * Like a random video from a channel
   * Network building task
   */
  likeRandomVideo: {
    description: "Like a random video from a YouTube channel",
    serviceMethod: "likeRandomVideo",
    requiredParameters: ["channelName"],
    optionalParameters: ["maxVideosToCheck", "skipIfAlreadyLiked"],
    defaultValues: {
      maxVideosToCheck: 5,
      skipIfAlreadyLiked: true,
    },
    preconditions: [
      {
        type: "url",
        contains: "youtube.com",
      },
    ],
    postconditions: [],
    rateLimitAction: "likes",
    estimatedDuration: 4000,
    priority: 4,
  },

  /**
   * Like a specific YouTube video
   */
  likeVideo: {
    description: "Like a specific YouTube video",
    serviceMethod: "likeVideo",
    requiredParameters: ["videoUrl"],
    optionalParameters: ["waitTimeSec"],
    defaultValues: { waitTimeSec: 2 },
    preconditions: [
      { type: "url", contains: "youtube.com" },
    ],
    postconditions: [],
    rateLimitAction: "likes",
    priority: 3,
  },

  /**
   * Navigate to YouTube login page
   */
  navigateToLogin: {
    description: "Navigate to YouTube login page",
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
   * Perform YouTube login with credentials
   */
  performLogin: {
    description: "Navigate to Home / Base URL, Check for Login status, Fill and submit YouTube login form",
    serviceMethod: "performLogin",
    requiredParameters: ["email", "password"],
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
        description: "Verify successful login (redirect to home or profile)",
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
    description: "Check if user is currently logged into YouTube",
    serviceMethod: "verifyLogin",
    requiredParameters: [],
    optionalParameters: ["redirectToHome"],
    defaultValues: {
      redirectToHome: false,
    },
    preconditions: [
      {
        type: "url",
        contains: "youtube.com",
        description: "Must be on YouTube domain",
      },
    ],
    postconditions: [],
    rateLimitAction: null,
    estimatedDuration: 2000,
    priority: 2,
  },

  /**
   * Comment on a video
   */
  commentOnVideo: {
    description: "Post a comment on a YouTube video",
    serviceMethod: "commentOnVideo",
    requiredParameters: ["videoUrl", "comment"],
    optionalParameters: ["waitTimeSec"],
    defaultValues: { waitTimeSec: 3 },
    preconditions: [
      { type: "url", contains: "youtube.com" },
    ],
    postconditions: [],
    rateLimitAction: "comments",
    priority: 4,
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
