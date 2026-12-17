// Auth screens draw their own chrome (back button, blobs), so no native header.
import { PlainStack } from "~/components/plain-stack";

// Single-task forms: narrow centred column on tablets.
export default function Layout() {
  return <PlainStack size="form" />;
}
