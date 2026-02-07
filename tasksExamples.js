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
  },
  {
    serviceName: "instagramService",
    functionName: "logout",
    params: {},
    metadata: {
      name: "Logout",
      description: "Log out from Instagram",
    },
  },
];

module.exports = tasks;
