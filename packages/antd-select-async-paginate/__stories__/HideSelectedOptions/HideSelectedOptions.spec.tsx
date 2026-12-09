import { userEvent } from "@vitest/browser/context";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import type { GroupBase, LoadOptions } from "../../src";
import {
	getAllOptions,
	getMenuOption,
	getMultipleValue,
	openMenu,
	type,
} from "../testUtils";
import { HideSelectedOptions } from "./HideSelectedOptions";

type OptionType = { value: number; label: string };

const sixOptionsPagedByThree: OptionType[] = Array.from(
	{ length: 6 },
	(_, index) => ({
		value: index + 1,
		label: `Option ${index + 1}`,
	}),
);

const threePerPage: LoadOptions<
	OptionType,
	GroupBase<OptionType>,
	unknown
> = async (_search, prevOptions) => {
	const slice = sixOptionsPagedByThree.slice(
		prevOptions.length,
		prevOptions.length + 3,
	);

	return {
		options: slice,
		hasMore: prevOptions.length + slice.length < sixOptionsPagedByThree.length,
	};
};

describe("HideSelectedOptions", () => {
	test("hides each option from the menu as it gets selected, without removing it from the value", async () => {
		const screen = render(<HideSelectedOptions loadOptions={threePerPage} />);

		await openMenu(screen);

		await expect.element(getMenuOption(screen, "Option 1")).toBeInTheDocument();

		await getMenuOption(screen, "Option 1").click();

		await expect
			.element(getMenuOption(screen, "Option 1"))
			.not.toBeInTheDocument();

		expect(getMultipleValue(screen)).toEqual(["Option 1"]);
	});

	test("auto-loads the next page once every option from the current page is selected", async () => {
		const screen = render(<HideSelectedOptions loadOptions={threePerPage} />);

		await openMenu(screen);

		await expect.element(getMenuOption(screen, "Option 3")).toBeInTheDocument();

		await getMenuOption(screen, "Option 1").click();
		await getMenuOption(screen, "Option 2").click();
		await getMenuOption(screen, "Option 3").click();

		// Page 2 should auto-load even without a manual scroll event: hiding
		// every option from page 1 collapses the scrollable area, so a real
		// scroll event would never fire on its own.
		await expect.element(getMenuOption(screen, "Option 4")).toBeInTheDocument();

		expect(getMultipleValue(screen)).toEqual([
			"Option 1",
			"Option 2",
			"Option 3",
		]);
	});

	test("auto-loads the next page as soon as hiding selected options removes the scrollbar", async () => {
		// listHeight fits ~2 rows, so page 1 (3 options) overflows and is
		// scrollable on open — no auto-load yet. Hiding a single selected
		// option drops the visible list below that height, killing the
		// scrollbar: from here no real scroll event can ever fire again, so
		// the next page has to be loaded even though options 2 and 3 are
		// still unselected.
		const screen = render(
			<HideSelectedOptions loadOptions={threePerPage} listHeight={70} />,
		);

		await openMenu(screen);

		await expect.element(getMenuOption(screen, "Option 3")).toBeInTheDocument();
		expect(getMenuOption(screen, "Option 4").query()).toBeNull();

		await getMenuOption(screen, "Option 1").click();

		await expect.element(getMenuOption(screen, "Option 4")).toBeInTheDocument();

		expect(getMultipleValue(screen)).toEqual(["Option 1"]);
	});

	test("shows a placeholder once every loaded option is selected and there's nothing left to load", async () => {
		const screen = render(<HideSelectedOptions loadOptions={threePerPage} />);

		await openMenu(screen);

		await getMenuOption(screen, "Option 1").click();
		await getMenuOption(screen, "Option 2").click();
		await getMenuOption(screen, "Option 3").click();

		await expect.element(getMenuOption(screen, "Option 4")).toBeInTheDocument();

		await getMenuOption(screen, "Option 4").click();
		await getMenuOption(screen, "Option 5").click();
		await getMenuOption(screen, "Option 6").click();

		await expect
			.element(screen.getByText("No more options available"))
			.toBeInTheDocument();
	});

	test("removes selected options from the menu instead of hiding them", async () => {
		const screen = render(<HideSelectedOptions loadOptions={threePerPage} />);

		await openMenu(screen);

		await getMenuOption(screen, "Option 1").click();

		await expect.element(getMenuOption(screen, "Option 2")).toBeInTheDocument();
		expect(
			screen.baseElement.querySelector(".ant-select-item-option-selected"),
		).toBeNull();
		expect(
			getAllOptions(screen)
				.all()
				.map((option) => option.element().textContent),
		).not.toContain("Option 1");
	});

	test("Enter after a search selects the first visible result instead of toggling a selected one", async () => {
		const screen = render(<HideSelectedOptions />);

		await openMenu(screen);

		await getMenuOption(screen, "Option 2").click();
		await type(screen, "Option 2");

		await expect
			.element(getMenuOption(screen, "Option 20"))
			.toBeInTheDocument();

		await userEvent.keyboard("{Enter}");

		await expect
			.poll(() => getMultipleValue(screen))
			.toEqual(["Option 2", "Option 20"]);
	});
});
