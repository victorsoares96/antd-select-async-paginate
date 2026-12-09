import { describe, expect, test } from "vitest";
import {
	removeSelectedOptions,
	restoreSelectedOptions,
} from "./selectionUtils";

type OptionType = { value: string; label: string; extra?: string };

const alan: OptionType = { value: "1", label: "Alan" };
const renata: OptionType = { value: "2", label: "Renata", extra: "loaded" };

describe("restoreSelectedOptions", () => {
	test("restores a selected option that antd sent as {} because it is not in the loaded options", () => {
		const result = restoreSelectedOptions(
			["1", "2"],
			[{} as OptionType, renata],
			[alan],
			"value",
		);

		expect(result).toEqual([alan, renata]);
	});

	test("keeps options that antd resolved from the loaded options", () => {
		const loadedAlan = { ...alan, extra: "loaded" };

		const result = restoreSelectedOptions(
			["1", "2"],
			[loadedAlan, renata],
			[alan],
			"value",
		);

		expect(result).toEqual([loadedAlan, renata]);
	});

	test("matches on a custom value field name", () => {
		const selected = { id: "1", name: "Alan" };
		const loaded = { id: "2", name: "Renata" };

		const result = restoreSelectedOptions(
			["1", "2"],
			[{}, loaded],
			[selected],
			"id",
		);

		expect(result).toEqual([selected, loaded]);
	});

	test("reads the key from labeled raw values (labelInValue)", () => {
		const result = restoreSelectedOptions(
			[
				{ value: "1", label: "Alan" },
				{ value: "2", label: "Renata" },
			],
			[{} as OptionType, renata],
			[alan],
			"value",
		);

		expect(result).toEqual([alan, renata]);
	});

	test("leaves {} untouched when the raw value is not in the current value", () => {
		const result = restoreSelectedOptions(
			["9"],
			[{} as OptionType],
			[alan],
			"value",
		);

		expect(result).toEqual([{}]);
	});

	test("returns single-mode options as they are", () => {
		expect(restoreSelectedOptions("2", renata, alan, "value")).toBe(renata);
		expect(restoreSelectedOptions(undefined, undefined, alan, "value")).toBe(
			undefined,
		);
	});

	test("returns the options as they are when nothing was selected before", () => {
		const options = [renata];

		expect(restoreSelectedOptions(["2"], options, [], "value")).toBe(options);
		expect(restoreSelectedOptions(["2"], options, null, "value")).toBe(options);
	});
});

describe("removeSelectedOptions", () => {
	test("removes selected options from a flat list", () => {
		const result = removeSelectedOptions(
			[alan, renata],
			new Set(["1"]),
			"value",
		);

		expect(result).toEqual([renata]);
	});

	test("returns the same list when nothing is selected", () => {
		const options = [alan, renata];

		expect(removeSelectedOptions(options, new Set(), "value")).toBe(options);
	});

	test("filters inside groups and drops groups left empty", () => {
		const result = removeSelectedOptions(
			[
				{ label: "A", options: [alan] },
				{ label: "B", options: [alan, renata] },
			],
			new Set(["1"]),
			"value",
		);

		expect(result).toEqual([{ label: "B", options: [renata] }]);
	});

	test("matches on a custom value field name", () => {
		const result = removeSelectedOptions(
			[
				{ id: "1", name: "Alan" },
				{ id: "2", name: "Renata" },
			],
			new Set(["2"]),
			"id",
		);

		expect(result).toEqual([{ id: "1", name: "Alan" }]);
	});
});
