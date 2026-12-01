import * as Lib from "metabase-lib";
import type { TemplateTag } from "metabase-types/api";

import { SAMPLE_DATABASE, SAMPLE_METADATA } from "./test-helpers";

describe("native query template tags", () => {
  let metadataProvider: Lib.MetadataProvider;

  beforeEach(() => {
    metadataProvider = Lib.metadataProvider(
      SAMPLE_DATABASE.id,
      SAMPLE_METADATA,
    );
  });

  it("should preserve required attribute when creating native query (metabase#38263)", () => {
    const queryText = "SELECT * FROM orders WHERE state = {{state}}";
    const query = Lib.nativeQuery(
      SAMPLE_DATABASE.id,
      metadataProvider,
      queryText,
    );

    const templateTags = {
      state: {
        id: "5b1cf042-45b0-4b4d-90e2-008973dc0358",
        name: "state",
        "display-name": "State",
        type: "text" as const,
        required: true,
        default: null,
      },
    };

    const queryWithTags = Lib.withTemplateTags(query, templateTags);
    const updatedQuery = Lib.withNativeQuery(queryWithTags, queryText);
    const retrievedTags = Lib.templateTags(updatedQuery);

    expect(retrievedTags.state.required).toBe(true);
  });

  it("should preserve required=false attribute (metabase#38263)", () => {
    const queryText = "SELECT * FROM orders WHERE state = {{state}}";
    const query = Lib.nativeQuery(
      SAMPLE_DATABASE.id,
      metadataProvider,
      queryText,
    );

    // Set template tags with required=false
    const templateTags = {
      state: {
        id: "state-id",
        name: "state",
        "display-name": "State",
        type: "text" as const,
        required: false,
        default: "CA",
      },
    };

    const queryWithTags = Lib.withTemplateTags(query, templateTags);
    const retrievedTags = Lib.templateTags(queryWithTags);

    expect(retrievedTags.state.required).toBe(false);
  });

  it("recognizes tags used only in optional SQL clauses", () => {
    const queryText = `
      SELECT {{state}}
      [[WHERE state = {{state}}]]
      [[AND city = {{city}}]]
      -- [[AND zip = {{zip}}]]
    `;
    expect(Lib.optionalTemplateTagNames(queryText)).toEqual(["city"]);
  });

  it("preserves the display switch's original field filter configuration through serialization", () => {
    const originalConfig: TemplateTag["display-switch-original-config"] = {
      type: "dimension",
      dimension: ["field", 1, null],
      "widget-type": "string/=",
      alias: "orders.state",
      default: "CA",
    };
    const query = Lib.nativeQuery(
      SAMPLE_DATABASE.id,
      metadataProvider,
      "SELECT * FROM orders [[WHERE {{state}}]]",
    );
    const tag = Lib.templateTags(query).state;
    const updatedQuery = Lib.withTemplateTags(query, {
      state: {
        ...tag,
        type: "number",
        "display-switch": true,
        "display-switch-original-config": originalConfig,
      },
    });
    const savedQuery = Lib.fromJsQuery(
      metadataProvider,
      JSON.parse(JSON.stringify(Lib.toLegacyQuery(updatedQuery))),
    );
    expect(Lib.templateTags(savedQuery).state).toMatchObject({
      type: "number",
      "display-switch": true,
      "display-switch-original-config": originalConfig,
    });
  });
});
