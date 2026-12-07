const { H } = cy;

const PARAMETER_ID = "d12cb303-d3f0-4dd8-a451-60be9a064a17";
const PARAMETER_LABEL = "Switch value";

describe("scenarios > filters > SQL display switches", () => {
  beforeEach(() => {
    H.restore();
    cy.signInAsAdmin();
  });

  it("runs with a numeric switch value and restores the original filter after saving and reopening", () => {
    H.createNativeQuestion(
      {
        name: "SQL display switch",
        display: "table",
        native: {
          query:
            'SELECT (0 [[+ CAST({{switch_value}} AS INTEGER)]]) AS "Result"',
          "template-tags": {
            switch_value: {
              id: PARAMETER_ID,
              name: "switch_value",
              "display-name": PARAMETER_LABEL,
              type: "text",
              default: "7",
            },
          },
        },
        parameters: [
          {
            id: PARAMETER_ID,
            name: PARAMETER_LABEL,
            slug: "switch_value",
            type: "string/=",
            target: ["variable", ["template-tag", "switch_value"]],
            default: "7",
            isMultiSelect: false,
            values_query_type: "search",
            values_source_type: "static-list",
            values_source_config: { values: ["7", "9"] },
          },
        ],
      },
      { visitQuestion: true, wrapId: true },
    );

    H.tableInteractive().findByText("7", { exact: true }).should("be.visible");
    openVariablesSidebar();
    variables()
      .findByTestId("variable-type-select")
      .should("have.value", "Text");
    variables().findByLabelText("Display switch").click();
    variables()
      .findByTestId("variable-type-select")
      .should("have.value", "Number")
      .and("be.disabled");
    variables().findByLabelText("Always require a value").should("be.disabled");
    variables().findByText("Default filter widget value").should("not.exist");
    variables()
      .findByRole("radio", { name: "Search box" })
      .should("be.disabled");
    variables()
      .findByRole("radio", { name: "A single value" })
      .should("be.disabled");
    H.queryBuilderMain().findByTestId("parameter-widget").should("not.exist");

    displaySwitches()
      .findByRole("checkbox", { name: PARAMETER_LABEL })
      .should("not.be.checked");
    H.NativeEditor.clickOnRun();
    H.tableInteractive().findByText("0", { exact: true }).should("be.visible");

    displaySwitches().findByRole("checkbox", { name: PARAMETER_LABEL }).click();
    displaySwitches()
      .findByRole("button", { name: "Collapse display switches" })
      .click();
    displaySwitches().findByText("1/1", { exact: true }).should("be.visible");
    H.NativeEditor.clickOnRun();
    H.tableInteractive().findByText("1", { exact: true }).should("be.visible");

    cy.intercept("PUT", "**/api/card/*").as("updateQuestion");
    H.saveQuestion(undefined, { shouldReplaceOriginalQuestion: true });
    cy.wait("@updateQuestion").its("response.statusCode").should("eq", 200);
    H.visitQuestion("@questionId");
    H.tableInteractive().findByText("1", { exact: true }).should("be.visible");
    displaySwitches()
      .findByRole("checkbox", { name: PARAMETER_LABEL })
      .should("be.checked");

    openVariablesSidebar();
    variables().findByLabelText("Display switch").click();
    variables()
      .findByTestId("variable-type-select")
      .should("have.value", "Text")
      .and("be.enabled");
    variables()
      .findByRole("radio", { name: "Search box" })
      .should("be.checked")
      .and("be.enabled");
    variables()
      .findByRole("radio", { name: "A single value" })
      .should("be.checked")
      .and("be.enabled");
    variables().findByLabelText("Always require a value").should("be.enabled");
    displaySwitches().should("not.exist");
    H.queryBuilderMain()
      .findByTestId("parameter-widget")
      .should("contain.text", PARAMETER_LABEL)
      .and("contain.text", "7");
    H.NativeEditor.clickOnRun();
    H.tableInteractive().findByText("7", { exact: true }).should("be.visible");
  });

  it("shows translated controls and counts while searching, selecting, and collapsing", () => {
    cy.request("/api/user/current").then(({ body }) => {
      cy.request("PUT", `/api/user/${body.id}`, { locale: "zh-CN" });
    });
    H.createNativeQuestion(
      {
        name: "Display switch controls",
        display: "table",
        native: {
          query: "SELECT (0 [[+ {{first}}]] [[+ {{second}}]]) AS result",
          "template-tags": {
            first: {
              id: PARAMETER_ID,
              name: "first",
              "display-name": "First",
              type: "number",
              "display-switch": true,
            },
            second: {
              id: "35ccbb6b-ea86-4c2f-bb5c-15de3c638b96",
              name: "second",
              "display-name": "Second",
              type: "number",
              "display-switch": true,
            },
          },
        },
      },
      { visitQuestion: true },
    );

    const panel = () =>
      cy.findByRole("complementary", { name: "显示与隐藏列" });
    const search = () => panel().findByRole("textbox", { name: "搜索参数" });
    panel().findByText("共 2 个参数，已选 0 个").should("be.visible");
    panel()
      .findByRole("button", { name: "收起「显示与隐藏列」面板" })
      .then(($panelToggle) => {
        H.queryBuilderMain()
          .findByTestId("visibility-toggler")
          .then(($editorToggle) => {
            const panelToggleCenter =
              $panelToggle[0].getBoundingClientRect().top +
              $panelToggle[0].getBoundingClientRect().height / 2;
            const editorToggleCenter =
              $editorToggle[0].getBoundingClientRect().top +
              $editorToggle[0].getBoundingClientRect().height / 2;

            expect(
              Math.abs(panelToggleCenter - editorToggleCenter),
            ).to.be.lessThan(2);
          });
      });
    search().type("missing");
    panel().findByText("没有匹配的参数").should("be.visible");
    search().clear().type("First");
    panel().findByRole("checkbox", { name: "Second" }).should("not.exist");
    panel().findByRole("button", { name: "全选" }).click();
    panel().findByText("共 2 个参数，已选 2 个").should("be.visible");

    panel()
      .findByRole("button", { name: "收起「显示与隐藏列」面板" })
      .realHover();
    cy.findByRole("tooltip", { name: "收起面板" }).should("be.visible");
    panel().findByRole("button", { name: "收起「显示与隐藏列」面板" }).click();
    panel().findByText("2/2").should("be.visible");
    search().should("not.exist");
    panel()
      .findByRole("button", { name: "展开「显示与隐藏列」面板" })
      .realHover();
    cy.findByRole("tooltip", { name: "展开面板" }).should("be.visible");
    panel().findByRole("button", { name: "展开「显示与隐藏列」面板" }).click();
    search().should("have.value", "First").clear();
    panel().findByRole("checkbox", { name: "Second" }).should("be.checked");
    panel().findByRole("button", { name: "重置" }).click();
    panel().findByText("共 2 个参数，已选 0 个").should("be.visible");
    panel().findByRole("checkbox", { name: "First" }).should("not.be.checked");
    panel().findByRole("checkbox", { name: "Second" }).should("not.be.checked");
  });
});

function displaySwitches() {
  return cy.findByRole("complementary", { name: "Display switches" });
}

function variables() {
  return H.rightSidebar().findByTestId("tag-editor-variable-switch_value");
}

function openVariablesSidebar() {
  H.queryBuilderMain().findByTestId("visibility-toggler").click();
  H.queryBuilderMain().icon("variable").click();
}
