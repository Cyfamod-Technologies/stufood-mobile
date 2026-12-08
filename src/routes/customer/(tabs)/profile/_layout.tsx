// A pushed screen opened into a stack that was never visited (the Cart button
// from another tab) keeps this tab's first screen underneath it to go back to.
export const unstable_settings = { initialRouteName: "index" };

export { PlainStack as default } from "~/components/plain-stack";
