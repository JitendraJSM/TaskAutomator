class InstagramService {
  async initialize() {
    console.log("InstagramService initialized");
  }

  async cleanup() {
    console.log("InstagramService cleanup");
  }

  async performLogin(params) {
    console.log("Logging in with", params);
    // case 1: when return { success: true } then success: true, flow: "next"
    // case 2: when no return statement then success: true, flow: "next"
    // case 3: when return { success: true, flow:"skip" } then success: true, flow: "skip"
    // if (params.skipIfAlreadyLoggedIn) {
    //   return { success: true, flow: "skip" };
    // }
    // case 5: when return { success: false, flow:"retry" } then success: false, flow: "retry"
    if (params.username == "demo_user") {
      return { success: false, flow: "retry" };
    }

    // case 4: when return { success: false } then success: false, flow: "abort"
    // case 6: when return { success: false, flow:"next" } then success: false, flow: "next"
  }

  async getStats(params) {
    console.log("Getting stats", params);
    return { followers: 1000, posts: 50 };
  }

  async post(params) {
    console.log("Posting", params);
    return { success: true, postId: "123" };
  }

  async logout() {
    console.log("Logging out");
    return { success: true };
  }
}

module.exports = InstagramService;
