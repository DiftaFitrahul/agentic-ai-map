
const controller = new AbortController();

const ticks = new ReadableStream<string>({
  async pull(stream) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    console.log("server: made a tick");
    stream.enqueue("tick");
  },
  cancel: (reason) => console.log("server: cancelled:", reason),
});

setTimeout(() => controller.abort("user pressed Stop"), 950);

const reader = ticks.getReader();
controller.signal.addEventListener("abort", () => reader.cancel(controller.signal.reason));

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  console.log("browser: got", value);
}
console.log("browser: finished");