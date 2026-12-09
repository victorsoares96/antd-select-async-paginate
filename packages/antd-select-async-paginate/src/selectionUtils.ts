// Shared by mergeSelectedOnTop / showNoMoreOptionsPlaceholder (withAsyncPaginate.tsx)
// and createSelectAllOption.ts — a single place to fix grouped-options
// bail-out and selected-value lookup behavior for all three.

export function isGroupedOptions<OptionType>(
	options: ReadonlyArray<OptionType | { options: readonly OptionType[] }>,
): boolean {
	return options.some(
		(option) => option && typeof option === "object" && "options" in option,
	);
}

export function buildSelectedValuesSet<OptionType>(
	value: OptionType | readonly OptionType[] | null | undefined,
	valueFieldName: string,
): Set<unknown> {
	const selected = value == null ? [] : Array.isArray(value) ? value : [value];

	return new Set(
		selected.map(
			(option) => (option as Record<string, unknown>)[valueFieldName],
		),
	);
}

export function everyOptionSelected<OptionType>(
	options: ReadonlyArray<OptionType>,
	selectedValues: Set<unknown>,
	valueFieldName: string,
): boolean {
	if (options.length === 0) {
		return false;
	}

	return options.every((option) =>
		selectedValues.has((option as Record<string, unknown>)[valueFieldName]),
	);
}

// antd builds onChange's options from the loaded options only: a selected value
// that isn't in the loaded page (e.g. paginated away) comes back as `{}`.
// The raw values (1st onChange argument) stay aligned index by index with the
// options, so recover each missing option from the current `value` prop.
export function restoreSelectedOptions<OptionType>(
	rawValue: unknown,
	option: OptionType | readonly OptionType[] | null | undefined,
	value: OptionType | readonly OptionType[] | null | undefined,
	valueFieldName: string,
): OptionType | readonly OptionType[] | null | undefined {
	if (!Array.isArray(option) || !Array.isArray(rawValue)) {
		return option;
	}

	const selected = value == null ? [] : Array.isArray(value) ? value : [value];

	if (selected.length === 0) {
		return option;
	}

	const selectedByValue = new Map<unknown, OptionType>(
		selected.map((item) => [
			(item as Record<string, unknown>)[valueFieldName],
			item,
		]),
	);

	return option.map((item: OptionType, index: number) => {
		if (
			item &&
			(item as Record<string, unknown>)[valueFieldName] !== undefined
		) {
			return item;
		}

		const raw = rawValue[index];
		const rawKey =
			raw && typeof raw === "object"
				? (raw as Record<string, unknown>).value
				: raw;

		return selectedByValue.get(rawKey) ?? item;
	});
}

// Removes selected options from the list handed to antd (hideSelectedOptions).
// Grouped options are filtered inside each group, and groups left empty are
// dropped. Safe because restoreSelectedOptions rebuilds, from the `value`
// prop, the selected options antd no longer finds in `options`.
export function removeSelectedOptions(
	options: readonly unknown[],
	selectedValues: Set<unknown>,
	valueFieldName: string,
): unknown[] {
	if (selectedValues.size === 0) {
		return options as unknown[];
	}

	const isSelected = (option: unknown) =>
		selectedValues.has((option as Record<string, unknown>)[valueFieldName]);

	return options.flatMap((option) => {
		if (option && typeof option === "object" && "options" in option) {
			const group = option as { options: readonly unknown[] };
			const groupOptions = group.options.filter((item) => !isSelected(item));

			return groupOptions.length > 0
				? [{ ...group, options: groupOptions }]
				: [];
		}

		return isSelected(option) ? [] : [option];
	});
}
