import type { CategoryNode } from "~/features/seller-products/types";

function node(
  id: number,
  name: string,
  parent: CategoryNode | null,
): CategoryNode {
  const created: CategoryNode = {
    id,
    parent_id: parent?.id ?? 0,
    level: parent ? parent.level + 1 : 0,
    name,
    child: [],
  };
  parent?.child.push(created);
  return created;
}

function build(): CategoryNode[] {
  const roots: CategoryNode[] = [];
  const root = (id: number, name: string) => {
    const created = node(id, name, null);
    roots.push(created);
    return created;
  };

  const food = root(5, "Food & drinks");
  node(51, "Rice dishes", food);
  node(52, "Soups & swallow", food);
  node(53, "Grills & suya", food);
  node(54, "Snacks & pastries", food);
  node(55, "Drinks & smoothies", food);

  return roots;
}

/** Category tree of GET /seller/products/categories. */
export const CATEGORY_TREE: CategoryNode[] = build();

function flat(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((n) => [n, ...flat(n.child)]);
}

export function categoryName(id: number): string {
  return flat(CATEGORY_TREE).find((n) => n.id === id)?.name ?? "Uncategorised";
}
