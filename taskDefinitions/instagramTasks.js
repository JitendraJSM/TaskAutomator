/**
 * Instagram Task Definitions for Phase 3A
 * Based on DevelopmentPhases.md Phase 3A requirements - Login tasks only
 *
 * Task definition format follows finalFlow.md specifications:
 * - serviceMethod: Maps to InstagramService method names
 * - requiredParameters: Required arguments for the task
 * - optionalParameters: Optional arguments with defaults
 * - preconditions: Array of conditions that must be met
 * - postconditions: Array of conditions to verify after execution
 * - rateLimitAction: Rate limiting category (for Phase 4B)
 */

module.exports = {
  /**
   * Navigate to Instagram login page
   * Phase 3A: Basic navigation task
   */
  navigateToLogin: {
    description: "Navigate to Instagram login page",
    serviceMethod: "navigateToLogin", // Maps to InstagramService.navigateToLogin
    requiredParameters: [], // No required parameters for navigation
    optionalParameters: ["waitTimeout"],
    defaultValues: {
      waitTimeout: 30000, // 30 seconds default timeout
    },
    preconditions: [], // No preconditions for initial navigation
    postconditions: [
      {
        type: "function",
        name: "verifyLoginPageLoaded",
        description: "Verify that login page is loaded and ready",
      },
    ],
    rateLimitAction: null, // Navigation doesn't count against rate limits
    estimatedDuration: 5000, // 5 seconds estimated
    priority: 1, // High priority (login is essential)
  },

  /**
   * Perform Instagram login with credentials
   * Phase 3B: Login automation task
   */
  performLogin: {
    description: "Navigate to Home / Base URL, Check for Login status, Fill and submit Instagram login form",
    requiredParameters: ["username", "password"],
    optionalParameters: ["waitAfterLogin", "skipIfAlreadyLoggedIn"],
    defaultValues: {
      waitAfterLogin: 3000, // 3 seconds wait after login
      skipIfAlreadyLoggedIn: true, // Skip login if already authenticated
    },
    maxExecutionAttempts: 3, // Allow up to 3 login attempts
    rateLimitAction: "login", // Count login attempts (for security)
    estimatedDuration: 8000, // 8 seconds estimated
    priority: 1, // High priority (login is essential)
    retryCount: 2, // Allow 2 retries for login failures
  },

  /**
   * Verify current login status
   * Phase 3A: Simple verification task
   */
  verifyLogin: {
    description: "Check if user is currently logged into Instagram",
    serviceMethod: "verifyLogin", // Maps to InstagramService.verifyLogin
    requiredParameters: [],
    optionalParameters: ["redirectToFeed"],
    defaultValues: {
      redirectToFeed: false, // Don't redirect by default, just verify
    },
    preconditions: [
      {
        type: "url",
        contains: "instagram.com",
        description: "Must be on Instagram domain",
      },
    ],
    postconditions: [], // Verification doesn't have postconditions
    rateLimitAction: null, // Verification doesn't count against rate limits
    estimatedDuration: 2000, // 2 seconds estimated
    priority: 2, // Medium priority (useful for checking status)
  },

  // Phase 4A: Content interaction tasks
  likePost: {
    description: "Like a specific Instagram post",
    serviceMethod: "likePost",
    requiredParameters: ["postUrl"],
    optionalParameters: ["waitTimeSec"],
    defaultValues: { waitTimeSec: 2 },
    preconditions: [{ type: "url", contains: "instagram.com" }],
    postconditions: [],
    rateLimitAction: null,
    priority: 3,
  },
  followUser: {
    description: "Follow an Instagram user",
    serviceMethod: "followUser",
    requiredParameters: ["username"],
    optionalParameters: ["checkIfAlreadyFollowing"],
    defaultValues: { checkIfAlreadyFollowing: true },
    preconditions: [],
    postconditions: [],
    rateLimitAction: null,
    priority: 3,
  },

  // Network building tasks
  likeRandomPost: {
    description: "Like a random post from a user's profile",
    serviceMethod: "likeRandomPost",
    requiredParameters: ["username"],
    optionalParameters: ["maxPostsToCheck", "skipIfAlreadyLiked"],
    defaultValues: {
      maxPostsToCheck: 5,
      skipIfAlreadyLiked: true,
    },
    preconditions: [{ type: "url", contains: "instagram.com" }],
    postconditions: [],
    rateLimitAction: null,
    priority: 4,
  },

  // ========== PHASE 3 SCRAPING TASKS ==========
  // Based on ScrapingArchitecture_Design.md Phase 3

  /**
   * Get followers list for a target user
   * Phase 3: Scraping task
   */
  getFollowersList: {
    description: "Scrape list of followers from an Instagram profile",
    serviceMethod: "getFollowersList",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["maxFollowers", "saveData"],
    defaultValues: {
      maxFollowers: 1000,
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapeFollowers", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "followersCount", minValue: 0, description: "Verify followers were collected" }],
    rateLimitAction: "scrapeFollowers",
    estimatedDuration: 30000, // 30 seconds for ~100 followers
    priority: 3,
    cooldown: 3600, // 1 hour cooldown
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  /**
   * Get following list for a target user
   * Phase 3: Scraping task
   */
  getFollowingList: {
    description: "Scrape list of following from an Instagram profile",
    serviceMethod: "getFollowingList",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["maxFollowing", "saveData"],
    defaultValues: {
      maxFollowing: 1000,
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapeFollowing", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "followingCount", minValue: 0, description: "Verify following were collected" }],
    rateLimitAction: "scrapeFollowing",
    estimatedDuration: 30000, // 30 seconds for ~100 following
    priority: 3,
    cooldown: 3600, // 1 hour cooldown
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  /**
   * Get profile metadata for a target user
   * Phase 3: Scraping task
   */
  getProfileMetadata: {
    description: "Scrape profile metadata (posts count, followers count, bio, etc.) from Instagram profile",
    serviceMethod: "getProfileMetadata",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["saveData"],
    defaultValues: {
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapeProfileMetadata", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "metadata", required: true, description: "Verify metadata was collected" }],
    rateLimitAction: "scrapeProfileMetadata",
    estimatedDuration: 5000, // 5 seconds
    priority: 3,
    cooldown: 1800, // 30 minutes cooldown
    preconditionFailureAction: {
      type: "function",
      target: "page", // execute on enhanced page
      // name: "navigateTo",
      name: "performLogin",
      args: ["https://www.instagram.com"],
      // Optional hints for orchestrator (if supported):
      recheck: true, // re-validate preconditions after remediation
      onStillFail: "skip", // if still failing, fallback behavior
    },
    postconditionFailureAction: "warn",
  },

  /**
   * Scrape posts metadata from a target user's profile
   * Phase 3: Scraping task
   */
  scrapePostsMetadata: {
    description: "Scrape posts metadata (URLs, likes count, etc.) from Instagram profile grid",
    serviceMethod: "scrapePostsMetadata",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["maxPosts", "saveData"],
    defaultValues: {
      maxPosts: 50,
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapePosts", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "postsCount", minValue: 0, description: "Verify posts were collected" }],
    rateLimitAction: "scrapePosts",
    estimatedDuration: 20000, // 20 seconds for ~50 posts
    priority: 3,
    cooldown: 3600, // 1 hour cooldown
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  // ========== PHASE 4 MEDIA DOWNLOAD TASKS ==========

  /**
   * Download media from a specific Instagram post
   */
  downloadPostMedia: {
    description: "Download images/videos from an Instagram post",
    serviceMethod: "downloadPostMedia",
    requiredParameters: ["postUrl"],
    optionalParameters: ["saveDirectory", "mediaTypes"],
    defaultValues: {
      mediaTypes: ["image", "video"],
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "downloadMedia", description: "Check media download rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "filesDownloaded", minValue: 0, description: "Verify downloads attempted" }],
    rateLimitAction: "downloadMedia",
    estimatedDuration: 15000,
    priority: 3,
    cooldown: 600, // 10 minutes
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  /**
   * Download Instagram stories for a user
   */
  downloadStories: {
    description: "Download Instagram stories for a user",
    serviceMethod: "downloadStories",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["saveDirectory", "mediaTypes"],
    defaultValues: {
      mediaTypes: ["image", "video"],
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "downloadStory", description: "Check story download rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "filesDownloaded", minValue: 0, description: "Verify downloads attempted" }],
    rateLimitAction: "downloadStory",
    estimatedDuration: 20000,
    priority: 3,
    cooldown: 1800, // 30 minutes
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  /**
   * Download Instagram highlights for a user (optionally a single named highlight)
   */
  downloadHighlights: {
    description: "Download Instagram story highlights for a user",
    serviceMethod: "downloadHighlights",
    requiredParameters: ["targetUsername"],
    optionalParameters: ["highlightName", "saveDirectory", "mediaTypes"],
    defaultValues: {
      mediaTypes: ["image", "video"],
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "downloadHighlight", description: "Check highlight download rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "totalFiles", minValue: 0, description: "Verify downloads attempted" }],
    rateLimitAction: "downloadHighlight",
    estimatedDuration: 30000,
    priority: 3,
    cooldown: 1800, // 30 minutes
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  // ========== PHASE 5 ADVANCED SCRAPING TASKS ==========

  /**
   * Get list of likers on a post
   */
  getPostLikers: {
    description: "Scrape list of users who liked a specific Instagram post",
    serviceMethod: "getPostLikers",
    requiredParameters: ["postUrl"],
    optionalParameters: ["maxLikers", "saveData"],
    defaultValues: {
      maxLikers: 1000,
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapeLikers", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "likersCount", minValue: 0, description: "Verify likers were collected" }],
    rateLimitAction: "scrapeLikers",
    estimatedDuration: 25000,
    priority: 3,
    cooldown: 1800,
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
  },

  /**
   * Get list of commenters on a post
   */
  getPostCommenters: {
    description: "Scrape list of comments (username + text) from a specific Instagram post",
    serviceMethod: "getPostCommenters",
    requiredParameters: ["postUrl"],
    optionalParameters: ["maxComments", "saveData"],
    defaultValues: {
      maxComments: 500,
      saveData: true,
    },
    preconditions: [
      { type: "url", contains: "instagram.com", description: "Must be on Instagram" },
      { type: "rateLimitCheck", action: "scrapeCommenters", description: "Check scraping rate limit" },
    ],
    postconditions: [{ type: "dataValidation", field: "commentsCount", minValue: 0, description: "Verify comments were collected" }],
    rateLimitAction: "scrapeCommenters",
    estimatedDuration: 25000,
    priority: 3,
    cooldown: 1800,
    preconditionFailureAction: "skip",
    postconditionFailureAction: "warn",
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
  return Object.keys(module.exports);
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
