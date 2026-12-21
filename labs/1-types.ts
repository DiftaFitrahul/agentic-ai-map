export {}

type UserId = string;
type ChatId = string;
const openChat = (chatId: ChatId) => chatId;
const userId: UserId = "userIdnya apa";
console.log("1:",openChat(userId));

type Order = {total: number};
const order = JSON.parse('{"total":"12"}') as Order;
console.log("2:", order.total + 1);

type Load = { kind: "loading"} | {kind: "ready"; items: string[]};
const count = (s: Load) => (s.kind == "ready" ? s.items.length : 0);
console.log("3: ", count({kind: "ready", items: ["a"]}));

const limit: number | undefined = 0;
console.log("4:", limit || 50, limit ?? 50);
