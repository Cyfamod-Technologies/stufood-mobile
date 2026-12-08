// A screen opened into this stack before it was ever visited (a push from
// another tab) keeps the first screen underneath it to go back to.
export const unstable_settings = { initialRouteName: "index" };

export { PlainStack as default } from "~/components/plain-stack";
