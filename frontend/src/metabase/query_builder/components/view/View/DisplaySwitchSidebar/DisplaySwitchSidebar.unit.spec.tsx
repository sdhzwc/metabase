import userEvent from "@testing-library/user-event";
import fetchMock from "fetch-mock";

import { createMockEntitiesState } from "__support__/store";
import { renderWithProviders, screen, waitFor } from "__support__/ui";
import { runQuestionQuery } from "metabase/query_builder/actions/querying";
import { getNextRunParameters } from "metabase/query_builder/selectors";
import { useDispatch } from "metabase/redux";
import {
  createMockQueryBuilderState,
  createMockState,
} from "metabase/redux/store/mocks";
import {
  createMockCard,
  createMockDataset,
  createMockNativeDatasetQuery,
  createMockNativeQuery,
  createMockTemplateTag,
  createMockUser,
} from "metabase-types/api/mocks";
import {
  SAMPLE_DB_ID,
  createSampleDatabase,
} from "metabase-types/api/mocks/presets";

import { DisplaySwitchSidebar } from "./DisplaySwitchSidebar";

const CARD_ID = 42;
const USER_ID = 7;
const STORAGE_KEY = `metabase.query-editor.display-switches:${USER_ID}:${CARD_ID}`;

function TestQueryEditor() {
  const dispatch = useDispatch();
  return (
    <>
      <DisplaySwitchSidebar />
      <button
        type="button"
        onClick={() => dispatch(runQuestionQuery({ shouldUpdateUrl: false }))}
      >
        Run query
      </button>
    </>
  );
}

function setup() {
  const card = createMockCard({
    id: CARD_ID,
    dataset_query: createMockNativeDatasetQuery({
      database: SAMPLE_DB_ID,
      native: createMockNativeQuery({
        query:
          "SELECT * FROM orders WHERE state = {{state}} [[AND city = {{city}}]] [[AND zip = {{zip}}]]",
        "template-tags": {
          state: createMockTemplateTag({
            id: "state",
            name: "state",
            "display-name": "State",
            "display-switch": true,
          }),
          city: createMockTemplateTag({
            id: "city",
            name: "city",
            "display-name": "City",
            type: "number",
            default: "8",
            "display-switch": true,
          }),
          zip: createMockTemplateTag({
            id: "zip",
            name: "zip",
            "display-name": "Zip",
            type: "number",
            default: "98101",
            "display-switch": true,
          }),
        },
      }),
    }),
  });
  return renderWithProviders(<TestQueryEditor />, {
    storeInitialState: createMockState({
      currentUser: createMockUser({ id: USER_ID }),
      qb: createMockQueryBuilderState({
        card,
        originalCard: card,
        parameterValues: { state: "WA", city: 9 },
      }),
      entities: createMockEntitiesState({
        databases: [createSampleDatabase()],
      }),
    }),
  });
}

describe("DisplaySwitchSidebar", () => {
  afterEach(() => localStorage.removeItem(STORAGE_KEY));

  it("shows the next panel action when hovering over the toggle", async () => {
    setup();
    const collapse = screen.getByRole("button", {
      name: "Collapse display switches",
    });
    await userEvent.hover(collapse);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Collapse panel",
    );

    await userEvent.click(collapse);
    const expand = screen.getByRole("button", {
      name: "Expand display switches",
    });
    await userEvent.unhover(expand);
    await userEvent.hover(expand);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Expand panel",
    );
  });

  it("counts eligible parameters and keeps selections when filtering or collapsing", async () => {
    const { store } = setup();
    expect(screen.getByText("2 parameters, 0 selected")).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "State" }),
    ).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByRole("textbox", { name: "Search parameters" }),
      "city",
    );
    expect(
      screen.queryByRole("checkbox", { name: "Zip" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: "City" }));
    expect(screen.getByText("2 parameters, 1 selected")).toBeInTheDocument();
    expect(getNextRunParameters(store.getState())).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "state", value: ["WA"] }),
        expect.objectContaining({ id: "city", type: "number/=", value: [1] }),
        expect.objectContaining({ id: "zip", value: null }),
      ]),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Collapse display switches" }),
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Display switches" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Expand display switches" }),
    ).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(
      screen.getByRole("button", { name: "Expand display switches" }),
    );
    expect(screen.getByText("2 parameters, 1 selected")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "City" })).toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: "Select all" }));
    expect(screen.getByText("2 parameters, 2 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("2 parameters, 0 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "City" })).not.toBeChecked();
  });

  it("applies and remembers the selection when running the saved question", async () => {
    const endpoint = `path:/api/card/${CARD_ID}/query`;
    fetchMock.post(endpoint, createMockDataset());
    setup();
    await userEvent.click(screen.getByRole("checkbox", { name: "City" }));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Run query" }));
    await waitFor(() => {
      expect(fetchMock.callHistory.called(endpoint)).toBe(true);
    });
    const call = fetchMock.callHistory.lastCall(endpoint);
    expect(await call?.request?.json()).toMatchObject({
      parameters: expect.arrayContaining([
        expect.objectContaining({ id: "city", type: "number/=", value: [1] }),
        expect.objectContaining({ id: "zip", value: null }),
      ]),
    });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('["city"]');
  });
});
