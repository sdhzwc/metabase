import { ResponsiveParametersList } from "metabase/querying/components/ResponsiveParametersList";
import type { ParameterId } from "metabase-types/api";

import { useNativeQueryEditorContext } from "../context/NativeQueryEditorContext";

/**
 * The list of native query parameters (template tag values) shown in the top
 * bar. Renders nothing when the consumer did not provide `setParameterValue`.
 */
export function ParametersList({
  excludedParameterIds,
}: { excludedParameterIds?: ReadonlySet<string> } = {}) {
  const {
    question,
    query,
    setDatasetQuery,
    setParameterValue,
    isNativeEditorOpen,
  } = useNativeQueryEditorContext();

  if (!setParameterValue) {
    return null;
  }

  const setParameterIndex = (
    parameterId: ParameterId,
    parameterIndex: number,
  ) => {
    setDatasetQuery(query.setParameterIndex(parameterId, parameterIndex));
  };

  return (
    <ResponsiveParametersList
      cardId={question.id() ?? question.card().original_card_id}
      dashboardId={question.getDashboardProps().dashboardId}
      parameters={question
        .parameters()
        .filter(({ id }) => !excludedParameterIds?.has(id))}
      setParameterValue={setParameterValue}
      setParameterIndex={setParameterIndex}
      enableParameterRequiredBehavior
      showAllParameters={isNativeEditorOpen}
    />
  );
}
