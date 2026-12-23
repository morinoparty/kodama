type Value = string | number | null | undefined;

const collator = new Intl.Collator("ja", { numeric: true });

/** 検索語をすべて含む行だけを残し、指定の列で並べ替える。値の無い行は常に最後 */
export const selectRows = <T>(
    rows: readonly T[],
    columns: readonly { readonly value?: (row: T) => Value }[],
    query: string,
    sort?: { readonly index: number; readonly desc: boolean },
): readonly T[] => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = words.length
        ? rows.filter((row) => {
              const text = columns
                  .map((column) => column.value?.(row) ?? "")
                  .join("\n")
                  .toLowerCase();
              return words.every((word) => text.includes(word));
          })
        : rows;

    const value = sort && columns[sort.index]?.value;
    if (!value) return found;

    const isEmpty = (v: Value) => v === null || v === undefined || v === "";
    return [...found].sort((left, right) => {
        const a = value(left);
        const b = value(right);
        if (isEmpty(a) || isEmpty(b))
            return Number(isEmpty(a)) - Number(isEmpty(b));
        const order =
            typeof a === "number" && typeof b === "number"
                ? a - b
                : collator.compare(String(a), String(b));
        return sort.desc ? -order : order;
    });
};
