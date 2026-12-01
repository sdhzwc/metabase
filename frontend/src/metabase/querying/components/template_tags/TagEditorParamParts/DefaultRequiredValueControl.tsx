import { useMemo } from "react";
import { t } from "ttag";

import { RequiredParamToggle } from "metabase/parameters/components/RequiredParamToggle";
import { Flex, Text } from "metabase/ui";
import { isDateParameter } from "metabase-lib/v1/parameters/utils/parameter-type";
import type { Parameter, TemplateTag } from "metabase-types/api";

import {
  ContainerLabel,
  DefaultParameterValueWidget,
  ErrorSpan,
} from "./TagEditorParam";

export function DefaultRequiredValueControl({
  tag,
  parameter,
  isEmbeddedDisabled,
  displaySwitch = false,
  parametersAreUserVisible = true,
  onChangeDefaultValue,
  onChangeRequired,
}: {
  tag: TemplateTag;
  parameter: Parameter;
  isEmbeddedDisabled: boolean;
  displaySwitch?: boolean;
  parametersAreUserVisible?: boolean;
  onChangeDefaultValue: (value: any) => void;
  onChangeRequired: (value: boolean) => void;
}) {
  const isMissing = tag.required && !tag.default;
  const labelId = `default-value-label-${tag.id}`;
  const parameterWithoutDefault = useMemo(
    () => ({ ...parameter, default: null }),
    [parameter],
  );

  const placeholder = isDateParameter(parameter)
    ? t`Select a default value…`
    : t`Enter a default value…`;

  return (
    <Flex gap="xs" direction="column">
      {!displaySwitch && (
        <div>
          <ContainerLabel id={labelId}>
            {getLabel(tag, parametersAreUserVisible)}
            {isMissing && <ErrorSpan> ({t`required`})</ErrorSpan>}
          </ContainerLabel>
          <div aria-labelledby={labelId}>
            <DefaultParameterValueWidget
              parameter={parameterWithoutDefault}
              value={tag.default}
              setValue={onChangeDefaultValue}
              isEditing
              commitImmediately
              mimicMantine
              placeholder={placeholder}
            />
          </div>
        </div>
      )}

      <RequiredParamToggle
        uniqueId={tag.id}
        disabled={displaySwitch || isEmbeddedDisabled}
        value={!displaySwitch && (tag.required ?? false)}
        onChange={onChangeRequired}
        disabledTooltip={
          displaySwitch ? (
            t`Display switch variables are optional.`
          ) : (
            <>
              <Text lh={1.4}>
                {t`This filter is set to disabled in an embedded question.`}
              </Text>
              <Text lh={1.4}>
                {t`To always require a value, first visit embedding settings,
            make this filter editable or locked, re-publish the
            question, then return to this page.`}
              </Text>
              <Text size="sm">
                {t`Note`}:{" "}
                {t`making it locked, will require updating the
            embedding code before proceeding, otherwise the embed will
            break.`}
              </Text>
            </>
          )
        }
        parametersAreUserVisible={parametersAreUserVisible}
      />
    </Flex>
  );
}

function getLabel(tag: TemplateTag, parametersAreUserVisible: boolean) {
  if (parametersAreUserVisible) {
    return tag.type === "temporal-unit"
      ? t`Default parameter widget value`
      : t`Default filter widget value`;
  }
  return t`Default value`;
}
