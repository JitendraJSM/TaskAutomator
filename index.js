const FlowController = require("./Controller/FlowController.js");
const EventController = require("./Controller/EventController.js");

async function main() {
  const flowController = new FlowController();
  const eventController = new EventController(flowController);
  flowController.initialize();
  await flowController.start();
}

main();
