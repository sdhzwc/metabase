import { createAction } from "@reduxjs/toolkit";

import * as Lib from "metabase-lib";
import type Question from "metabase-lib/v1/Question";
import type { UiParameter } from "metabase-lib/v1/parameters/types";
import type { TemplateTag } from "metabase-types/api";

export const setDisplaySwitchSelection = createAction<{
  key: string;
  ids: string[];
}>("metabase/qb/SET_DISPLAY_SWITCH_SELECTION");

const DISPLAY_SWITCH_ON_VALUE = 1;

const supportedTypes = new Set([
  "text",
  "number",
  "date",
  "boolean",
  "dimension",
]);

export function getOptionalTemplateTagNames(queryText: string) {
  try {
    return new Set(Lib.optionalTemplateTagNames(queryText));
  } catch {
    // SQL can be temporarily incomplete while it is being edited.
    return new Set<string>();
  }
}

export function canBeDisplaySwitch(
  tag: TemplateTag,
  optionalTagNames: ReadonlySet<string>,
) {
  return (
    !tag.required &&
    supportedTypes.has(tag.type) &&
    optionalTagNames.has(tag.name)
  );
}

export function isDisplaySwitchEnabled(tag: TemplateTag) {
  return tag.type === "number" && tag["display-switch"] === true;
}

export function getDisplaySwitchParameterIds(question: Question): Set<string> {
  if (
    !question.isNative() ||
    question.getDashboardProps().dashboardId != null
  ) {
    return new Set();
  }

  const query = question.legacyNativeQuery();
  const configuredTags = query
    ?.variableTemplateTags()
    .filter(isDisplaySwitchEnabled);
  if (!query || !configuredTags?.length) {
    return new Set();
  }

  const optionalTagNames = getOptionalTemplateTagNames(query.queryText());
  return new Set(
    configuredTags
      .filter((tag) => canBeDisplaySwitch(tag, optionalTagNames))
      .map((tag) => tag.id),
  );
}

export function getDisplaySwitchSelectionKey(
  question: Question,
  userId: number | undefined,
) {
  const cardId = question.id() ?? question.card().original_card_id;
  return userId != null && cardId != null
    ? `metabase.query-editor.display-switches:${userId}:${cardId}`
    : "new-question";
}

export function readDisplaySwitchSelection(key: string): string[] {
  if (key !== "new-question") {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (Array.isArray(value) && value.every((id) => typeof id === "string")) {
        return value;
      }
    } catch {
      // The selection is still usable in memory when storage is unavailable.
    }
  }
  return [];
}

export function saveDisplaySwitchSelection(key: string, ids: string[]) {
  if (key !== "new-question") {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // The selection is still usable in memory when storage is unavailable.
    }
  }
}

export function applyDisplaySwitchSelection(
  parameters: UiParameter[],
  switchIds: ReadonlySet<string>,
  selectedIds: readonly string[],
): UiParameter[] {
  const selected = new Set(selectedIds);
  return parameters.map((parameter) => {
    if (!switchIds.has(parameter.id)) {
      return parameter;
    }
    return {
      ...parameter,
      // The existing parameter normalizer sends an empty string as an explicit
      // null, so the query processor skips the clause even when it has a default.
      value: selected.has(parameter.id) ? DISPLAY_SWITCH_ON_VALUE : "",
    };
  });
}
