// Retired. The old design drew soft peach corner circles behind every screen;
// the Stufood design keeps screens pure white and never tinted (docs/design-
// system.md). The component is kept as a no-op so the root layouts and
// PlainStack keep compiling; delete it together with its imports once nothing
// else references it.
export function Backdrop() {
  return null;
}
