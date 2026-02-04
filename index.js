const FlowController = require("./Controller/FlowController.js");
const tasks = require("./tasksExamples.js");

async function main() {
  const flowController = new FlowController();
  flowController.initialize(tasks);
  await flowController.start();
}

main();
