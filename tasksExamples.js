const tasks = [
  {
    serviceName: "instagramService",
    functionName: "performLogin",
    params: {
      username: "demo_user",
      password: "demo_password",
    },
  },
  {
    serviceName: "instagramService",
    functionName: "getStats",
    params: {
      checkFollowers: true, // This will trigger dynamic task insertion if followers < 2000
    },
    metadata: {
      name: "Get Account Stats",
      description: "Retrieve follower and post statistics",
    },
    maxExecutionAttempts: 2, // Allow up to 2 stat retrieval attempts
  },
  {
    serviceName: "mediaEditorService",
    functionName: "cropImage",
    params: {
      imagePath: "/images/photo.jpg",
      width: 1080,
      height: 1080,
    },
    metadata: {
      name: "Crop Image",
      description: "Crop image to square format",
    },
    maxExecutionAttempts: 2, // Allow up to 2 crop attempts
  },
  {
    serviceName: "mediaEditorService",
    functionName: "addFilter",
    params: {
      imagePath: "/images/photo_cropped.jpg",
      filterType: "vintage",
    },
    metadata: {
      name: "Add Filter",
      description: "Apply vintage filter to image",
    },
    maxExecutionAttempts: 2, // Allow up to 2 filter attempts
  },
  {
    serviceName: "mediaEditorService",
    functionName: "resizeImage",
    params: {
      imagePath: "/images/photo_vintage.jpg",
      scale: 0.8,
    },
    metadata: {
      name: "Resize Image",
      description: "Resize image (may retry if fails)",
    },
    maxExecutionAttempts: 3, // Allow up to 3 resize attempts (prone to failure)
  },
  {
    serviceName: "instagramService",
    functionName: "post",
    params: {
      caption: "Check out my awesome post! 🎉",
      imagePath: "/images/photo_final.jpg",
    },
    metadata: {
      name: "Post to Instagram",
      description: "Publish the edited image",
    },
    maxExecutionAttempts: 2, // Allow up to 2 post attempts
  },
  {
    serviceName: "instagramService",
    functionName: "logout",
    params: {},
    metadata: {
      name: "Logout",
      description: "Log out from Instagram",
    },
    maxExecutionAttempts: 1, // Single logout attempt
  },
];

module.exports = tasks;
